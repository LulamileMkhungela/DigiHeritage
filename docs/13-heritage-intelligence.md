# 13 · Heritage Intelligence — Ingqondo

**Phase 5.** What nine AI products do well, what they do badly, and the features DigiHeritage
shipped as a result.

> *Ingqondo* — isiXhosa / isiZulu: **mind, intelligence, understanding**. Not "artificial
> intelligence". The point of this layer is that the intelligence already exists in the
> community's recordings; the software's job is to make it findable, citable and checkable.

Everything described here is **built, wired and tested** — see §7 for the verification map.
Nothing in this document is a proposal.

---

## 1. The one decision this phase had to reopen

[Doc 10 §3](10-innovation-features.md) records a deliberate refusal:

> **Generative-AI chat in SA languages.** Current models make grammar errors in these
> languages that learners cannot detect. Scripted conversations stay accurate until
> custodians can review AI output.

That reasoning is still correct, and it was the main constraint on this phase. So Ingqondo
was **not** built as a chatbot. It was built as a **retrieval system with a conscience**:

| | Duolingo Max / a generic chatbot | Ingqondo |
|---|---|---|
| Where the answer comes from | The model's weights | Spans retrieved from *your* archive and the curated library |
| What it can say | Anything, fluently | Only what a passage says, with that passage attached |
| Failure mode | Confident, undetectable error | "Nothing in your sources answers this" |
| Runs offline | No | Yes — every feature except the optional cloud adapter |
| Cost per answer | Tokens | Zero |

The refusal is **revisited, not reversed**. Doc 10's condition was "until custodians can
review AI output". Reviewing every generated sentence by hand does not scale to a community
archive, so the condition is met *structurally* instead:

1. **Default is on-device.** No model is called. There is no key in the PWA bundle.
2. **Cloud mode may rephrase evidence; it may not add to it.** Retrieved spans are sent as a
   numbered context and the model must cite `[n]`.
3. **It may not compose SA-language prose at all.** Rule 9 of `SYSTEM_INSTRUCTIONS` forbids
   writing any sentence in isiZulu, isiXhosa, Sepedi, Setswana, Sesotho, Tshivenda, Xitsonga,
   siSwati, isiNdebele, Khoekhoegowab or Afrikaans. Those languages may appear **only inside
   quotation marks, copied character-for-character from a supplied passage**. This is the
   precise harm doc 10 identified, closed at the instruction level and asserted in a test.
4. **The device re-validates the answer.** Every `[n]` must resolve to a passage we actually
   supplied; every sentence must carry a citation; any figure not present in a passage is
   treated as invented; a dropped diacritic is treated as a changed word. If validation fails,
   the cloud text is **discarded** and the extractive answer is shown instead.
5. **The mode is badged in the UI** — `📵 On-device`, `☁️ Cloud-grounded`, `⚠️ Fell back to
   device` — so a learner always knows which produced the sentence they are reading.

Step 4 is the part that advances on the reference products. Elicit publishes extraction-
accuracy figures and NotebookLM shows clickable citations, but neither re-checks the returned
text against the evidence it supplied. We do, because in a low-resource language a fluent
wrong answer is indistinguishable from a right one.

---

## 2. Competitor matrix — what each does well, badly, and what we shipped

### 2.1 NotebookLM (Google) → **Ask** (`#/ingqondo`) + **Studio** (`#/studio`)

| NotebookLM does well | NotebookLM does poorly | DigiHeritage ships |
|---|---|---|
| Three-panel **Sources \| Chat \| Studio** | Free tier: 50 sources per notebook, 100 notebooks | Unlimited — the corpus *is* the archive. A fresh install indexes **96 sources, 1,700 citable passages, ~21,800 words and 4,600 vocabulary terms** in ~160 ms, and grows with every recording |
| **Inline numbered citations** that open the source scrolled to the passage | Citations can be wrong or miss nuance; Google tells you to check them | Citations resolve to a `spanId` with character offsets into the source text, and every one is asserted to resolve in tests. Trust level rides along, because *who said it* is part of a heritage answer |
| **Audio Overview** (two hosts, four formats, 80+ languages) | 3 per day on free tier; needs the cloud | Four formats (Deep Dive / The Brief / The Critique / The Debate), two hosts, spoken by the **device's own voices** — no service, no data, no daily cap. Every substantive line is a verbatim quote with its source attached |
| **Mind Map** as navigation, not decoration | Scoped to one notebook | Same: every node carries a real question; clicking **Ask** fires it into grounded chat and previews the cited answer in place |
| Reports: Briefing Doc, Study Guide, FAQ, Timeline | — | All four, plus Slides and Markdown/CSV export. Summaries are **extractive** — every sentence is verbatim from a source, asserted in tests |
| **Flashcards + Quizzes** with an "explain" button | Difficulty setting only | Three difficulty levels, and quiz distractors are **real values from other sources**, never invented (a test asserts every distractor exists in the corpus) |
| Learning Mode: tutor asks *you* questions | — | The mind-map **Ask** loop and the quiz explanation both push the learner back to the source |

**Advanced beyond NotebookLM:** the *refusal*. NotebookLM will answer from general knowledge
when the notebook is thin. Ingqondo refuses, names the specific terms it found no evidence
for, and offers two exits — record it yourself, or ask the Indaba. For heritage content an
invented answer is worse than no answer.

### 2.2 Elicit → **Verification Workbench** (`#/workbench`)

| Elicit does well | Elicit does poorly | DigiHeritage ships |
|---|---|---|
| **Systematic-review workflow**: search → dedupe → screen → extract → synthesise | No PRISMA support | PRISMA-style audit flow with counts that add up, plus exclusions tallied by criterion |
| Screening against user-defined **inclusion/exclusion criteria** at scale | Pro/Enterprise gated (5k / 40k papers) | Same engine, no gate. Four governance presets encode [doc 04](04-data-governance-ethics.md) as *executable* criteria rather than prose: publish-safety, consent audit, elder-attestation queue, pack-readiness |
| **Auditable per-paper decisions** with the triggering criterion and supporting quote | — | Same: every decision records the triggering criterion, the supporting quote, and all criterion checks with their evaluated detail |
| Override + rewrite criterion + rerun | — | Override requires a **reason**, is stored with a name and timestamp, and does not erase the automated decision |
| **Extraction matrix** with custom columns; CSV export | 2 columns on Basic → 40 on Enterprise | Columns read the structured facts each source already carries (consent, verification, access, endorsements, media, word count). "Suggest columns" proposes the fields most sources share. CSV export |
| Published validation: 99.5% screening recall, 96% extraction accuracy | **No critical appraisal, no bias assessment, no evidence grading** | This is where we go further: the five-level **trust ladder** (custodian-verified → curated → community-endorsed → personal → unverified) is a critical-appraisal layer, and it weights retrieval, consensus and grading |
| — | Searches not always reproducible | Screening is deterministic over the on-device corpus; the corpus is signed by a rebuild signature |
| — | English only | Tokenizer preserves `š ḓ ṋ ṱ ṅ ḽ` and the click characters `ǀ ǁ ǂ ǃ`, with a separate accent-folded index so both `ṱhopo` and `thopo` find the same item |

**Why this belongs in a heritage app.** Elicit's user is a researcher screening literature.
Ours is a custodian council deciding which recordings may be published, which need an elder's
attestation, and which must never leave the device. It is the same workflow, and the
"publish" preset makes the app's own ethics policy *runnable* instead of advisory.

### 2.3 Consensus → **Consensus & Citation Graph** (`#/consensus`)

| Consensus does well | Consensus does poorly | DigiHeritage ships |
|---|---|---|
| **Consensus Meter** — directional evidence summary | — | Same, trust-weighted, with support/contrast percentages and a verdict |
| **Evidence grading** and methodology classification | — | Grades A–D from the trust ladder, corroboration count and independence — with the reason spelled out |
| Quality filters (journal quartile, methodology, citations, preprints) | Metrics are journal-centric | The heritage equivalent: provenance, consent, endorsement count, verification level, access |
| **Citation Graph** for discovery and lineage (Elicit lacks it) | — | Co-occurrence graph over sources with a deterministic **Fruchterman–Reingold** layout — same seed draws the same map on every device, so a shared map is shareable *evidence*. Edges name the terms that justify them; hover to see why two sources are connected |
| Deep Search (20+ internal queries) | — | Hybrid retrieval: BM25 over exact tokens + BM25 over accent-folded tokens and stems + character-trigram partial credit, IDF-weighted, trust-multiplied, then **MMR** reranked for diversity |
| — | No screening, no extraction, no systematic review | That is the Workbench (§2.2) |
| — | **English only** | All eleven official languages plus Khoekhoegowab |

**Advanced beyond Consensus — and this matters.** Consensus treats disagreement as something
to resolve into a single percentage. In heritage work, disagreement between amaXhosa and
amaZulu about *umngqusho* is not error; it is two true things. So Ingqondo reports a
**regional variation** breakdown separately and flags `variationNotError` when the
disagreement lines up with distinct cultures and no same-culture clash exists. Contradiction
*within* one culture is still reported as disagreement and drops the grade to D.

### 2.4 GitHub Copilot → **Composition Copilot** (inside `#/contribute`)

| Copilot does well | Copilot does poorly | DigiHeritage ships |
|---|---|---|
| Lives **inside the tool you already use** | Less codebase context than Cursor | Lives inside the contribution form, not a separate screen — three tabs: Assist / Review / Enrich |
| Inline completions | Completes from the internet's average | Completes from **your notebook**: an interpolated trigram/bigram/unigram model trained on the corpus, so every suggestion is either attested in a named source or labelled as merely frequent |
| Multi-file edits, agent mode | Can introduce plausible-but-wrong code | Corrections are checked against the corpus's own vocabulary with **Damerau–Levenshtein** distance, and diacritic variants are detected separately |
| Automated test generation | — | **Pre-publish review**: the governance rules from doc 04 run against the live draft and return blockers / warnings / notes with a fix and the rule reference |
| 50+ languages | Weak on low-resource languages | Diacritics are treated as **phonemic**, not decorative: `thopo` and `ṱhopo` are different words, and the correction says so and cites where the dotted form lives |
| — | — | Two things Copilot has no equivalent for: **respect register** (hlonipha) hints that surface the attested formal form without rewriting your words, and **explain-this-edit**, which describes a diff in *grounding* terms ("this word is attested in X" / "this word is new, nothing can corroborate it") rather than style terms |

The review is a hard gate, not a linter. No consent → **Blocked**, score 0, and the item
cannot be published. Sacred-content markers at a public access level → warning with the IK
Act cited and the instruction to ask the custodian council. A possible minor speaker → the
POPIA guardian-consent requirement.

### 2.5 Figma AI → **Pattern Studio motif library + theme generator** (`#/patterns`)

| Figma AI does well | Figma AI does poorly | DigiHeritage ships |
|---|---|---|
| Design-system-aware generation using **your existing components** | Needs existing components | Our component library is the **seven-colour bead vocabulary** already documented in `content/beadwork.ts`, with positive and negative readings per colour |
| **First Draft / Make Design**: text → wireframe | ~10 uses/month, paid | Text → bead panel, unlimited, on-device |
| Auto-layout intelligence | — | Panels are worked symmetrically, as real panel work is: mirror-editing is on by default |
| Component auto-creation from existing elements | — | Eight **named motifs** (idayimane, chevron, zigzag, triangles, bars, cross, border, field), each with the cultural note on where it appears |
| **AI rename layers** | — | Motif detection: given a grid, rank which known motif it most resembles, with a confidence |
| — | No sketch import | See §2.6 |
| — | — | **Culture theme generator**: palette seeded from a culture profile's own colour, mapped to the nearest real bead in weighted-RGB space, with the rationale shown |

### 2.6 Visily → **Sketch/photo → editable bead grid**

| Visily does well | Visily does poorly | DigiHeritage ships |
|---|---|---|
| Best-in-class **screenshot → editable UI** (~15s) | Lo/mid-fi only | A photo of a hand-drawn pattern, or of an existing panel, is box-sampled onto the grid and snapped to the nearest of seven bead colours — the same operation, on beads |
| Four input modes: text, screenshot, sketch, diagram | Text-to-wireframe less accurate than Uizard | Three input modes that suit the material: **words**, **sketch/photo**, **culture theme** — plus a motif library |
| Wireframe ↔ hi-fi toggle on one board | — | Draft ↔ cited: a saved design becomes an archive item with a transcript carrying the palette, the meanings and the standing caveat, so it is then searchable and **citable** by Ingqondo |
| 1,000+ templates, auto-prototyping, Figma export, export-to-code | Export capped; collaboration maturing | Export as PNG, SVG, or a compact `dhbead` text format that round-trips exactly — so a pattern can travel over SMS, WhatsApp or a pack |
| Generous free tier | Cloud-dependent | **The image never leaves the device.** This is not a convenience claim: the input may be a family heirloom or restricted ceremonial regalia, and under [doc 04](04-data-governance-ethics.md) it must not be uploaded to be processed |

The meaning panel always carries the standing caveat: colour symbolism is documented but
shifts with region, era and — above all — combination. The same red is passion or anger.
A test asserts the caveat and the negative readings are rendered, because presenting a fixed
code would be exactly the kind of confident error this layer exists to prevent.

### 2.7 Uizard Autodesigner → **Screen Forge** (`#/forge`)

| Uizard does well | Uizard does poorly | DigiHeritage ships |
|---|---|---|
| One prompt → a **coherent multi-screen flow** (5 screens in 47s) | Smaller component library | One prompt → a multi-block screen: hero, cited prose, facts, ordered steps with cook timers, a persisting checklist, flashcards, a scoring quiz, a timeline, sources, and a "record your family's version" block that feeds the archive back |
| **Conversational iteration** without full regeneration | — | Same: "add a quiz", "remove the timeline", "make it for grade 3", "focus on amaXhosa", "shorter", "move the steps first" — with an honest "I did not recognise that" and examples when it cannot |
| **Sketch Scanner** (photo → wireframe, best in category) | — | See §2.6 |
| **Theme Generator** across all screens | — | Theme derived from the detected category, applied across the hero, section accents and step markers |
| — | Free plan: 2 projects, 3 AI generations/month | Unlimited, on-device, no account |
| — | Limited design-to-code export | The spec **is** the code path: a typed JSON block list rendered by a real React component, exportable, importable, forkable |

### 2.8 v0 (Vercel) → **Screen Forge: plan, live render, versions**

| v0 does well | v0 does poorly | DigiHeritage ships |
|---|---|---|
| **"Shows its work"** — a full breakdown before writing code | — | Same: a five-step build plan (parse the brief → retrieve from your notebook only → choose blocks → cite every line → close the loop) plus a live "Read as" chip row showing the detected culture, language, category, audience and blocks *before* you build |
| Prompt → **working** React, live preview | Restrictive free tier ($5 credits) | Prompt → a working, interactive screen rendered on-device. No credits, no build step, no network |
| Conversational/visual iteration, persistent project context | Frontend-focused | Iteration plus **versions**, each with the change that produced it, revertible — so a teacher can walk a screen back after an iteration went wrong |
| Sandbox runtime, GitHub branches/PRs, DB wiring, auth, deploy | — | The equivalent of "deploy" here is a **`.dhpack`**: the screen's sources, gated by `canLeaveDevice`, exported for Quick Share / Bluetooth / WhatsApp / SD card with **no data**. Restricted and family material is never packed, whatever the prompt asked for |
| Figma import, image-to-code | — | Spec import/export as JSON |

**Advanced beyond v0:** retrieval that *loosens honestly*. A prompt like "a Venda wedding
screen" can over-constrain a thin notebook and return nothing. Rather than fail, the designer
drops constraints one at a time (culture → language → category → selection) and records what
it had to drop in a visible note: *"Too few comparable facts in the selection, so the quiz was
drawn from the whole notebook."* A generator that silently widens its scope is worse than one
that tells you it had to.

### 2.9 Claude Artifacts → **the Studio/Forge artifact panel**

| Claude does well | Claude does poorly | DigiHeritage ships |
|---|---|---|
| Live interactive preview beside the chat, no build step | **The sandbox is an island** — no access to your codebase, APIs or component library | The artifact renders beside the chat *and* is wired to the app's own router, IndexedDB, progress and XP. A checklist tick persists; a step timer runs; a source link navigates to the real item |
| Fastest raw iteration speed | Multi-collaborator editing gets messy | Iteration is deterministic and versioned, so two teachers converging on a screen produce the same result |
| Shareable via conversation link | Requires an account and a network | Shareable as a `.dhpack` or a JSON spec over any channel that moves a file |

---

## 3. What is genuinely new here — not taken from any of the nine

| Feature | Why it exists |
|---|---|
| **Client-side re-validation of cloud output** (§1.4) | No reference product checks a returned answer against the evidence it supplied. In a low-resource language this is the only guardrail that works |
| **Trust-weighted retrieval** | Relevance alone would let twenty anonymous posts outvote a custodian-verified elder. Provenance is part of a heritage answer's truth value |
| **Regional variation as a first-class result** | Consensus-style meters flatten legitimate cultural difference into "disagreement". Reporting it separately is the culturally correct answer |
| **The no-composition rule for SA languages** | Closes doc 10's concern structurally rather than by hoping a reviewer reads every sentence |
| **Governance presets as executable criteria** | Turns doc 04's ethics policy into something that runs on every submission instead of something a volunteer must remember |
| **Diacritics as phonemic** | `thopo` ≠ `ṱhopo`. A generic spellchecker will "fix" Sepedi, Tshivenda and Afrikaans into wrong words. Ingqondo flags the drop and cites where the dotted form is attested |
| **Hlonipha / respect register hints** | No writing assistant handles a register that exists for in-laws and elders. It surfaces the attested formal form and never rewrites the author's words |
| **The "record it yourself" exit** | Every refusal and every named gap routes to Contribute or the Indaba. The intelligence layer is designed to *shrink*, by pushing knowledge back into community hands |

---

## 4. How it works

```
                    ┌──────────────── on-device ────────────────┐
 ArchiveItem[]  ──▶ │ corpus.ts   Source/Span model, 9 kinds,   │
 Question[]         │             facts, trust, deep links,     │
                    │             inverted index (exact+folded) │
                    └───────────────────┬───────────────────────┘
                                        │
                    ┌───────────────────▼───────────────────────┐
        query ────▶ │ retrieve.ts  BM25(exact) + BM25(folded    │
                    │              + stem) + char-trigram,      │
                    │              IDF × trust, MMR diversity,  │
                    │              access + selection gates     │
                    └───────────────────┬───────────────────────┘
              ┌──────────────┬──────────┴─────────┬──────────────┬─────────────┐
              ▼              ▼                    ▼              ▼             ▼
        grounding.ts   consensus.ts        screening.ts     studio.ts    autodesign.ts
        cited answer   meter, grade,       criteria, PRISMA topics, map, prompt → spec
        or refusal     regional variation, citation matrix, timeline,    → live screen
                       graph.ts (F-R)      overrides, CSV   quiz, audio  → .dhpack
                                                                    │
        copilot.ts ── n-gram completion, corrections, register, review, explain-edit
        patterns.ts ─ text/sketch/theme → bead grid, motif detect, meaning + caveat
                                                                    │
                    ┌───────────────────▼───────────────────────┐
        optional ─▶ │ llm.ts  send numbered passages → provider │
                    │         ← validate citations, sentences,  │
                    │           numbers, diacritics on-device   │
                    │         ✗ fails → discard, show extractive│
                    └───────────────────────────────────────────┘
```

**Retrieval detail.** Three signals, because one is never enough for these orthographies:

1. BM25 over **exact** tokens — `ṱhoho` must not match `thoho`.
2. BM25 over **folded** tokens plus stems — `umuntu`/`abantu`/`ubuntu` share `-ntu`; a user
   typing without diacritics still finds the dotted source.
3. **Character-trigram** partial credit — near-miss spellings score partially rather than zero.

IDF weights rare terms above common ones, so *ivula-mnyango* outranks *the*. Trust multiplies
the score (up to +18% for custodian-verified, plus a diminishing endorsement bonus). MMR then
reranks so an answer cites several independent sources rather than five near-duplicate
sentences from one item — except for procedures, where `pickProcedure` deliberately collapses
to **one** coherent source in document order, because step 3 of seven different dishes is not
a method.

---

## 5. Privacy and protocol

| Data | Leaves the device? |
|---|---|
| Corpus, indexes, retrieval, grounding, consensus, screening, studio, forge, patterns, copilot | **Never.** All on-device, no network call |
| Audio Overview playback | Never — device speech synthesis, and it degrades to a readable script when unavailable |
| Sketch/photo in Pattern Studio | **Never.** Sampled in a canvas in memory |
| Saved bead design | Follows the item's access level (default **Family** — stays on device) |
| Cloud grounding (opt-in) | The question and up to 24 numbered passages, if and only if the user switches it on and the server has a provider key. The key lives on the server, never in the PWA bundle. **The server refuses to call the model when no passages are supplied** |
| `/api/ai/matrix` | Reads only already-approved public items — it is a governance audit of the shared archive |
| `/api/ai/consensus` | Claim text only; returns evidence drawn from already-approved public items |

Restricted and Family items are excluded from retrieval whenever an access ceiling is set,
and are **never** packed into a `.dhpack` regardless of what a prompt asked for — the gate is
`canLeaveDevice` from [doc 03](03-technical-architecture.md), enforced not advisory.

The [doc 03 §8](03-technical-architecture.md) data-sovereignty rule is unchanged: community
recordings are never used to train third-party models. The cloud adapter sends passages as
inference context only, and it is off by default.

---

## 6. Honest limits and calibration

- **Retrieval is lexical, not semantic.** There is no embedding model — a vector model would
  be a multi-megabyte download and would not run offline on a low-end Android, which is the
  target device. Character n-grams and Bantu stemming recover most of the gap for
  *spelling* variation, but not for *paraphrase*: a source that says "the delegation pays a
  token at the gate" will not be found by "how much is the entrance fee". Named gaps are
  reported instead of guessed at.
- **The corpus is only as good as the archive.** On a fresh install the notebook is the seed
  archive plus the curated library. Ingqondo is deliberately unimpressive until a community
  records into it — and every refusal says so and offers the record/Indaba exit.
- **Consensus polarity is lexical.** Contrast is detected from markers (but, however, whereas,
  differs, *kodwa*, *kanti*, *ha se*, Afrikaans *nie … nie*). Irony, hedging and implied
  disagreement are missed. The meter is a **reading aid for a human**, not a verdict.
- **Evidence grades are provenance-based, not truth-based.** Grade A means "custodian-verified
  and corroborated", not "correct". A custodian can be wrong, and the Workbench exists so a
  council can overturn a decision with a recorded reason.
- **Quiz distractors need comparable structure.** A question requires three or more sources
  sharing a field with differing values. On a thin notebook the Forge says so in a visible
  note rather than emitting a two-option quiz.
- **Colour meanings vary.** The bead vocabulary is documented in the app's own curated
  content, and the caveat is rendered with every reading. Two beadworkers from neighbouring
  valleys may disagree; the panel is a conversation starter.
- **Cloud mode has not been evaluated against real providers.** The validation layer is
  tested with fixtures (unknown citation, uncited sentence, invented number, refusal-then-
  answer, dropped diacritic) but no end-to-end accuracy figure is claimed. Treat cloud mode
  as experimental; on-device is the supported path.
- **Screen Forge parsing is rule-based.** It recognises the fifteen culture profiles, twelve
  languages, eleven categories, common audience phrases and eight block intents. A prompt outside those
  falls back to the whole notebook and says so. That is a deliberate trade: a parser that
  over-promises would produce confident nonsense about a culture it did not detect.
- **Performance.** Building the whole corpus from a fresh install takes ~160 ms; a full hybrid
  retrieval over it completes in single-digit milliseconds (a test asserts <120 ms averaged
  over 20 queries). The corpus is cached on a rebuild signature, so it is only reconstructed
  when the archive actually changes. Both figures are for the 96-source seed corpus and will
  grow roughly linearly with the archive.

---

## 7. Verification

`npm test` runs **203 app tests** and **27 server tests** (122 app + 16 server of them for this phase).

### `app/src/__tests__/ingqondo.test.ts` — 113 tests

| Group | What it proves |
|---|---|
| Text primitives | Diacritics and click characters survive tokenization; the folded field is separate; sentence offsets are exact; vocab chips resolve; Dice similarity |
| Corpus | Every content collection is indexed with the right counts; **span offsets point back at the assembled text**; every source has a working deep link; consent and verification survive as facts and trust levels; the rebuild signature changes when the archive changes; the whole phrasebook is searchable |
| Retrieval | Lobola procedure ranks the ceremony first; a recipe is found by local name; **accent-insensitive and accent-exact both work**; a game is found by an alternative regional name; kind/language/culture filters hold; **access limits are enforced**; source selection is honoured; verified evidence outranks unverified; MMR yields diverse sources; <120 ms; over-tight filters loosen |
| Grounding | Intent detection for seven question shapes; **every citation resolves to a real span**; no block without a citation; procedure answers are one source in document order; **refusal with named gaps**; definitions lead with the glossary; timelines are chronological; **contradictions are surfaced, not averaged**; Markdown export; confidence and coverage in range |
| Consensus | Meter, verdict and grade; per-evidence polarity; regional breakdown; **variation-vs-error detection**; corroboration by distinct speaker+region; thin claims → insufficient; contradicted claims → grade D |
| Citation graph | Edges name their justifying terms; **layout is deterministic per seed and differs across seeds**; nodes stay in the canvas; size scales with degree; clusters are labelled |
| Workbench | Presets derive from doc 04; **no-consent items are blocked**; **restricted sacred material is excluded**; every exclusion names its trigger and quote; PRISMA counts add up; **all nine criterion operators**; overrides carry a reason and recompute counts; the matrix reads real facts; **CSV escaping** for commas, quotes and newlines |
| Studio | Topics with real terms and clickable queries; **every mind-map leaf query retrieves something**; timeline dates are real and sorted; flashcards come from the corpus and filter by difficulty; **every quiz distractor is a real value from a named source**; all four audio formats quote only real passages; two distinguishable hosts; study guide points all cited; briefing names real governance gaps; slide deck structure; **summary sentences are verbatim** |
| Copilot | n-gram model size and vocabulary; a real continuation outranks a made-up one; completions are attested; the gloss is offered for an attested term; **Damerau–Levenshtein including transposition**; diacritic variants; **a dropped diacritic is caught and cited**; real spelling fixes; capitalisation preserved; respect-register hints; word diff with replace merging; edit explanation in grounding terms; **pre-publish review blocks no-consent, warns on sacred content at public access, flags a possible minor, flags transcript-less audio and oversize packs** |
| Forge | Prompt parsing for culture/language/category/audience/blocks; category inference from subject words; the five-step plan; **every content block in a generated screen is cited**; steps in document order with cook timers; conversational add/remove/retarget/refocus/trim/expand with an honest failure message; no duplicate blocks; JSON round-trip; **pack plan refuses items that may not leave the device**; real topic suggestions |
| Patterns | Colours chosen from prompt meaning **with a rationale**; the caveat and negative readings are always present; symmetric panels in all eight motifs; determinism per seed; **a synthetic sketch image quantises onto the grid with white paper left as ground**; motif detection; culture themes from the profile colour; `dhbead` text round-trip; valid SVG with one element per bead |
| Cloud safety | Numbered context from real spans; the instructions forbid invention **and forbid composing SA-language prose in all eleven languages**; a fully cited answer is accepted; **an unknown citation, uncited sentences, an invented figure, a refusal-then-answer, and a dropped diacritic are each rejected**; no evidence → on-device refusal |

### `app/src/__tests__/ingqondo.ui.test.tsx` — 9 click-throughs

Sidebar discoverability of all six tools and routing to each · a grounded answer with clickable
citation popovers that show the passage, trust level and an "Open passage" link · an honest
refusal with both exits · source selection changing the question's scope · **every Studio
output rendered** (mind map with preview, timeline, flipping flashcards, a scoring quiz with
distractor provenance, all four audio formats, study guide, briefing, FAQ, slides, export) ·
consensus meter with regional breakdown and an SVG citation graph that re-lays out ·
workbench screening with PRISMA counts that add up, an auditable override requiring a reason,
the extraction matrix and criteria editing · Forge plan → live rendered screen → interactive
persisting checklist → conversational iteration → versions → pack gate → JSON spec · Pattern
Studio rationale, caveat, motif detection, **grid painting**, all four input modes, and saving
a design into the archive so it becomes citable · Copilot inside the real contribution form.

### `server/test/ingqondo.server.test.mjs` — 16 tests

`/api/ai/status` reports disabled and explains how to enable it · `/api/ai/chat` returns 503
rather than answering without a provider · matrix and consensus work with **no provider at
all** · with a stub provider: **the server refuses to call the model with an empty context** ·
a question is required · numbered passages and grounding instructions are forwarded verbatim
at temperature ≤ 0.3 · passages are capped at 24 · an unreachable provider surfaces as 504,
never a silent empty answer · the community matrix audits governance gaps and **proves the
upload gate held** (zero unconsented public items) · consensus reports regional variation
rather than picking a winner · contrast markers are detected · stopwords are dropped so a
claim cannot match on "a" or "the" · custodian verification is weighted above unverified.

---

## 8. Routes

| Route | Screen | Taken from |
|---|---|---|
| `#/ingqondo` | Ask — Sources \| Chat with citations | NotebookLM |
| `#/studio` | Mind map, timeline, flashcards, quiz, audio, guide, briefing, FAQ, slides, export | NotebookLM Studio |
| `#/consensus` | Agreement meter, evidence grade, regional variation, citation graph | Consensus |
| `#/workbench` | Criteria screening, PRISMA flow, overrides, extraction matrix, CSV | Elicit |
| `#/forge` | Prompt → plan → working screen → versions → `.dhpack` | Uizard + v0 + Claude Artifacts |
| `#/patterns` | Words / sketch / photo / theme → editable bead grid → archive | Figma AI + Visily |
| `#/contribute` | Composition Copilot (Assist / Review / Enrich) inside the existing form | GitHub Copilot |

All six tools share one corpus and one navigation strip, so moving from "ask the archive" to
"verify the archive" is a single tap.

## 9. Source modules

```
app/src/lib/ai/
  text.ts        SA-language tokenization, folding, Bantu stemming, sentences, Dice
  corpus.ts      Source/Span model, 9 content kinds, facts, trust ladder, indexes
  retrieve.ts    BM25 × 2 + trigram + IDF + trust + MMR + access gates + pickProcedure
  grounding.ts   intent, cited answers, conflicts, refusal, Markdown
  consensus.ts   meter, grade, regional variation, citation graph (Fruchterman–Reingold)
  screening.ts   criteria engine, PRISMA, overrides, extraction matrix, CSV, presets
  studio.ts      topics, mind map, timeline, FAQ, guide, briefing, cards, quiz, audio, slides
  copilot.ts     n-gram model, completions, corrections, register, review, diff, explain
  autodesign.ts  prompt parsing, screen spec, conversational refine, versions, pack plan
  patterns.ts    bead motifs, text/sketch/theme → grid, detection, meaning, export
  llm.ts         optional provider, numbered context, client-side re-validation
  index.ts       facade + useNotebook / useIngqondo / useAudioOverview hooks

app/src/components/ai/
  AiNav.tsx          shared tool strip
  Citations.tsx      citation chips, popovers, answer blocks, consensus meter
  SpecRenderer.tsx   renders a ScreenSpec into a working interactive screen
  CopilotPanel.tsx   the Assist / Review / Enrich panel
```
