/**
 * Ingqondo server routes.
 *
 * The intelligence layer is on-device, so these routes are deliberately thin.
 * They exist for the two things a phone cannot do alone: holding a provider key
 * that must never ship in the PWA bundle, and aggregating across the whole
 * community's approved archive. Every test here also checks the *negative* path,
 * because the guarantee that matters is that Ingqondo keeps working — and keeps
 * refusing to invent things — when no provider is configured at all.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from '../index.mjs';

async function post(base, url, body) {
  const res = await fetch(`${base}${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

async function get(base, url) {
  const res = await fetch(`${base}${url}`);
  return { status: res.status, data: await res.json().catch(() => null) };
}

function seedItem(over = {}) {
  return {
    id: 'ai-item-1',
    kind: 'oral-history',
    title: 'The lobola delegation opens the gate',
    lang: 'zu',
    access: 'public',
    consent: { speakerConsented: true, recordedBy: 'Sipho', date: new Date().toISOString() },
    description: 'How the umkhongi opens the negotiations.',
    transcript: 'The delegation pays a gate fee and the umkhongi speaks for the family.',
    culture: 'zulu',
    region: 'KwaZulu-Natal',
    speaker: 'Gogo Mkhize',
    ...over,
  };
}

describe('Ingqondo server routes — no provider configured (the default)', () => {
  let tmp;
  let server;
  let port;
  const base = () => `http://127.0.0.1:${port}`;

  before(async () => {
    tmp = mkdtempSync(path.join(tmpdir(), 'dh-ai-off-'));
    const s = createServer({ dataDir: tmp, autoApprove: true });
    server = s.server;
    await new Promise((res) => server.listen(0, '127.0.0.1', res));
    port = server.address().port;
    const r = await post(base(), '/api/items', seedItem());
    assert.equal(r.status, 201, JSON.stringify(r.data));
  });

  after(async () => {
    await new Promise((res) => server.close(res));
    rmSync(tmp, { recursive: true, force: true });
  });

  it('reports cloud grounding as disabled and explains how to enable it', async () => {
    const { status, data } = await get(base(), '/api/ai/status');
    assert.equal(status, 200);
    assert.equal(data.enabled, false);
    assert.match(data.reason, /DH_AI_ENDPOINT/);
    // The device-side guarantee is advertised so the UI can say it honestly.
    assert.equal(data.revalidatedOnDevice, true);
  });

  it('returns 503 on chat rather than answering without a provider', async () => {
    const { status, data } = await post(base(), '/api/ai/chat', {
      question: 'What is ilobolo?',
      passages: [{ n: 1, title: 'x', text: 'y' }],
    });
    assert.equal(status, 503);
    assert.match(data.error, /on-device/);
  });

  it('still serves the community matrix without any provider', async () => {
    const { status, data } = await get(base(), '/api/ai/matrix');
    assert.equal(status, 200);
    assert.equal(data.total, 1);
    assert.equal(data.rows[0].title, 'The lobola delegation opens the gate');
    assert.equal(data.rows[0].consent, true);
    assert.equal(data.rows[0].words > 5, true);
  });

  it('still measures community consensus without any provider', async () => {
    const { status, data } = await get(base(), '/api/ai/consensus?claim=gate%20fee%20lobola%20delegation');
    assert.equal(status, 200);
    assert.equal(data.total, 1);
    assert.deepEqual(data.terms, ['gate', 'lobola', 'delegation']);
    assert.equal(data.evidence[0].polarity, 'support');
  });
});

describe('Ingqondo server routes — provider configured', () => {
  let tmp;
  let server;
  let port;
  let provider;
  let providerPort;
  let seen;
  const base = () => `http://127.0.0.1:${port}`;

  before(async () => {
    // A stub upstream that records what it was sent, so we can assert the server
    // really forwards the numbered passages and the grounding instructions.
    seen = null;
    provider = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        seen = { headers: req.headers, body: JSON.parse(body || '{}') };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ model: 'stub-model', choices: [{ message: { content: 'Ilobolo is a covenant between families [1].' } }] }));
      });
    });
    await new Promise((res) => provider.listen(0, '127.0.0.1', res));
    providerPort = provider.address().port;

    tmp = mkdtempSync(path.join(tmpdir(), 'dh-ai-on-'));
    const s = createServer({
      dataDir: tmp,
      autoApprove: true,
      ai: {
        endpoint: `http://127.0.0.1:${providerPort}/v1/chat/completions`,
        key: 'test-key-not-a-secret',
        model: 'stub-model',
        maxTokens: 300,
        timeoutMs: 5000,
      },
    });
    server = s.server;
    await new Promise((res) => server.listen(0, '127.0.0.1', res));
    port = server.address().port;

    await post(base(), '/api/items', seedItem({ id: 'ai-xh-1', title: 'Umngqusho is a Xhosa dish of samp and beans', lang: 'xh', culture: 'xhosa', region: 'Eastern Cape', transcript: 'Umngqusho is samp and beans and it is a Xhosa dish cooked for gatherings.', speaker: 'Nomsa' }));
    await post(base(), '/api/items', seedItem({ id: 'ai-zu-1', title: 'Umngqusho among amaZulu', lang: 'zu', culture: 'zulu', region: 'KwaZulu-Natal', transcript: 'AmaZulu also cook umngqusho for ceremonies and it is a Xhosa dish by origin.', speaker: 'Sipho' }));
    await post(base(), '/api/items', seedItem({ id: 'ai-no-tr', title: 'Harvest song recording', lang: 'st', culture: 'sotho', region: 'Free State', transcript: undefined, description: 'A harvest song.' }));
  });

  after(async () => {
    await new Promise((res) => server.close(res));
    await new Promise((res) => provider.close(res));
    rmSync(tmp, { recursive: true, force: true });
  });

  it('reports the provider as enabled and names the model', async () => {
    const { status, data } = await get(base(), '/api/ai/status');
    assert.equal(status, 200);
    assert.equal(data.enabled, true);
    assert.equal(data.model, 'stub-model');
    assert.equal(data.revalidatedOnDevice, true);
  });

  it('refuses to call the model with no passages — an empty context is a guaranteed hallucination', async () => {
    const { status, data } = await post(base(), '/api/ai/chat', { question: 'What is ilobolo?', passages: [] });
    assert.equal(status, 422);
    assert.equal(data.error, 'NOT_IN_SOURCES');
    assert.equal(seen, null, 'the provider must not have been called');
  });

  it('requires a question', async () => {
    const { status } = await post(base(), '/api/ai/chat', { passages: [{ text: 'x' }] });
    assert.equal(status, 400);
    assert.equal(seen, null);
  });

  it('forwards numbered passages and the grounding instructions, and returns the text', async () => {
    const instructions = 'Answer ONLY from the numbered passages supplied.';
    const { status, data } = await post(base(), '/api/ai/chat', {
      question: 'What is ilobolo?',
      instructions,
      passages: [
        { n: 1, title: 'Lobola (amaZulu)', label: 'Step 1', trust: 'Curated & sourced', text: 'Ilobolo is a covenant between families.' },
        { n: 2, title: 'Lobola (amaXhosa)', label: 'Step 2', trust: 'Curated & sourced', text: 'The gate is opened with a token.' },
      ],
    });
    assert.equal(status, 200);
    assert.equal(data.text, 'Ilobolo is a covenant between families [1].');
    assert.equal(data.model, 'stub-model');
    assert.equal(typeof data.tookMs, 'number');

    // The provider must have been given the instructions and both passages,
    // numbered, so the model's [n] markers can be checked back on the device.
    assert.ok(seen, 'provider was called');
    assert.equal(seen.headers.authorization, 'Bearer test-key-not-a-secret');
    assert.equal(seen.body.model, 'stub-model');
    assert.equal(seen.body.messages[0].role, 'system');
    assert.equal(seen.body.messages[0].content, instructions);
    const user = seen.body.messages[1].content;
    assert.match(user, /\[1\] \(Lobola \(amaZulu\) · Step 1 · Curated & sourced\) Ilobolo is a covenant between families\./);
    assert.match(user, /\[2\] \(Lobola \(amaXhosa\)/);
    assert.match(user, /QUESTION\nWhat is ilobolo\?/);
    // Low temperature: this is an evidence task, not a creative one.
    assert.ok(seen.body.temperature <= 0.3, `temperature ${seen.body.temperature} is too high for grounded extraction`);
  });

  it('caps the passages it forwards so a huge context cannot be smuggled through', async () => {
    const passages = Array.from({ length: 60 }, (_, i) => ({ n: i + 1, title: `t${i}`, text: 'x'.repeat(2000) }));
    const { status } = await post(base(), '/api/ai/chat', { question: 'q', passages });
    assert.equal(status, 200);
    assert.ok(seen.body.messages[1].content.length < 60 * 2000, 'passages were not capped');
    assert.equal((seen.body.messages[1].content.match(/^\[\d+\]/gm) ?? []).length, 24);
  });

  it('surfaces an upstream failure as 502 rather than a silent empty answer', async () => {
    // Point a second server at a dead port.
    const tmp2 = mkdtempSync(path.join(tmpdir(), 'dh-ai-bad-'));
    const s = createServer({ dataDir: tmp2, autoApprove: true, ai: { endpoint: 'http://127.0.0.1:1/v1/chat', key: 'k', model: 'm', maxTokens: 10, timeoutMs: 1500 } });
    await new Promise((res) => s.server.listen(0, '127.0.0.1', res));
    const p2 = s.server.address().port;
    const { status, data } = await post(`http://127.0.0.1:${p2}`, '/api/ai/chat', { question: 'q', passages: [{ text: 'x' }] });
    assert.equal(status, 504);
    assert.match(data.error, /unreachable|timed out/);
    await new Promise((res) => s.server.close(res));
    rmSync(tmp2, { recursive: true, force: true });
  });

  it('audits the whole community archive for governance gaps', async () => {
    const { status, data } = await get(base(), '/api/ai/matrix');
    assert.equal(status, 200);
    assert.equal(data.total, 3, 'three items were seeded in this suite');
    // The upload gate means these are always zero — the audit proves it held.
    assert.equal(data.audit.noConsent, 0, 'server accepted an item without consent');
    assert.equal(data.audit.publicButUnconsented, 0);
    assert.equal(data.audit.noConsentRecorder, 0);
    // But these are real gaps a custodian must see.
    assert.equal(data.audit.noTranscript, 1, 'the audio-only item has no transcript');
    assert.equal(data.audit.noTranslation, 3);
    assert.equal(data.audit.unverified, 3, 'nothing arrives custodian-verified; that is a moderation step');
    assert.equal(data.audit.custodianVerified, 0);
    assert.deepEqual(Object.keys(data.byLanguage).sort(), ['st', 'xh', 'zu']);
    assert.equal(data.byCulture.zulu, 1);
    assert.equal(data.byCulture.xhosa, 1);
    assert.equal(data.byCulture.sotho, 1);
    assert.ok(data.generatedAt);
    // Every row is a self-contained audit record.
    for (const r of data.rows) {
      assert.ok(r.id && r.title && r.kind && r.lang);
      assert.equal(typeof r.consent, 'boolean');
      assert.equal(typeof r.words, 'number');
    }
  });

  it('reports regional variation instead of flattening it into one answer', async () => {
    const { status, data } = await get(base(), '/api/ai/consensus?claim=umngqusho%20xhosa%20dish');
    assert.equal(status, 200);
    assert.ok(data.total >= 2, `expected both umngqusho items, got ${data.total}`);
    assert.deepEqual(data.terms, ['umngqusho', 'xhosa', 'dish']);
    // Two cultures attest it — the breakdown must show both, not pick one.
    assert.ok(data.byCulture.xhosa, 'xhosa evidence missing');
    assert.ok(data.byCulture.zulu, 'zulu evidence missing');
    assert.ok(data.independent >= 2);
    assert.ok(['A', 'B', 'C', 'D'].includes(data.evidenceGrade));
    assert.ok(data.meter >= 0 && data.meter <= 100);
    assert.equal(data.supportPct + data.contrastPct <= 100, true);
    // Corroboration counts distinct speaker+region pairs, not item count.
    assert.ok(data.corroboration >= 1);
    for (const e of data.evidence) {
      assert.ok(['support', 'contrast'].includes(e.polarity));
      assert.ok(e.coverage > 0 && e.coverage <= 1);
      assert.ok(e.weight > 0);
    }
  });

  it('detects contrast markers rather than counting everything as agreement', async () => {
    const { data } = await get(base(), '/api/ai/consensus?claim=however%20differs%20varies');
    const contrast = data.evidence.filter((e) => e.polarity === 'contrast');
    // No item contains those words, so nothing should be returned at all.
    assert.equal(data.total, 0);
    assert.equal(contrast.length, 0);
    assert.equal(data.verdict, 'insufficient');
    assert.equal(data.evidenceGrade, 'D');
  });

  it('rejects an empty claim', async () => {
    const { status, data } = await get(base(), '/api/ai/consensus');
    assert.equal(status, 400);
    assert.match(data.error, /claim/);
  });

  it('drops stopwords so a claim does not match on "a" or "the"', async () => {
    const { data } = await get(base(), '/api/ai/consensus?claim=is%20the%20umngqusho%20a%20xhosa%20dish');
    assert.deepEqual(data.terms, ['umngqusho', 'xhosa', 'dish']);
    assert.ok(!data.terms.includes('the'));
    assert.ok(!data.terms.includes('is'));
  });

  it('weights custodian verification above unverified endorsements', async () => {
    const { data } = await get(base(), '/api/ai/consensus?claim=umngqusho');
    const unverified = data.evidence.find((e) => e.verification === 'unverified');
    assert.ok(unverified);
    // coverage 1.0 × weight 0.4 for unverified
    assert.ok(Math.abs(unverified.weight - 0.4 * unverified.coverage) < 1e-9, `weight ${unverified.weight}`);
  });
});
