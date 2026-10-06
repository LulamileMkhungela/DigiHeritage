import type { Access, ArchiveItem, CommunityRequest, Gift, HeritageCollection, Person, Profile, Question, Verification } from '../types';

/**
 * Heritage packs (.dhpack) — the unit of offline, peer-to-peer sharing.
 *
 * A pack is a single self-contained JSON file (audio embedded as base64) so it
 * can travel over ANY channel that moves files: Android Quick Share / Nearby
 * Share, Bluetooth, WhatsApp, an SD card, a USB stick, or a school laptop.
 * On import we de-duplicate by item id, verify checksums, enforce cultural
 * access rules, and append a provenance hop so the chain of custody is visible.
 */

export const PACK_FORMAT = 'dhpack';
export const PACK_VERSION = 1;
export const MAX_PACK_BYTES = 50 * 1024 * 1024;

export interface PackItem extends Omit<ArchiveItem, 'audio' | 'image' | 'video' | 'doc'> {
  audio?: { mime: string; durationSec: number; base64: string };
  image?: { mime: string; base64: string };
  video?: { mime: string; durationSec: number; base64: string };
  doc?: { mime: string; name: string; base64: string };
}

export interface PackFile {
  format: typeof PACK_FORMAT;
  version: number;
  createdAt: string;
  sender: { name: string; device: string };
  note?: string;
  items: PackItem[];
  /** Community requests ("How do you say…?") travel with packs too. */
  requests?: CommunityRequest[];
  /** Ubuntu gifts, e.g. a streak freeze for a friend. */
  gifts?: Gift[];
  /** Family tree — only included when the sender opts in to family sharing. */
  roots?: Person[];
  /** Indaba community Q&A questions & answers. */
  questions?: Question[];
  /** Curated heritage collections (grouped items). */
  collections?: HeritageCollection[];
}

export type ShareTarget = 'peer' | 'server';

/** Cultural-protocol gate: may this item leave the device via this route? */
export function canLeaveDevice(access: Access, target: ShareTarget, allowFamily = false): boolean {
  switch (access) {
    case 'public':
      return true;
    case 'community':
      return target === 'peer';
    case 'family':
      return target === 'peer' && allowFamily;
    case 'restricted':
      return false;
  }
}

export const ACCESS_INFO: Record<Access, { label: string; emoji: string; help: string }> = {
  public: { label: 'Public', emoji: '🌍', help: 'Anyone may hear it. Can be shared with peers and uploaded to the community archive.' },
  community: { label: 'Community', emoji: '🏘️', help: 'Share person-to-person within the community only. Never uploaded to the server.' },
  family: { label: 'Family', emoji: '👪', help: 'Stays on this device unless you deliberately share it with family.' },
  restricted: { label: 'Restricted / sacred', emoji: '🔒', help: 'Sacred or sensitive knowledge. Never leaves this device.' },
};

const VERIFICATION_RANK: Record<Verification, number> = {
  unverified: 0,
  'community-endorsed': 1,
  'custodian-verified': 2,
};

// ------------------------------------------------------------------ base64

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBlob(b64: string, mime: string): Blob {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

// ------------------------------------------------------------------ checksum

function fnv1a(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Content fingerprint over the fields that define an item (not its metadata). */
export async function checksum(
  item: Pick<ArchiveItem, 'id' | 'title' | 'kind' | 'lang' | 'transcript' | 'description'>,
  audioB64?: string,
  imageB64?: string,
  videoB64?: string,
  docB64?: string,
): Promise<string> {
  const fields: string[] = [item.id, item.title, item.kind, item.lang, item.description, item.transcript ?? '', audioB64 ?? ''];
  if (imageB64) fields.push(imageB64); // appended only when present: old checksums stay valid
  if (videoB64) fields.push(videoB64);
  if (docB64) fields.push(docB64);
  const material = JSON.stringify(fields);
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const digest = await subtle.digest('SHA-256', new TextEncoder().encode(material));
    return (
      'sha256:' +
      Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
    );
  }
  return 'fnv1a:' + fnv1a(material);
}

// ------------------------------------------------------------------ create

export interface CreatePackOptions {
  allowFamily?: boolean;
  note?: string;
  now?: Date;
  requests?: CommunityRequest[];
  gifts?: Gift[];
  roots?: Person[];
  questions?: Question[];
}

export async function createPack(
  items: ArchiveItem[],
  profile: Pick<Profile, 'name' | 'deviceId'>,
  opts: CreatePackOptions = {},
): Promise<{ pack: PackFile; excluded: ArchiveItem[] }> {
  const excluded: ArchiveItem[] = [];
  const packItems: PackItem[] = [];
  for (const item of items) {
    if (!canLeaveDevice(item.access, 'peer', opts.allowFamily)) {
      excluded.push(item);
      continue;
    }
    const { audio, image, video, doc, ...rest } = item;
    let packAudio: PackItem['audio'];
    if (audio?.blob) {
      packAudio = { mime: audio.mime, durationSec: audio.durationSec, base64: await blobToBase64(audio.blob) };
    }
    let packImage: PackItem['image'];
    if (image?.blob) packImage = { mime: image.mime, base64: await blobToBase64(image.blob) };
    let packVideo: PackItem['video'];
    if (video?.blob) packVideo = { mime: video.mime, durationSec: video.durationSec, base64: await blobToBase64(video.blob) };
    let packDoc: PackItem['doc'];
    if (doc?.blob) packDoc = { mime: doc.mime, name: doc.name, base64: await blobToBase64(doc.blob) };
    packItems.push({
      ...rest,
      audio: packAudio,
      image: packImage,
      video: packVideo,
      doc: packDoc,
      checksum: await checksum(item, packAudio?.base64, packImage?.base64, packVideo?.base64, packDoc?.base64),
    });
  }
  return {
    pack: {
      format: PACK_FORMAT,
      version: PACK_VERSION,
      createdAt: (opts.now ?? new Date()).toISOString(),
      sender: { name: profile.name, device: profile.deviceId },
      note: opts.note,
      items: packItems,
      ...(opts.requests?.length ? { requests: opts.requests.map((r) => ({ ...r, origin: 'peer' as const, syncedAt: undefined })) } : {}),
      ...(opts.gifts?.length ? { gifts: opts.gifts } : {}),
      ...(opts.allowFamily && opts.roots?.length ? { roots: opts.roots } : {}),
      ...(opts.questions?.length ? { questions: opts.questions } : {}),
    },
    excluded,
  };
}

export function packToBlob(pack: PackFile): Blob {
  return new Blob([JSON.stringify(pack)], { type: 'application/json' });
}

export function packFileName(pack: PackFile): string {
  const date = pack.createdAt.slice(0, 10);
  const who = pack.sender.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'friend';
  const gift = pack.gifts?.length ? '-gift' : '';
  return `digiheritage-${who}-${date}-${pack.items.length}items${gift}.dhpack`;
}

// ------------------------------------------------------------------ parse

export class PackError extends Error {}

export function parsePack(text: string): PackFile {
  if (text.length > MAX_PACK_BYTES * 1.4) throw new PackError('This pack is too large.');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new PackError('This file is not a DigiHeritage pack (invalid JSON).');
  }
  const d = data as Partial<PackFile>;
  if (d.format !== PACK_FORMAT) throw new PackError('This file is not a DigiHeritage pack.');
  if (typeof d.version !== 'number' || d.version > PACK_VERSION)
    throw new PackError('This pack was made with a newer version of the app. Please update.');
  if (!Array.isArray(d.items)) throw new PackError('Pack has no items.');
  for (const it of d.items) {
    if (!it || typeof it.id !== 'string' || typeof it.title !== 'string' || typeof it.kind !== 'string')
      throw new PackError('Pack contains a damaged item.');
  }
  if (d.requests !== undefined && !Array.isArray(d.requests)) throw new PackError('Pack requests are damaged.');
  if (d.gifts !== undefined && !Array.isArray(d.gifts)) throw new PackError('Pack gifts are damaged.');
  if (d.roots !== undefined && !Array.isArray(d.roots)) throw new PackError('Pack family tree is damaged.');
  if (d.questions !== undefined && !Array.isArray(d.questions)) throw new PackError('Pack questions are damaged.');
  return d as PackFile;
}

// ------------------------------------------------------------------ merge

export interface MergeResult {
  added: ArchiveItem[];
  updated: ArchiveItem[];
  duplicates: number;
  rejected: { title: string; reason: string }[];
}

export async function mergePack(
  pack: PackFile,
  existing: Map<string, ArchiveItem>,
  receiver: Pick<Profile, 'name' | 'deviceId'>,
  now = new Date(),
): Promise<MergeResult> {
  const result: MergeResult = { added: [], updated: [], duplicates: 0, rejected: [] };
  const at = now.toISOString();

  for (const incoming of pack.items) {
    if (incoming.access === 'restricted') {
      result.rejected.push({ title: incoming.title, reason: 'Restricted items cannot be shared.' });
      continue;
    }
    if (incoming.checksum) {
      const actual = await checksum(incoming, incoming.audio?.base64, incoming.image?.base64, incoming.video?.base64, incoming.doc?.base64);
      // Only compare like with like (sha256 vs fnv fallback on old devices).
      if (actual.split(':')[0] === incoming.checksum.split(':')[0] && actual !== incoming.checksum) {
        result.rejected.push({ title: incoming.title, reason: 'Content was altered or damaged in transit.' });
        continue;
      }
    }

    const hop = {
      at,
      event: 'imported' as const,
      by: receiver.name,
      device: receiver.deviceId,
      note: `Received from ${pack.sender.name}`,
    };

    const prev = existing.get(incoming.id);
    if (prev) {
      // Keep local content; merge community signals.
      const better = VERIFICATION_RANK[incoming.verification] > VERIFICATION_RANK[prev.verification];
      const moreEndorsed = incoming.endorsements > prev.endorsements;
      if (better || moreEndorsed) {
        result.updated.push({
          ...prev,
          verification: better ? incoming.verification : prev.verification,
          endorsements: Math.max(prev.endorsements, incoming.endorsements),
          provenance: [...prev.provenance, hop],
          updatedAt: at,
        });
      } else {
        result.duplicates++;
      }
      continue;
    }

    const { audio, image, video, doc, ...rest } = incoming;
    result.added.push({
      ...rest,
      audio: audio ? { mime: audio.mime, durationSec: audio.durationSec, blob: base64ToBlob(audio.base64, audio.mime) } : undefined,
      image: image && /^image\/(jpeg|png|webp)$/.test(image.mime) ? { mime: image.mime, blob: base64ToBlob(image.base64, image.mime) } : undefined,
      video: video && /^video\/(webm|mp4|ogg)$/.test(video.mime) ? { mime: video.mime, durationSec: video.durationSec, blob: base64ToBlob(video.base64, video.mime) } : undefined,
      doc: doc && /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|text\/plain)$/.test(doc.mime) ? { mime: doc.mime, name: doc.name.slice(0, 100), blob: base64ToBlob(doc.base64, doc.mime) } : undefined,
      origin: 'peer',
      syncedAt: undefined,
      provenance: [...(incoming.provenance ?? []), hop],
    });
  }
  return result;
}

// ------------------------------------------------------------------ extras

/** Merge requests by id. Returns the combined list and how many were new. */
export function mergeRequests(local: CommunityRequest[], incoming: CommunityRequest[] = [], origin: CommunityRequest['origin'] = 'peer') {
  const map = new Map(local.map((r) => [r.id, r]));
  let added = 0;
  for (const r of incoming) {
    if (!r || typeof r.id !== 'string' || typeof r.prompt !== 'string' || typeof r.lang !== 'string') continue;
    if (!map.has(r.id)) {
      map.set(r.id, { ...r, prompt: r.prompt.slice(0, 280), context: r.context?.slice(0, 500), origin });
      added++;
    }
  }
  return { list: Array.from(map.values()), added };
}

/** Accept gifts addressed to anyone (or to this name) and not from this device. */
export function acceptableGifts(gifts: Gift[] = [], me: Pick<Profile, 'name' | 'deviceId'>, alreadyReceived: string[]): Gift[] {
  return gifts.filter(
    (g) =>
      g &&
      g.kind === 'freeze' &&
      typeof g.id === 'string' &&
      g.device !== me.deviceId &&
      !alreadyReceived.includes(g.id) &&
      (!g.to || g.to.trim().toLowerCase() === me.name.trim().toLowerCase()),
  );
}

/** Merge a family tree: union of people by id; parents & linked items unioned. */
export function mergeRoots(local: Person[], incoming: Person[] = []) {
  const map = new Map(local.map((p) => [p.id, p]));
  let added = 0;
  for (const p of incoming) {
    if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') continue;
    const prev = map.get(p.id);
    if (!prev) {
      map.set(p.id, { ...p, parents: p.parents ?? [], itemIds: p.itemIds ?? [] });
      added++;
    } else {
      map.set(p.id, {
        ...prev,
        isibongo: prev.isibongo || p.isibongo,
        born: prev.born || p.born,
        place: prev.place || p.place,
        notes: prev.notes || p.notes,
        parents: Array.from(new Set([...prev.parents, ...(p.parents ?? [])])),
        itemIds: Array.from(new Set([...prev.itemIds, ...(p.itemIds ?? [])])),
      });
    }
  }
  return { list: Array.from(map.values()), added };
}

/** Merge Indaba questions & answers: questions by id, answers by id with vote union. */
export function mergeQuestions(local: Question[], incoming: Question[] = []): { list: Question[]; added: number } {
  const map = new Map(local.map((q) => [q.id, q]));
  let added = 0;
  for (const q of incoming) {
    if (!q || typeof q.id !== 'string' || typeof q.title !== 'string') continue;
    const prev = map.get(q.id);
    if (!prev) {
      map.set(q.id, { ...q, answers: q.answers ?? [] });
      added++;
    } else {
      // Merge answers
      const ansMap = new Map((prev.answers ?? []).map((a) => [a.id, a]));
      for (const a of q.answers ?? []) {
        if (!a || typeof a.id !== 'string') continue;
        const prevA = ansMap.get(a.id);
        if (!prevA) {
          ansMap.set(a.id, a);
        } else {
          ansMap.set(a.id, {
            ...prevA,
            votes: Array.from(new Set([...(prevA.votes ?? []), ...(a.votes ?? [])])),
          });
        }
      }
      map.set(q.id, {
        ...prev,
        acceptedId: prev.acceptedId || q.acceptedId,
        answers: Array.from(ansMap.values()),
      });
    }
  }
  return { list: Array.from(map.values()), added };
}
