import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from '../index.mjs';

describe('Phase 3 server features: video, doc & Indaba Q&A', () => {
  let tmp;
  let server;
  let port;
  const base = () => `http://127.0.0.1:${port}`;

  before(async () => {
    tmp = mkdtempSync(path.join(tmpdir(), 'dh-phase3-test-'));
    const s = createServer({ dataDir: tmp, autoApprove: true });
    server = s.server;
    await new Promise((res) => server.listen(0, '127.0.0.1', res));
    port = server.address().port;
  });

  after(async () => {
    await new Promise((res) => server.close(res));
    rmSync(tmp, { recursive: true, force: true });
  });

  it('validates, stores and serves video and doc attachments', async () => {
    const videoB64 = Buffer.from('fake-webm-video-bytes').toString('base64');
    const docB64 = Buffer.from('fake-pdf-document-bytes').toString('base64');

    const item = {
      id: 'test-cooking-demo',
      kind: 'recipe',
      title: 'How to steam ujeqe (video demo)',
      lang: 'zu',
      access: 'public',
      consent: { speakerConsented: true, recordedBy: 'Sipho', date: new Date().toISOString() },
      video: { mime: 'video/webm', durationSec: 12, base64: videoB64 },
      doc: { mime: 'application/pdf', name: 'ujeqe-guide.pdf', base64: docB64 },
    };

    const res = await fetch(`${base()}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.status, 'approved');

    // Retrieve via /api/items
    const listRes = await fetch(`${base()}/api/items`);
    const list = await listRes.json();
    const uploaded = list.items.find((i) => i.id === 'test-cooking-demo');
    assert.ok(uploaded);
    assert.equal(uploaded.videoUrl, '/api/video/test-cooking-demo');
    assert.equal(uploaded.docUrl, '/api/doc/test-cooking-demo');

    // Fetch video stream
    const vidRes = await fetch(`${base()}${uploaded.videoUrl}`);
    assert.equal(vidRes.status, 200);
    assert.equal(vidRes.headers.get('content-type'), 'video/webm');
    const vidBytes = await vidRes.arrayBuffer();
    assert.equal(Buffer.from(vidBytes).toString('utf8'), 'fake-webm-video-bytes');

    // Fetch doc stream
    const docRes = await fetch(`${base()}${uploaded.docUrl}`);
    assert.equal(docRes.status, 200);
    assert.equal(docRes.headers.get('content-type'), 'application/pdf');
    assert.ok(docRes.headers.get('content-disposition').includes('ujeqe-guide.pdf'));
    const docBytes = await docRes.arrayBuffer();
    assert.equal(Buffer.from(docBytes).toString('utf8'), 'fake-pdf-document-bytes');
  });

  it('handles Indaba Q&A: post question, list, answer, and vote', async () => {
    // 1. Post a question
    const q = {
      id: 'q-server-1',
      title: 'What is the significance of the Domba python dance in Venda culture?',
      body: 'I saw a documentary and would like to learn more about the python dance.',
      topic: 'ceremonies',
      culture: 'venda',
      lang: 've',
      askedBy: 'Lerato',
      device: 'dev-lerato',
    };

    const postRes = await fetch(`${base()}/api/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(q),
    });
    assert.equal(postRes.status, 201);

    // 2. List questions
    const getRes = await fetch(`${base()}/api/questions`);
    const data = await getRes.json();
    assert.ok(Array.isArray(data.questions));
    const found = data.questions.find((x) => x.id === 'q-server-1');
    assert.ok(found);
    assert.equal(found.title, q.title);

    // 3. Post an answer
    const ans = {
      id: 'ans-server-1',
      body: 'The Domba is the pre-marital initiation where young women dance in a line resembling a python, asking for rain and fertility at sacred sites such as Lake Fundudzi.',
      by: 'Vhamusanda',
      device: 'dev-venda',
    };
    const ansRes = await fetch(`${base()}/api/questions/q-server-1/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ans),
    });
    assert.equal(ansRes.status, 201);

    // 4. Vote on the answer
    const voteRes = await fetch(`${base()}/api/questions/q-server-1/answers/ans-server-1/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device: 'voter-1' }),
    });
    assert.equal(voteRes.status, 200);
    const voteData = await voteRes.json();
    assert.equal(voteData.votes, 1);

    // Toggle vote off
    const voteOffRes = await fetch(`${base()}/api/questions/q-server-1/answers/ans-server-1/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device: 'voter-1' }),
    });
    const voteOffData = await voteOffRes.json();
    assert.equal(voteOffData.votes, 0);
  });
});
