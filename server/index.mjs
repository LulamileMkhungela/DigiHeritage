// DigiHeritage community archive & sync server.
//
// Zero dependencies (Node >= 20). Stores metadata in a JSON file and audio as
// files on disk — easy to run on a R2,000 mini-PC at a school or library, or a
// small cloud VM. Swap the Store class for Postgres + object storage at scale.
//
//   PORT=8787              port to listen on
//   DH_DATA_DIR=./data     where items.json and audio/ live
//   DH_AUTO_APPROVE=1      skip the moderation queue (demo / trusted pilots)
//   DH_CUSTODIAN_TOKEN=…   bearer token for moderation endpoints
//   DH_STATIC_DIR=../app/dist  serve the built PWA from the same origin

import http from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const MAX_BODY = 60 * 1024 * 1024;
const KINDS = new Set(['oral-history', 'recipe', 'folklore', 'song', 'proverb', 'pronunciation']);
const LANGS = new Set(['zu', 'xh', 'af', 'nso', 'tn', 'st', 'ts', 'ss', 've', 'nr', 'en', 'sasl']);
// Tiny illustrative blocklist — real moderation = trained custodians + ML assist.
const FLAG_TERMS = ['http://', 'https://', 'buy now', 'casino', 'crypto giveaway'];

const AUDIO_EXT = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/aac': 'aac' };

export class Store {
  constructor(dir) {
    this.dir = dir;
    this.audioDir = path.join(dir, 'audio');
    this.file = path.join(dir, 'items.json');
    mkdirSync(this.audioDir, { recursive: true });
    this.items = existsSync(this.file) ? JSON.parse(readFileSync(this.file, 'utf8')) : [];
    this.writing = Promise.resolve();
  }
  persist() {
    // Serialise writes; write-then-rename so a crash never corrupts the file.
    this.writing = this.writing.then(async () => {
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, JSON.stringify(this.items, null, 1));
      await rename(tmp, this.file);
    });
    return this.writing;
  }
  get(id) {
    return this.items.find((i) => i.id === id);
  }
}

function json(res, status, body, headers = {}) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(data), ...headers });
  res.end(data);
}

function readBody(req, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/** Validate an uploaded item. Returns an error string or null. */
export function validate(body) {
  if (!body || typeof body !== 'object') return 'Body must be a JSON object';
  if (typeof body.id !== 'string' || !/^[\w-]{4,80}$/.test(body.id)) return 'Invalid id';
  if (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 200) return 'Invalid title';
  if (!KINDS.has(body.kind)) return 'Invalid kind';
  if (!LANGS.has(body.lang)) return 'Invalid language';
  if (body.access !== 'public') return 'Only Public items may be uploaded; other access levels stay on devices';
  if (!body.consent || body.consent.speakerConsented !== true) return 'Speaker consent is required';
  if (body.description && String(body.description).length > 20_000) return 'Description too long';
  if (body.transcript && String(body.transcript).length > 100_000) return 'Transcript too long';
  if (body.audio) {
    if (typeof body.audio.base64 !== 'string' || typeof body.audio.mime !== 'string') return 'Invalid audio';
    if (!body.audio.mime.startsWith('audio/')) return 'Audio must be an audio/* type';
  }
  return null;
}

export function flagReasons(body) {
  const text = [body.title, body.description, body.transcript, body.translation].filter(Boolean).join(' ').toLowerCase();
  return FLAG_TERMS.filter((t) => text.includes(t));
}

function publicView(item) {
  const { audioFile, submittedBy, moderation, ...rest } = item;
  return { ...rest, audioUrl: audioFile ? `/api/audio/${encodeURIComponent(item.id)}` : undefined };
}

export function createServer({ dataDir = path.join(__dirname, 'data'), autoApprove = false, custodianToken = '', staticDir } = {}) {
  const store = new Store(dataDir);
  const isCustodian = (req) => custodianToken && req.headers.authorization === `Bearer ${custodianToken}`;

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    const p = url.pathname;
    try {
      // ---------------------------------------------------------- API
      if (p === '/api/health') return json(res, 200, { ok: true, items: store.items.length, autoApprove });

      if (p === '/api/items' && req.method === 'GET') {
        const since = url.searchParams.get('since');
        const items = store.items
          .filter((i) => i.status === 'approved')
          .filter((i) => !since || (i.approvedAt ?? '') > since)
          .map(publicView);
        return json(res, 200, { items, serverTime: new Date().toISOString() });
      }

      if (p === '/api/items' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req));
        const err = validate(body);
        if (err) return json(res, 400, { error: err });
        const existing = store.get(body.id);
        if (existing) return json(res, 200, { id: existing.id, status: existing.status, duplicate: true });

        const now = new Date().toISOString();
        let audioFile;
        let audioMime;
        if (body.audio) {
          const buf = Buffer.from(body.audio.base64, 'base64');
          const baseMime = body.audio.mime.split(';')[0];
          audioFile = `${body.id}.${AUDIO_EXT[baseMime] ?? 'bin'}`;
          audioMime = body.audio.mime;
          await writeFile(path.join(store.audioDir, audioFile), buf);
        }
        const flags = flagReasons(body);
        const status = autoApprove && flags.length === 0 ? 'approved' : 'pending';
        const { audio, ...meta } = body;
        const item = {
          ...meta,
          audioFile,
          audioMime,
          audioDurationSec: audio?.durationSec ?? 0,
          status,
          receivedAt: now,
          approvedAt: status === 'approved' ? now : undefined,
          moderation: { flags },
          provenance: [...(Array.isArray(meta.provenance) ? meta.provenance : []), { at: now, event: 'synced', by: 'Community server', device: 'server', note: `Received (${status})` }],
          contentHash: audio ? 'sha256:' + createHash('sha256').update(audio.base64).digest('hex') : undefined,
        };
        store.items.push(item);
        await store.persist();
        return json(res, 201, { id: item.id, status });
      }

      const audioMatch = p.match(/^\/api\/audio\/([\w-]+)$/);
      if (audioMatch && req.method === 'GET') {
        const item = store.get(audioMatch[1]);
        if (!item?.audioFile || (item.status !== 'approved' && !isCustodian(req))) return json(res, 404, { error: 'Not found' });
        const file = path.join(store.audioDir, item.audioFile);
        res.writeHead(200, { 'Content-Type': item.audioMime ?? 'application/octet-stream', 'Content-Length': statSync(file).size, 'Cache-Control': 'public, max-age=31536000, immutable' });
        return createReadStream(file).pipe(res);
      }

      if (p === '/api/moderation' && req.method === 'GET') {
        if (!isCustodian(req)) return json(res, 401, { error: 'Custodian token required' });
        return json(res, 200, { items: store.items.filter((i) => i.status === 'pending').map((i) => ({ ...publicView(i), moderation: i.moderation, submittedBy: i.submittedBy })) });
      }

      const modMatch = p.match(/^\/api\/moderation\/([\w-]+)$/);
      if (modMatch && req.method === 'POST') {
        if (!isCustodian(req)) return json(res, 401, { error: 'Custodian token required' });
        const item = store.get(modMatch[1]);
        if (!item) return json(res, 404, { error: 'Not found' });
        const { action, note, reviewer = 'Custodian', verify } = JSON.parse((await readBody(req, 100_000)) || '{}');
        if (!['approve', 'reject'].includes(action)) return json(res, 400, { error: 'action must be approve|reject' });
        const now = new Date().toISOString();
        item.status = action === 'approve' ? 'approved' : 'rejected';
        if (action === 'approve') item.approvedAt = now;
        if (verify && action === 'approve') item.verification = 'custodian-verified';
        item.moderation = { ...item.moderation, reviewer, note, reviewedAt: now };
        item.provenance.push({ at: now, event: verify ? 'verified' : 'edited', by: reviewer, device: 'server', note: `Moderation: ${action}${note ? ` — ${note}` : ''}` });
        await store.persist();
        return json(res, 200, { id: item.id, status: item.status });
      }

      if (p === '/api/stats') {
        const approved = store.items.filter((i) => i.status === 'approved');
        const by = (k) => approved.reduce((acc, i) => ((acc[i[k]] = (acc[i[k]] ?? 0) + 1), acc), {});
        const minutes = Math.round(approved.reduce((s, i) => s + (i.audioDurationSec ?? 0), 0) / 60);
        return json(res, 200, { total: approved.length, pending: store.items.filter((i) => i.status === 'pending').length, minutes, byLanguage: by('lang'), byKind: by('kind') });
      }

      if (p.startsWith('/api/')) return json(res, 404, { error: 'Not found' });

      // ---------------------------------------------------------- static PWA
      if (staticDir && existsSync(staticDir)) {
        const safe = path.normalize(decodeURIComponent(p)).replace(/^(\.\.[/\\])+/, '');
        let file = path.join(staticDir, safe);
        if (!file.startsWith(staticDir + path.sep) || !existsSync(file) || statSync(file).isDirectory()) file = path.join(staticDir, 'index.html');
        const ext = path.extname(file);
        const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.png': 'image/png' };
        const noCache = ext === '.html' || file.endsWith('sw.js');
        res.writeHead(200, { 'Content-Type': types[ext] ?? 'application/octet-stream', 'Cache-Control': noCache ? 'no-cache' : 'public, max-age=31536000, immutable' });
        return createReadStream(file).pipe(res);
      }
      json(res, 404, { error: 'Not found' });
    } catch (e) {
      const status = e.status ?? (e instanceof SyntaxError ? 400 : 500);
      if (status === 500) console.error(e);
      if (!res.headersSent) json(res, status, { error: status === 400 ? 'Invalid JSON' : e.message });
    }
  });
  return { server, store };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8787);
  const staticDir = process.env.DH_STATIC_DIR ? path.resolve(process.env.DH_STATIC_DIR) : undefined;
  const { server } = createServer({
    dataDir: process.env.DH_DATA_DIR ? path.resolve(process.env.DH_DATA_DIR) : undefined,
    autoApprove: process.env.DH_AUTO_APPROVE === '1',
    custodianToken: process.env.DH_CUSTODIAN_TOKEN ?? '',
    staticDir,
  });
  server.listen(port, '0.0.0.0', () => {
    console.log(`DigiHeritage server on http://0.0.0.0:${port}${staticDir ? ` (serving ${staticDir})` : ''}`);
    if (process.env.DH_AUTO_APPROVE === '1') console.log('⚠ Auto-approve is ON (demo mode)');
  });
}
