# DigiHeritage — Cultural Heritage & Language Preservation Hub 🇿🇦

**Learn South Africa's languages through play. Record your elders' stories, songs and recipes. Share them phone-to-phone, even with no data.**

DigiHeritage is an offline-first, installable web app (PWA) with a small community sync server. It targets the loss of indigenous languages and cultural knowledge among young people by combining:

| 🎮 Learn | 🎙️ Preserve | 📲 Share |
|---|---|---|
| Gamified lessons in 6 starter languages (isiZulu, isiXhosa, Afrikaans, Sepedi, Setswana, Sesotho), with community packs for the rest | Record oral histories, folktales, songs, proverbs and recipes, with a **consent gate** and **interview prompts** | `.dhpack` heritage packs go over Quick Share / Nearby Share, Bluetooth, WhatsApp, SD or USB |
| Stories with vocab chips + quizzes | Community **access levels**: Public · Community · Family · Restricted (sacred) | Duplicate-safe, checksum-verified import with a **provenance** trail |
| XP, levels, streaks, badges, spaced-repetition review | Custodian **verification** and community endorsements | Opportunistic sync to a **moderated** community archive |
| Community recordings become lesson audio | Everything stored on the device (IndexedDB) | Runs on a Raspberry Pi hub at a school, with no internet needed |

### ✨ Play every day (Phase 2)

| | |
|---|---|
| 🔤 **Igama**: a daily word puzzle in all 6 languages, with an emoji share grid | 💬 **Conversations**: scripted roleplay (Visiting Gogo…), offline and free |
| 🎧 **Echo coach**: on-device pronunciation scoring (MFCC + DTW) and a click-consonant guide | 🥁 **Drum Circle**: a call-and-response rhythm game |
| 🖼️ **Picture words**: photograph and name objects, then play Picture Match | 👪 **Family Game Night**: pass-and-play quiz for 2–6 players on one phone |
| 🎯 **Daily quests + reward chest**, streak freezes, repair and milestones | 🎁 **Gift a streak freeze** phone-to-phone with no data |
| 🎤 **Interview Mode** with chapter markers · 📣 **Ask the community** with bead bounties | 🌳 **Family roots** tree (family-only) · 👥 **Learning circles** · 📅 **Heritage calendar** · 📊 **My Week recap** · 📿 **Bead avatar** |

### 🌍 Authentic Facebook Web Architecture & Living Heritage Modalities (Phase 4)

DigiHeritage faithfully implements the **Facebook Web desktop & mobile interface** styled with warm South African heritage colors, providing an intuitive, unmistakable social media experience:

| 💍 Ceremonies & Lobola | 📚 Books & Novels | 🍲 Food & Kitchen | 🎮 Play & Indigenous Games |
|---|---|---|---|
| Complete customary protocols: *Incwadi Yocelo*, *Abakhongi* delegations, *Ivula-Mnyango* gate fee, cattle valuation, *Umgcagco* & *Umabo* mat gifting, *Umtshato* & *Ukutyiswa Amasi*, *Lenyalo*, *Bogadi*, *Malobolo* | Classic & contemporary South African literature (*Sol T. Plaatje*, *Olive Schreiner*, folklore anthologies), e-reader with day/sepia/night themes, chapters & bookmarks | 14 authentic culinary recipes (*Umngqusho*, *Ting*, *Bunny Chow*, *Bobotie*, *Seswaa*), dynamic serving scaling, and interactive step-by-step Cook Mode with timers | 14 indigenous games (*Morabaraba*, *Diketo*, *Kgati*, *Three Tins*, *Dibeke*, *Moruba*, *Ncuva*) with playable on-device AI board engine and rulebooks |

- **Facebook Web Frame**: Persistent topbar (56px) with search pill, 5 center navigation tabs, notification bubbles, and bead avatar.
- **Persistent Left Navigation**: Instant desktop shortcuts to Lobola Ceremonies, Literature, Food Recipes, Indigenous Games, Communities, Saved Collections, Profile, and Offline Sync.
- **Facebook Feed & Composer**: Create and publish stories, photos, voice notes, lobola guides, book reviews, recipes, or game challenges directly with cultural praise reactions (*Camagu*, *Halala*, *Siyabonga*, *Shukran*, *Pula*) and nested comments.
- **Curated Collections & Kraal Groups**: Save and group any ceremony guide, book, poem, recipe, or game into personalized collections and community kraals.

Research, competitor matrix and honest limits: [docs/10](docs/10-innovation-features.md).

### 🌍 Living Culture, Food, Games & Literature (Phase 3)

| | |
|---|---|
| 🐄 **Playable Morabaraba**: Africa's ancient 12-cow strategy game vs Computer (AI) or 2-player pass-and-play | 🎯 **14 Heritage Games**: rules, setup, and steps for games from olden days (Diketo, Moruba, Kgati...) and today (Umgusha, Three Tins...) |
| 🍲 **The Heritage Kitchen**: 14 traditional South African recipes with dynamic serving scaling | 👨‍🍳 **Cook Mode**: step-by-step cooking view with interactive built-in step timers |
| 📚 **The Heritage Library**: public-domain South African literature (Sol Plaatje, Olive Schreiner, Honey folktales, Bleek & Lloyd) | 📖 **The Reader**: adjustable font sizes, Serif/Sans, Sepia/Night themes, bookmarks, and TOC |
| 🌍 **11 Cultural Profiles**: history, dress, music, food, landmarks, respect protocols & quizzes | 💬 **Indaba Q&A**: community forum to ask questions, share answers, and upvote helpful advice |
| 📹 **Video & 📄 Document attachments**: attach cooking demos or scanned recipe cards | ✍️ **Writers' Studio**: compose poems and memoirs with syllable counters and voice recitation |

Cultural research, sources, and protocols: [docs/11](docs/11-cultural-expansion.md).


## Quick start

```bash
npm run setup     # installs client dependencies (the server has none)
npm run dev       # sync server on :8787 (demo auto-approve) + app on :5173
npm test          # 75 automated tests (unit, full UI click-through, device→server→device, server API)
```

Production (one process serves the PWA and API):

```bash
npm run build
DH_CUSTODIAN_TOKEN=<secret> npm start        # http://localhost:8787
```

Requirements: Node ≥ 20. Recording audio needs HTTPS or localhost.

## Documentation: the end-to-end plan

| # | Document | What's inside |
|---|---|---|
| 01 | [Market & competitor analysis](docs/01-market-analysis.md) | Duolingo, African Storybook, FirstVoices, Mukurtu, Kolibri, Vulavula, plus the gap and positioning |
| 02 | [Product spec & user stories](docs/02-product-spec.md) | Personas, core loops, MVP vs. v1 features, acceptance criteria, gamification principles |
| 03 | [Technical architecture](docs/03-technical-architecture.md) | Offline-first design, data model, `.dhpack` format, P2P roadmap, sync and moderation, security, AI, scaling |
| 04 | [Data governance, ethics & legal](docs/04-data-governance-ethics.md) | POPIA, IK Act, CARE principles, consent (incl. minors), custodian councils, takedowns, consent script |
| 05 | [Project plan, team, budget & risks](docs/05-project-plan.md) | Phased timeline to Heritage Day 2027, team, Lean vs. Full ZAR budget, milestones, risk register |
| 06 | [Impact measurement](docs/06-impact-measurement.md) | Theory of change, KPIs, evaluation design, privacy-preserving analytics |
| 07 | [Funding & sustainability](docs/07-funding-sustainability.md) | Free-core model, SA and international funders, 5-year sketch, legal structure, partnerships |
| 08 | [Pilot playbook](docs/08-pilot-playbook.md) | Site selection, launch-day agenda, 8-week teacher guide, local hub setup, troubleshooting |
| 09 | [Pitch kit](docs/09-pitch.md) | One-pager, 3-minute pitch script, demo script, FAQ |
| 10 | [Innovation features](docs/10-innovation-features.md) | Competitor research (Duolingo, Wordle/FirstVoices, Woolaroo, Busuu, StoryCorps, Wrapped, DTW research), the feature matrix, bead economy, privacy, and limits |
| 11 | [Cultural expansion](docs/11-cultural-expansion.md) | Deep research into 11 cultures, 14 heritage games (Morabaraba engine), 14 traditional recipes (Cook Mode), public-domain literature, Indaba Q&A, and video/doc support |

## Repository layout

```
app/        React + TypeScript + Vite PWA (offline, IndexedDB, MediaRecorder, Web Share)
  src/content/   languages · phrases & units · stories & proverbs · seed archive
  src/lib/       lessons · progress (XP/streak/Leitner/badges) · pack (P2P) · sync · audio · db
                 engage (quests/freezes/chest) · puzzle · echo (MFCC+DTW) · rhythm · gamenight · image · roots · calendar · wrapped · morabaraba
  src/screens/   Home · Learn · Lesson · Phrasebook · Stories · Archive · Contribute · Item · Share · Profile
                 Play · Puzzle · Conversation · Echo · Drum · Pictures · GameNight · Requests · Roots · Circles · Shop · Calendar · Wrapped
                 Explore · Kitchen · GamesHub · MorabarabaScreen · Library · Reader · Indaba · WriteStudio
server/     zero-dependency Node server: sync API, moderation queue, images, video/doc attachments, community requests, circles, Indaba Q&A, stats, static hosting
docs/       the full plan (above)
scripts/    dev runner
```

## ⚠️ Content disclaimer

Starter phrases, proverbs and stories are **prototype seed content**. They must be verified by first-language speakers and community custodians before public release. Stories are retellings of widely shared motifs or original pieces written for the prototype, and they should be replaced or extended with community-recorded versions and openly licensed material (for example African Storybook, CC-BY).

## Licence

To be decided by the project owner. Suggested: AGPL-3.0 for the server, MIT for the client, and community-set licences per content item. See [docs/07](docs/07-funding-sustainability.md#4-legal-structure).
