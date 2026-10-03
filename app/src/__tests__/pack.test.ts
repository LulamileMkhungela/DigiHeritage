import { describe, expect, it } from 'vitest';
import { canLeaveDevice, createPack, mergePack, parsePack, PackError } from '../lib/pack';
import { syncCandidates } from '../lib/sync';
import { db } from '../lib/db';
import type { ArchiveItem } from '../types';

const alice = { name: 'Alice', deviceId: 'dev-a' };
const bongani = { name: 'Bongani', deviceId: 'dev-b' };

function item(id: string, over: Partial<ArchiveItem> = {}): ArchiveItem {
  const now = '2026-10-01T10:00:00.000Z';
  return {
    id, kind: 'oral-history', title: `Story ${id}`, lang: 'zu', description: 'desc', speaker: 'Gogo', region: 'KwaZulu-Natal', tags: [],
    access: 'public', consent: { speakerConsented: true, recordedBy: 'Alice', date: now }, verification: 'unverified', endorsements: 0,
    createdAt: now, updatedAt: now, provenance: [{ at: now, event: 'created', by: 'Alice', device: 'dev-a' }], origin: 'local',
    ...over,
  };
}

describe('access rules', () => {
  it('enforces cultural protocols per route', () => {
    expect(canLeaveDevice('public', 'server')).toBe(true);
    expect(canLeaveDevice('community', 'peer')).toBe(true);
    expect(canLeaveDevice('community', 'server')).toBe(false);
    expect(canLeaveDevice('family', 'peer')).toBe(false);
    expect(canLeaveDevice('family', 'peer', true)).toBe(true);
    expect(canLeaveDevice('restricted', 'peer', true)).toBe(false);
  });
});

describe('heritage packs', () => {
  it('round-trips items with audio and records provenance', async () => {
    const audio = { mime: 'audio/webm', durationSec: 3, blob: new Blob([new Uint8Array([1, 2, 3, 250, 0, 9])], { type: 'audio/webm' }) };
    const { pack, excluded } = await createPack(
      [item('a', { audio }), item('b', { access: 'restricted' }), item('c', { access: 'family' })],
      alice,
    );
    expect(pack.items.map((i) => i.id)).toEqual(['a']);
    expect(excluded.map((i) => i.id)).toEqual(['b', 'c']);

    const parsed = parsePack(JSON.stringify(pack));
    const res = await mergePack(parsed, new Map(), bongani);
    expect(res.added).toHaveLength(1);
    const got = res.added[0];
    expect(got.origin).toBe('peer');
    expect(got.provenance.at(-1)).toMatchObject({ event: 'imported', by: 'Bongani', note: 'Received from Alice' });
    expect(new Uint8Array(await got.audio!.blob.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 250, 0, 9]));
  });

  it('skips duplicates but merges stronger verification', async () => {
    const { pack } = await createPack([item('a', { verification: 'custodian-verified', endorsements: 4 })], alice);
    const existing = new Map([['a', item('a')]]);
    const res = await mergePack(pack, existing, bongani);
    expect(res.added).toHaveLength(0);
    expect(res.updated[0].verification).toBe('custodian-verified');
    expect(res.updated[0].endorsements).toBe(4);

    const again = await mergePack(pack, new Map([['a', res.updated[0]]]), bongani);
    expect(again.duplicates).toBe(1);
  });

  it('rejects tampered content and invalid files', async () => {
    const { pack } = await createPack([item('a')], alice);
    pack.items[0].title = 'Tampered title';
    const res = await mergePack(pack, new Map(), bongani);
    expect(res.rejected[0].reason).toMatch(/altered/);
    expect(() => parsePack('not json')).toThrow(PackError);
    expect(() => parsePack(JSON.stringify({ format: 'other' }))).toThrow(PackError);
    expect(() => parsePack(JSON.stringify({ format: 'dhpack', version: 99, items: [] }))).toThrow(/newer/);
  });
});

describe('sync candidates', () => {
  it('uploads only public, consented, unsynced, non-seed items', () => {
    const { upload, skippedPrivate } = syncCandidates([
      item('pub'),
      item('com', { access: 'community' }),
      item('noconsent', { consent: { speakerConsented: false, recordedBy: 'x', date: '' } }),
      item('done', { syncedAt: '2026-10-01' }),
      item('seed', { origin: 'seed' }),
    ]);
    expect(upload.map((i) => i.id)).toEqual(['pub']);
    expect(skippedPrivate).toBe(2);
  });
});

describe('IndexedDB storage', () => {
  it('persists items and key-values', async () => {
    await db.putItem(item('x'));
    expect((await db.getItem('x'))?.title).toBe('Story x');
    await db.set('profile', { name: 'A' });
    expect(await db.get('profile')).toEqual({ name: 'A' });
    await db.deleteItem('x');
    expect(await db.getItem('x')).toBeUndefined();
  });
});
