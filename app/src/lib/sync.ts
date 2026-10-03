import type { ArchiveItem, CommunityRequest, Profile } from '../types';
import { blobToBase64, canLeaveDevice, checksum } from './pack';

/**
 * Opportunistic sync with the community server. The app never *requires* the
 * server — it is used when a connection happens to be available (e.g. at a
 * school, library or community centre Wi-Fi hotspot).
 *
 * Only items that are (a) Public, (b) have recorded speaker consent and
 * (c) have not been synced yet are uploaded. Uploaded items enter the
 * server's moderation queue; only approved items are pulled down by others.
 */

export interface ServerItem extends Omit<ArchiveItem, 'audio' | 'image'> {
  imageUrl?: string;
  imageMime?: string;
  audioUrl?: string;
  audioMime?: string;
  audioDurationSec?: number;
  status: 'pending' | 'approved' | 'rejected';
}

export interface SyncSummary {
  uploaded: number;
  downloaded: number;
  pending: number;
  skippedPrivate: number;
  error?: string;
}

export async function serverAvailable(signal?: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch('/api/health', { signal, cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}

export function syncCandidates(items: ArchiveItem[]): { upload: ArchiveItem[]; skippedPrivate: number } {
  const upload: ArchiveItem[] = [];
  let skippedPrivate = 0;
  for (const it of items) {
    if (it.origin === 'seed' || it.origin === 'server' || it.syncedAt) continue;
    if (!canLeaveDevice(it.access, 'server') || !it.consent.speakerConsented) {
      skippedPrivate++;
      continue;
    }
    upload.push(it);
  }
  return { upload, skippedPrivate };
}

export async function syncNow(
  items: ArchiveItem[],
  profile: Profile,
  lastPull: string | undefined,
  save: (item: ArchiveItem) => Promise<void>,
): Promise<SyncSummary & { pulledAt: string }> {
  const summary: SyncSummary = { uploaded: 0, downloaded: 0, pending: 0, skippedPrivate: 0 };
  const now = new Date().toISOString();
  const { upload, skippedPrivate } = syncCandidates(items);
  summary.skippedPrivate = skippedPrivate;

  // ---- push
  for (const item of upload) {
    const { audio, image, ...rest } = item;
    const base64 = audio?.blob ? await blobToBase64(audio.blob) : undefined;
    const imageB64 = image?.blob ? await blobToBase64(image.blob) : undefined;
    const body = {
      ...rest,
      checksum: await checksum(item, base64, imageB64),
      audio: audio && base64 ? { mime: audio.mime, durationSec: audio.durationSec, base64 } : undefined,
      image: image && imageB64 ? { mime: image.mime, base64: imageB64 } : undefined,
      submittedBy: { name: profile.name, device: profile.deviceId },
    };
    const res = await fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Upload failed (${res.status}): ${await res.text()}`);
    const { status } = (await res.json()) as { status: string };
    if (status === 'pending') summary.pending++;
    summary.uploaded++;
    await save({
      ...item,
      syncedAt: now,
      provenance: [...item.provenance, { at: now, event: 'synced', by: profile.name, device: profile.deviceId, note: `Server status: ${status}` }],
    });
  }

  // ---- pull
  const qs = lastPull ? `?since=${encodeURIComponent(lastPull)}` : '';
  const res = await fetch(`/api/items${qs}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const { items: remote } = (await res.json()) as { items: ServerItem[] };
  const known = new Set(items.map((i) => i.id));
  for (const r of remote) {
    if (known.has(r.id) || r.status !== 'approved') continue;
    let audio: ArchiveItem['audio'];
    if (r.audioUrl) {
      const a = await fetch(r.audioUrl);
      if (a.ok) audio = { mime: r.audioMime ?? 'audio/webm', durationSec: r.audioDurationSec ?? 0, blob: await a.blob() };
    }
    let image: ArchiveItem['image'];
    if (r.imageUrl) {
      const im = await fetch(r.imageUrl);
      if (im.ok) image = { mime: r.imageMime ?? 'image/jpeg', blob: await im.blob() };
    }
    const { audioUrl: _u, audioMime: _m, audioDurationSec: _d, status: _s, imageUrl: _iu, imageMime: _im, ...rest } = r;
    await save({
      ...rest,
      audio,
      image,
      origin: 'server',
      syncedAt: now,
      provenance: [...(r.provenance ?? []), { at: now, event: 'synced', by: profile.name, device: profile.deviceId, note: 'Downloaded from community archive' }],
    });
    summary.downloaded++;
  }

  return { ...summary, pulledAt: now };
}

// ---------------------------------------------------------------- requests

/** Push unsynced local requests and pull open requests from the server. */
export async function syncRequests(
  local: CommunityRequest[],
  since: string | undefined,
): Promise<{ list: CommunityRequest[]; pushed: number; pulled: number; serverTime: string }> {
  let pushed = 0;
  const now = new Date().toISOString();
  const list = [...local];
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    if (r.origin !== 'local' || r.syncedAt) continue;
    const res = await fetch('/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) });
    if (!res.ok) throw new Error(`Request upload failed (${res.status})`);
    list[i] = { ...r, syncedAt: now };
    pushed++;
  }
  const res = await fetch(`/api/requests${since ? `?since=${encodeURIComponent(since)}` : ''}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Request download failed (${res.status})`);
  const data = (await res.json()) as { requests: CommunityRequest[]; serverTime: string };
  const known = new Set(list.map((r) => r.id));
  let pulled = 0;
  for (const r of data.requests) {
    if (known.has(r.id)) continue;
    list.push({ ...r, origin: 'server', device: 'server', syncedAt: now });
    pulled++;
  }
  return { list, pushed, pulled, serverTime: data.serverTime };
}

// ---------------------------------------------------------------- circles

export interface CircleView {
  code: string;
  name: string;
  week: string;
  members: { name: string; xp: number; items: number; you: boolean }[];
  totalXp: number;
  totalItems: number;
}

async function jsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Server error (${res.status})`);
  return data as T;
}

export async function createCircle(name: string, profile: Profile): Promise<{ code: string; name: string }> {
  const res = await fetch('/api/circles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, device: profile.deviceId, member: profile.name }),
  });
  return jsonOrThrow(res);
}

export async function pushCircleProgress(code: string, profile: Profile, week: string, xp: number, items: number): Promise<CircleView> {
  const res = await fetch(`/api/circles/${encodeURIComponent(code)}/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ device: profile.deviceId, name: profile.name, week, xp, items }),
  });
  return jsonOrThrow(res);
}
