/**
 * Pack Designer & Screen Forge — the Uizard Autodesigner / v0 idea.
 *
 * v0 turns a prompt into a *working* interface you can iterate on
 * conversationally and version. Uizard turns one prompt into a multi-screen
 * app. Both are "describe it, get something runnable".
 *
 * Here the runnable artifact is heritage-shaped:
 *   - a **screen spec**: a declarative block list rendered by a real React
 *     component into an interactive screen (quiz, flashcards, checklist,
 *     timeline, step timer), populated entirely from cited corpus content;
 *   - a **pack plan**: the same content assembled into a `.dhpack` that can be
 *     sent phone-to-phone with no data.
 *
 * Iteration is conversational ("add a quiz", "make it for grade 5", "drop the
 * timeline") and every version is kept, so a teacher can walk a screen back.
 */
import type { Corpus, Source } from './corpus';
import { SOURCE_KIND_INFO, TRUST_LABEL } from './corpus';
import { pickProcedure, retrieve } from './retrieve';
import { buildFlashcards, buildQuiz, buildTimeline, extractTopics, type Flashcard, type QuizQuestion, type TimelineEntry } from './studio';
import { clip, tokenize } from './text';
import { CATEGORIES } from '../../content/categories';
import type { CategoryId } from '../../types';
import { CULTURES } from '../../content/cultures';
import { LANGUAGES, LANG_BY_CODE } from '../../content/languages';
import type { LangCode } from '../../types';

// ------------------------------------------------------------------ parsing

export interface PromptIntent {
  culture?: string;
  cultureId?: string;
  lang?: LangCode;
  category?: CategoryId;
  audience?: string;
  blocks: BlockType[];
  topic: string;
  /** Words from the prompt that carry the subject matter. */
  keywords: string[];
}

export type BlockType =
  | 'hero'
  | 'text'
  | 'facts'
  | 'steps'
  | 'checklist'
  | 'flashcards'
  | 'quiz'
  | 'timeline'
  | 'sources'
  | 'contribute';

const BLOCK_WORDS: { re: RegExp; block: BlockType }[] = [
  { re: /\b(quiz|test|exam|assess|questions)\b/i, block: 'quiz' },
  { re: /\b(flashcard|cards|drill|revision|memori[sz]e|spaced)\b/i, block: 'flashcards' },
  { re: /\b(checklist|check list|to-?do|tick|prepare for|packing list|what to bring)\b/i, block: 'checklist' },
  { re: /\b(steps?|how to|procedure|method|instructions|recipe|cook|process)\b/i, block: 'steps' },
  { re: /\b(timeline|history|chronolog|dates?|years?|when)\b/i, block: 'timeline' },
  { re: /\b(facts|key facts|quick facts|stats|figures)\b/i, block: 'facts' },
  { re: /\b(sources?|references?|citations?|where from)\b/i, block: 'sources' },
  { re: /\b(record|contribute|add your own|capture|your version)\b/i, block: 'contribute' },
];

const AUDIENCE_RE = /\b(grade\s*\d+|gr\s*\d+|year\s*\d+|primary school|high school|beginners?|children|kids|learners?|teachers?|elders?|tourists?|researchers?|adults?|students?)\b/i;

export function parsePrompt(prompt: string): PromptIntent {
  const p = prompt.toLowerCase();

  let culture: string | undefined;
  let cultureId: string | undefined;
  for (const c of CULTURES) {
    const names = [c.name, c.selfName, ...c.regions].map((n) => n.toLowerCase());
    if (names.some((n) => n.length > 3 && p.includes(n))) {
      culture = c.name;
      cultureId = c.id;
      break;
    }
  }
  // Also catch language names used as culture proxies ("a zulu wedding").
  if (!culture) {
    const langCulture: Record<string, string> = { zulu: 'amaZulu', xhosa: 'amaXhosa', sotho: 'Basotho', tswana: 'Batswana', pedi: 'Bapedi', venda: 'Vhavenda', tsonga: 'Vatsonga', swati: 'emaSwati', ndebele: 'amaNdebele', afrikaans: 'Afrikaans' };
    for (const [k, v] of Object.entries(langCulture))
      if (p.includes(k)) {
        const c = CULTURES.find((x) => x.name.toLowerCase() === v.toLowerCase() || x.selfName.toLowerCase() === v.toLowerCase());
        if (c) {
          culture = c.name;
          cultureId = c.id;
        }
        break;
      }
  }

  let lang: LangCode | undefined;
  for (const l of LANGUAGES) {
    if (p.includes(l.name.toLowerCase()) || p.includes(l.nativeName.toLowerCase()) || new RegExp(`\\b${l.code}\\b`).test(p)) {
      lang = l.code;
      break;
    }
  }
  // People write "a Zulu wedding", not "an isiZulu wedding" — map the common
  // adjectival forms onto the real language codes.
  if (!lang) {
    const LANG_WORDS: Record<string, LangCode> = {
      zulu: 'zu', xhosa: 'xh', afrikaans: 'af', sepedi: 'nso', pedi: 'nso',
      'northern sotho': 'nso', tswana: 'tn', sotho: 'st', sesotho: 'st',
      tsonga: 'ts', shangaan: 'ts', swati: 'ss', swazi: 'ss', venda: 've',
      ndebele: 'nr',
    };
    for (const [word, code] of Object.entries(LANG_WORDS)) {
      if (new RegExp(`\\b${word}\\b`).test(p)) {
        lang = code;
        break;
      }
    }
  }

  let category: CategoryId | undefined;
  for (const c of CATEGORIES) {
    const words = [c.id, ...c.label.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3), ...c.blurb.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 4)];
    if (words.some((w) => p.includes(w))) {
      category = c.id;
      break;
    }
  }
  if (!category) {
    const hints: [RegExp, CategoryId][] = [
      [/\b(lobola|wedding|marriage|umabo|ceremony|rite|initiation)\b/i, 'ceremonies'],
      [/\b(food|cook|recipe|dish|eat|kitchen|umngqusho|pap)\b/i, 'food'],
      [/\b(game|play|morabaraba|diketo|kgati)\b/i, 'games'],
      [/\b(story|stories|folktale|intsomi|legend|myth)\b/i, 'stories'],
      [/\b(bead|craft|dress|weav|pottery|attire)\b/i, 'crafts'],
      [/\b(song|music|dance|drum|sing)\b/i, 'music'],
      [/\b(word|language|phrase|pronounc|vocab)\b/i, 'language'],
      [/\b(book|poem|novel|literature|write|author)\b/i, 'literature'],
      [/\b(history|memory|ancestor|heritage day)\b/i, 'history'],
      [/\b(plant|animal|veld|season|farm|land)\b/i, 'land'],
    ];
    for (const [re, id] of hints) if (re.test(p)) { category = id; break; }
  }

  const audience = prompt.match(AUDIENCE_RE)?.[0];

  const blocks = new Set<BlockType>();
  for (const b of BLOCK_WORDS) if (b.re.test(prompt)) blocks.add(b.block);

  const stopwords = new Set(`a an the for of to with and or make me build create design generate screen page app about using use using on in at my our this that please can you could would like want need`.split(' '));
  const keywords = tokenize(prompt)
    .filter((w) => w.length > 2 && !stopwords.has(w) && !isBlockWord(w))
    .slice(0, 12);

  const topic = clip(
    prompt.replace(AUDIENCE_RE, '').replace(/\b(quiz|flashcards?|checklist|timeline|make|me|a|an|the|screen|page|app|build|create|design|generate)\b/gi, ' ').replace(/\s+/g, ' ').trim(),
    70,
  ) || 'Heritage';

  return { culture, cultureId, lang, category, audience, blocks: [...blocks], topic, keywords };
}

function isBlockWord(w: string): boolean {
  return BLOCK_WORDS.some((b) => b.re.test(w));
}

// ------------------------------------------------------------------ spec

export type Block =
  | { type: 'hero'; title: string; subtitle: string; emoji: string; gradient: string; badges: string[] }
  | { type: 'text'; heading: string; body: string; cite?: Cite }
  | { type: 'facts'; heading: string; items: { label: string; value: string }[]; cite?: Cite }
  | { type: 'steps'; heading: string; items: { n: number; text: string; label: string; timerMin?: number; cite: Cite }[] }
  | { type: 'checklist'; heading: string; items: { id: string; text: string; cite?: Cite }[] }
  | { type: 'flashcards'; heading: string; cards: Flashcard[] }
  | { type: 'quiz'; heading: string; questions: QuizQuestion[] }
  | { type: 'timeline'; heading: string; items: TimelineEntry[] }
  | { type: 'sources'; heading: string; items: { title: string; kind: string; emoji: string; trust: string; route: string }[] }
  | { type: 'contribute'; heading: string; prompt: string; kind: string; prefill: { culture?: string; category?: string; lang?: string } };

export interface Cite {
  sourceId: string;
  spanId: string;
  title: string;
  label: string;
  route: string;
  trust: string;
  quote: string;
}

export interface ScreenSpec {
  id: string;
  name: string;
  /** The prompt that produced this version. */
  prompt: string;
  intent: PromptIntent;
  blocks: Block[];
  createdAt: string;
  /** Every source cited anywhere in the spec. */
  sourceIds: string[];
  /** Sources the user explicitly selected, if any — a constraint, not an output. */
  selectedSourceIds?: string[];
  /** Honest notes about what generation had to do (e.g. widening a thin pool). */
  notes: string[];
  theme: { accent: string; gradient: string; emoji: string };
}

export interface SpecVersion {
  n: number;
  spec: ScreenSpec;
  change: string;
  createdAt: string;
}

const THEME_BY_CATEGORY: Record<string, { accent: string; gradient: string; emoji: string }> = {
  ceremonies: { accent: '#b3261e', gradient: 'linear-gradient(135deg,#7a2e0e,#b3261e)', emoji: '💍' },
  food: { accent: '#c4511f', gradient: 'linear-gradient(135deg,#7a2e0e,#c4511f)', emoji: '🍲' },
  games: { accent: '#2f7d4f', gradient: 'linear-gradient(135deg,#1f5e3c,#2f7d4f)', emoji: '🎯' },
  stories: { accent: '#7a2e0e', gradient: 'linear-gradient(135deg,#3d1a06,#7a2e0e)', emoji: '🦁' },
  crafts: { accent: '#1f5e8c', gradient: 'linear-gradient(135deg,#123c5c,#1f5e8c)', emoji: '🧵' },
  music: { accent: '#8c2f5c', gradient: 'linear-gradient(135deg,#571b38,#8c2f5c)', emoji: '🥁' },
  language: { accent: '#2c6aa0', gradient: 'linear-gradient(135deg,#1a4468,#2c6aa0)', emoji: '🗣️' },
  literature: { accent: '#5b4a9e', gradient: 'linear-gradient(135deg,#372c63,#5b4a9e)', emoji: '📜' },
  history: { accent: '#7a6a1c', gradient: 'linear-gradient(135deg,#4a4010,#7a6a1c)', emoji: '🕰️' },
  land: { accent: '#3f7f2f', gradient: 'linear-gradient(135deg,#245018,#3f7f2f)', emoji: '🌿' },
  pictures: { accent: '#555555', gradient: 'linear-gradient(135deg,#333,#555)', emoji: '📷' },
};

export interface DesignOptions {
  /** Explicit block list overrides whatever the prompt implied. */
  blocks?: BlockType[];
  /** Sources the user explicitly selected. Treated as a hard constraint. */
  sourceIds?: string[];
  maxSteps?: number;
}

/** Prompt → a runnable, fully cited screen. */
export function designScreen(corpus: Corpus, prompt: string, opts: DesignOptions = {}): ScreenSpec {
  const intent = parsePrompt(prompt);
  const id = `spec-${Math.abs(hash(prompt + corpus.size))}`;
  const theme = THEME_BY_CATEGORY[intent.category ?? 'history'] ?? THEME_BY_CATEGORY.history;

  const filter = {
    sourceIds: opts.sourceIds,
    cultures: intent.culture ? [intent.culture] : undefined,
    langs: intent.lang ? [intent.lang] : undefined,
    categories: intent.category ? [intent.category] : undefined,
  };
  const query = [intent.topic, intent.culture ?? '', intent.lang ? LANG_BY_CODE[intent.lang].name : '', intent.category ?? ''].filter(Boolean).join(' ');
  const res = retrieveProgressive(corpus, query, filter, 18);
  const hits = res.hits;

  let blocks = opts.blocks?.length ? opts.blocks : defaultBlocks(intent, hits.length);

  const out: Block[] = [];
  const notes: string[] = [];
  const citedSources = new Set<string>();
  // The pool that quiz/flashcard generation may draw from. `sourceIds` is a
  // *derived* output of earlier blocks, so restricting study material to it
  // would starve the generator; only an explicit user selection is a constraint.
  const studyPool = opts.sourceIds?.length ? opts.sourceIds : undefined;
  const citeOf = (h: (typeof hits)[number], quoteLen = 240): Cite => {
    citedSources.add(h.source.id);
    return {
      sourceId: h.source.id,
      spanId: h.span.id,
      title: h.source.title,
      label: h.span.label,
      route: h.source.route,
      trust: TRUST_LABEL[h.source.trust],
      quote: clip(h.span.text, quoteLen),
    };
  };

  for (const b of blocks) {
    switch (b) {
      case 'hero': {
        const badges = [
          intent.culture ? `🌍 ${intent.culture}` : '',
          intent.lang ? `🗣️ ${LANG_BY_CODE[intent.lang].name}` : '',
          intent.category ? `${CATEGORIES.find((c) => c.id === intent.category)?.emoji ?? ''} ${CATEGORIES.find((c) => c.id === intent.category)?.label ?? ''}` : '',
          intent.audience ? `🎓 ${intent.audience}` : '',
          `${hits.length} cited passages`,
        ].filter(Boolean) as string[];
        out.push({
          type: 'hero',
          title: titleCase(intent.topic),
          subtitle: intent.audience ? `Built for ${intent.audience} · generated from your notebook` : 'Generated from your notebook, every line cited',
          emoji: theme.emoji,
          gradient: theme.gradient,
          badges,
        });
        break;
      }
      case 'text': {
        const lead = hits.slice(0, 2);
        for (const h of lead) {
          out.push({ type: 'text', heading: h.span.label, body: clip(h.span.text, 420), cite: citeOf(h, 420) });
        }
        break;
      }
      case 'facts': {
        const src = hits[0]?.source ?? res.sources[0];
        if (src) {
          const items = Object.entries(src.facts)
            .filter(([, v]) => v !== '' && v !== 0 && v !== false)
            .slice(0, 8)
            .map(([k, v]) => ({ label: k, value: String(v) }));
          if (items.length) out.push({ type: 'facts', heading: `${src.title} — key facts`, items });
          citedSources.add(src.id);
        }
        break;
      }
      case 'steps': {
        // Rank decides *which* steps to show; document order decides the order
        // they are shown in, and they must all come from the same source — a
        // procedure assembled from several dishes is not a procedure.
        const chosen = pickProcedure(hits).slice(0, opts.maxSteps ?? 8);
        if (chosen.length) {
          const mainSource = chosen[0].source;
          const timerish = mainSource.kind === 'recipe';
          out.push({
            type: 'steps',
            heading: `How it's done · ${mainSource.title}`,
            items: chosen.map((h, i) => {
              const timer = h.span.label.match(/(\d+)\s*min/i);
              return {
                n: i + 1,
                text: clip(h.span.text, 300),
                label: h.span.label,
                timerMin: timerish ? Number(timer?.[1] ?? 0) || undefined : undefined,
                cite: citeOf(h, 300),
              };
            }),
          });
        }
        break;
      }
      case 'checklist': {
        const listHits = hits.filter((h) => ['equipment', 'ingredients', 'items', 'attire', 'respect'].some((f) => h.span.field.includes(f)) || h.span.label.match(/equipment|attire|gifts|respect|ingredients/i));
        const chosen = (listHits.length ? listHits : hits).slice(0, 10);
        const items = chosen.flatMap((h) =>
          h.span.text
            .split(/;\s*/)
            .map((x) => x.trim())
            .filter((x) => x.length > 2 && x.length < 90)
            .slice(0, 6)
            .map((text, i) => ({ id: `${h.span.id}-${i}`, text, cite: citeOf(h, 120) })),
        );
        const unique = dedupe(items.map((i) => i.text)).slice(0, 12);
        if (unique.length)
          out.push({
            type: 'checklist',
            heading: intent.category === 'ceremonies' ? 'What to prepare & bring' : 'Checklist',
            items: unique.map((text, i) => ({ id: `cl-${i}`, text, cite: items.find((x) => x.text === text)?.cite })),
          });
        break;
      }
      case 'flashcards': {
        const difficulty = intent.audience?.match(/grade|kids|children|beginner/i) ? (1 as const) : undefined;
        let cards = buildFlashcards(corpus, { sourceIds: studyPool, max: 12, difficulty });
        if (cards.length < 3 && studyPool) {
          cards = buildFlashcards(corpus, { max: 12, difficulty });
          if (cards.length) notes.push('Too few cards in the selection, so flashcards were drawn from the whole notebook.');
        }
        if (cards.length) out.push({ type: 'flashcards', heading: 'Revise these', cards });
        else notes.push('No flashcards could be built — the notebook has no glossary entries or comparable facts for this topic yet.');
        break;
      }
      case 'quiz': {
        const count = intent.audience?.match(/grade|kids/i) ? 5 : 6;
        let quiz = buildQuiz(corpus, { sourceIds: studyPool, count, title: `${intent.topic} quiz` });
        if (quiz.questions.length < 2 && studyPool) {
          quiz = buildQuiz(corpus, { count, title: `${intent.topic} quiz` });
          if (quiz.questions.length) notes.push('Too few comparable facts in the selection, so the quiz was drawn from the whole notebook.');
        }
        if (quiz.questions.length) out.push({ type: 'quiz', heading: quiz.title, questions: quiz.questions });
        else notes.push('No quiz could be built — a quiz needs at least three sources that share a comparable field.');
        break;
      }
      case 'timeline': {
        let tl = buildTimeline(corpus, { sourceIds: studyPool }).slice(0, 10);
        if (tl.length < 2 && studyPool) tl = buildTimeline(corpus).slice(0, 10);
        if (tl.length >= 2) out.push({ type: 'timeline', heading: 'Timeline', items: tl });
        else notes.push('No dated material for a timeline.');
        break;
      }
      case 'sources': {
        const srcs = res.sources.slice(0, 10);
        out.push({
          type: 'sources',
          heading: 'Sources',
          items: srcs.map((s) => ({
            title: s.title,
            kind: SOURCE_KIND_INFO[s.kind].label,
            emoji: SOURCE_KIND_INFO[s.kind].emoji,
            trust: TRUST_LABEL[s.trust],
            route: s.route,
          })),
        });
        for (const s of srcs) citedSources.add(s.id);
        break;
      }
      case 'contribute': {
        out.push({
          type: 'contribute',
          heading: 'Add your family’s version',
          prompt: `How is ${intent.topic.toLowerCase()} done where you come from? Record it — your version becomes evidence for the next learner.`,
          kind: intent.category === 'food' ? 'recipe' : intent.category === 'stories' ? 'folklore' : 'oral-history',
          prefill: { culture: intent.culture, category: intent.category, lang: intent.lang },
        });
        break;
      }
    }
  }

  // Always end with sources and an invitation to contribute — that's the loop.
  if (!out.some((b) => b.type === 'sources')) {
    const srcs = [...citedSources].slice(0, 10).map((id) => corpus.source(id)!).filter(Boolean);
    out.push({
      type: 'sources',
      heading: 'Sources',
      items: srcs.map((s) => ({ title: s.title, kind: SOURCE_KIND_INFO[s.kind].label, emoji: SOURCE_KIND_INFO[s.kind].emoji, trust: TRUST_LABEL[s.trust], route: s.route })),
    });
  }
  if (!out.some((b) => b.type === 'contribute')) {
    out.push({
      type: 'contribute',
      heading: 'Add your family’s version',
      prompt: `How is ${intent.topic.toLowerCase()} done where you come from?`,
      kind: 'oral-history',
      prefill: { culture: intent.culture, category: intent.category, lang: intent.lang },
    });
  }

  blocks = out.map((b) => b.type);

  return {
    id,
    name: titleCase(intent.topic),
    prompt,
    intent,
    blocks: out,
    createdAt: new Date().toISOString(),
    sourceIds: [...citedSources],
    selectedSourceIds: opts.sourceIds,
    notes,
    theme,
  };
}

/**
 * A prompt like "a Venda wedding screen" can over-constrain retrieval and come
 * back empty — the worst possible outcome, because the designer then looks
 * broken rather than honest about a thin notebook. So we try the tightest
 * filter first and progressively drop constraints, recording which ones we had
 * to drop so the UI can say "no Venda material yet; showing general wedding
 * material instead".
 */
export function retrieveProgressive(
  corpus: Corpus,
  query: string,
  filter: { sourceIds?: string[]; cultures?: string[]; langs?: string[]; categories?: string[] },
  k = 18,
): ReturnType<typeof retrieve> & { dropped: string[] } {
  const dropped: string[] = [];
  let cur = { ...filter };
  let res = retrieve(corpus, query, { k, filter: cur });
  const enough = (r: typeof res) => r.hits.length >= 3;
  if (!enough(res) && cur.cultures?.length) {
    dropped.push('culture');
    cur = { ...cur, cultures: undefined };
    res = retrieve(corpus, query, { k, filter: cur });
  }
  if (!enough(res) && cur.langs?.length) {
    dropped.push('language');
    cur = { ...cur, langs: undefined };
    res = retrieve(corpus, query, { k, filter: cur });
  }
  if (!enough(res) && cur.categories?.length) {
    dropped.push('category');
    cur = { ...cur, categories: undefined };
    res = retrieve(corpus, query, { k, filter: cur });
  }
  if (!enough(res) && cur.sourceIds?.length) {
    dropped.push('source selection');
    cur = { ...cur, sourceIds: undefined };
    res = retrieve(corpus, query, { k, filter: cur });
  }
  return { ...res, dropped };
}

function defaultBlocks(intent: PromptIntent, hitCount: number): BlockType[] {
  if (intent.blocks.length) {
    const out: BlockType[] = ['hero'];
    for (const b of intent.blocks) if (b !== 'hero') out.push(b);
    if (!out.includes('text')) out.splice(1, 0, 'text');
    return out;
  }
  const base: BlockType[] = ['hero', 'text'];
  if (intent.category === 'ceremonies') base.push('steps', 'checklist', 'facts');
  else if (intent.category === 'food') base.push('facts', 'steps', 'checklist');
  else if (intent.category === 'games') base.push('facts', 'steps');
  else if (intent.category === 'history' || intent.category === 'literature') base.push('timeline', 'facts');
  else if (intent.category === 'language') base.push('flashcards', 'quiz');
  else base.push('facts', 'steps');
  base.push('quiz', 'flashcards');
  if (hitCount > 6) base.push('sources');
  return dedupe(base) as BlockType[];
}

function dedupe<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

function titleCase(s: string): string {
  return s.replace(/\b([a-zǀǁǂǃ])/g, (_, c) => c.toUpperCase()).slice(0, 60);
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  return h;
}

// ------------------------------------------------------------------ iterate

export interface RefineResult {
  spec: ScreenSpec;
  change: string;
  applied: boolean;
}

const ADD_RE = /\b(add|include|insert|put in|append)\b/i;
const REMOVE_RE = /\b(remove|drop|delete|take out|without|get rid)\b/i;
const MOVE_RE = /\b(move|reorder|before|after|first|last)\b/i;

/** Conversational iteration — the v0 / Autodesigner 2.0 gesture. */
export function refineScreen(corpus: Corpus, spec: ScreenSpec, instruction: string): RefineResult {
  const lower = instruction.toLowerCase();
  const intent = parsePrompt(instruction);

  // 1. Add a block
  if (ADD_RE.test(lower) || (!REMOVE_RE.test(lower) && intent.blocks.length)) {
    const wanted = intent.blocks.length ? intent.blocks : detectBlock(lower);
    if (wanted.length) {
      const missing = wanted.filter((w) => !spec.blocks.some((b) => b.type === w));
      if (missing.length) {
        const grown = designScreen(corpus, `${spec.prompt} ${missing.join(' ')}`, { sourceIds: spec.selectedSourceIds });
        const add = grown.blocks.filter((b) => missing.includes(b.type));
        if (add.length) {
          const insertAt = spec.blocks.findIndex((b) => b.type === 'sources');
          const blocks = [...spec.blocks];
          blocks.splice(insertAt === -1 ? blocks.length : insertAt, 0, ...add);
          return {
            spec: {
              ...spec,
              id: `${spec.id}-r`,
              blocks,
              sourceIds: dedupe([...spec.sourceIds, ...grown.sourceIds]),
              notes: dedupe([...spec.notes, ...grown.notes]),
              createdAt: new Date().toISOString(),
            },
            change: `Added ${missing.join(', ')}`,
            applied: true,
          };
        }
      }
      return { spec, change: `Already has ${wanted.join(', ')}`, applied: false };
    }
  }

  // 2. Remove a block
  if (REMOVE_RE.test(lower)) {
    const wanted = detectBlock(lower);
    if (wanted.length) {
      const before = spec.blocks.length;
      const blocks = spec.blocks.filter((b) => !wanted.includes(b.type));
      if (blocks.length !== before)
        return { spec: { ...spec, blocks, createdAt: new Date().toISOString() }, change: `Removed ${wanted.join(', ')}`, applied: true };
      return { spec, change: `Nothing to remove — no ${wanted.join(', ')} block`, applied: false };
    }
  }

  // 3. Retarget the audience / difficulty
  if (intent.audience) {
    const rebuilt = designScreen(corpus, `${spec.prompt} for ${intent.audience}`, { sourceIds: spec.sourceIds.length ? spec.sourceIds : undefined });
    return { spec: { ...rebuilt, id: spec.id, prompt: `${spec.prompt} (for ${intent.audience})` }, change: `Retargeted for ${intent.audience}`, applied: true };
  }

  // 4. Narrow to a culture / language / category
  if (intent.culture || intent.lang || intent.category) {
    const extra = [intent.culture, intent.lang ? LANG_BY_CODE[intent.lang].name : '', intent.category].filter(Boolean).join(' ');
    const rebuilt = designScreen(corpus, `${spec.prompt} ${extra}`, { sourceIds: spec.selectedSourceIds });
    return { spec: { ...rebuilt, id: spec.id }, change: `Refocused on ${extra}`, applied: true };
  }

  // 5. Reorder
  if (MOVE_RE.test(lower)) {
    const wanted = detectBlock(lower);
    if (wanted.length && spec.blocks.some((b) => b.type === wanted[0])) {
      const blocks = [...spec.blocks];
      const idx = blocks.findIndex((b) => b.type === wanted[0]);
      const [moved] = blocks.splice(idx, 1);
      if (/first|top/i.test(lower)) blocks.splice(1, 0, moved);
      else blocks.splice(Math.max(1, blocks.length - 1), 0, moved);
      return { spec: { ...spec, blocks, createdAt: new Date().toISOString() }, change: `Moved ${wanted[0]} ${/first|top/i.test(lower) ? 'to the top' : 'to the bottom'}`, applied: true };
    }
  }

  // 6. Shorter / longer
  if (/\b(shorter|concise|brief|trim)\b/i.test(lower)) {
    const blocks = spec.blocks.filter((b) => b.type === 'hero' || b.type === 'text' || b.type === 'steps' || b.type === 'sources' || b.type === 'contribute');
    return { spec: { ...spec, blocks, createdAt: new Date().toISOString() }, change: 'Trimmed to the essentials', applied: true };
  }
  if (/\b(longer|more detail|expand|deeper)\b/i.test(lower)) {
    const grown = designScreen(corpus, spec.prompt, { maxSteps: 14, sourceIds: spec.selectedSourceIds });
    return { spec: { ...grown, id: spec.id }, change: 'Expanded with more detail', applied: true };
  }

  return { spec, change: 'I did not recognise that instruction. Try “add a quiz”, “make it for grade 5”, “remove the timeline”, or “focus on amaXhosa”.', applied: false };
}

function detectBlock(lower: string): BlockType[] {
  const found: BlockType[] = [];
  const aliases: [RegExp, BlockType][] = [
    [/\b(quiz|test|questions)\b/i, 'quiz'],
    [/\b(flash ?cards?|drill|revision)\b/i, 'flashcards'],
    [/\b(checklist|to-?do list|what to bring)\b/i, 'checklist'],
    [/\b(steps?|procedure|how to|instructions)\b/i, 'steps'],
    [/\b(timeline|chronology|dates?)\b/i, 'timeline'],
    [/\b(facts|figures|stats)\b/i, 'facts'],
    [/\b(sources?|references?|citations?)\b/i, 'sources'],
    [/\b(contribute|record|add your own|capture)\b/i, 'contribute'],
    [/\b(text|intro|summary|overview|story)\b/i, 'text'],
  ];
  for (const [re, b] of aliases) if (re.test(lower)) found.push(b);
  return found;
}

// ------------------------------------------------------------------ versions

export function versionOf(history: SpecVersion[], spec: ScreenSpec, change: string): SpecVersion[] {
  return [...history, { n: history.length + 1, spec, change, createdAt: new Date().toISOString() }].slice(-20);
}

export function specToJson(spec: ScreenSpec): string {
  return JSON.stringify(spec, null, 2);
}

export function specFromJson(text: string): ScreenSpec {
  const parsed = JSON.parse(text) as ScreenSpec;
  if (!parsed || !Array.isArray(parsed.blocks)) throw new Error('Not a screen spec');
  return parsed;
}

/** Human-readable build plan, shown before generation — v0 "shows its work". */
export function planFor(prompt: string): { step: string; detail: string }[] {
  const intent = parsePrompt(prompt);
  return [
    { step: 'Parse the brief', detail: `Culture: ${intent.culture ?? 'any'} · Language: ${intent.lang ? LANG_BY_CODE[intent.lang].name : 'any'} · Category: ${intent.category ?? 'any'} · Audience: ${intent.audience ?? 'general'}` },
    { step: 'Retrieve from your notebook only', detail: `Query: “${clip(intent.topic, 50)}” with keywords ${intent.keywords.slice(0, 6).join(', ') || '—'}` },
    { step: 'Choose blocks', detail: (intent.blocks.length ? intent.blocks : defaultBlocks(intent, 8)).join(' → ') },
    { step: 'Cite every line', detail: 'Each block carries the source, passage and trust level it came from.' },
    { step: 'Close the loop', detail: 'End with Sources and “Add your family’s version” so the screen feeds the archive back.' },
  ];
}

/** Export plan: which sources this screen would put in a .dhpack. */
export function packPlanFor(corpus: Corpus, spec: ScreenSpec): { source: Source; size: number; eligible: boolean; reason: string }[] {
  return spec.sourceIds.map((id) => {
    const s = corpus.source(id)!;
    const eligible = !s || s.access === undefined || s.access === 'public' || s.access === 'community';
    return {
      source: s,
      size: s ? s.text.length : 0,
      eligible,
      reason: eligible ? 'Access level allows phone-to-phone sharing' : `Access is “${s?.access}” — it may not leave the device`,
    };
  }).filter((x) => x.source);
}

export function topicSuggestions(corpus: Corpus, limit = 6): { label: string; prompt: string; emoji: string }[] {
  const topics = extractTopics(corpus, { max: limit });
  const catEmoji = new Map(CATEGORIES.map((c) => [c.id, c.emoji]));
  return topics.map((t) => {
    const src = corpus.source(t.sourceIds[0]);
    return {
      label: t.label,
      prompt: `Make a screen about ${t.label.toLowerCase()} for learners`,
      emoji: src ? catEmoji.get(src.category ?? 'history') ?? '🧠' : '🧠',
    };
  });
}
