# 02 · Product Specification & User Stories

## 1. Vision

Young South Africans **learn their languages through play**, become **Heritage Reporters** who record their elders, and pass culture on **phone-to-phone**, even without data. Communities stay in control of their knowledge.

## 2. Personas

| Persona | Snapshot | Goals | Frustrations |
|---|---|---|---|
| **Thandi, 16**, Grade 10, Soweto | Speaks isiZulu at home, English at school, lives on TikTok and WhatsApp | Wants to speak "deep" isiZulu with gogo, earn XP, learn Sesotho for her friends | Data is expensive. Language classes feel like grammar drills |
| **Gogo Nomsa, 74**, rural Eastern Cape | isiXhosa first-language speaker, songs and stories everywhere | Wants grandchildren to remember, and to be respected | Feels "nobody listens anymore". Worried about where recordings go |
| **Mr Maluleke, 38**, teacher in Limpopo | Teaches Xitsonga Home Language and Life Orientation | Wants engaging content and an oral-history project for Heritage Month | Few digital materials in Xitsonga. Patchy school Wi-Fi |
| **Lerato, 29**, community museum volunteer | Runs a small heritage NGO | Wants to digitise and curate local history cheaply | Archive software is expensive and hard to use |
| **Sipho, 21**, Deaf university student | First language is SASL | Wants SASL learning content made by Deaf people | Sign language is almost absent from apps |

## 3. Core loops

```
        ┌──────────── LEARN ────────────┐
        │ lessons · stories · review    │
        ▼                               │
   earn XP / streaks / badges ──► unlock "Heritage Reporter" challenges
        ▲                               │
        │                               ▼
   community audio improves     RECORD elders (consent first)
   lessons for everyone   ◄──── verify (custodians) ◄── SHARE (P2P / sync)
```

Contribution is worth more XP than consumption. Recording an elder (+50) is worth more than finishing a lesson (+20).

## 4. Feature set

### MVP (built in this repo)

| Area | Feature | Status |
|---|---|---|
| Onboarding | Name, home language, learning language, daily goal | ✅ |
| Learn | 6 starter languages × 3 units (16 phrases each). Culture notes | ✅ |
| Learn | Exercise types: meaning, produce, match, listen (uses community audio) | ✅ |
| Learn | Mistakes re-queued with no punitive "hearts". Leitner spaced repetition with review | ✅ |
| Learn | Phrasebook with strength dots. Record your pronunciation | ✅ |
| Stories | 4 stories with vocab chips and comprehension quizzes | ✅ |
| Archive | Record or attach audio: oral history, recipe, folktale, song, proverb | ✅ |
| Archive | Consent gate, interview prompts, access levels, provenance timeline | ✅ |
| Archive | Search and filters, endorse, custodian verify | ✅ |
| Share | `.dhpack` creation via OS share sheet (Quick Share / Bluetooth / WhatsApp / USB) | ✅ |
| Share | Import with de-duplication, checksum verification, access enforcement | ✅ |
| Sync | Opportunistic sync of Public + consented items. Server moderation queue | ✅ |
| Game | XP, levels (Seed → Keeper of Stories), streaks, daily goal, 10 badges | ✅ |
| Profile | Weekly chart, impact stats, backup, erase-all | ✅ |
| PWA | Installable, offline app shell, persistent storage request | ✅ |

### Phase 2: daily engagement (built in this repo)

See [doc 10](10-innovation-features.md) for the research, the competitor matrix and the bead economy.

| Area | Feature | Status |
|---|---|---|
| Habit | Daily quests (XP + learn + heritage), reward chest, streak freezes (earned with beads), streak repair, milestones | ✅ |
| Play | Igama daily word puzzle (6 languages, share grid, stats) | ✅ |
| Play | Scripted conversations (4 SA scenarios × 6 languages) | ✅ |
| Play | Echo pronunciation coach (on-device MFCC + DTW, pitch contour, click guide) | ✅ |
| Play | Drum Circle rhythm game (12 levels) | ✅ |
| Play | Picture words + Picture Match (community photos, offline) | ✅ |
| Play | Family Game Night pass-and-play (2–6 players) | ✅ |
| Preserve | Interview Mode (5 question sets, chapter markers) | ✅ |
| Community | Ask the community: requests with bead bounties, synced and shared by P2P | ✅ |
| Community | Learning circles with a cooperative weekly goal (server) | ✅ |
| Community | Gift a streak freeze by `.dhpack` | ✅ |
| Family | Family roots tree, family-only by design | ✅ |
| Culture | Heritage calendar with recording prompts and an `.ics` daily reminder | ✅ |
| Identity | Bead avatar editor with colour meanings, shop | ✅ |
| Reflection | My Week / all-time recap, shared as an image | ✅ |


### Phase 3: cultural expansion & living heritage (built in this repo)

See [doc 11](11-cultural-expansion.md) for full research, sources and cultural protocols.

| Area | Feature | Status |
|---|---|---|
| Categorization | 11 cultural categories across the archive, Explore, Indaba and search | ✅ |
| Culture | 11 comprehensive cultural profiles with greetings, values, history, dress, music, food, respect protocols & quizzes | ✅ |
| Food | The Heritage Kitchen: 14 traditional recipes with dynamic serving scaling (½x, 1x, 1½x, 2x) and ingredient check-off | ✅ |
| Food | Step-by-step Cook Mode with interactive built-in step timers | ✅ |
| Media | Video demonstration attachments (WebM/MP4) & Document attachments (PDF) stored on-device and carried in packs | ✅ |
| Games | 14 indigenous & township games (olden days and today) with steps, rules, and "I played this" tracker | ✅ |
| Games | Fully playable digital Morabaraba board game (SVG board, AI with 3 levels, 2-player mode, mill detection & flying) | ✅ |
| Literature | The Heritage Library: 8 public-domain South African works (Sol Plaatje, Olive Schreiner, Honey, Bleek & Lloyd) | ✅ |
| Literature | Distraction-free Reader: font sizing, Serif/Sans, 4 themes (Sepia, Sand, Night, White), bookmarks, and TOC | ✅ |
| Community | Indaba Community Q&A: ask questions, post answers, community upvoting, and asker acceptance rewards | ✅ |
| Creative | The Writers' Studio: compose poetry & memoirs with syllable count, templates and voice recitation | ✅ |

### Next (v1.0)

- **Native Android wrapper** (Capacitor) with Google Nearby Connections for one-tap P2P and background transfer ([architecture §5](03-technical-architecture.md#5-peer-to-peer-sharing))
- **Community language packs**: turn verified pronunciation and phrase contributions into new lessons for Xitsonga, siSwati, Tshivenḓa, isiNdebele and SASL (video)
- **Heritage Reporter challenges**: weekly themes and a Heritage Month (September) campaign, building on Phase 2's interview mode, circles and calendar
- **Teacher mode**: class codes, assignments, CAPS mapping, progress export
- **Music module**: call-and-response singing practice from community song recordings. Drum Circle patterns sampled from recorded drums instead of synthesised ones
- **Echo calibration** on pilot native/learner pairs, with an optional WavLM feature upgrade
- **AI assist** (opt-in, online): draft transcripts via SA-language ASR, translation suggestions, flagging for moderators
- **Custodian council tools**: role assignment, review queue, TK-label style notices
- Localised UI in all 11 spoken languages

### Later

- Community map of stories by place, with privacy-respecting coarse location
- Offline mesh relays at schools and clinics (Raspberry Pi hubs)
- Intergenerational "call-in" radio integration
- Open archive export to national repositories such as SADiLaR and the National Archives, with community consent

## 5. User stories & acceptance criteria

### Learning

**US-01** As a learner, I want short lessons in my chosen language so I can practise in 5 minutes.
- *Given* I open a unit, *then* I see an intro listing every phrase with notes and a culture note.
- A lesson contains recognition, one match round and production exercises.
- A wrong answer shows the correct one and re-queues the item once at the end.
- Finishing awards XP (10 per correct answer + 20, + 15 for a perfect lesson) and updates my streak.

**US-02** As a learner, I want to hear real speakers.
- If a community recording exists for a phrase, 🔊 plays it, and the lesson adds a *listen* exercise.
- If none exists, device TTS is used only if the device has a voice for that language, and it is labelled "TTS".

**US-03** As a learner, I want words I struggle with to come back.
- Each phrase has a Leitner box (0–5). Wrong answers drop it 2 boxes. "Review" shows due phrases, weakest first.

**US-04** As a learner, I want stories that teach culture and words.
- Inline vocabulary is tappable. A 3-question quiz awards XP. Re-reading awards reduced XP.

### Preserving

**US-10** As a Heritage Reporter, I want to record my grandmother's story.
- I must tick the consent statement before saving.
- The recorder supports pause and resume, shows a level meter and timer, and caps at 15 minutes. I can attach a file instead.
- Interview prompts are available for each content type.
- I choose an access level. The default for people's stories is **Community**.

**US-11** As a knowledge holder, I want control over who hears my knowledge.
- Restricted items can never be exported, synced or packed.
- Family items are only shared after an explicit confirmation.
- Community items are shared P2P but never uploaded.
- Only Public items with consent are synced.

**US-12** As a user, I want to see where an item came from.
- Every item shows a provenance timeline (created, imported from X, synced, verified).

### Sharing

**US-20** As a user with no data, I want to send stories to my cousin.
- I select items. Ineligible items are listed as excluded. The OS share sheet opens. Desktop downloads the file instead.
- Sharing awards XP and counts toward the "Bridge Builder" badge.

**US-21** As a receiver, I want to import safely.
- Invalid files show a friendly error. Duplicates are skipped. Tampered items (checksum mismatch) are rejected with a reason. Stronger verification is merged in.

**US-22** As a user who reaches Wi-Fi, I want to back up public items to the community archive.
- Sync uploads eligible items, marks them synced, and downloads newly approved items with audio.

### Custodianship

**US-30** As a custodian, I want to verify contributions.
- Custodian mode shows "Verify". Verification adds a provenance entry and a 🟢 badge, and it propagates through packs.
- Server moderation endpoints require a custodian token. Pending items are never public.

## 6. Gamification design principles

1. **Reward contribution and care**, not just consumption.
2. **No shame mechanics.** No lives or hearts and no punishment for mistakes. Streaks reset quietly.
3. **Collective goals over individual ones.** Badges like *Ubuntu* and *Bridge Builder* reward community actions. Class and village goals come in v1.
4. **Respectful naming.** Levels use nature metaphors (Seed → Baobab → Keeper of Stories). Sacred titles are never used as game rewards.
5. **Never gamify restricted knowledge.** Restricted items earn no extra XP and are never on leaderboards.

## 7. Accessibility & inclusion

- Works on low-end Android (Chrome ≥ 90). The bundle is ~77 KB gzipped JS, and the UI uses system fonts.
- Large tap targets, high contrast, emoji plus text labels.
- Audio-first content for oral cultures and low-literacy users.
- SASL: video recording support, with content made by Deaf creators (v1.0).
- Multilingual UI (v1.0). Content metadata always records the language.
