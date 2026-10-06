# 03 · Technical Architecture

## 1. Principles

1. **Offline-first.** The phone is the source of truth and the network is optional.
2. **Any channel is a sync channel.** Content travels as self-contained files (`.dhpack`) over Bluetooth, Quick Share, WhatsApp, SD cards or USB.
3. **Culture-aware by design.** Access rules are enforced in code at every exit point (pack, sync, backup).
4. **Cheap to run.** The server has zero dependencies and runs on a R2,000 mini-PC at a school or a small VM.
5. **Open formats.** JSON plus standard audio means the archive outlives the app.

## 2. System overview

```
┌───────────────────────── Phone (PWA → later Capacitor/Android) ─────────────────────────┐
│  React UI ── AppProvider (state) ── lib/                                                │
│                                    ├─ lessons.ts   exercise generator                   │
│                                    ├─ progress.ts  XP · streak · Leitner · badges       │
│                                    ├─ audio.ts     MediaRecorder · playback · TTS       │
│                                    ├─ pack.ts      .dhpack create/parse/merge · rules   │
│                                    ├─ share.ts     Web Share API / download             │
│                                    └─ sync.ts      opportunistic server sync            │
│  IndexedDB: items (with audio Blobs) · kv (profile, progress, lastPull)                 │
│  Service worker (Workbox): precached app shell → opens with no network                  │
└───────────────┬───────────────────────────────────────┬─────────────────────────────────┘
                │ .dhpack file (offline)                │ HTTPS /api (when online)
                ▼                                       ▼
        Other phones                     ┌──────── Community server (Node) ────────┐
   (Quick Share, Bluetooth,              │ POST /api/items   → moderation queue    │
    WhatsApp, SD/USB)                    │ GET  /api/items?since=  approved only   │
                                         │ GET  /api/audio/:id                     │
                                         │ GET/POST /api/moderation (custodian)    │
                                         │ GET  /api/stats                         │
                                         │ data/items.json + data/audio/*          │
                                         └─────────────────────────────────────────┘
```

## 3. Technology choices

| Layer | Choice | Why |
|---|---|---|
| Client | **React 18 + TypeScript + Vite** PWA | One codebase for Android, iOS and desktop. No app-store gatekeeping for pilots. Tiny install. Updates instantly |
| Offline | **vite-plugin-pwa (Workbox)** | Battle-tested precaching. Auto-update |
| Storage | **IndexedDB** (raw, ~70-line wrapper) | Stores audio Blobs natively. `navigator.storage.persist()` guards against eviction |
| Audio | **MediaRecorder** Opus/WebM at 32 kbps (MP4 fallback on iOS) | About 14 MB per hour, which is tiny for P2P |
| P2P (now) | **Web Share API Level 2** (files) → OS share sheet | On Android this exposes Quick Share / Nearby Share (Bluetooth + Wi-Fi Direct) with no extra code |
| P2P (v1) | **Capacitor + Google Nearby Connections** | Discovery, one-tap transfer, resumable, background |
| Server | **Node ≥ 20, zero deps**, JSON + files | Runs anywhere. Swap for Postgres + S3/R2 at scale |
| Tests | Vitest (+ jsdom, fake-indexeddb), `node:test` | 22 automated tests: unit, UI smoke and device→server→device |

**Why a PWA first, not React Native or Flutter?** For a pilot, the PWA means no store review, it installs from a link or QR code, updates instantly and is tiny. The domain logic in `lib/` is framework-agnostic TypeScript, so wrapping it with **Capacitor** for native Bluetooth and Nearby APIs reuses 100% of the code.

## 4. Data model

```ts
ArchiveItem {
  id, kind: 'oral-history'|'recipe'|'folklore'|'song'|'proverb'|'pronunciation',
  title, lang, description, transcript?, translation?, recipe?{ingredients[], steps[]},
  phraseId?            // pronunciation → phrase it voices
  speaker, region, tags[],
  access: 'public'|'community'|'family'|'restricted',
  consent: { speakerConsented, recordedBy, date },
  verification: 'unverified'|'community-endorsed'|'custodian-verified',
  endorsements, audio?{ mime, durationSec, blob },
  provenance: [{ at, event: created|imported|synced|verified|edited, by, device, note? }],
  origin: 'seed'|'local'|'peer'|'server', syncedAt?, checksum?
}
Progress { xp, xpByDay, streak, bestStreak, completedUnits, completedStories,
           phraseStats{ [phraseId]: { box 0..5, seen, correct, lastSeen } }, badges, counters }
Profile  { deviceId, name, homeLang, learningLang, dailyGoal, custodian }
```

Phrase content is keyed by **concept** (`thanks`, `water`…) × **language**. Adding a language means filling one table, and every unit, exercise type and review feature then works automatically.

## 5. Peer-to-peer sharing

### 5.1 The `.dhpack` format (v1)

```json
{
  "format": "dhpack", "version": 1,
  "createdAt": "2026-10-03T10:00:00Z",
  "sender": { "name": "Thandi", "device": "dev-…" },
  "note": "Gogo's songs for the cousins",
  "items": [ { …ArchiveItem fields…, "audio": { "mime": "audio/webm", "durationSec": 92, "base64": "…" },
               "checksum": "sha256:…" } ]
}
```

- **Self-contained:** one file, any transport.
- **Integrity:** SHA-256 over the defining fields plus audio. Tampered or corrupted items are rejected on import.
- **Idempotent merge:** de-duplicated by `id`. For duplicates, community signals (verification level, endorsements) are merged and local content is kept.
- **Chain of custody:** each import appends a provenance hop ("Received from Thandi").
- **Protocol enforcement:** `canLeaveDevice(access, target)` is checked at creation *and* again at import. Restricted items are rejected even if a modified client sends them.

| Access | P2P pack | Server sync | Backup |
|---|---|---|---|
| Public | ✅ | ✅ (with consent) | ✅ |
| Community | ✅ | ❌ | ✅ |
| Family | only with explicit confirmation | ❌ | ✅ |
| Restricted | ❌ | ❌ | ❌ |

### 5.2 Transport roadmap

| Stage | Transport | Notes |
|---|---|---|
| **Now** (PWA) | OS share sheet → Quick Share / Nearby Share, Bluetooth, WhatsApp, Files, USB | Works today on Android Chrome. Desktop falls back to download |
| **v1** (Capacitor) | Google **Nearby Connections** API (BT + BLE + Wi-Fi Direct), automatic discovery | "Swap stories" mode: both phones open the screen and items sync by diff (send only the IDs the other phone lacks) |
| **v1** | **Local hub**: Raspberry Pi / old laptop running `server/` on a Wi-Fi hotspot at school, library or clinic | Same API as the cloud. Hubs sync upstream when they get connectivity, like Kolibri's model |
| **Later** | Store-and-forward via "roving" devices (teachers, taxi routes, mobile libraries) | Packs flow village ↔ town without anyone needing data |

### 5.3 Diff-sync protocol for v1 (designed, not yet built)

1. A and B exchange `{ id, checksum, verification, endorsements }[]` manifests (a few KB).
2. Each side computes what the other lacks, filtered by the access rules.
3. They transfer the missing items as a `.dhpack` stream, smallest first, and resume on reconnect.

## 6. Server sync & moderation

- **Push:** the client uploads only `access = public`, `consent = true`, items not yet synced and not seed content. The server validates again and rejects anything else (defence in depth).
- **Moderation:** new items are stored as `pending`. They are approved or rejected (optionally verified) by a custodian with a bearer token. A keyword pre-filter flags spam. The ML assist planned for v1 is advisory only: humans decide.
- **Pull:** `GET /api/items?since=<lastPull>` returns items **approved** after that time. Audio is fetched lazily, and its URLs are immutable and cacheable.
- **Demo mode:** `DH_AUTO_APPROVE=1` (used by `npm run dev`) skips the queue.
- **Durability:** atomic write-then-rename for `items.json`, with serialised writes.

### Scaling path

| Users | Setup |
|---|---|
| Pilot (≤ 5k) | Single Node process, JSON + disk, nightly rsync backup |
| 50k | Postgres (items, moderation, users) + S3/Cloudflare R2 for audio + CDN |
| 500k+ | Region-based hubs, queue-based moderation (custodian councils per language), analytics warehouse |

## 7. Security & privacy

- No accounts are needed to learn or record. The device ID is random and local.
- Data minimisation: the server stores no phone numbers or emails. `submittedBy` is never exposed publicly.
- Transport: HTTPS everywhere. Packs are integrity-checked with checksums. **v1** adds Ed25519 device signatures so custodian verification can't be forged (verification currently rides on trust plus provenance).
- Static file serving is protected against path traversal. Body size is capped at 60 MB.
- Personal data is erased on device via "Erase everything". The server has a takedown process (see [04](04-data-governance-ethics.md)).
- Threats and mitigations:

| Threat | Mitigation |
|---|---|
| Sacred content leaked | Restricted never leaves the device. Server only accepts Public. Custodian review |
| Forged "verified" status in packs | Provenance shows who verified. v1: signed verifications from known custodian keys |
| Spam or abuse uploads | Moderation queue, flag terms, rate limits (v1), community reporting |
| Malicious pack (huge or garbage) | Size cap, schema validation, checksum, safe JSON parse |
| Device loss | Backup pack. v1: encrypted backup with passphrase |

## 8. AI components (v1, opt-in, online only)

| Use | Approach | Guardrails |
|---|---|---|
| Draft transcripts of recordings | SA-language ASR (for example Lelapa AI Vulavula or open models fine-tuned on community data) | Shown as *draft* and editable. Never runs on Restricted or Family items |
| Translation suggestions | MT for metadata | Labelled machine-translated |
| Moderation assist | Flags likely spam, PII or possible sacred content for human review | Humans decide. Communities can opt out entirely |
| Adaptive learning | Already rules-based (Leitner). Later: difficulty prediction from aggregated, anonymised stats | Runs on device where possible |
| **Heritage intelligence (Phase 5, Ingqondo)** | On-device retrieval over the archive: BM25 + accent-folded/stemmed matching + character n-grams, IDF- and trust-weighted, MMR-reranked. Answers are **extractive and cited**, never generated. See [doc 13](13-heritage-intelligence.md) | Runs on device with **no** model and no network. A refusal is returned when the corpus has no evidence, naming the terms it could not support |
| Optional cloud rephrasing (Phase 5) | The retrieved passages are sent as a numbered context through a server proxy; the provider key never ships in the PWA bundle | Off by default and badged in the UI. The model may rephrase evidence but **may not compose any sentence in an SA language** — those appear only quoted verbatim from a supplied passage. The device re-validates every citation, sentence, figure and diacritic, and discards the cloud text if validation fails. The server refuses to call the model with an empty context |

**Data sovereignty rule:** community recordings are **never** used to train third-party models without explicit, collective, revocable community consent and benefit-sharing (see [04](04-data-governance-ethics.md)).

## 9. Repository map

```
app/                      PWA client
  src/content/            languages, phrases + units, stories + proverbs, seed archive
  src/lib/                domain logic (pure, tested)
  src/screens/            Home, Learn, Lesson, Phrasebook, Stories, StoryReader,
                          Archive, Contribute, ItemDetail, Share, Profile, Onboarding
  src/state/store.tsx     React context + IndexedDB persistence
  src/__tests__/          unit, UI smoke, device→server→device integration
server/                   zero-dependency Node sync + moderation server (+ tests)
docs/                     this documentation
scripts/dev.mjs           runs server + client together
```

## 10. Running it

```bash
npm run setup        # install client deps (server has none)
npm run dev          # server :8787 (auto-approve) + Vite :5173 (proxies /api)
npm test             # 19 client tests + 3 server tests
npm run build && npm start   # production: one Node process serves PWA + API on :8787
```

Moderation (production):

```bash
DH_CUSTODIAN_TOKEN=change-me npm start
curl -H "Authorization: Bearer change-me" localhost:8787/api/moderation
curl -X POST -H "Authorization: Bearer change-me" localhost:8787/api/moderation/<id> \
     -d '{"action":"approve","verify":true,"reviewer":"Mkhulu Dlamini"}'
```
