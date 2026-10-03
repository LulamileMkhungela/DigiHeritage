import { describe, expect, it } from 'vitest';
import { acceptableGifts, createPack, mergePack, mergeRequests, mergeRoots, parsePack, packFileName } from '../lib/pack';
import type { ArchiveItem, CommunityRequest, Gift, Person } from '../types';

const alice = { name: 'Alice', deviceId: 'dev-a' };
const bongani = { name: 'Bongani', deviceId: 'dev-b' };
const now = '2026-10-01T10:00:00.000Z';

function item(id: string, over: Partial<ArchiveItem> = {}): ArchiveItem {
  return {
    id, kind: 'picture', title: 'imbiza', translation: 'clay pot', lang: 'zu', description: '', speaker: '', region: '', tags: [],
    access: 'public', consent: { speakerConsented: true, recordedBy: 'Alice', date: now }, verification: 'unverified', endorsements: 0,
    createdAt: now, updatedAt: now, provenance: [{ at: now, event: 'created', by: 'Alice', device: 'dev-a' }], origin: 'local', ...over,
  };
}

const req = (id: string, over: Partial<CommunityRequest> = {}): CommunityRequest => ({ id, lang: 'xh', kind: 'word', prompt: 'How do you say rainbow?', requestedBy: 'Alice', device: 'dev-a', createdAt: now, bounty: 5, origin: 'local', ...over });

describe('pack extras', () => {
  it('round-trips photos, chapters and request links, and rejects tampered photos', async () => {
    const image = { mime: 'image/jpeg', blob: new Blob([new Uint8Array([255, 216, 255, 1, 2, 3])], { type: 'image/jpeg' }) };
    const chapters = [{ t: 0, label: 'Where were you born?' }, { t: 42.5, label: 'What games did you play?' }];
    const { pack } = await createPack([item('p1', { image, chapters, requestId: 'req-1' })], alice);
    const parsed = parsePack(JSON.stringify(pack));
    expect(parsed.items[0].image?.mime).toBe('image/jpeg');
    const res = await mergePack(parsed, new Map(), bongani);
    expect(res.added).toHaveLength(1);
    const got = res.added[0];
    expect(new Uint8Array(await got.image!.blob.arrayBuffer())).toEqual(new Uint8Array([255, 216, 255, 1, 2, 3]));
    expect(got.chapters).toEqual(chapters);
    expect(got.requestId).toBe('req-1');

    const tampered = JSON.parse(JSON.stringify(pack));
    tampered.items[0].image.base64 = btoa('evil');
    const res2 = await mergePack(parsePack(JSON.stringify(tampered)), new Map(), bongani);
    expect(res2.rejected).toHaveLength(1);
  });

  it('drops images with unsafe mime types', async () => {
    const { pack } = await createPack([item('p2', { image: { mime: 'image/jpeg', blob: new Blob([new Uint8Array([1])]) } })], alice);
    const evil = JSON.parse(JSON.stringify(pack));
    evil.items[0].image.mime = 'image/svg+xml';
    delete evil.items[0].checksum;
    const res = await mergePack(parsePack(JSON.stringify(evil)), new Map(), bongani);
    expect(res.added[0].image).toBeUndefined();
  });

  it('carries requests and gifts; family tree only with family sharing', async () => {
    const gift: Gift = { id: 'g1', kind: 'freeze', from: 'Alice', device: 'dev-a', createdAt: now };
    const roots: Person[] = [{ id: 'p', name: 'Gogo', parents: [], itemIds: [] }];
    const a = await createPack([], alice, { requests: [req('r1')], gifts: [gift], roots });
    expect(a.pack.requests?.[0].origin).toBe('peer');
    expect(a.pack.gifts).toHaveLength(1);
    expect(a.pack.roots).toBeUndefined();
    expect(packFileName(a.pack)).toContain('-gift');
    const b = await createPack([], alice, { allowFamily: true, roots });
    expect(b.pack.roots).toHaveLength(1);
    expect(() => parsePack(JSON.stringify({ ...a.pack, gifts: 'x' }))).toThrow();
  });

  it('merges requests by id and sanitises lengths', () => {
    const r = mergeRequests([req('r1')], [req('r1'), req('r2', { prompt: 'x'.repeat(400) }), { bogus: true } as never]);
    expect(r.added).toBe(1);
    expect(r.list.find((x) => x.id === 'r2')!.prompt).toHaveLength(280);
  });

  it('accepts each gift once, never from yourself, only if addressed to you or anyone', () => {
    const gifts: Gift[] = [
      { id: 'g1', kind: 'freeze', from: 'Alice', device: 'dev-a', createdAt: now },
      { id: 'g2', kind: 'freeze', from: 'Bongani', device: 'dev-b', createdAt: now },
      { id: 'g3', kind: 'freeze', from: 'Alice', device: 'dev-a', to: 'someone else', createdAt: now },
      { id: 'g4', kind: 'freeze', from: 'Alice', device: 'dev-a', to: ' bongani ', createdAt: now },
    ];
    expect(acceptableGifts(gifts, bongani, []).map((g) => g.id)).toEqual(['g1', 'g4']);
    expect(acceptableGifts(gifts, bongani, ['g1']).map((g) => g.id)).toEqual(['g4']);
  });

  it('merges family trees without losing local details', () => {
    const local: Person[] = [{ id: 'a', name: 'Gogo', isibongo: 'Mkhize', parents: [], itemIds: ['i1'] }];
    const incoming: Person[] = [{ id: 'a', name: 'Gogo', born: '1948', parents: [], itemIds: ['i2'] }, { id: 'b', name: 'Mama', parents: ['a'], itemIds: [] }];
    const r = mergeRoots(local, incoming);
    expect(r.added).toBe(1);
    const gogo = r.list.find((p) => p.id === 'a')!;
    expect(gogo).toMatchObject({ isibongo: 'Mkhize', born: '1948', itemIds: ['i1', 'i2'] });
  });
});
