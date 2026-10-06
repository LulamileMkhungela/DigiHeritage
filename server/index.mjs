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
const KINDS = new Set(['oral-history', 'recipe', 'folklore', 'story', 'song', 'proverb', 'pronunciation', 'picture', 'game', 'poem', 'writing']);
const REQUEST_KINDS = new Set(['word', 'phrase', 'story', 'song']);
const IMAGE_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_IMAGE_B64 = 3 * 1024 * 1024;
const VIDEO_EXT = { 'video/webm': 'webm', 'video/mp4': 'mp4', 'video/ogg': 'ogg' };
const MAX_VIDEO_B64 = 35 * 1024 * 1024;
const DOC_EXT = { 'application/pdf': 'pdf', 'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'text/plain': 'txt' };
const MAX_DOC_B64 = 15 * 1024 * 1024;
const LANGS = new Set(['zu', 'xh', 'af', 'nso', 'tn', 'st', 'ts', 'ss', 've', 'nr', 'en', 'sasl']);
// Tiny illustrative blocklist — real moderation = trained custodians + ML assist.
const FLAG_TERMS = ['http://', 'https://', 'buy now', 'casino', 'crypto giveaway'];

const AUDIO_EXT = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/aac': 'aac' };

export class Store {
  constructor(dir) {
    this.dir = dir;
    this.audioDir = path.join(dir, 'audio');
    this.imageDir = path.join(dir, 'images');
    this.videoDir = path.join(dir, 'videos');
    this.docDir = path.join(dir, 'docs');
    this.file = path.join(dir, 'items.json');
    this.requestsFile = path.join(dir, 'requests.json');
    this.circlesFile = path.join(dir, 'circles.json');
    this.questionsFile = path.join(dir, 'questions.json');
    this.socialPostsFile = path.join(dir, 'social_posts.json');
    this.socialCollectionsFile = path.join(dir, 'social_collections.json');
    this.socialGroupsFile = path.join(dir, 'social_groups.json');
    mkdirSync(this.audioDir, { recursive: true });
    mkdirSync(this.imageDir, { recursive: true });
    mkdirSync(this.videoDir, { recursive: true });
    mkdirSync(this.docDir, { recursive: true });
    const load = (f, fallback) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : fallback);
    this.items = load(this.file, []);
    this.requests = load(this.requestsFile, []);
    this.circles = load(this.circlesFile, {});
    this.questions = load(this.questionsFile, []);
    this.posts = load(this.socialPostsFile, []);
    this.collections = load(this.socialCollectionsFile, []);
    this.groups = load(this.socialGroupsFile, []);
    this.writing = Promise.resolve();
  }
  write(file, data) {
    // Serialise writes; write-then-rename so a crash never corrupts the file.
    this.writing = this.writing.then(async () => {
      const tmp = `${file}.tmp`;
      await writeFile(tmp, JSON.stringify(data, null, 1));
      await rename(tmp, file);
    });
    return this.writing;
  }
  persist() {
    return this.write(this.file, this.items);
  }
  persistRequests() {
    return this.write(this.requestsFile, this.requests);
  }
  persistCircles() {
    return this.write(this.circlesFile, this.circles);
  }
  persistQuestions() {
    return this.write(this.questionsFile, this.questions);
  }
  persistSocialPosts() {
    return this.write(this.socialPostsFile, this.posts);
  }
  persistSocialCollections() {
    return this.write(this.socialCollectionsFile, this.collections);
  }
  persistSocialGroups() {
    return this.write(this.socialGroupsFile, this.groups);
  }
  get(id) {
    return this.items.find((i) => i.id === id);
  }
}

// ------------------------------------------------------------------ Ingqondo

/**
 * Optional language-model provider. Deliberately env-only: a key must never
 * ship inside the PWA bundle, and if none is set the whole intelligence layer
 * keeps running on-device. That is not a degraded mode — it is the default and
 * the one the docs recommend, because a hosted model cannot be trusted with
 * low-resource-language grammar that a learner would not spot.
 */
function readAiEnv() {
  return {
    endpoint: process.env.DH_AI_ENDPOINT ?? '',
    key: process.env.DH_AI_KEY ?? '',
    model: process.env.DH_AI_MODEL ?? 'gpt-4o-mini',
    maxTokens: Number(process.env.DH_AI_MAX_TOKENS ?? 700),
    timeoutMs: Number(process.env.DH_AI_TIMEOUT_MS ?? 25000),
  };
}

/**
 * Function words dropped before matching a community claim. Includes the
 * starter languages, because "ke a leboga" must not match on "a".
 */
const STOPWORDS = new Set(
  `a an the and or but if then than that this these those of to in on at for with without from by as is are was were be been being do does did done have has had having i you he she it we they me him her us them my your his its our their not no nor so such can could will would shall should may might must am
   na ne ke a e o le ya ya wa sa ka mo go ba ke e sa se gore le fa mme gape fela
   na u ye ba si nga ku lo ku wa ya u ni
   en van die is het ek jy hy sy ons julle hulle nie maar of
   uku kanye futhi kodwa noma uma njengoba
   y na le le le
   is are was were`.split(/\s+/).filter(Boolean),
);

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
  if (body.image) {
    if (typeof body.image.base64 !== 'string' || !IMAGE_EXT[body.image.mime]) return 'Image must be JPEG, PNG or WebP';
    if (body.image.base64.length > MAX_IMAGE_B64) return 'Image too large (max ~2 MB)';
  }
  if (body.video) {
    if (typeof body.video.base64 !== 'string' || !VIDEO_EXT[body.video.mime]) return 'Video must be WebM, MP4 or Ogg';
    if (body.video.base64.length > MAX_VIDEO_B64) return 'Video too large (max ~25 MB)';
  }
  if (body.doc) {
    if (typeof body.doc.base64 !== 'string' || !DOC_EXT[body.doc.mime]) return 'Document must be PDF, Word or Text';
    if (body.doc.base64.length > MAX_DOC_B64) return 'Document too large (max ~10 MB)';
  }
  if (body.chapters !== undefined && (!Array.isArray(body.chapters) || body.chapters.length > 100)) return 'Invalid chapters';
  return null;
}

export function validateRequest(body) {
  if (!body || typeof body !== 'object') return 'Body must be a JSON object';
  if (typeof body.id !== 'string' || !/^[\w-]{4,80}$/.test(body.id)) return 'Invalid id';
  if (!LANGS.has(body.lang)) return 'Invalid language';
  if (!REQUEST_KINDS.has(body.kind)) return 'Invalid kind';
  if (typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 280) return 'Prompt must be 1–280 characters';
  if (body.context && String(body.context).length > 500) return 'Context too long';
  if (typeof body.requestedBy !== 'string' || body.requestedBy.length > 60) return 'Invalid name';
  return null;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function circleCode(existing) {
  for (;;) {
    let c = '';
    for (let i = 0; i < 6; i++) c += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    if (!existing[c]) return c;
  }
}

function circleView(circle, code, week, device) {
  const members = Object.entries(circle.members)
    .map(([dev, m]) => ({ name: m.name, xp: m.weeks?.[week] ?? 0, items: m.items ?? 0, you: dev === device }))
    .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
  return { code, name: circle.name, week, members, totalXp: members.reduce((s, m) => s + m.xp, 0), totalItems: members.reduce((s, m) => s + m.items, 0) };
}

export function flagReasons(body) {
  const text = [body.title, body.description, body.transcript, body.translation].filter(Boolean).join(' ').toLowerCase();
  return FLAG_TERMS.filter((t) => text.includes(t));
}

function publicView(item) {
  const { audioFile, imageFile, videoFile, docFile, submittedBy, moderation, ...rest } = item;
  return {
    ...rest,
    audioUrl: audioFile ? `/api/audio/${encodeURIComponent(item.id)}` : undefined,
    imageUrl: imageFile ? `/api/image/${encodeURIComponent(item.id)}` : undefined,
    videoUrl: videoFile ? `/api/video/${encodeURIComponent(item.id)}` : undefined,
    docUrl: docFile ? `/api/doc/${encodeURIComponent(item.id)}` : undefined,
  };
}

export function createServer({ dataDir = path.join(__dirname, 'data'), autoApprove = false, custodianToken = '', staticDir, ai = readAiEnv() } = {}) {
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
        let imageFile;
        let imageMime;
        if (body.image) {
          imageMime = body.image.mime;
          imageFile = `${body.id}.${IMAGE_EXT[imageMime]}`;
          await writeFile(path.join(store.imageDir, imageFile), Buffer.from(body.image.base64, 'base64'));
        }
        let videoFile;
        let videoMime;
        if (body.video) {
          videoMime = body.video.mime;
          videoFile = `${body.id}.${VIDEO_EXT[videoMime]}`;
          await writeFile(path.join(store.videoDir, videoFile), Buffer.from(body.video.base64, 'base64'));
        }
        let docFile;
        let docMime;
        let docName;
        if (body.doc) {
          docMime = body.doc.mime;
          docName = body.doc.name || 'document.pdf';
          docFile = `${body.id}.${DOC_EXT[docMime]}`;
          await writeFile(path.join(store.docDir, docFile), Buffer.from(body.doc.base64, 'base64'));
        }
        const flags = flagReasons(body);
        const status = autoApprove && flags.length === 0 ? 'approved' : 'pending';
        const { audio, image: _image, video: _video, doc: _doc, ...meta } = body;
        const item = {
          ...meta,
          audioFile,
          audioMime,
          imageFile,
          imageMime,
          videoFile,
          videoMime,
          docFile,
          docMime,
          docName,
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

      const imageMatch = p.match(/^\/api\/image\/([\w-]+)$/);
      if (imageMatch && req.method === 'GET') {
        const item = store.get(imageMatch[1]);
        if (!item?.imageFile || (item.status !== 'approved' && !isCustodian(req))) return json(res, 404, { error: 'Not found' });
        const file = path.join(store.imageDir, item.imageFile);
        res.writeHead(200, { 'Content-Type': item.imageMime, 'Content-Length': statSync(file).size, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
        return createReadStream(file).pipe(res);
      }

      const videoMatch = p.match(/^\/api\/video\/([\w-]+)$/);
      if (videoMatch && req.method === 'GET') {
        const item = store.get(videoMatch[1]);
        if (!item?.videoFile || (item.status !== 'approved' && !isCustodian(req))) return json(res, 404, { error: 'Not found' });
        const file = path.join(store.videoDir, item.videoFile);
        res.writeHead(200, { 'Content-Type': item.videoMime, 'Content-Length': statSync(file).size, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
        return createReadStream(file).pipe(res);
      }

      const docMatch = p.match(/^\/api\/doc\/([\w-]+)$/);
      if (docMatch && req.method === 'GET') {
        const item = store.get(docMatch[1]);
        if (!item?.docFile || (item.status !== 'approved' && !isCustodian(req))) return json(res, 404, { error: 'Not found' });
        const file = path.join(store.docDir, item.docFile);
        const disposition = `inline; filename="${encodeURIComponent(item.docName || 'document.pdf')}"`;
        res.writeHead(200, { 'Content-Type': item.docMime, 'Content-Length': statSync(file).size, 'Content-Disposition': disposition, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
        return createReadStream(file).pipe(res);
      }


      // ---------------------------------------------------------- Indaba Q&A
      if (p === '/api/questions' && req.method === 'GET') {
        const since = url.searchParams.get('since');
        const list = store.questions
          .filter((q) => !since || q.createdAt > since)
          .map(({ device: _d, ...q }) => q);
        return json(res, 200, { questions: list, serverTime: new Date().toISOString() });
      }

      if (p === '/api/questions' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req, 100_000));
        if (!body || typeof body !== 'object') return json(res, 400, { error: 'Invalid question object' });
        if (typeof body.id !== 'string' || !body.title || body.title.length > 280) return json(res, 400, { error: 'Invalid question title' });
        const existing = store.questions.find((q) => q.id === body.id);
        if (existing) return json(res, 200, { id: existing.id, duplicate: true });
        const now = new Date().toISOString();
        const q = {
          id: body.id,
          title: String(body.title).trim(),
          body: body.body ? String(body.body).trim().slice(0, 4000) : undefined,
          topic: body.topic || 'language',
          culture: body.culture,
          lang: body.lang,
          askedBy: String(body.askedBy || 'Anonymous').slice(0, 60),
          device: String(body.device || 'unknown').slice(0, 80),
          createdAt: body.createdAt || now,
          answers: Array.isArray(body.answers) ? body.answers : [],
          acceptedId: body.acceptedId,
          origin: 'server',
          syncedAt: now,
        };
        store.questions.unshift(q);
        await store.persistQuestions();
        return json(res, 201, { id: q.id });
      }

      const qAnsMatch = p.match(/^\/api\/questions\/([\w-]+)\/answers$/);
      if (qAnsMatch && req.method === 'POST') {
        const qId = qAnsMatch[1];
        const q = store.questions.find((x) => x.id === qId);
        if (!q) return json(res, 404, { error: 'Question not found' });
        const body = JSON.parse(await readBody(req, 100_000));
        if (!body || !body.body || String(body.body).trim().length < 3) return json(res, 400, { error: 'Answer body required' });
        const now = new Date().toISOString();
        const ans = {
          id: body.id || `ans-${Date.now().toString(36)}`,
          questionId: qId,
          body: String(body.body).trim().slice(0, 4000),
          by: String(body.by || 'Anonymous').slice(0, 60),
          device: String(body.device || 'unknown').slice(0, 80),
          createdAt: body.createdAt || now,
          votes: Array.isArray(body.votes) ? body.votes : [],
          origin: 'server',
          syncedAt: now,
        };
        q.answers = q.answers || [];
        const existingAns = q.answers.find((a) => a.id === ans.id);
        if (!existingAns) q.answers.push(ans);
        await store.persistQuestions();
        return json(res, 201, { id: ans.id });
      }

      const qVoteMatch = p.match(/^\/api\/questions\/([\w-]+)\/answers\/([\w-]+)\/vote$/);
      if (qVoteMatch && req.method === 'POST') {
        const [, qId, ansId] = qVoteMatch;
        const q = store.questions.find((x) => x.id === qId);
        if (!q) return json(res, 404, { error: 'Question not found' });
        const ans = (q.answers || []).find((a) => a.id === ansId);
        if (!ans) return json(res, 404, { error: 'Answer not found' });
        const { device } = JSON.parse(await readBody(req, 5000));
        if (!device) return json(res, 400, { error: 'device required' });
        ans.votes = ans.votes || [];
        if (ans.votes.includes(device)) {
          ans.votes = ans.votes.filter((d) => d !== device);
        } else {
          ans.votes.push(device);
        }
        await store.persistQuestions();
        return json(res, 200, { votes: ans.votes.length });
      }

      // ---------------------------------------------------------- Social Media & Grouping API
      if (p === '/api/social/posts' && req.method === 'GET') {
        return json(res, 200, { posts: store.posts, serverTime: new Date().toISOString() });
      }

      if (p === '/api/social/posts' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req, 100_000));
        if (!body || typeof body !== 'object' || !body.id || !body.text) {
          return json(res, 400, { error: 'Invalid post object' });
        }
        const existing = store.posts.find((x) => x.id === body.id);
        if (existing) return json(res, 200, { id: existing.id, duplicate: true });
        store.posts.unshift(body);
        await store.persistSocialPosts();
        return json(res, 201, { id: body.id });
      }

      const reactMatch = p.match(/^\/api\/social\/posts\/([\w-]+)\/react$/);
      if (reactMatch && req.method === 'POST') {
        const [, postId] = reactMatch;
        const post = store.posts.find((x) => x.id === postId);
        if (!post) return json(res, 404, { error: 'Post not found' });
        const { reaction } = JSON.parse(await readBody(req, 10_000));
        if (!['respect', 'beads', 'love', 'fire'].includes(reaction)) {
          return json(res, 400, { error: 'Invalid reaction' });
        }
        post.reactions = post.reactions || { respect: 0, beads: 0, love: 0, fire: 0 };
        post.reactions[reaction] = (post.reactions[reaction] || 0) + 1;
        await store.persistSocialPosts();
        return json(res, 200, { reactions: post.reactions });
      }

      const commentMatch = p.match(/^\/api\/social\/posts\/([\w-]+)\/comments$/);
      if (commentMatch && req.method === 'POST') {
        const [, postId] = commentMatch;
        const post = store.posts.find((x) => x.id === postId);
        if (!post) return json(res, 404, { error: 'Post not found' });
        const body = JSON.parse(await readBody(req, 20_000));
        if (!body || !body.text) return json(res, 400, { error: 'Comment text required' });
        const comment = {
          id: body.id || `c-${Date.now()}`,
          postId,
          author: body.author || { name: 'Anonymous', handle: '@user' },
          text: body.text.trim(),
          createdAt: body.createdAt || new Date().toISOString(),
          likes: 0,
        };
        post.comments = post.comments || [];
        post.comments.push(comment);
        await store.persistSocialPosts();
        return json(res, 201, { id: comment.id });
      }

      if (p === '/api/social/collections' && req.method === 'GET') {
        return json(res, 200, { collections: store.collections, serverTime: new Date().toISOString() });
      }

      if (p === '/api/social/collections' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req, 100_000));
        if (!body || typeof body !== 'object' || !body.id || !body.title) {
          return json(res, 400, { error: 'Invalid collection object' });
        }
        const existingIdx = store.collections.findIndex((x) => x.id === body.id);
        if (existingIdx >= 0) {
          store.collections[existingIdx] = body;
        } else {
          store.collections.unshift(body);
        }
        await store.persistSocialCollections();
        return json(res, 201, { id: body.id });
      }

      if (p === '/api/social/groups' && req.method === 'GET') {
        return json(res, 200, { groups: store.groups, serverTime: new Date().toISOString() });
      }

      if (p === '/api/social/groups' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req, 100_000));
        if (!body || typeof body !== 'object' || !body.id || !body.name) {
          return json(res, 400, { error: 'Invalid group object' });
        }
        const existingIdx = store.groups.findIndex((x) => x.id === body.id);
        if (existingIdx >= 0) {
          store.groups[existingIdx] = body;
        } else {
          store.groups.push(body);
        }
        await store.persistSocialGroups();
        return json(res, 201, { id: body.id });
      }

      const grpItemMatch = p.match(/^\/api\/social\/groups\/([\w-]+)\/items$/);
      if (grpItemMatch && req.method === 'POST') {
        const [, groupId] = grpItemMatch;
        const group = store.groups.find((x) => x.id === groupId);
        if (!group) return json(res, 404, { error: 'Group not found' });
        const { itemId } = JSON.parse(await readBody(req, 5000));
        if (!itemId) return json(res, 400, { error: 'itemId required' });
        group.itemIds = group.itemIds || [];
        if (!group.itemIds.includes(itemId)) group.itemIds.push(itemId);
        await store.persistSocialGroups();
        return json(res, 200, { itemIds: group.itemIds });
      }

      // ---------------------------------------------------------- community requests
      if (p === '/api/requests' && req.method === 'GET') {
        const since = url.searchParams.get('since');
        const requests = store.requests
          .filter((r) => r.status === 'open')
          .filter((r) => !since || r.receivedAt > since)
          .map(({ status: _s, flags: _f, device: _d, ...r }) => r);
        return json(res, 200, { requests, serverTime: new Date().toISOString() });
      }

      if (p === '/api/requests' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req, 50_000));
        const err = validateRequest(body);
        if (err) return json(res, 400, { error: err });
        const existing = store.requests.find((r) => r.id === body.id);
        if (existing) return json(res, 200, { id: existing.id, status: existing.status, duplicate: true });
        const flags = flagReasons({ title: body.prompt, description: body.context });
        const now = new Date().toISOString();
        const reqItem = {
          id: body.id,
          lang: body.lang,
          kind: body.kind,
          prompt: body.prompt.trim(),
          context: body.context ? String(body.context).trim() : undefined,
          requestedBy: body.requestedBy || 'Someone',
          device: typeof body.device === 'string' ? body.device.slice(0, 80) : 'unknown',
          bounty: Math.max(0, Math.min(100, Number(body.bounty) || 0)),
          createdAt: typeof body.createdAt === 'string' ? body.createdAt : now,
          receivedAt: now,
          status: flags.length ? 'flagged' : 'open',
          flags,
        };
        store.requests.push(reqItem);
        await store.persistRequests();
        return json(res, 201, { id: reqItem.id, status: reqItem.status });
      }

      // ---------------------------------------------------------- circles (leaderboards)
      if (p === '/api/circles' && req.method === 'POST') {
        const { name, device, member } = JSON.parse((await readBody(req, 10_000)) || '{}');
        if (typeof name !== 'string' || !name.trim() || name.length > 60) return json(res, 400, { error: 'Circle name must be 1–60 characters' });
        if (typeof device !== 'string' || !device || device.length > 80) return json(res, 400, { error: 'Invalid device' });
        const code = circleCode(store.circles);
        store.circles[code] = { name: name.trim(), createdAt: new Date().toISOString(), members: { [device]: { name: String(member || 'Founder').slice(0, 40), weeks: {}, items: 0 } } };
        await store.persistCircles();
        return json(res, 201, { code, name: store.circles[code].name });
      }

      const circleMatch = p.match(/^\/api\/circles\/([A-Z0-9]{6})(\/progress)?$/);
      if (circleMatch) {
        const code = circleMatch[1];
        const circle = store.circles[code];
        if (!circle) return json(res, 404, { error: 'No circle with that code' });
        if (!circleMatch[2] && req.method === 'GET') {
          const week = url.searchParams.get('week') ?? '';
          return json(res, 200, circleView(circle, code, week, url.searchParams.get('device') ?? ''));
        }
        if (circleMatch[2] && req.method === 'POST') {
          const { device, name, week, xp, items } = JSON.parse((await readBody(req, 10_000)) || '{}');
          if (typeof device !== 'string' || !device || device.length > 80) return json(res, 400, { error: 'Invalid device' });
          if (typeof name !== 'string' || !name.trim() || name.length > 40) return json(res, 400, { error: 'Invalid name' });
          if (typeof week !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(week)) return json(res, 400, { error: 'Invalid week' });
          const xpN = Number(xp);
          if (!Number.isFinite(xpN) || xpN < 0 || xpN > 50_000) return json(res, 400, { error: 'Invalid xp' });
          if (!circle.members[device] && Object.keys(circle.members).length >= 200) return json(res, 409, { error: 'Circle is full (200 members)' });
          const m = circle.members[device] ?? { name: name.trim(), weeks: {}, items: 0 };
          m.name = name.trim();
          m.weeks = { ...m.weeks, [week]: Math.round(xpN) };
          // keep only the 8 most recent weeks
          m.weeks = Object.fromEntries(Object.entries(m.weeks).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 8));
          m.items = Math.max(0, Math.min(100_000, Math.round(Number(items) || 0)));
          m.updatedAt = new Date().toISOString();
          circle.members[device] = m;
          await store.persistCircles();
          return json(res, 200, circleView(circle, code, week, device));
        }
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

      // ------------------------------------------------------- Ingqondo (AI)
      //
      // The intelligence layer is on-device. These routes exist for exactly two
      // things a phone cannot do alone:
      //   1. proxy an *optional* language model, so a key never ships in the PWA;
      //   2. aggregate across the whole community's approved archive.
      // If no provider is configured the status route reports disabled and the
      // app keeps running fully offline. Nothing here is required for any
      // Ingqondo feature to work.

      if (p === '/api/ai/status') {
        return json(res, 200, {
          enabled: Boolean(ai.endpoint && ai.key),
          model: ai.model,
          reason: ai.endpoint && ai.key ? undefined : 'No provider configured. Set DH_AI_ENDPOINT and DH_AI_KEY to enable cloud grounding; Ingqondo works fully on-device without them.',
          // The client re-validates every cloud answer against the passages it
          // supplied, so this is informational rather than a trust assertion.
          revalidatedOnDevice: true,
        });
      }

      if (p === '/api/ai/chat' && req.method === 'POST') {
        if (!ai.endpoint || !ai.key) {
          return json(res, 503, { error: 'No AI provider configured on this server. Ingqondo is answering on-device.' });
        }
        const body = JSON.parse(await readBody(req, 400_000));
        const question = String(body.question ?? '').slice(0, 500);
        const passages = Array.isArray(body.passages) ? body.passages.slice(0, 24) : [];
        if (!question) return json(res, 400, { error: 'question is required' });
        // Never let the model answer without evidence. An empty context is a
        // guaranteed hallucination, so we refuse at the server too.
        if (!passages.length) {
          return json(res, 422, { error: 'NOT_IN_SOURCES', detail: 'No passages were supplied, so there is nothing to ground an answer in.' });
        }
        const context = passages
          .map((x, i) => `[${i + 1}] (${x.title} · ${x.label ?? ''} · ${x.trust ?? ''}) ${String(x.text ?? '').slice(0, 900)}`)
          .join('\n\n');
        const messages = [
          { role: 'system', content: String(body.instructions ?? '').slice(0, 4000) },
          { role: 'user', content: `PASSAGES\n${context}\n\nQUESTION\n${question}\n\nAnswer only from the passages above, citing them as [n].` },
        ];
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), ai.timeoutMs);
        const t0 = Date.now();
        try {
          const upstream = await fetch(ai.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ai.key}` },
            body: JSON.stringify({ model: ai.model, messages, temperature: 0.2, max_tokens: ai.maxTokens }),
            signal: controller.signal,
          });
          if (!upstream.ok) {
            const detail = (await upstream.text()).slice(0, 300);
            return json(res, 502, { error: `Provider returned ${upstream.status}`, detail });
          }
          const data = await upstream.json();
          const text = data?.choices?.[0]?.message?.content ?? data?.text ?? '';
          return json(res, 200, { text: String(text), model: data?.model ?? ai.model, tookMs: Date.now() - t0 });
        } catch (e) {
          return json(res, 504, { error: e.name === 'AbortError' ? 'Provider timed out' : `Provider unreachable: ${e.message}` });
        } finally {
          clearTimeout(timer);
        }
      }

      /**
       * Community-wide screening. The on-device Workbench screens *your*
       * notebook; this screens everything the community has published, so a
       * custodian can see the state of the shared archive — including items
       * that reached the server before a rule existed.
       */
      if (p === '/api/ai/matrix' && req.method === 'GET') {
        const approved = store.items.filter((i) => i.status === 'approved');
        const rows = approved.map((i) => ({
          id: i.id,
          title: i.title,
          kind: i.kind,
          lang: i.lang,
          culture: i.culture ?? '',
          region: i.region ?? '',
          access: i.access,
          verification: i.verification ?? 'unverified',
          endorsements: i.endorsements ?? 0,
          consent: Boolean(i.consent?.speakerConsented),
          consentBy: i.consent?.recordedBy ?? '',
          consentDate: i.consent?.date ?? '',
          hasTranscript: Boolean(i.transcript),
          hasTranslation: Boolean(i.translation),
          words: String(i.transcript ?? i.description ?? '').split(/\s+/).filter(Boolean).length,
        }));
        const count = (fn) => rows.filter(fn).length;
        return json(res, 200, {
          generatedAt: new Date().toISOString(),
          total: rows.length,
          audit: {
            noConsent: count((r) => !r.consent),
            noConsentRecorder: count((r) => r.consent && !r.consentBy),
            noTranscript: count((r) => !r.hasTranscript),
            noTranslation: count((r) => !r.hasTranslation),
            unverified: count((r) => r.verification === 'unverified'),
            custodianVerified: count((r) => r.verification === 'custodian-verified'),
            publicButUnconsented: count((r) => r.access === 'public' && !r.consent),
          },
          byLanguage: rows.reduce((a, r) => ((a[r.lang] = (a[r.lang] ?? 0) + 1), a), {}),
          byCulture: rows.reduce((a, r) => (r.culture ? ((a[r.culture] = (a[r.culture] ?? 0) + 1), a) : a), {}),
          rows: rows.slice(0, 500),
        });
      }

      /**
       * Community consensus: how many independent devices attest the same claim,
       * and where they disagree. This is the one measurement a single phone
       * cannot make, because it needs the whole approved corpus.
       */
      if (p === '/api/ai/consensus' && req.method === 'GET') {
        const claim = String(url.searchParams.get('claim') ?? '').trim();
        if (!claim) return json(res, 400, { error: 'claim query parameter is required' });
        const terms = claim.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 3 && !STOPWORDS.has(t));
        const approved = store.items.filter((i) => i.status === 'approved');
        const weight = (i) => ({ 'custodian-verified': 1, 'community-endorsed': 0.72, unverified: 0.4 })[i.verification ?? 'unverified'] ?? 0.4;
        const evidence = approved
          .map((i) => {
            const hay = `${i.title} ${i.description ?? ''} ${i.transcript ?? ''} ${i.translation ?? ''}`.toLowerCase();
            const matched = terms.filter((t) => hay.includes(t));
            if (!matched.length) return null;
            const contrast = /\b(but|however|although|whereas|differs?|varies?|not the same|unlike)\b/.test(hay);
            return {
              id: i.id,
              title: i.title,
              culture: i.culture ?? '',
              region: i.region ?? '',
              lang: i.lang,
              verification: i.verification ?? 'unverified',
              speaker: i.speaker ?? '',
              polarity: contrast ? 'contrast' : 'support',
              coverage: matched.length / Math.max(1, terms.length),
              weight: weight(i) * (matched.length / Math.max(1, terms.length)),
            };
          })
          .filter(Boolean)
          .sort((a, b) => b.weight - a.weight);
        const wSupport = evidence.filter((e) => e.polarity === 'support').reduce((n, e) => n + e.weight, 0);
        const wContrast = evidence.filter((e) => e.polarity === 'contrast').reduce((n, e) => n + e.weight, 0);
        const total = wSupport + wContrast;
        const meter = total ? Math.round((wSupport / total) * 100) : 0;
        const independent = new Set(evidence.map((e) => e.id)).size;
        const byCulture = evidence.reduce((a, e) => {
          const k = e.culture || e.region || 'General';
          (a[k] ??= { support: 0, contrast: 0, n: 0 });
          a[k][e.polarity] += 1;
          a[k].n += 1;
          return a;
        }, {});
        const verdict = !evidence.length ? 'insufficient' : meter >= 85 && independent >= 3 ? 'strong-agreement' : meter >= 65 ? 'agreement' : meter >= 35 ? 'mixed' : 'disagreement';
        const grade = evidence.some((e) => e.verification === 'custodian-verified') && verdict === 'strong-agreement' ? 'A'
          : evidence.some((e) => e.verification !== 'unverified') && independent >= 2 ? 'B'
          : independent >= 2 ? 'C' : 'D';
        return json(res, 200, {
          claim,
          terms,
          verdict,
          meter,
          supportPct: meter,
          contrastPct: total ? 100 - meter : 0,
          evidenceGrade: grade,
          independent,
          total: evidence.length,
          corroboration: new Set(evidence.filter((e) => e.speaker).map((e) => `${e.speaker}|${e.region}`)).size,
          byCulture,
          evidence: evidence.slice(0, 60),
        });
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
  const host = process.env.DH_HOST ?? '0.0.0.0';
  const staticDir = process.env.DH_STATIC_DIR ? path.resolve(process.env.DH_STATIC_DIR) : undefined;
  const { server } = createServer({
    dataDir: process.env.DH_DATA_DIR ? path.resolve(process.env.DH_DATA_DIR) : undefined,
    autoApprove: process.env.DH_AUTO_APPROVE === '1',
    custodianToken: process.env.DH_CUSTODIAN_TOKEN ?? '',
    staticDir,
  });
  server.listen(port, host, () => {
    console.log(`DigiHeritage server on http://${host}:${port}${staticDir ? ` (serving ${staticDir})` : ''}`);
    if (process.env.DH_AUTO_APPROVE === '1') console.log('⚠ Auto-approve is ON (demo mode)');
    const aiCfg = readAiEnv();
    console.log(
      aiCfg.endpoint && aiCfg.key
        ? `🧠 Ingqondo cloud grounding: ${aiCfg.model} via ${aiCfg.endpoint} (answers are re-validated on the device)`
        : '🧠 Ingqondo cloud grounding: off — running fully on-device (set DH_AI_ENDPOINT + DH_AI_KEY to enable)',
    );
  });
}
