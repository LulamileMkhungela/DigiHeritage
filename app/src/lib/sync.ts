import type { ArchiveItem, CommunityRequest, Profile, Question } from '../types';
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

export interface ServerItem extends Omit<ArchiveItem, 'audio' | 'image' | 'video' | 'doc'> {
  imageUrl?: string;
  imageMime?: string;
  audioUrl?: string;
  audioMime?: string;
  audioDurationSec?: number;
  videoUrl?: string;
  videoMime?: string;
  videoDurationSec?: number;
  docUrl?: string;
  docMime?: string;
  docName?: string;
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
    const { audio, image, video, doc, ...rest } = item;
    const base64 = audio?.blob ? await blobToBase64(audio.blob) : undefined;
    const imageB64 = image?.blob ? await blobToBase64(image.blob) : undefined;
    const videoB64 = video?.blob ? await blobToBase64(video.blob) : undefined;
    const docB64 = doc?.blob ? await blobToBase64(doc.blob) : undefined;
    const body = {
      ...rest,
      checksum: await checksum(item, base64, imageB64, videoB64, docB64),
      audio: audio && base64 ? { mime: audio.mime, durationSec: audio.durationSec, base64 } : undefined,
      image: image && imageB64 ? { mime: image.mime, base64: imageB64 } : undefined,
      video: video && videoB64 ? { mime: video.mime, durationSec: video.durationSec, base64: videoB64 } : undefined,
      doc: doc && docB64 ? { mime: doc.mime, name: doc.name, base64: docB64 } : undefined,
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
    let video: ArchiveItem['video'];
    if (r.videoUrl) {
      const v = await fetch(r.videoUrl);
      if (v.ok) video = { mime: r.videoMime ?? 'video/webm', durationSec: r.videoDurationSec ?? 0, blob: await v.blob() };
    }
    let doc: ArchiveItem['doc'];
    if (r.docUrl) {
      const d = await fetch(r.docUrl);
      if (d.ok) doc = { mime: r.docMime ?? 'application/pdf', name: r.docName ?? 'document.pdf', blob: await d.blob() };
    }
    const { audioUrl: _u, audioMime: _m, audioDurationSec: _d, status: _s, imageUrl: _iu, imageMime: _im, videoUrl: _vu, videoMime: _vm, videoDurationSec: _vd, docUrl: _du, docMime: _dm, docName: _dn, ...rest } = r;
    await save({
      ...rest,
      audio,
      image,
      video,
      doc,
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

// ---------------------------------------------------------------- Indaba sync

/** Push unsynced questions & answers, pull new ones from the server. */
export async function syncQuestions(
  local: Question[],
  since: string | undefined,
): Promise<{ list: Question[]; pushed: number; pulled: number; serverTime: string }> {
  let pushed = 0;
  const now = new Date().toISOString();
  const list = [...local];

  // Push local questions that have not synced yet
  for (let i = 0; i < list.length; i++) {
    const q = list[i];
    if (q.origin === 'local' && !q.syncedAt) {
      const res = await fetch('/api/questions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q) });
      if (res.ok) {
        list[i] = { ...q, syncedAt: now };
        pushed++;
      }
    }
    // Push any unsynced answers
    for (let j = 0; j < (q.answers || []).length; j++) {
      const a = q.answers[j];
      if (a.origin === 'local' && !a.syncedAt) {
        const res = await fetch(`/api/questions/${encodeURIComponent(q.id)}/answers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(a),
        });
        if (res.ok) {
          q.answers[j] = { ...a, syncedAt: now };
          pushed++;
        }
      }
    }
  }

  // Pull remote questions
  const res = await fetch(`/api/questions${since ? `?since=${encodeURIComponent(since)}` : ''}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Questions download failed (${res.status})`);
  const data = (await res.json()) as { questions: Question[]; serverTime: string };
  const map = new Map(list.map((q) => [q.id, q]));
  let pulled = 0;
  for (const r of data.questions) {
    const prev = map.get(r.id);
    if (!prev) {
      map.set(r.id, { ...r, origin: 'server', syncedAt: now });
      pulled++;
    } else {
      // Merge answers
      const ansMap = new Map(prev.answers.map((a) => [a.id, a]));
      for (const a of r.answers || []) {
        if (!ansMap.has(a.id)) {
          ansMap.set(a.id, { ...a, origin: 'server', syncedAt: now });
          pulled++;
        }
      }
      map.set(r.id, { ...prev, answers: Array.from(ansMap.values()) });
    }
  }

  return { list: Array.from(map.values()), pushed, pulled, serverTime: data.serverTime };
}
