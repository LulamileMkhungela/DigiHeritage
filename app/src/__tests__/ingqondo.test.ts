/**
 * Ingqondo heritage-intelligence layer — algorithm and data-correctness tests.
 *
 * These assert the two things that matter most for this layer:
 *   1. it retrieves the *right* real content (not plausible-looking content);
 *   2. it never emits a claim without a citation that resolves to a real span.
 */
import { describe, expect, it } from 'vitest';
import type { ArchiveItem, Question } from '../types';
import { SEED_ITEMS } from '../content/seedArchive';
import { SEED_QUESTIONS } from '../content/indaba';
import { CEREMONIES } from '../content/ceremonies';
import { RECIPES } from '../content/recipes';
import { GAMES } from '../content/games';
import { ALL_LIBRARY_WORKS } from '../content/library';
import { CULTURES } from '../content/cultures';
import { STORIES } from '../content/stories';
import { PHRASES } from '../content/phrases';
import {
  buildNotebook,
  retrieve,
  answerQuestion,
  detectIntent,
  toMarkdown,
  measureConsensus,
  buildCitationGraph,
  screen,
  applyOverride,
  presetCriteria,
  PRESETS,
  toCsv,
  screeningToCsv,
  extractTopics,
  buildMindMap,
  buildTimeline,
  buildFlashcards,
  buildQuiz,
  buildAudioOverview,
  buildStudyGuide,
  buildBriefing,
  buildSlides,
  AUDIO_FORMAT_INFO,
  NgramModel,
  complete,
  suggestCorrections,
  reviewSubmission,
  diffWords,
  explainEdit,
  editDistance,
  diacriticVariants,
  registerHints,
  parsePrompt,
  designScreen,
  refineScreen,
  planFor,
  retrieveProgressive,
  patternFromText,
  patternFromImage,
  generatePattern,
  themeForCulture,
  detectMotif,
  patternToText,
  patternFromText_,
  patternToSvg,
  validateAnswer,
  buildContext,
  SYSTEM_INSTRUCTIONS,
  summarize,
  packPlanFor,
  topicSuggestions,
  ask,
} from '../lib/ai';
import { tokenize, tokenizeFolded, sentences, diceSimilarity, stripChips } from '../lib/ai/text';

const NOW = '2026-06-01T00:00:00.000Z';

function item(partial: Partial<ArchiveItem> & Pick<ArchiveItem, 'id' | 'title' | 'kind' | 'lang'>): ArchiveItem {
  return {
    description: '',
    speaker: 'Test speaker',
    region: 'Test region',
    tags: [],
    access: 'public',
    consent: { speakerConsented: true, recordedBy: 'Tester', date: NOW },
    verification: 'unverified',
    endorsements: 0,
    createdAt: NOW,
    updatedAt: NOW,
    provenance: [{ at: NOW, event: 'created', by: 'Tester', device: 'test' }],
    origin: 'local',
    ...partial,
  } as ArchiveItem;
}

const ITEMS: ArchiveItem[] = [
  ...SEED_ITEMS,
  item({
    id: 't-restricted',
    kind: 'oral-history',
    title: 'Ulwaluko initiation teaching',
    lang: 'xh',
    description: 'Sacred initiation teaching shared only with initiates.',
    transcript: 'This is restricted ancestral teaching for initiates only.',
    access: 'restricted',
    tags: ['sacred'],
  }),
  item({
    id: 't-noconsent',
    kind: 'song',
    title: 'Harvest song without consent',
    lang: 'st',
    description: 'A harvest song recorded at a family gathering.',
    transcript: 'We sing when the sorghum is ready and the elders lead the first verse.',
    consent: { speakerConsented: false, recordedBy: '', date: NOW },
    access: 'public',
  }),
  item({
    id: 't-verified',
    kind: 'proverb',
    title: 'Motho ke motho ka batho',
    lang: 'st',
    description: 'Sesotho proverb on personhood.',
    transcript: 'Motho ke motho ka batho — a person is a person through other people.',
    translation: 'A person is a person through other people.',
    verification: 'custodian-verified',
    endorsements: 14,
    access: 'public',
    region: 'Free State',
    culture: 'sotho',
    tags: ['ubuntu', 'proverb'],
  }),
  item({
    id: 't-sepedi-diacritic',
    kind: 'pronunciation',
    title: 'Sepedi words with diacritics',
    lang: 'nso',
    description: 'Minimal pairs that show the diacritics are phonemic.',
    transcript: 'Ṱhopo ya gagwe e a bonala. Šegofatšo ya Modimo e tla go wena. Ṱhogomela bana ba gago ka dinako tšohle.',
    translation: 'The dotted letters are phonemic in Sepedi: ṱ is not t, and š is not s.',
    verification: 'community-endorsed',
    endorsements: 5,
    access: 'community',
    region: 'Limpopo',
  }),
];

const QUESTIONS: Question[] = SEED_QUESTIONS;

describe('Ingqondo · text primitives', () => {
  it('preserves South African diacritics and click characters', () => {
    expect(tokenize('Ṱhopo le thopo')).toEqual(['ṱhopo', 'le', 'thopo']);
    expect(tokenize('šego')).toEqual(['šego']);
    expect(tokenize('ǀHanǂkassʼo')).toContain('ǀhanǂkassʼo');
    // The folded field is separate and accent-insensitive.
    expect(tokenizeFolded('Ṱhopo')).toEqual(['thopo']);
    expect(tokenize('Ṱhopo')[0]).not.toBe(tokenizeFolded('Ṱhopo')[0]);
  });

  it('splits sentences with correct character offsets', () => {
    const text = 'First one. Second one! Third?';
    const s = sentences(text);
    expect(s.length).toBe(3);
    for (const x of s) expect(text.slice(x.from, x.to).trim()).toBe(x.text.replace(/[.!?]$/, '').trim() + (x.text.match(/[.!?]$/) ?? ''));
    expect(text.slice(s[0].from, s[0].to)).toBe('First one.');
  });

  it('resolves vocab-chip markup into searchable text', () => {
    expect(stripChips('the [[amanzi|zu|water]] is cold')).toBe('the amanzi (water) is cold');
  });

  it('measures string similarity with Dice over bigrams', () => {
    expect(diceSimilarity('umngqusho', 'umngqusho')).toBe(1);
    expect(diceSimilarity('umngqusho', 'umqusho')).toBeGreaterThan(0.6);
    expect(diceSimilarity('umngqusho', 'morabaraba')).toBeLessThan(0.3);
  });
});

describe('Ingqondo · corpus construction', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);

  it('indexes every real content collection in the app', () => {
    const kinds = new Set(nb.corpus.sources.map((s) => s.kind));
    for (const k of ['archive', 'story', 'recipe', 'ceremony', 'library', 'game', 'culture', 'phrase']) {
      expect(kinds.has(k as never), `missing source kind ${k}`).toBe(true);
    }
    const stats = nb.corpus.stats();
    expect(stats.sources).toBeGreaterThan(STORIES.length + RECIPES.length + CEREMONIES.length + GAMES.length + ALL_LIBRARY_WORKS.length + CULTURES.length);
    expect(stats.spans).toBeGreaterThan(1000);
    expect(stats.words).toBeGreaterThan(20000);
  });

  it('counts the right number of sources per collection', () => {
    const n = (k: string) => nb.corpus.sources.filter((s) => s.kind === k).length;
    expect(n('story')).toBe(STORIES.length);
    expect(n('recipe')).toBe(RECIPES.length);
    expect(n('ceremony')).toBe(CEREMONIES.length);
    expect(n('game')).toBe(GAMES.length);
    expect(n('library')).toBe(ALL_LIBRARY_WORKS.length);
    expect(n('culture')).toBe(CULTURES.length);
    expect(n('archive')).toBe(ITEMS.length);
  });

  it('produces spans whose offsets point back at the real assembled text', () => {
    const src = nb.corpus.source(`ceremony:${CEREMONIES[0].id}`)!;
    expect(src).toBeDefined();
    for (const sp of src.spans.slice(0, 12)) {
      const slice = src.text.slice(sp.from, sp.to);
      // The span text is whitespace-normalised, so compare on tokens.
      expect(slice.replace(/\s+/g, ' ').trim()).toBe(sp.text.trim());
    }
  });

  it('gives every source a working deep link', () => {
    for (const s of nb.corpus.sources) {
      expect(s.route.startsWith('#/'), `${s.id} route ${s.route}`).toBe(true);
    }
    expect(nb.corpus.source(`recipe:umngqusho`)!.route).toBe('#/kitchen/umngqusho');
    expect(nb.corpus.source(`story:hlakanyana`)!.route).toBe('#/story/hlakanyana');
  });

  it('carries verification and consent through as facts and trust levels', () => {
    const verified = nb.corpus.source('archive:t-verified')!;
    expect(verified.trust).toBe('custodian-verified');
    expect(verified.facts['Consent']).toBe(true);
    expect(verified.facts['Endorsements']).toBe(14);
    const noConsent = nb.corpus.source('archive:t-noconsent')!;
    expect(noConsent.facts['Consent']).toBe(false);
    const restricted = nb.corpus.source('archive:t-restricted')!;
    expect(restricted.access).toBe('restricted');
  });

  it('builds a rebuild-cache signature that changes when the archive changes', () => {
    const a = buildNotebook(ITEMS, QUESTIONS);
    const b = buildNotebook(ITEMS, QUESTIONS);
    expect(a.signature).toBe(b.signature);
    const edited = ITEMS.map((i) => (i.id === 't-verified' ? { ...i, endorsements: 99 } : i));
    expect(buildNotebook(edited, QUESTIONS).signature).not.toBe(a.signature);
  });

  it('indexes the whole phrasebook so vocabulary questions are answerable', () => {
    const phraseSources = nb.corpus.sources.filter((s) => s.kind === 'phrase');
    // A phrase with a multi-sentence note yields more than one span, so the
    // span count is >= the phrase count; what matters is that none are lost.
    expect(phraseSources.reduce((n, s) => n + s.spans.length, 0)).toBeGreaterThanOrEqual(PHRASES.length);
    const allText = phraseSources.map((s) => s.text).join('\n').toLowerCase();
    for (const phrase of PHRASES) {
      expect(allText, `phrase "${phrase.text}" missing from the index`).toContain(phrase.text.toLowerCase());
      expect(allText).toContain(phrase.english.toLowerCase());
    }
  });
});

describe('Ingqondo · retrieval', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);

  it('finds the lobola negotiation procedure and ranks the ceremony first', () => {
    const res = retrieve(nb.corpus, 'how is lobola negotiated', { k: 8 });
    expect(res.hits.length).toBeGreaterThan(0);
    expect(res.hits[0].source.kind).toBe('ceremony');
    expect(res.hits[0].source.id).toMatch(/^ceremony:lobola-/);
    expect(res.empty).toBe(false);
  });

  it('finds a recipe by its local name', () => {
    const res = retrieve(nb.corpus, 'umngqusho samp and beans', { k: 5 });
    expect(res.sourceIds).toContain('recipe:umngqusho');
  });

  it('is accent-insensitive on the folded field but preserves exact matches', () => {
    const withDiacritic = retrieve(nb.corpus, 'ṱhopo', { k: 5 });
    const without = retrieve(nb.corpus, 'thopo', { k: 5 });
    expect(withDiacritic.sourceIds).toContain('archive:t-sepedi-diacritic');
    expect(without.sourceIds).toContain('archive:t-sepedi-diacritic');
    expect(withDiacritic.hits[0].source.id).toBe('archive:t-sepedi-diacritic');
    // Typing without the diacritic must still find it — most people do.
    expect(without.hits[0].source.id).toBe('archive:t-sepedi-diacritic');
    // And the exact accented query must score at least as well as the loose one.
    expect(withDiacritic.hits[0].final).toBeGreaterThanOrEqual(without.hits[0].final);
  });

  it('finds a game by an alternative regional name', () => {
    const game = GAMES.find((g) => g.names.length > 1)!;
    const res = retrieve(nb.corpus, game.names[1], { k: 5 });
    expect(res.sourceIds).toContain(`game:${game.id}`);
  });

  it('filters by kind, language and culture', () => {
    const onlyRecipes = retrieve(nb.corpus, 'how to cook', { k: 10, filter: { kinds: ['recipe'] } });
    expect(onlyRecipes.hits.every((h) => h.source.kind === 'recipe')).toBe(true);

    const xhosa = retrieve(nb.corpus, 'proverb person', { k: 10, filter: { langs: ['xh'] } });
    expect(xhosa.hits.every((h) => h.source.lang === 'xh')).toBe(true);
  });

  it('enforces access limits rather than merely advising them', () => {
    const all = retrieve(nb.corpus, 'initiation sacred teaching', { k: 10 });
    expect(all.sourceIds).toContain('archive:t-restricted');

    const publicOnly = retrieve(nb.corpus, 'initiation sacred teaching', { k: 10, filter: { maxAccess: 'community' } });
    expect(publicOnly.sourceIds).not.toContain('archive:t-restricted');
    expect(publicOnly.hits.every((h) => h.source.access !== 'restricted')).toBe(true);
    expect(publicOnly.hits.every((h) => h.source.access !== 'family')).toBe(true);
  });

  it('honours an explicit source selection (the NotebookLM gesture)', () => {
    const res = retrieve(nb.corpus, 'cattle', { k: 10, filter: { sourceIds: ['recipe:umngqusho', 'ceremony:lobola-zulu'] } });
    expect(res.hits.every((h) => ['recipe:umngqusho', 'ceremony:lobola-zulu'].includes(h.source.id))).toBe(true);
  });

  it('ranks custodian-verified evidence above unverified at equal lexical strength', () => {
    const res = retrieve(nb.corpus, 'motho ke motho ka batho ubuntu proverb', { k: 10 });
    const verifiedIdx = res.hits.findIndex((h) => h.source.id === 'archive:t-verified');
    expect(verifiedIdx).toBeGreaterThanOrEqual(0);
    expect(res.hits[verifiedIdx].trust).toBeGreaterThan(1);
  });

  it('returns diverse sources, not five clones of one passage (MMR)', () => {
    const res = retrieve(nb.corpus, 'cattle lobola negotiation elders', { k: 10 });
    expect(new Set(res.hits.map((h) => h.source.id)).size).toBeGreaterThan(2);
  });

  it('is fast enough to run on every keystroke', () => {
    const t0 = Date.now();
    for (let i = 0; i < 20; i++) retrieve(nb.corpus, 'traditional wedding ceremony cattle', { k: 12 });
    expect((Date.now() - t0) / 20).toBeLessThan(120);
  });

  it('loosens an over-tight filter instead of returning nothing', () => {
    const tight = retrieve(nb.corpus, 'lobola cattle', { k: 10, filter: { cultures: ['Vhavenda'], categories: ['ceremonies'] } });
    const loose = retrieveProgressive(nb.corpus, 'lobola cattle', { cultures: ['Vhavenda'], categories: ['ceremonies'] }, 10);
    expect(loose.hits.length).toBeGreaterThanOrEqual(tight.hits.length);
    expect(loose.dropped.length).toBeGreaterThan(0);
  });
});

describe('Ingqondo · grounded answers', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);

  it('detects intent from phrasing', () => {
    expect(detectIntent('How do you perform umabo?')).toBe('procedure');
    expect(detectIntent('What is ilobolo?')).toBe('definition');
    expect(detectIntent('When did this begin?')).toBe('timeline');
    expect(detectIntent('Why is the gate fee paid?')).toBe('reason');
    expect(detectIntent('What is the difference between lobola and bogadi?')).toBe('compare');
    expect(detectIntent('How many cattle?')).toBe('quantity');
    expect(detectIntent('List the games children play')).toBe('list');
  });

  it('answers only with citations that resolve to real spans', () => {
    const a = answerQuestion(nb.corpus, 'What happens at the gate during lobola negotiations?');
    expect(a.grounded).toBe(true);
    expect(a.citations.length).toBeGreaterThan(0);
    for (const c of a.citations) {
      const span = nb.corpus.span(c.spanId);
      expect(span, `citation ${c.spanId} does not resolve`).toBeDefined();
      expect(nb.corpus.source(c.sourceId)).toBeDefined();
      expect(c.route.startsWith('#/')).toBe(true);
      expect(c.quote.length).toBeGreaterThan(5);
      expect(c.trustLabel.length).toBeGreaterThan(0);
    }
  });

  it('never emits a block without a citation to back it', () => {
    const a = answerQuestion(nb.corpus, 'Describe the steps of a Zulu wedding');
    for (const b of a.blocks) {
      if (b.type === 'bullets') expect(b.items.every((i) => i.cites.length > 0)).toBe(true);
      if (b.type === 'steps') expect(b.items.every((i) => i.cites.length > 0)).toBe(true);
      if (b.type === 'timeline') expect(b.items.every((i) => i.cites.length > 0)).toBe(true);
    }
  });

  it('returns ordered, in-document steps for a procedure question', () => {
    const a = answerQuestion(nb.corpus, 'How is the lobola negotiation conducted step by step?');
    expect(a.intent).toBe('procedure');
    const steps = a.blocks.find((b) => b.type === 'steps');
    expect(steps).toBeDefined();
    if (steps?.type === 'steps') {
      expect(steps.items.length).toBeGreaterThanOrEqual(2);
      expect(steps.items.map((s) => s.n)).toEqual(steps.items.map((_, i) => i + 1));
      const orders = steps.items.map((s) => {
        const c = a.citations.find((x) => x.n === s.cites[0])!;
        return nb.corpus.span(c.spanId)!.order;
      });
      expect([...orders].sort((x, y) => x - y)).toEqual(orders);
    }
  });

  it('refuses honestly when the notebook has no evidence', () => {
    const a = answerQuestion(nb.corpus, 'What is the airspeed velocity of an unladen European swallow?');
    expect(a.grounded).toBe(false);
    expect(a.refusal).toBeTruthy();
    expect(a.confidence).toBe(0);
    expect(a.citations.length).toBe(0);
    expect(a.blocks.some((b) => b.type === 'gap')).toBe(true);
  });

  it('reports which query terms it could not find (named gaps)', () => {
    const a = answerQuestion(nb.corpus, 'Explain quantum chromodynamics using lobola cattle');
    expect(a.gaps.length).toBeGreaterThan(0);
  });

  it('surfaces a definition with its glossary entry first', () => {
    const a = answerQuestion(nb.corpus, 'What does sawubona mean?');
    expect(a.grounded).toBe(true);
    const quoteBlock = a.blocks.find((b) => b.type === 'quote');
    expect(quoteBlock).toBeDefined();
  });

  it('builds a timeline in chronological order for a history question', () => {
    const a = answerQuestion(nb.corpus, 'When was South African literature written historically?');
    const tl = a.blocks.find((b) => b.type === 'timeline');
    if (tl?.type === 'timeline') {
      const years = tl.items.map((i) => i.year);
      expect([...years].sort((x, y) => x - y)).toEqual(years);
    }
  });

  it('flags when sources disagree rather than averaging them away', () => {
    // Two archive items with the same claim, one contradicting.
    const conflictItems: ArchiveItem[] = [
      ...ITEMS,
      item({ id: 'c1', kind: 'writing', title: 'Chakalaka origin', lang: 'en', description: 'Chakalaka began in Johannesburg.', transcript: 'Chakalaka is a relish that began in the mining compounds of Johannesburg and it is spicy.' }),
      item({ id: 'c2', kind: 'writing', title: 'Chakalaka other origin', lang: 'en', description: 'A different account.', transcript: 'However, chakalaka is not from Johannesburg; other accounts place its origin elsewhere and the recipe differs.' }),
    ];
    const cnb = buildNotebook(conflictItems, QUESTIONS);
    const a = answerQuestion(cnb.corpus, 'Where did chakalaka come from?');
    const conflict = a.blocks.find((b) => b.type === 'conflict');
    expect(conflict).toBeDefined();
    if (conflict?.type === 'conflict') expect(conflict.sides.length).toBe(2);
  });

  it('exports to markdown with a full source list', () => {
    const a = answerQuestion(nb.corpus, 'What is umngqusho?');
    const md = toMarkdown(a);
    expect(md).toContain('### What is umngqusho?');
    expect(md).toContain('**Sources**');
    expect(a.citations.every((c) => md.includes(`${c.n}.`))).toBe(true);
  });

  it('reports confidence in 0..1 and counts independent sources', () => {
    const a = answerQuestion(nb.corpus, 'What is ilobolo and why is it paid?');
    expect(a.confidence).toBeGreaterThan(0);
    expect(a.confidence).toBeLessThanOrEqual(1);
    expect(a.independentSources).toBe(new Set(a.citations.map((c) => c.sourceId)).size);
    expect(a.coverage).toBeGreaterThanOrEqual(0);
    expect(a.coverage).toBeLessThanOrEqual(1);
  });
});

describe('Ingqondo · consensus meter', () => {
  const items: ArchiveItem[] = [
    ...ITEMS,
    item({ id: 'm1', kind: 'writing', title: 'Umngqusho is Xhosa', lang: 'xh', description: 'x', transcript: 'Umngqusho is a Xhosa dish of samp and beans and it is widely agreed to originate in the Eastern Cape.', culture: 'xhosa', region: 'Eastern Cape', verification: 'community-endorsed', endorsements: 6 }),
    item({ id: 'm2', kind: 'writing', title: 'Umngqusho is Zulu', lang: 'zu', description: 'z', transcript: 'Umngqusho is also a Zulu dish; amaZulu cook umngqusho for ceremonies and it is central to the household.', culture: 'zulu', region: 'KwaZulu-Natal', verification: 'community-endorsed', endorsements: 4 }),
    item({ id: 'm3', kind: 'writing', title: 'Umngqusho differs', lang: 'en', description: 'd', transcript: 'However, the method differs between regions and some households do not soak the samp at all.', culture: 'sotho', region: 'Free State' }),
  ];
  const nb = buildNotebook(items, QUESTIONS);

  it('produces a meter, a verdict and an evidence grade', () => {
    const c = measureConsensus(nb.corpus, 'Is umngqusho a Xhosa dish?');
    expect(c.total).toBeGreaterThan(0);
    expect(c.meter).toBeGreaterThanOrEqual(0);
    expect(c.meter).toBeLessThanOrEqual(100);
    expect(['strong-agreement', 'agreement', 'mixed', 'disagreement', 'insufficient']).toContain(c.verdict);
    expect(['A', 'B', 'C', 'D']).toContain(c.evidenceGrade);
    expect(c.gradeWhy.length).toBeGreaterThan(10);
    expect(c.supportPct + c.contrastPct).toBeLessThanOrEqual(100);
  });

  it('classifies each piece of evidence by polarity', () => {
    const c = measureConsensus(nb.corpus, 'Is umngqusho a Xhosa dish?');
    for (const e of c.evidence) {
      expect(['support', 'contrast', 'neutral']).toContain(e.polarity);
      expect(e.weight).toBeGreaterThan(0);
      expect(e.route.startsWith('#/')).toBe(true);
    }
    expect(c.evidence.some((e) => e.polarity === 'contrast')).toBe(true);
  });

  it('breaks agreement down by region and recognises variation as not-error', () => {
    const c = measureConsensus(nb.corpus, 'Is umngqusho a Xhosa dish?');
    expect(c.regions.length).toBeGreaterThan(1);
    for (const r of c.regions) expect(r.label.length).toBeGreaterThan(0);
    if (c.verdict === 'mixed' && c.regions.length >= 2) {
      expect(typeof c.variationNotError).toBe('boolean');
    }
  });

  it('counts corroboration by distinct speaker+region', () => {
    const c = measureConsensus(nb.corpus, 'Is umngqusho a Xhosa dish?');
    expect(c.corroboration).toBeGreaterThanOrEqual(0);
    expect(c.independent).toBe(new Set(c.evidence.map((e) => e.sourceId)).size);
  });

  it('returns insufficient rather than a confident verdict on a thin claim', () => {
    const c = measureConsensus(nb.corpus, 'zzzqqx vvvkkk plmplm');
    expect(c.verdict).toBe('insufficient');
    expect(c.evidenceGrade).toBe('D');
  });

  it('downgrades a contradicted claim to grade D', () => {
    const clash: ArchiveItem[] = [
      item({ id: 'x1', kind: 'writing', title: 'Clash A', lang: 'en', description: 'a', transcript: 'The drum is played with two hands and the rhythm is strictly fixed.', culture: 'zulu' }),
      item({ id: 'x2', kind: 'writing', title: 'Clash B', lang: 'en', description: 'b', transcript: 'But not the drum — the drum is not played with two hands, and the rhythm is not fixed at all.', culture: 'zulu' }),
    ];
    const cnb = buildNotebook([...ITEMS, ...clash], QUESTIONS);
    const c = measureConsensus(cnb.corpus, 'Is the drum played with two hands?');
    if (c.verdict === 'disagreement') expect(c.evidenceGrade).toBe('D');
  });
});

describe('Ingqondo · citation graph', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);

  it('builds a graph whose edges name the terms that justify them', () => {
    const g = buildCitationGraph(nb.corpus, { maxNodes: 40 });
    expect(g.nodes.length).toBeGreaterThan(0);
    expect(g.edges.length).toBeGreaterThan(0);
    for (const e of g.edges) {
      expect(g.nodes.some((n) => n.id === e.a)).toBe(true);
      expect(g.nodes.some((n) => n.id === e.b)).toBe(true);
      expect(e.via.length).toBeGreaterThan(0);
      expect(e.weight).toBeGreaterThanOrEqual(3);
    }
  });

  it('lays out deterministically so the map is shareable evidence', () => {
    const g1 = buildCitationGraph(nb.corpus, { maxNodes: 30, seed: 'fixed' });
    const g2 = buildCitationGraph(nb.corpus, { maxNodes: 30, seed: 'fixed' });
    expect(g1.nodes.map((n) => `${n.x},${n.y}`)).toEqual(g2.nodes.map((n) => `${n.x},${n.y}`));
    const g3 = buildCitationGraph(nb.corpus, { maxNodes: 30, seed: 'other' });
    expect(g3.nodes.map((n) => `${n.x},${n.y}`)).not.toEqual(g1.nodes.map((n) => `${n.x},${n.y}`));
  });

  it('keeps every node inside the canvas', () => {
    const g = buildCitationGraph(nb.corpus, { maxNodes: 50 });
    for (const n of g.nodes) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(g.width);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeLessThanOrEqual(g.height);
    }
  });

  it('sizes nodes by degree and labels clusters', () => {
    const g = buildCitationGraph(nb.corpus, { maxNodes: 50 });
    const maxDeg = Math.max(...g.nodes.map((n) => n.degree));
    const biggest = g.nodes.find((n) => n.degree === maxDeg)!;
    expect(biggest.r).toBeGreaterThanOrEqual(Math.min(...g.nodes.map((n) => n.r)));
    for (const c of g.clusters) {
      expect(c.members.length).toBeGreaterThanOrEqual(2);
      expect(c.label.length).toBeGreaterThan(0);
      expect(c.color).toMatch(/^#/);
    }
  });
});

describe('Ingqondo · verification workbench (systematic screening)', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);

  it('ships governance presets derived from docs/04', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(4);
    for (const p of PRESETS) {
      expect(p.criteria.length).toBeGreaterThan(0);
      for (const c of p.criteria) {
        expect(['include', 'exclude']).toContain(c.role);
        expect(c.field.length).toBeGreaterThan(0);
      }
    }
    expect(presetCriteria('publish').length).toBeGreaterThan(0);
  });

  it('blocks publication of an item with no recorded consent', () => {
    const run = screen(nb.corpus, 'Publish check', presetCriteria('publish'), { kinds: ['archive'] });
    const d = run.decisions.find((x) => x.sourceId === 'archive:t-noconsent')!;
    expect(d.decision).toBe('exclude');
    expect(d.triggeredLabel).toMatch(/consent/i);
    expect(d.checks.some((c) => !c.passed && /consent/i.test(c.label))).toBe(true);
  });

  it('excludes restricted sacred material from any publishable set', () => {
    const run = screen(nb.corpus, 'Publish check', presetCriteria('publish'), { kinds: ['archive'] });
    const d = run.decisions.find((x) => x.sourceId === 'archive:t-restricted')!;
    expect(d.decision).toBe('exclude');
    expect(d.triggeredLabel).toMatch(/sacred|restricted/i);
  });

  it('records the triggering criterion AND a supporting quote for every exclusion', () => {
    const run = screen(nb.corpus, 'Publish check', presetCriteria('publish'), { kinds: ['archive'] });
    for (const d of run.decisions.filter((x) => x.decision === 'exclude')) {
      expect(d.triggeredLabel, `${d.sourceId} excluded without a reason`).toBeTruthy();
      for (const c of d.checks) expect(c.detail.length).toBeGreaterThan(0);
    }
  });

  it('produces PRISMA-style counts that add up', () => {
    const run = screen(nb.corpus, 'Publish check', presetCriteria('publish'), { kinds: ['archive'] });
    expect(run.prisma.included + run.prisma.excluded).toBe(run.prisma.screened);
    expect(run.prisma.screened).toBe(ITEMS.length);
    expect(run.prisma.identified).toBe(nb.corpus.sources.length);
    expect(run.prisma.byReason.reduce((n, r) => n + r.n, 0)).toBe(run.prisma.excluded);
  });

  it('supports every criterion operator', () => {
    const all: ReturnType<typeof presetCriteria> = [
      { id: 'a', label: 'is', field: 'Access', op: 'is', value: 'public', role: 'include', enabled: true },
      { id: 'b', label: 'is-not', field: 'Verification', op: 'is-not', value: 'unverified', role: 'include', enabled: true },
      { id: 'c', label: 'contains', field: 'Tags', op: 'contains', value: 'proverb', role: 'include', enabled: true },
      { id: 'd', label: 'gte', field: 'Endorsements', op: 'gte', value: 10, role: 'include', enabled: true },
      { id: 'e', label: 'lte', field: 'Words', op: 'lte', value: 100000, role: 'include', enabled: true },
      { id: 'f', label: 'truthy', field: 'Consent', op: 'truthy', value: true, role: 'include', enabled: true },
      { id: 'g', label: 'falsy', field: 'Has video', op: 'falsy', value: false, role: 'include', enabled: true },
      { id: 'h', label: 'any-of', field: 'Access', op: 'any-of', value: 'public|community', role: 'include', enabled: true },
      { id: 'i', label: 'regex', field: 'Title', op: 'regex', value: 'motho', role: 'include', enabled: true },
      { id: 'j', label: 'text', field: 'text', op: 'contains', value: 'ubuntu', role: 'include', enabled: true },
    ];
    const run = screen(nb.corpus, 'Operator test', all, { kinds: ['archive'] });
    const verified = run.decisions.find((d) => d.sourceId === 'archive:t-verified')!;
    expect(verified.decision).toBe('include');
    expect(verified.completeness).toBe(1);
    expect(verified.checks.every((c) => c.passed)).toBe(true);
  });

  it('records a human override with a reason and recomputes counts', () => {
    let run = screen(nb.corpus, 'Publish check', presetCriteria('publish'), { kinds: ['archive'] });
    const before = run.prisma.included;
    run = applyOverride(run, 'archive:t-noconsent', 'include', 'Speaker re-consented on video, ref 2026-14', 'Nkosi (custodian)');
    expect(run.prisma.included).toBe(before + 1);
    expect(run.prisma.overridden).toBe(1);
    const d = run.decisions.find((x) => x.sourceId === 'archive:t-noconsent')!;
    expect(d.override?.by).toBe('Nkosi (custodian)');
    expect(d.override?.reason).toContain('2026-14');
    expect(d.override?.at).toBeTruthy();
  });

  it('builds an extraction matrix from the corpus\'s own shared fact keys', () => {
    const run = screen(nb.corpus, 'Publish check', presetCriteria('consent-audit'), { kinds: ['archive'] });
    expect(run.matrix.columns.length).toBeGreaterThan(0);
    expect(run.matrix.columns.every((c) => c.label.length > 0)).toBe(true);
    for (const row of run.matrix.rows) {
      expect(row.title.length).toBeGreaterThan(0);
      for (const col of run.matrix.columns) expect(col.id in row.cells).toBe(true);
    }
  });

  it('escapes CSV correctly (commas, quotes, newlines)', () => {
    const run = screen(nb.corpus, 'Publish check', presetCriteria('publish'), { kinds: ['archive'] });
    const csv = screeningToCsv(run);
    expect(csv.split('\n')[0]).toContain('Decision');
    expect(csv.split('\n').length).toBe(run.decisions.length + 1);

    const matrixCsv = toCsv(run.matrix);
    expect(matrixCsv.split('\n')[0].startsWith('Source')).toBe(true);
    // A value containing a comma must be quoted.
    const tricky = toCsv({
      columns: [{ id: 'c0', label: 'Notes' }],
      rows: [{ sourceId: 'x', title: 'A, B', route: '#/x', cells: { c0: 'He said "yes", twice' } }],
    });
    expect(tricky).toContain('"A, B"');
    expect(tricky).toContain('"He said ""yes"", twice"');
  });

  it('screens the whole notebook, not just the archive', () => {
    const run = screen(nb.corpus, 'Everything', presetCriteria('pack'));
    expect(run.decisions.length).toBe(nb.corpus.sources.length);
  });
});

describe('Ingqondo · studio outputs', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);

  it('extracts topics with real terms, weights and clickable queries', () => {
    const topics = extractTopics(nb.corpus, { max: 8 });
    expect(topics.length).toBeGreaterThan(2);
    for (const t of topics) {
      expect(t.label.length).toBeGreaterThan(1);
      expect(t.terms.length).toBeGreaterThan(0);
      expect(t.weight).toBeGreaterThan(0);
      expect(t.sourceIds.length).toBeGreaterThan(0);
      expect(t.query.length).toBeGreaterThan(5);
      expect(t.color).toMatch(/^#/);
    }
  });

  it('builds a mind map whose nodes fire real chat queries', () => {
    const map = buildMindMap(nb.corpus, 'My notebook');
    expect(map.id).toBe('root');
    expect(map.children.length).toBeGreaterThan(0);
    for (const branch of map.children) {
      expect(branch.query.length).toBeGreaterThan(5);
      for (const leaf of branch.children) {
        expect(leaf.route?.startsWith('#/')).toBe(true);
        // Every leaf query must actually retrieve something.
        const res = retrieve(nb.corpus, leaf.query, { k: 3 });
        expect(res.hits.length).toBeGreaterThan(0);
      }
    }
  });

  it('builds a chronologically sorted timeline from real dates', () => {
    const tl = buildTimeline(nb.corpus);
    expect(tl.length).toBeGreaterThan(0);
    const years = tl.map((t) => t.year);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    for (const t of tl) {
      expect(t.year).toBeGreaterThanOrEqual(1400);
      expect(t.year).toBeLessThanOrEqual(2100);
      expect(t.route.startsWith('#/')).toBe(true);
    }
    // A known dated work must appear.
    const plaatje = ALL_LIBRARY_WORKS.find((w) => /plaatje/i.test(w.author))!;
    expect(tl.some((t) => t.year === plaatje.year)).toBe(true);
  });

  it('makes flashcards whose backs come from the corpus', () => {
    const cards = buildFlashcards(nb.corpus, { max: 20 });
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) {
      expect(c.front.length).toBeGreaterThan(1);
      expect(c.back.length).toBeGreaterThan(1);
      expect([1, 2, 3]).toContain(c.difficulty);
      expect(c.cite.route.startsWith('#/')).toBe(true);
      expect(c.cite.trust.length).toBeGreaterThan(0);
    }
    expect(cards.some((c) => c.kind === 'term')).toBe(true);
  });

  it('filters flashcards by difficulty', () => {
    const easy = buildFlashcards(nb.corpus, { max: 10, difficulty: 1 });
    expect(easy.every((c) => c.difficulty === 1)).toBe(true);
  });

  it('builds quiz distractors out of REAL values from other sources', () => {
    const quiz = buildQuiz(nb.corpus, { count: 8 });
    expect(quiz.questions.length).toBeGreaterThan(0);
    for (const q of quiz.questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.options.filter((o) => o.correct).length).toBe(1);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size).toBe(q.options.length);
      expect(q.explain.length).toBeGreaterThan(10);
      expect(q.cite.route.startsWith('#/')).toBe(true);
      // Every distractor must be a real value that exists somewhere in the corpus.
      for (const o of q.options.filter((x) => !x.correct)) {
        expect(o.from, 'distractor without provenance').toBeTruthy();
        const src = nb.corpus.sources.find((s) => s.title === o.from);
        expect(src, `distractor source ${o.from} not in corpus`).toBeDefined();
        const found = Object.values(src!.facts).some((v) => String(v).toLowerCase() === o.text.toLowerCase());
        expect(found, `distractor "${o.text}" is not a real value from ${o.from}`).toBe(true);
      }
    }
  });

  it('scripts audio overviews in all four formats, quoting only real passages', () => {
    for (const format of Object.keys(AUDIO_FORMAT_INFO) as (keyof typeof AUDIO_FORMAT_INFO)[]) {
      const a = buildAudioOverview(nb.corpus, { format, focus: 'lobola' });
      expect(a.format).toBe(format);
      expect(a.turns.length).toBeGreaterThan(2);
      expect(a.words).toBeGreaterThan(20);
      expect(a.estimatedSeconds).toBeGreaterThan(0);
      for (const t of a.turns) {
        expect(['A', 'B']).toContain(t.speaker);
        expect(t.name).toBeTruthy();
        expect(t.text.length).toBeGreaterThan(0);
        if (t.cite) {
          const span = nb.corpus.span(t.cite.spanId);
          expect(span, `audio citation ${t.cite.spanId} does not resolve`).toBeDefined();
          // The quoted text must literally appear in the source span.
          const quoted = t.text.match(/“([^”]+)”/)?.[1];
          if (quoted) {
            const needle = quoted.replace(/…$/, '').slice(0, 40);
            expect(span!.text.replace(/\s+/g, ' ')).toContain(needle.replace(/\s+/g, ' '));
          }
        }
      }
    }
  });

  it('alternates hosts so the podcast has two distinguishable voices', () => {
    const a = buildAudioOverview(nb.corpus, { format: 'debate', focus: 'food' });
    const speakers = a.turns.map((t) => t.speaker);
    expect(new Set(speakers).size).toBe(2);
    let switches = 0;
    for (let i = 1; i < speakers.length; i++) if (speakers[i] !== speakers[i - 1]) switches++;
    expect(switches).toBeGreaterThan(1);
  });

  it('writes a study guide whose every point is cited', () => {
    const sg = buildStudyGuide(nb.corpus, 'Heritage study guide');
    expect(sg.sections.length).toBeGreaterThan(0);
    for (const sec of sg.sections) {
      expect(sec.points.length).toBeGreaterThan(0);
      for (const p of sec.points) {
        expect(p.cite.title.length).toBeGreaterThan(0);
        expect(p.cite.route.startsWith('#/')).toBe(true);
        expect(p.text.length).toBeGreaterThan(10);
      }
    }
    expect(sg.markdown).toContain('# Heritage study guide');
    expect(sg.markdown).toContain('## Sources');
    expect(sg.sources.length).toBeGreaterThan(0);
  });

  it('writes a briefing that names real governance gaps', () => {
    const b = buildBriefing(nb.corpus, 'Notebook briefing');
    expect(b.statistics.length).toBeGreaterThan(0);
    expect(b.executiveSummary.length).toBeGreaterThan(40);
    // Our fixture set deliberately contains an unconsented and unverified item.
    expect(b.gaps.join(' ')).toMatch(/consent|verif/i);
    expect(b.recommendedActions.length).toBeGreaterThan(0);
    expect(b.markdown).toContain('## Gaps & risks');
  });

  it('builds a slide deck that starts with a title and ends with sources', () => {
    const slides = buildSlides(nb.corpus, 'Heritage deck');
    expect(slides.length).toBeGreaterThanOrEqual(3);
    expect(slides[0].kind).toBe('title');
    expect(slides[slides.length - 1].kind).toBe('sources');
    expect(slides.every((s) => s.bullets.length > 0)).toBe(true);
  });

  it('summarises extractively — every sentence is verbatim from a source', () => {
    const nb2 = nb;
    const summary = summarize(nb2.corpus, undefined, 4);
    expect(summary.length).toBeGreaterThan(20);
    const parts = summary.split(/(?<=[.!?])\s+/).filter((p) => p.length > 20);
    for (const p of parts) {
      const needle = p.replace(/\s+/g, ' ').slice(0, 45);
      const found = nb2.corpus.sources.some((s) => s.text.replace(/\s+/g, ' ').includes(needle));
      expect(found, `summary sentence not verbatim: ${needle}`).toBe(true);
    }
  });
});

describe('Ingqondo · composition copilot', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);
  const model = nb.model;

  it('trains an n-gram model over the corpus vocabulary', () => {
    expect(model.trained).toBeGreaterThan(10000);
    expect(model.vocabularySize).toBeGreaterThan(2000);
    expect(model.has('cattle')).toBe(true);
    expect(model.frequency('cattle')).toBeGreaterThan(1);
    expect(model.has('qwertyuiopzxc')).toBe(false);
  });

  it('ranks a real continuation above a made-up one', () => {
    const real = model.probability(['samp', 'and'], 'beans');
    const fake = model.probability(['samp', 'and'], 'xylophone');
    expect(real).toBeGreaterThan(fake);
  });

  it('suggests completions that are attested in the notebook', () => {
    const c = complete(nb.corpus, model, 'The samp and beans are', 5);
    expect(c.length).toBeGreaterThan(0);
    for (const s of c) {
      expect(s.text.length).toBeGreaterThan(0);
      expect(s.why.length).toBeGreaterThan(0);
      if (s.cite) expect(s.cite.route.startsWith('#/')).toBe(true);
    }
  });

  it('offers the gloss when the writer types an attested term', () => {
    const phrase = PHRASES.find((p) => p.lang === 'zu' && p.note === undefined)!;
    const c = complete(nb.corpus, model, `We say ${phrase.text}`, 8);
    expect(c.some((x) => x.kind === 'gloss')).toBe(true);
    const gloss = c.find((x) => x.kind === 'gloss')!;
    expect(gloss.text).toContain(phrase.english);
  });

  it('computes Damerau–Levenshtein distance including transpositions', () => {
    expect(editDistance('cattle', 'cattle')).toBe(0);
    expect(editDistance('cattle', 'catle')).toBe(1);
    expect(editDistance('cattle', 'ctatle')).toBe(1); // transposition
    expect(editDistance('cattle', 'kettle')).toBe(2);
    expect(editDistance('cattle', 'morabaraba')).toBeGreaterThan(4);
  });

  it('generates diacritic variants that are phonemically distinct words', () => {
    const v = diacriticVariants('thopo');
    expect(v).toContain('ṱhopo');
    const s = diacriticVariants('sego');
    expect(s).toContain('šego');
  });

  it('catches a dropped diacritic and cites where the correct form lives', () => {
    const corrections = suggestCorrections(nb.corpus, model, 'Thopo le segofatšo di tla go wena', 8);
    const thopo = corrections.find((c) => c.from === 'Thopo');
    const sego = corrections.find((c) => c.from === 'segofatšo');
    expect(thopo, `expected a fix for Thopo, got ${JSON.stringify(corrections.map((c) => c.to))}`).toBeDefined();
    expect(thopo!.to).toBe('Ṱhopo');
    expect(thopo!.kind).toBe('diacritic');
    expect(thopo!.confidence).toBeGreaterThan(0.9);
    expect(thopo!.reason).toMatch(/diacritic|phonemic/i);
    expect(thopo!.cite?.title).toContain('Sepedi');
    expect(sego, 'expected a fix for segofatšo').toBeDefined();
    expect(sego!.to).toBe('šegofatšo');
    expect(sego!.kind).toBe('diacritic');
  });

  it('suggests a real spelling for a word that is not in the vocabulary', () => {
    const corrections = suggestCorrections(nb.corpus, model, 'The catlle are counted at the kraal', 5);
    const fix = corrections.find((c) => c.from.toLowerCase() === 'catlle');
    expect(fix).toBeDefined();
    expect(fix!.to.toLowerCase()).toBe('cattle');
    expect(fix!.kind).toBe('spelling');
  });

  it('preserves capitalisation when correcting', () => {
    const corrections = suggestCorrections(nb.corpus, model, 'Catlle are here', 5);
    const fix = corrections.find((c) => c.from === 'Catlle');
    if (fix) expect(fix.to[0]).toBe(fix.to[0].toUpperCase());
  });

  it('surfaces respect-register hints without rewriting the author', () => {
    const hints = registerHints(nb.corpus, 'Hey give me the story of the old man who is dead');
    expect(hints.length).toBeGreaterThan(0);
    for (const h of hints) {
      expect(h.found.length).toBeGreaterThan(0);
      expect(h.suggest.length).toBeGreaterThan(0);
      expect(h.why.length).toBeGreaterThan(10);
    }
    expect(hints.some((h) => /ngicela|kopa|humbela/i.test(h.suggest))).toBe(true);
  });

  it('diffs words and merges a delete+insert into a replace', () => {
    const ops = diffWords('the cattle are counted', 'the cows are counted');
    expect(ops.some((o) => o.type === 'replace' && o.a === 'cattle' && o.b === 'cows')).toBe(true);
    expect(ops.filter((o) => o.type === 'same').length).toBe(3);
  });

  it('explains an edit in terms of grounding, not style', () => {
    const notes = explainEdit(nb.corpus, 'the cattle are counted', 'the cattle and the cows are counted at the kraal');
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.join(' ')).toMatch(/attested|length|diacritic|vocabulary/i);
    expect(explainEdit(nb.corpus, 'same text', 'same text')).toEqual(['No change.']);
  });

  describe('pre-publish review', () => {
    const good = {
      title: 'Gogo Nomvula on the harvest',
      description: 'An oral history about the 1972 harvest in the Eastern Cape.',
      transcript: 'We planted in September and the rain came early that year, so the sorghum was tall.',
      translation: 'We planted in September…',
      speaker: 'Nomvula Khumalo',
      region: 'Eastern Cape',
      lang: 'xh',
      tags: ['harvest', 'family'],
      access: 'public' as const,
      consent: { speakerConsented: true, recordedBy: 'Sipho', date: NOW },
      audioSeconds: 240,
    };

    it('passes a well-formed submission', () => {
      const r = reviewSubmission(good);
      expect(r.verdict).toBe('ready');
      expect(r.issues.filter((i) => i.severity === 'blocker').length).toBe(0);
      expect(r.passed.length).toBeGreaterThan(3);
      expect(r.score).toBeGreaterThan(50);
    });

    it('hard-blocks a submission with no consent', () => {
      const r = reviewSubmission({ ...good, consent: { speakerConsented: false, recordedBy: '', date: NOW } });
      expect(r.verdict).toBe('blocked');
      expect(r.score).toBe(0);
      expect(r.issues.some((i) => i.severity === 'blocker' && i.id === 'consent')).toBe(true);
      expect(r.issues.some((i) => i.id === 'consent-by')).toBe(true);
      expect(r.issues.some((i) => i.id === 'public-consent')).toBe(true);
    });

    it('warns about restricted content at a public access level', () => {
      const r = reviewSubmission({ ...good, transcript: 'This describes the ulwaluko initiation school and sacred ancestral ritual.' });
      expect(r.issues.some((i) => i.id === 'sacred' && i.severity === 'warning')).toBe(true);
      const restricted = reviewSubmission({ ...good, transcript: 'ulwaluko initiation school', access: 'restricted' });
      expect(restricted.issues.some((i) => i.id === 'sacred')).toBe(false);
    });

    it('flags a possible minor speaker', () => {
      const r = reviewSubmission({ ...good, transcript: 'The child in grade 5 told us this song at school.' });
      expect(r.issues.some((i) => i.id === 'minor')).toBe(true);
    });

    it('warns about audio with no transcript and about oversize packs', () => {
      const r = reviewSubmission({ ...good, transcript: '', description: 'short', audioSeconds: 1500 });
      expect(r.issues.some((i) => i.id === 'text')).toBe(true);
      expect(r.issues.some((i) => i.id === 'size')).toBe(true);
    });

    it('notes a missing translation without blocking', () => {
      const r = reviewSubmission({ ...good, translation: '' });
      const t = r.issues.find((i) => i.id === 'translation');
      expect(t?.severity).toBe('note');
      expect(r.verdict).not.toBe('blocked');
    });
  });
});

describe('Ingqondo · pack designer & screen forge', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);

  it('parses culture, language, category, audience and requested blocks from a prompt', () => {
    const i = parsePrompt('Make a quiz screen about Zulu lobola ceremonies for grade 5 learners with a checklist and timeline');
    expect(i.culture).toMatch(/zulu/i);
    expect(i.lang).toBe('zu');
    expect(i.category).toBe('ceremonies');
    expect(i.audience).toMatch(/grade 5/i);
    expect(i.blocks).toContain('quiz');
    expect(i.blocks).toContain('checklist');
    expect(i.blocks).toContain('timeline');
    expect(i.keywords.length).toBeGreaterThan(0);
  });

  it('infers a category from subject words alone', () => {
    expect(parsePrompt('how to cook umngqusho').category).toBe('food');
    expect(parsePrompt('the story of the trickster').category).toBe('stories');
    expect(parsePrompt('how to play morabaraba').category).toBe('games');
    expect(parsePrompt('zulu beadwork and dress').category).toBe('crafts');
  });

  it('shows its work as a build plan before generating', () => {
    const plan = planFor('A Setswana wedding checklist for teachers');
    expect(plan.length).toBe(5);
    expect(plan[0].detail).toMatch(/tswana/i);
    expect(plan.every((p) => p.step.length > 0 && p.detail.length > 0)).toBe(true);
  });

  it('generates a working screen whose every content block is cited', () => {
    const spec = designScreen(nb.corpus, 'A screen about Zulu lobola ceremonies for learners');
    expect(spec.blocks.length).toBeGreaterThanOrEqual(4);
    expect(spec.blocks[0].type).toBe('hero');
    expect(spec.sourceIds.length).toBeGreaterThan(0);
    expect(spec.theme.gradient).toMatch(/linear-gradient/);
    expect(spec.intent.culture).toMatch(/zulu/i);

    let cited = 0;
    for (const b of spec.blocks) {
      if (b.type === 'text') {
        expect(b.cite).toBeDefined();
        expect(nb.corpus.span(b.cite!.spanId)).toBeDefined();
        cited++;
      }
      if (b.type === 'steps') {
        for (const s of b.items) {
          expect(nb.corpus.span(s.cite.spanId)).toBeDefined();
          cited++;
        }
        expect(b.items.map((s) => s.n)).toEqual(b.items.map((_, i) => i + 1));
      }
      if (b.type === 'facts') expect(b.items.length).toBeGreaterThan(0);
      if (b.type === 'quiz') expect(b.questions.length).toBeGreaterThan(0);
      if (b.type === 'sources') expect(b.items.every((s) => s.route.startsWith('#/'))).toBe(true);
    }
    expect(cited).toBeGreaterThan(0);
    // Always closes the loop with sources + a contribution invitation.
    expect(spec.blocks.some((b) => b.type === 'sources')).toBe(true);
    expect(spec.blocks.some((b) => b.type === 'contribute')).toBe(true);
  });

  it('puts steps in document order and adds cook timers for recipes', () => {
    const spec = designScreen(nb.corpus, 'How to cook umngqusho step by step');
    const steps = spec.blocks.find((b) => b.type === 'steps');
    expect(steps).toBeDefined();
    if (steps?.type === 'steps') {
      expect(steps.items.length).toBeGreaterThanOrEqual(2);
      const orders = steps.items.map((s) => nb.corpus.span(s.cite.spanId)!.order);
      expect([...orders].sort((a, b) => a - b)).toEqual(orders);
    }
  });

  it('iterates conversationally: add, remove, retarget, reorder, trim, expand', () => {
    let spec = designScreen(nb.corpus, 'A screen showing the lobola steps');
    expect(spec.blocks.some((b) => b.type === 'quiz')).toBe(false);
    const add = refineScreen(nb.corpus, spec, 'add a quiz');
    expect(add.applied).toBe(true);
    expect(add.change).toMatch(/quiz/i);
    expect(add.spec.blocks.some((b) => b.type === 'quiz')).toBe(true);
    spec = add.spec;

    const remove = refineScreen(nb.corpus, spec, 'remove the quiz');
    expect(remove.applied).toBe(true);
    expect(remove.spec.blocks.some((b) => b.type === 'quiz')).toBe(false);

    const retarget = refineScreen(nb.corpus, spec, 'make it for grade 3 learners');
    expect(retarget.applied).toBe(true);
    expect(retarget.spec.intent.audience).toMatch(/grade 3/i);

    const focus = refineScreen(nb.corpus, spec, 'focus on amaXhosa');
    expect(focus.applied).toBe(true);

    const trim = refineScreen(nb.corpus, spec, 'make it shorter');
    expect(trim.applied).toBe(true);
    expect(trim.spec.blocks.length).toBeLessThanOrEqual(spec.blocks.length);

    const unknown = refineScreen(nb.corpus, spec, 'please transmogrify the substrate');
    expect(unknown.applied).toBe(false);
    expect(unknown.change).toMatch(/did not recognise/i);
  });

  it('does not add a block that is already present', () => {
    const spec = designScreen(nb.corpus, 'A lobola screen with a quiz');
    const again = refineScreen(nb.corpus, spec, 'add a quiz');
    expect(again.applied).toBe(false);
    expect(again.change).toMatch(/already/i);
  });

  it('round-trips a spec through JSON so it can be forked and shared', () => {
    const spec = designScreen(nb.corpus, 'A screen about heritage games');
    const json = JSON.stringify(spec);
    const back = JSON.parse(json);
    expect(back.id).toBe(spec.id);
    expect(back.blocks.length).toBe(spec.blocks.length);
  });

  it('plans a .dhpack export and refuses items that may not leave the device', () => {
    const spec = designScreen(nb.corpus, 'A screen about lobola and harvest songs');
    const plan = packPlanFor(nb.corpus, spec);
    for (const p of plan) {
      expect(p.reason.length).toBeGreaterThan(0);
      if (p.source.access === 'restricted' || p.source.access === 'family') expect(p.eligible).toBe(false);
    }
  });

  it('suggests real topics from the notebook as starting prompts', () => {
    const s = topicSuggestions(nb.corpus, 5);
    expect(s.length).toBeGreaterThan(0);
    for (const t of s) {
      expect(t.prompt.length).toBeGreaterThan(10);
      expect(parsePrompt(t.prompt).keywords.length).toBeGreaterThan(0);
    }
  });
});

describe('Ingqondo · pattern studio', () => {
  it('chooses bead colours from prompt meaning and explains each choice', () => {
    const { spec, reading } = patternFromText('a love letter for our marriage');
    expect(spec.grid.length).toBe(spec.cols * spec.rows);
    expect(reading.rationale.length).toBeGreaterThan(0);
    // Red = love, black = marriage in the documented vocabulary.
    expect(reading.rationale.some((r) => r.color.name === 'Red' && /love|passion/i.test(r.note))).toBe(true);
    expect(reading.rationale.some((r) => r.color.name === 'Black' && /marriage/i.test(r.note))).toBe(true);
    expect(reading.caveat).toMatch(/varies|region|combination/i);
    expect(reading.dominant[0].pct).toBeGreaterThan(0);
  });

  it('never presents colour meaning as a fixed code', () => {
    const { reading } = patternFromText('anger and sorrow');
    expect(reading.meanings.some((m) => m.negative)).toBe(true);
    expect(reading.caveat.length).toBeGreaterThan(50);
  });

  it('generates a symmetric panel in every motif', () => {
    for (const motif of ['diamond', 'chevron', 'zigzag', 'triangles', 'bars', 'cross', 'border', 'field'] as const) {
      const spec = generatePattern({ cols: 12, rows: 8, palette: [2, 1, 0, 5], motif, symmetric: true });
      expect(spec.motif).toBe(motif);
      expect(spec.grid.length).toBe(96);
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 12; c++)
          expect(spec.grid[r * 12 + c]).toBe(spec.grid[r * 12 + (11 - c)]);
    }
  });

  it('is deterministic for a given seed', () => {
    const a = generatePattern({ palette: [2, 1, 0], motif: 'diamond', seed: 'same' });
    const b = generatePattern({ palette: [2, 1, 0], motif: 'diamond', seed: 'same' });
    expect(a.grid).toEqual(b.grid);
  });

  it('converts a synthetic sketch image onto the bead grid', () => {
    // Build a 24x16 RGBA image: red diamond on white paper.
    const w = 24;
    const h = 16;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const d = Math.abs(x - 11.5) / 11.5 + Math.abs(y - 7.5) / 7.5;
        const inside = d < 0.6;
        data[i] = inside ? 192 : 255;
        data[i + 1] = inside ? 57 : 255;
        data[i + 2] = inside ? 43 : 255;
        data[i + 3] = 255;
      }
    }
    const { spec, coverage } = patternFromImage({ width: w, height: h, data }, { cols: 12, rows: 8 });
    expect(spec.grid.length).toBe(96);
    expect(coverage).toBeGreaterThan(0.2);
    expect(coverage).toBeLessThanOrEqual(1);
    // Red (id 2) must be detected as the dominant bead.
    expect(spec.palette).toContain(2);
    // White paper becomes empty ground, not white beads.
    expect(spec.grid.filter((v) => v === -1).length).toBeGreaterThan(0);
  });

  it('recognises which motif a grid most resembles', () => {
    const diamond = generatePattern({ cols: 12, rows: 8, palette: [2, 1, 0], motif: 'diamond', symmetric: false });
    const detected = detectMotif(diamond);
    expect(detected[0].motif).toBe('diamond');
    expect(detected[0].confidence).toBeGreaterThan(0.8);
    expect(detected.length).toBe(8);
  });

  it('derives a culture theme from the culture profile colour', () => {
    for (const c of CULTURES.slice(0, 5)) {
      const theme = themeForCulture(c.id);
      expect(theme.palette.length).toBeGreaterThan(0);
      expect(theme.palette.every((p) => p >= 0 && p < 7)).toBe(true);
      expect(theme.rationale).toContain(c.name);
      expect(theme.gradient).toMatch(/linear-gradient/);
    }
  });

  it('round-trips a pattern through the compact text format', () => {
    const spec = generatePattern({ cols: 12, rows: 8, palette: [2, 1, 0], motif: 'chevron' });
    const text = patternToText(spec);
    expect(text.startsWith('dhbead v1 12x8 motif=chevron')).toBe(true);
    const back = patternFromText_(text);
    expect(back).toBeDefined();
    expect(back!.grid).toEqual(spec.grid);
    expect(back!.motif).toBe('chevron');
  });

  it('renders valid SVG with one element per bead', () => {
    const spec = generatePattern({ cols: 6, rows: 4, palette: [2, 0], motif: 'bars' });
    const svg = patternToSvg(spec, 10);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    const beads = spec.grid.filter((v) => v >= 0).length;
    expect((svg.match(/<rect /g) ?? []).length).toBe(beads + 1); // +1 background
  });
});

describe('Ingqondo · cloud grounding safety', () => {
  const nb = buildNotebook(ITEMS, QUESTIONS);
  const passages = buildContext(nb.corpus, 'What is ilobolo?');

  it('builds a numbered context from real retrieved spans', () => {
    expect(passages.length).toBeGreaterThan(0);
    for (let i = 0; i < passages.length; i++) {
      expect(passages[i].n).toBe(i + 1);
      expect(nb.corpus.span(passages[i].spanId)).toBeDefined();
      expect(passages[i].trust.length).toBeGreaterThan(0);
      expect(passages[i].route.startsWith('#/')).toBe(true);
    }
  });

  it('instructs the model to refuse rather than invent', () => {
    expect(SYSTEM_INSTRUCTIONS).toContain('NOT_IN_SOURCES');
    expect(SYSTEM_INSTRUCTIONS).toMatch(/diacritic/i);
    expect(SYSTEM_INSTRUCTIONS).toMatch(/never state a cultural practice as universal/i);
  });

  it('forbids the model from composing prose in a South African language', () => {
    // This is the guardrail that makes cloud mode compatible with the decision
    // recorded in docs/10 ("Generative-AI chat in SA languages" deliberately not
    // copied). The model may quote SA-language text; it may never write it.
    expect(SYSTEM_INSTRUCTIONS).toMatch(/NEVER compose a sentence yourself in isiZulu/);
    for (const lang of ['isiZulu', 'isiXhosa', 'Sepedi', 'Setswana', 'Sesotho', 'Tshivenda', 'Xitsonga', 'siSwati', 'isiNdebele', 'Afrikaans']) {
      expect(SYSTEM_INSTRUCTIONS, `${lang} must be covered by the no-composition rule`).toContain(lang);
    }
    expect(SYSTEM_INSTRUCTIONS).toMatch(/ONLY inside quotation marks/);
    expect(SYSTEM_INSTRUCTIONS).toMatch(/character-for-character/);
    expect(SYSTEM_INSTRUCTIONS).toMatch(/undetectable/i);
  });

  it('accepts a fully cited answer', () => {
    const text = `Ilobolo is a covenant between families [1]. The delegation presents a gate-opening token [2]. It is not a purchase [1].`;
    const v = validateAnswer(text, passages, 'What is ilobolo?');
    expect(v.ok).toBe(true);
    expect(v.issues.length).toBe(0);
    expect(v.groundedRatio).toBe(1);
    expect(v.citations.length).toBe(3);
  });

  it('rejects a citation to a passage that was never supplied', () => {
    const text = `Ilobolo is a covenant [1]. It involves 47 cattle [${passages.length + 9}].`;
    const v = validateAnswer(text, passages, 'What is ilobolo?');
    expect(v.ok).toBe(false);
    expect(v.issues.some((i) => i.kind === 'unknown-citation')).toBe(true);
  });

  it('rejects uncited sentences', () => {
    const text = `Ilobolo is a covenant between families [1]. In practice most families today pay in cash and it happens on a Saturday.`;
    const v = validateAnswer(text, passages, 'What is ilobolo?');
    expect(v.ok).toBe(false);
    expect(v.issues.some((i) => i.kind === 'uncited-sentence')).toBe(true);
    expect(v.groundedRatio).toBeLessThan(1);
  });

  it('rejects a figure that appears in no supplied passage', () => {
    const text = `Ilobolo is a covenant [1]. The standard amount is 8471 cattle [2].`;
    const v = validateAnswer(text, passages, 'What is ilobolo?');
    expect(v.issues.some((i) => i.kind === 'invented-number')).toBe(true);
    expect(v.ok).toBe(false);
  });

  it('rejects a model that refuses and then answers anyway', () => {
    const text = `NOT_IN_SOURCES. But actually ilobolo is a bride price of cattle paid by the groom [1]. And it is universal across all cultures [1]. And it is fixed by law [1].`;
    const v = validateAnswer(text, passages, 'What is ilobolo?');
    expect(v.issues.some((i) => i.kind === 'refusal-not-honoured')).toBe(true);
    expect(v.ok).toBe(false);
  });

  it('detects a dropped diacritic that changed the word', () => {
    const text = `The word is thopo and it means something [1].`;
    const v = validateAnswer(text, passages, 'What does ṱhopo mean?');
    expect(v.issues.some((i) => i.kind === 'diacritic-loss')).toBe(true);
  });

  it('falls back to the on-device answer when there is no evidence', async () => {
    const res = await ask(nb.corpus, 'What is the airspeed velocity of an unladen European swallow?', { localOnly: true });
    expect(res.mode).toBe('on-device');
    expect(res.answer.grounded).toBe(false);
    expect(res.answer.citations.length).toBe(0);
  });

  it('runs on-device by default when no provider is configured', async () => {
    const res = await ask(nb.corpus, 'What is ilobolo?', { localOnly: true });
    expect(res.mode).toBe('on-device');
    expect(res.answer.grounded).toBe(true);
    expect(res.answer.citations.length).toBeGreaterThan(0);
  });
});
