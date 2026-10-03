import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer, validate, validateRequest } from '../index.mjs';

function start(opts = {}) {
  const dataDir = opts.dataDir ?? mkdtempSync(path.join(tmpdir(), 'dh-'));
  const { server } = createServer({ dataDir, ...opts });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, dataDir, base: `http://127.0.0.1:${server.address().port}` })));
}
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');
const picture = (over = {}) => ({
  id: 'item-pic-1', kind: 'picture', title: 'imbiza', translation: 'clay pot', lang: 'zu', description: '', access: 'public',
  consent: { speakerConsented: true, recordedBy: 'Thabo', date: '2026-10-01' }, provenance: [],
  image: { mime: 'image/jpeg', base64: jpeg }, chapters: [{ t: 0, label: 'Q1' }], ...over,
});

test('picture items: validated, stored and served with nosniff', async () => {
  assert.equal(validate(picture()), null);
  assert.match(validate(picture({ image: { mime: 'image/svg+xml', base64: 'x' } })), /JPEG, PNG or WebP/);
  const { server, base } = await start({ autoApprove: true });
  try {
    let r = await post(`${base}/api/items`, picture());
    assert.equal(r.status, 201);
    r = await fetch(`${base}/api/items`);
    const [it] = (await r.json()).items;
    assert.equal(it.imageUrl, '/api/image/item-pic-1');
    assert.equal(it.imageFile, undefined);
    assert.deepEqual(it.chapters, [{ t: 0, label: 'Q1' }]);
    r = await fetch(`${base}${it.imageUrl}`);
    assert.equal(r.headers.get('content-type'), 'image/jpeg');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(Buffer.from(await r.arrayBuffer()), Buffer.from(jpeg, 'base64'));
  } finally {
    server.close();
  }
});

test('community requests: post, dedupe, list since, flagging, persistence', async () => {
  const req = { id: 'req-abc1', lang: 'xh', kind: 'word', prompt: 'How do you say rainbow?', requestedBy: 'Lulu', device: 'dev-1', bounty: 500, createdAt: '2026-10-01T00:00:00Z' };
  assert.equal(validateRequest(req), null);
  assert.match(validateRequest({ ...req, prompt: '' }), /Prompt/);
  assert.match(validateRequest({ ...req, kind: 'spell' }), /kind/);
  const first = await start();
  try {
    let r = await post(`${first.base}/api/requests`, req);
    assert.equal(r.status, 201);
    r = await post(`${first.base}/api/requests`, req);
    assert.equal((await r.json()).duplicate, true);
    r = await post(`${first.base}/api/requests`, { ...req, id: 'req-spam1', prompt: 'crypto giveaway here' });
    assert.equal((await r.json()).status, 'flagged');
    r = await fetch(`${first.base}/api/requests`);
    const { requests, serverTime } = await r.json();
    assert.equal(requests.length, 1, 'flagged requests are hidden');
    assert.equal(requests[0].bounty, 100, 'bounty is capped');
    assert.equal(requests[0].device, undefined, 'device id is not exposed');
    r = await fetch(`${first.base}/api/requests?since=${encodeURIComponent(serverTime)}`);
    assert.equal((await r.json()).requests.length, 0);
  } finally {
    first.server.close();
  }
  // data survives a restart
  const second = await start({ dataDir: first.dataDir });
  try {
    const r = await fetch(`${second.base}/api/requests`);
    assert.equal((await r.json()).requests.length, 1);
  } finally {
    second.server.close();
  }
});

test('circles: create, join via progress, ranked weekly leaderboard, validation', async () => {
  const { server, base } = await start();
  try {
    let r = await post(`${base}/api/circles`, { name: 'Grade 7B', device: 'dev-a', member: 'Thandi' });
    assert.equal(r.status, 201);
    const { code } = await r.json();
    assert.match(code, /^[A-Z2-9]{6}$/);
    const week = '2026-09-28';
    r = await post(`${base}/api/circles/${code}/progress`, { device: 'dev-a', name: 'Thandi', week, xp: 120, items: 2 });
    assert.equal(r.status, 200);
    r = await post(`${base}/api/circles/${code}/progress`, { device: 'dev-b', name: 'Sipho', week, xp: 300, items: 1 });
    const view = await r.json();
    assert.deepEqual(view.members.map((m) => [m.name, m.xp, m.you]), [['Sipho', 300, true], ['Thandi', 120, false]]);
    assert.equal(view.totalXp, 420);
    assert.equal(view.totalItems, 3);
    r = await fetch(`${base}/api/circles/${code}?week=${week}&device=dev-a`);
    assert.equal((await r.json()).members.find((m) => m.you).name, 'Thandi');
    r = await fetch(`${base}/api/circles/${code}?week=2026-10-05`);
    assert.equal((await r.json()).totalXp, 0, 'new week starts at zero');
    r = await post(`${base}/api/circles/${code}/progress`, { device: 'dev-b', name: 'Sipho', week, xp: -5 });
    assert.equal(r.status, 400);
    r = await post(`${base}/api/circles/${code}/progress`, { device: 'dev-b', name: 'Sipho', week: 'bad', xp: 1 });
    assert.equal(r.status, 400);
    r = await fetch(`${base}/api/circles/ZZZZZZ`);
    assert.equal(r.status, 404);
    r = await post(`${base}/api/circles`, { name: '', device: 'x' });
    assert.equal(r.status, 400);
  } finally {
    server.close();
  }
});
