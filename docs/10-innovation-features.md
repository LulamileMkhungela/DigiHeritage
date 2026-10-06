# 10 · Innovation Features: Daily Engagement Without the Dark Patterns

This document covers the Phase 2 feature set. It explains what we built, which competitor ideas we adopted, where we went beyond them, and what is still provisional. Every feature listed is implemented in this repository and exercised by an automated test. See [§6 Verification](#6-verification).

> **Design rule.** Every daily hook must also **preserve or transmit heritage**. Duolingo's loops keep you learning. Ours keep you learning *and* send you to an elder, a recipe or a family tree. Contribution earns more than consumption.

---

## 1. What we researched

| Product | Engagement mechanic we studied | Source |
|---|---|---|
| Duolingo | Streaks plus Streak Freeze. Daily Quests. Treasure chests. Third-party analyses report that Streak Freeze cut at-risk churn by 21% and Daily Quests raised DAU by 25% | [Orizon analysis](https://www.orizon.co/blog/duolingos-gamification-secrets) |
| Duolingo | Friends Quests (weekly shared goals). Friend Streaks: Duolingo says you're 22% more likely to finish your daily lesson when you share a streak | [Duolingo blog](https://blog.duolingo.com/tips-for-maintaining-streak/), [Duoplanet](https://duoplanet.com/duolingo-friend-streaks/) |
| Duolingo Max | Roleplay and Video Call conversations with GPT-4. Paid tier, major languages only | [Duolingo blog](https://blog.duolingo.com/duolingo-max/), [PocketGamer.biz](https://www.pocketgamer.biz/duolingo-to-introduce-ai-powered-adventures-months-after-job-cuts/) |
| Wordle → FirstVoices Wordle | One shared puzzle a day. Spoiler-free emoji share grid. Indigenous versions with special-character keyboards (Gitksan, B.C. First Nations) | [FPCC](https://fpcc.ca/stories/firstvoices-wordle/), [Vancouver Sun](https://vancouversun.com/news/local-news/another-way-to-reawaken-the-language-word-game-wordle-adapted-for-indigenous-languages) |
| Google Woolaroo | Snap a photo to get the word in an endangered language. Communities add, edit and delete words and audio themselves | [ZDNet](https://www.zdnet.com/article/google-introduces-woolaroo-ai-translation-app-to-preserve-endangered-languages/), [Engadget](https://www.engadget.com/google-woolaroo-ai-app-endangered-languages-200033136.html) |
| Spark Kupu (NZ) | Photo to te reo Māori via Cloud Vision plus the Te Aka dictionary | [Idealog](https://idealog.co.nz/tech/2018/09/kupu-spark-te-aka-and-google-powered-photo-app-can-teach-te-reo-maori) |
| Busuu | Native speakers correct learners' written and spoken answers | [Busuu methodology](https://www.busuu.com/en/it-works/busuu-methodology) |
| Memrise | Native-speaker video clips ("Learn with Locals") instead of robotic voices | [Memrise](https://www.memrise.com/about), [Memrise help](https://memrise.zendesk.com/hc/en-us/articles/4410491464593-The-New-Memrise-Experience) |
| StoryCorps app | Prepared question lists. Pass the phone back and forth. Archive at the Library of Congress | [StoryCorps](https://storycorps.org/participate/storycorps-app/), [PCMag](https://www.pcmag.com/news/storycorps-app-seeks-to-archive-the-wisdom-of-human-history) |
| Spotify Wrapped | Personal recap built for sharing. 2025 edition: 250M engaged users in 65 hours, 575M shares | [Variety](https://variety.com/2025/music/news/spotify-wrapped-breaks-own-record-250-million-engagements-1236603493/) |
| Pronunciation research | DTW comparison against a native template needs **no speech recogniser**, so it works for low-resource languages. A 2026 DTW study (co-author Herman Kamper, Stellenbosch) exceeds human agreement on sentence-level phonetic scoring | [Lee & Glass, SLaTE 2013](https://people.csail.mit.edu/jrg/2013/lee-slate13.pdf), [arXiv:2607.13721](https://arxiv.org/abs/2607.13721) |
| Zulu beadwork | Colour carries meaning, and the meaning varies with context and region. The *ucu* love letter | [Ithemba](https://shopithemba.com/blogs/news/the-zulu-love-letter), [BeingAfrican](https://beingafrican.org/culture-panel/arts-and-craft-in-zulu-culture/) |

SA competitors from [doc 01](01-market-analysis.md) (Learn Zulu Fast, Ling, Ambani Africa) offer lessons and games but have **no community recording, no offline P2P, and no heritage capture**.

---

## 2. Feature matrix: have, don't have, advanced

✅ = built here. "Advance" is what we do that the reference product doesn't.

| Feature (route) | Who has it | What DigiHeritage does differently |
|---|---|---|
| **Streak + freezes + repair** (`#/`, `#/shop`) | Duolingo | Freezes are earned with **beads**, and beads come mostly from preserving heritage rather than paying. You can hold at most 2 freezes, each costing 📿50. A broken streak (3+ days long, at most 3 missed days) can be repaired for 📿40 per missed day. Milestones at 7, 30, 100 and 365 days have culturally named titles ("Seven Suns" … "Turning of the Seasons") ✅ |
| **Daily quests + chest** (`#/`) | Duolingo | Each day you get 3 seeded quests: one XP quest, one learning quest, and one **heritage** quest (interview an elder, add to the family tree, answer a community request). Each pays 📿10. The chest pays 📿15–40 with a 20% chance of a freeze ✅ |
| **Gift a streak freeze** (`#/share`) | Duolingo Friend Streaks (online only) | Costs 📿60, limited to 1 per day. It travels inside a tiny `.dhpack` over **Bluetooth, WhatsApp or USB, with no data needed**. Each gift is accepted once, never from yourself, and only if addressed to you or to anyone ✅ |
| **Igama: daily word puzzle** (`#/play/igama`) | Wordle, FirstVoices Wordle | It works in all 6 starter languages, with words of 3–10 letters taken from the learner's own course. The keyboard is language-aware (e.g. Sepedi `š`). After the game the full phrase, its meaning, a culture note and audio are revealed, linked to the lesson unit. It has an emoji share grid, a guess distribution, and pays 📿5–15 ✅ |
| **Conversations** (`#/play/talk`) | Duolingo Max Roleplay (paid, GPT-4, major languages) | Four scripted SA-context scenarios: Visiting Gogo, A new classmate, Family gathering, At the farm. They run in all 6 languages, **offline and free**, using the same verified phrase bank as the lessons. There's no generative model that could invent incorrect grammar in a low-resource language ✅ |
| **Echo pronunciation coach** (`#/play/echo`) | FirstVoices legacy Language Lab (record and compare by ear), Busuu (human review) | It scores your attempt **on the device** against a community recording, using MFCC and DTW, the text-free method from the research above. You get a 0–100 score, aligned waveforms, a pitch contour, and a **click-consonant guide** (c, q, x and their variants). With no reference recording it falls back to self-review ✅ |
| **Drum Circle** (`#/play/drum`) | none of the language apps | A call-and-response rhythm game with 12 levels on synthesised drums (Web Audio). It scores tap timing ✅ |
| **Picture words** (`#/contribute?kind=picture`, `#/play/pictures`) | Woolaroo, Kupu (cloud vision, online) | Community members **photograph and name** real objects, then record the pronunciation. Photos are compressed on the phone (800px JPEG) so they fit in packs. Picture Match quizzes are built from your own community's photos. No cloud vision, no data use, and the community controls the content ✅ |
| **Family Game Night** (`#/play/gamenight`) | Kahoot-style quiz apps | Pass-and-play on one phone for 2–6 players. Questions are timed at 20s, with 100 points per correct answer plus up to 50 for speed. It ends with a podium. Built for the **one-phone household**, a common SA reality, and it pulls grandparents in as players ✅ |
| **Interview Mode** (`#/contribute?kind=oral-history&interview=1`) | StoryCorps | Five themed question sets: Childhood & home, Language & names, Clan & ancestors, Food & celebrations, Struggle & change. Tapping *Next question* stamps a **chapter marker** into the recording, so listeners can jump between answers. Chapters travel in packs ✅ |
| **Ask the community** (`#/requests`) | Busuu corrections (slow or missing for less popular languages) | Post "how do you say …?", "tell me the story of …" or "teach me the song …" with a bead bounty. Requests sync to the server **and** travel by P2P pack. Answering opens a pre-filled recording linked to the request. Bounties pay out only across devices, so you can't farm your own requests. Unanswered, unsynced requests are refunded when you remove them ✅ |
| **Family roots** (`#/roots`) | Ancestry-style apps (online, commercial) | A family tree with clan names (*isibongo*) and praise notes, with recordings linked to each person. It is **family-only by design**: never uploaded, and shared by P2P only when you explicitly tick "include family tree" ✅ |
| **Learning circles** (`#/circles`) | Duolingo Friends Quests (pairs, weekly) | Groups such as a class, church group or family, joined with a 6-character code. The **cooperative** weekly goal is 300 XP per member, with a ranked list. Circles need the sync server, with graceful offline errors ✅ |
| **Heritage calendar** (`#/calendar`) | none | SA public holidays (Easter computed, with Sunday→Monday observance) plus heritage days such as Mother Language Day and Mandela Day, each with a recording prompt. It can add a daily-reminder event to your phone's calendar app (`.ics`), so no push server is needed ✅ |
| **My Week / Wrapped** (`#/wrapped`) | Spotify Wrapped, Duolingo Year in Review | A weekly or all-time recap: XP, streak, phrases, recordings preserved, and languages touched. It can be shared as a generated image (canvas) or as text ✅ |
| **Bead avatar + shop** (`#/shop`) | Duolingo avatars | A symmetrical 12×8 bead-grid avatar: you design the left half and it is mirrored, as in real panel beadwork. There are seven bead colours, three free and the rest unlocked for 📿30 each. Each colour shows its traditional meanings, with the caveat that meaning varies by region and context ✅ |

### Deliberately **not** copied

- **Hearts/energy limits.** These punish mistakes, and beginners in an endangered language need more practice, not less. Phase 1 already re-queues mistakes.
- **Competitive leagues with demotion.** We use a cooperative circle goal instead. A loss-heavy league would push away the elders and rural learners we most need.
- **Streak wagers / paid gems.** Beads cannot be bought. The only way to earn them is to learn, preserve or help.
- **Generative-AI chat in SA languages.** Current models make grammar errors in these languages that learners cannot detect. Scripted conversations stay accurate until custodians can review AI output (see [doc 03 §AI](03-technical-architecture.md)).

  > **Phase 5 revisits this and keeps the refusal.** [Doc 13](13-heritage-intelligence.md)
  > builds an intelligence layer (Ingqondo) on top of nine researched AI products, but **not**
  > as a chatbot. The default path is on-device retrieval that can only quote your own archive
  > and must cite the passage, and it refuses outright when the archive has nothing. The
  > optional cloud adapter may rephrase retrieved evidence but is **forbidden from composing
  > any sentence in an SA language** — those languages may appear only inside quotation marks,
  > copied character-for-character from a supplied passage — and every returned answer is
  > re-validated on the device before any of it is shown. The condition "until custodians can
  > review AI output" is therefore met structurally rather than by hand-review, and free-form
  > generation in SA languages remains excluded. Scripted conversations are unchanged.

---

## 3. Bead economy (balance sheet)

| Earn | Beads | Spend | Beads |
|---|---|---|---|
| New learner | 20 | Streak freeze (max 2 held) | 50 |
| Daily quest | 10 each | Gift a freeze (1/day) | 60 |
| Reward chest | 15–40 (+20% freeze) | Streak repair | 40/missed day |
| Igama win | 5 + 2 × unused guesses | Avatar colour | 30 |
| Streak milestones | 30 / 100 / 300 / 1000 (+freeze) | Request bounty | 0–100, chosen |
| Answering a request | its bounty | | |

A received gift that would take you past the 2-freeze limit converts into the freeze's bead value, so nothing is lost.

---

## 4. Privacy and protocol for the new data

| Data | Leaves the device? |
|---|---|
| Picture words | Follows the item's access level (Public items may sync; the server accepts only JPEG, PNG or WebP and serves them with `nosniff`) |
| Interview chapters | Travel with the recording, under the same access level |
| Community requests | Synced (device id is never exposed by the API) and in packs (opt-out toggle) |
| Family tree | **Never uploaded.** In a pack only when "include family tree" is ticked |
| Freeze gifts | Only inside a pack you send |
| Circles | Display name, weekly XP and item count per circle. No content |
| Echo audio | Analysed in memory and never stored or uploaded |

---

## 5. Honest limits and calibration

- **Echo scoring is provisional.** The score maps DTW cost to 0–100 using anchors GOOD = 2.2 and BAD = 5.0. These were calibrated on synthetic signals:

  | Case | Score | DTW cost |
  |---|---|---|
  | Same vowels, slower, higher pitch | 100 | 0.82 |
  | Different vowels | 23 | 4.37 |
  | Noise | 10 | 4.72 |

  Fitting to real speech needs pilot pairs of native and learner recordings rated by teachers (planned for pilot weeks 2–4, [doc 08](08-pilot-playbook.md)). A WavLM-feature upgrade, as in arXiv:2607.13721, would raise accuracy but needs a model download; MFCC was chosen for size and offline use.
- **Circles and request sync need the server.** Everything else works fully offline.
- **Sound-dependent features** (Drum Circle, Echo) need Web Audio and microphone permission. Without them they show a clear notice and fall back to visual-only play or self-review.
- **Seed content** (conversations, interview questions, beadwork notes, puzzle words) must be reviewed by first-language speakers and custodians before public release, the same as Phase 1 content.
- The Duolingo uplift figures above come from third-party analyses, not Duolingo's own published data. Treat them as directional only. Our own retention metrics are defined in [doc 06](06-impact-measurement.md).

---

## 6. Verification

`npm test` runs 55 app tests and 6 server tests:

- `engage.test.ts`: freezes, repair, milestones, quests, chest, ICS, Easter and observed holidays
- `games.test.ts`: Wordle duplicate-letter rules, rhythm scoring, all 4 conversations in all 6 languages, game-night deck, family-tree cycle protection
- `echo.test.ts`: MFCC, DTW, scoring calibration
- `pack-extras.test.ts`: photo round-trip and tamper rejection, unsafe MIME types dropped, requests, gifts, family-tree opt-in, merges
- `phase2.ui.test.tsx`: a single **click-through of every new screen** in jsdom. It types an Igama word on the keyboard, completes a conversation, plays a 2-player game night, answers Picture Match, starts the drum circle, posts and answers a request, steps Interview Mode, builds a 2-generation family tree, saves an avatar, opens the calendar, Wrapped, circles, share and profile, then **claims quests** for beads
- `server/test/community.test.mjs`: image upload and serving, request moderation, persistence, circles leaderboard and validation
