import type { ArchiveItem, Profile } from '../types';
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

export interface ServerItem extends Omit<ArchiveItem, 'audio'> {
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
    const { audio, ...rest } = item;
    const base64 = audio?.blob ? await blobToBase64(audio.blob) : undefined;
    const body = {
      ...rest,
      checksum: await checksum(item, base64),
      audio: audio && base64 ? { mime: audio.mime, durationSec: audio.durationSec, base64 } : undefined,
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
    const { audioUrl: _u, audioMime: _m, audioDurationSec: _d, status: _s, ...rest } = r;
    await save({
      ...rest,
      audio,
      origin: 'server',
      syncedAt: now,
      provenance: [...(r.provenance ?? []), { at: now, event: 'synced', by: profile.name, device: profile.deviceId, note: 'Downloaded from community archive' }],
    });
    summary.downloaded++;
  }

  return { ...summary, pulledAt: now };
}
