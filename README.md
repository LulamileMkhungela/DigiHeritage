# DigiHeritage — Cultural Heritage & Language Preservation Hub 🇿🇦

**Learn South Africa's languages through play. Record your elders' stories, songs and recipes. Share them phone-to-phone, even with no data.**

DigiHeritage is an offline-first, installable web app (PWA) with a small community sync server. It targets the loss of indigenous languages and cultural knowledge among young people by combining:

| 🎮 Learn | 🎙️ Preserve | 📲 Share |
|---|---|---|
| Gamified lessons in 6 starter languages (isiZulu, isiXhosa, Afrikaans, Sepedi, Setswana, Sesotho), with community packs for the rest | Record oral histories, folktales, songs, proverbs and recipes, with a **consent gate** and **interview prompts** | `.dhpack` heritage packs go over Quick Share / Nearby Share, Bluetooth, WhatsApp, SD or USB |
| Stories with vocab chips + quizzes | Community **access levels**: Public · Community · Family · Restricted (sacred) | Duplicate-safe, checksum-verified import with a **provenance** trail |
| XP, levels, streaks, badges, spaced-repetition review | Custodian **verification** and community endorsements | Opportunistic sync to a **moderated** community archive |
| Community recordings become lesson audio | Everything stored on the device (IndexedDB) | Runs on a Raspberry Pi hub at a school, with no internet needed |

## Quick start

```bash
npm run setup     # installs client dependencies (the server has none)
npm run dev       # sync server on :8787 (demo auto-approve) + app on :5173
npm test          # 22 automated tests (unit, UI smoke, device→server→device, server API)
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

## Repository layout

```
app/        React + TypeScript + Vite PWA (offline, IndexedDB, MediaRecorder, Web Share)
  src/content/   languages · phrases & units · stories & proverbs · seed archive
  src/lib/       lessons · progress (XP/streak/Leitner/badges) · pack (P2P) · sync · audio · db
  src/screens/   Home · Learn · Lesson · Phrasebook · Stories · Archive · Contribute · Item · Share · Profile
server/     zero-dependency Node server: sync API, moderation queue, stats, static hosting
docs/       the full plan (above)
scripts/    dev runner
```

## ⚠️ Content disclaimer

Starter phrases, proverbs and stories are **prototype seed content**. They must be verified by first-language speakers and community custodians before public release. Stories are retellings of widely shared motifs or original pieces written for the prototype, and they should be replaced or extended with community-recorded versions and openly licensed material (for example African Storybook, CC-BY).

## Licence

To be decided by the project owner. Suggested: AGPL-3.0 for the server, MIT for the client, and community-set licences per content item. See [docs/07](docs/07-funding-sustainability.md#4-legal-structure).
