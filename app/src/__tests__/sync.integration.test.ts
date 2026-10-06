import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
// @ts-expect-error — plain JS module from the server package
import { createServer } from '../../../server/index.mjs';
import { syncNow } from '../lib/sync';
import type { ArchiveItem, Profile } from '../types';

let server: Server;
let base = '';

beforeAll(async () => {
  ({ server } = createServer({ dataDir: mkdtempSync(path.join(tmpdir(), 'dh-sync-')), autoApprove: true }));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const realFetch = globalThis.fetch;
  vi.stubGlobal('fetch', (input: string, init?: RequestInit) => realFetch(input.startsWith('/') ? base + input : input, init));
});
afterAll(() => {
  vi.unstubAllGlobals();
  server.close();
});

const profile = (name: string): Profile => ({ deviceId: `dev-${name}`, name, homeLang: 'zu', learningLang: 'xh', dailyGoal: 50, custodian: false, createdAt: '' });

describe('device → server → device sync', () => {
  it('uploads public consented items and another device downloads them with audio', async () => {
    const now = new Date().toISOString();
    const base: Omit<ArchiveItem, 'id' | 'access'> = {
      kind: 'song', title: 'Harvest song', lang: 'zu', description: '', speaker: 'Mkhulu', region: 'Limpopo', tags: [],
      consent: { speakerConsented: true, recordedBy: 'A', date: now }, verification: 'unverified', endorsements: 0,
      createdAt: now, updatedAt: now, provenance: [], origin: 'local',
      audio: { mime: 'audio/webm', durationSec: 1, blob: new Blob([new Uint8Array([7, 7, 7])], { type: 'audio/webm' }) },
    };
    const deviceA: ArchiveItem[] = [{ ...base, id: 'item-public-1', access: 'public' }, { ...base, id: 'item-family-1', access: 'family' }];
    const savedA: ArchiveItem[] = [];
    const resA = await syncNow(deviceA, profile('A'), undefined, async (i) => void savedA.push(i));
    expect(resA.uploaded).toBe(1);
    expect(resA.skippedPrivate).toBe(1);
    expect(savedA[0].syncedAt).toBeTruthy();

    const savedB: ArchiveItem[] = [];
    const resB = await syncNow([], profile('B'), undefined, async (i) => void savedB.push(i));
    expect(resB.downloaded).toBe(1);
    expect(savedB[0].id).toBe('item-public-1');
    expect(savedB[0].origin).toBe('server');
    expect(new Uint8Array(await savedB[0].audio!.blob.arrayBuffer())).toEqual(new Uint8Array([7, 7, 7]));

    // incremental pull returns nothing new
    const again = await syncNow(savedB, profile('B'), resB.pulledAt, async () => undefined);
    expect(again.downloaded).toBe(0);
  });
});
