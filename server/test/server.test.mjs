import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer, validate } from '../index.mjs';

function start(opts) {
  const { server } = createServer({ dataDir: mkdtempSync(path.join(tmpdir(), 'dh-')), ...opts });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

const item = (over = {}) => ({
  id: 'item-test-1', kind: 'song', title: 'Harvest song', lang: 'zu', description: 'Sung at harvest', access: 'public',
  consent: { speakerConsented: true, recordedBy: 'Thabo', date: '2026-10-01' }, provenance: [],
  audio: { mime: 'audio/webm', durationSec: 2, base64: Buffer.from([1, 2, 3]).toString('base64') }, ...over,
});

test('validation enforces access and consent', () => {
  assert.equal(validate(item()), null);
  assert.match(validate(item({ access: 'community' })), /Public/);
  assert.match(validate(item({ consent: { speakerConsented: false } })), /consent/);
  assert.match(validate(item({ lang: 'xx' })), /language/);
});

test('moderation flow: pending → approved → downloadable', async () => {
  const { server, base } = await start({ custodianToken: 'secret' });
  try {
    let r = await fetch(`${base}/api/items`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(item()) });
    assert.equal(r.status, 201);
    assert.equal((await r.json()).status, 'pending');

    r = await fetch(`${base}/api/items`);
    assert.equal((await r.json()).items.length, 0, 'pending items are not public');

    r = await fetch(`${base}/api/moderation`);
    assert.equal(r.status, 401);
    r = await fetch(`${base}/api/moderation/item-test-1`, { method: 'POST', headers: { authorization: 'Bearer secret' }, body: JSON.stringify({ action: 'approve', verify: true, reviewer: 'Mkhulu' }) });
    assert.equal((await r.json()).status, 'approved');

    r = await fetch(`${base}/api/items`);
    const [got] = (await r.json()).items;
    assert.equal(got.verification, 'custodian-verified');
    assert.equal(got.submittedBy, undefined);
    const audio = await fetch(base + got.audioUrl);
    assert.deepEqual([...new Uint8Array(await audio.arrayBuffer())], [1, 2, 3]);

    r = await fetch(`${base}/api/items?since=${encodeURIComponent(new Date(Date.now() + 1000).toISOString())}`);
    assert.equal((await r.json()).items.length, 0, 'since filter');

    r = await fetch(`${base}/api/stats`);
    assert.equal((await r.json()).byLanguage.zu, 1);
  } finally {
    server.close();
  }
});

test('auto-approve, duplicates and spam flags', async () => {
  const { server, base } = await start({ autoApprove: true });
  try {
    const post = (b) => fetch(`${base}/api/items`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json());
    assert.equal((await post(item())).status, 'approved');
    assert.equal((await post(item())).duplicate, true);
    assert.equal((await post(item({ id: 'item-spam-1', description: 'buy now at https://spam' }))).status, 'pending');
    const bad = await fetch(`${base}/api/items`, { method: 'POST', body: '{nope' });
    assert.equal(bad.status, 400);
  } finally {
    server.close();
  }
});
