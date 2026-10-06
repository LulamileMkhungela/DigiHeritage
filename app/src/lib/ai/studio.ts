/**
 * Studio — the generative output panel, in the NotebookLM sense: everything
 * here is derived from the same cited corpus as the chat, so a mind map node,
 * a flashcard, a quiz distractor and a podcast line all trace back to a span
 * the user can open.
 *
 * Nothing is invented. A quiz distractor is a *real* value from a *different*
 * source. A podcast line is a *real* quote. That constraint is what makes
 * generated study material safe for a language learners cannot yet fact-check.
 */
import type { Corpus, Source, Span } from './corpus';
import { SOURCE_KIND_INFO, TRUST_LABEL } from './corpus';
import { retrieve } from './retrieve';
import { answerQuestion, toMarkdown, type GroundedAnswer } from './grounding';
import { clip, contentTokens, foldAccents, isStopword, tokenize } from './text';
import { seededRandom } from '../ids';

// ------------------------------------------------------------------ topics

export interface Topic {
  id: string;
  label: string;
  terms: string[];
  weight: number;
  sourceIds: string[];
  spanIds: string[];
  /** Query fired into the chat when the node is clicked. */
  query: string;
  color: string;
}

const TOPIC_COLORS = ['#b5432a', '#2f6f62', '#5b4a9e', '#c4511f', '#2c6aa0', '#7a6a1c', '#3f7f2f', '#8c2f5c', '#a0662a', '#1f5e8c'];

/** TF-IDF over spans, then greedy clustering on shared distinctive terms. */
export function extractTopics(corpus: Corpus, opts: { max?: number; sourceIds?: string[] } = {}): Topic[] {
  const max = opts.max ?? 10;
  const sources = opts.sourceIds ? corpus.sources.filter((s) => opts.sourceIds!.includes(s.id)) : corpus.sources;
  if (!sources.length) return [];

  const df = new Map<string, number>();
  const tf = new Map<string, Map<string, number>>(); // term -> sourceId -> count
  const spanOf = new Map<string, Span[]>(); // term -> spans

  for (const s of sources) {
    const local = new Map<string, number>();
    for (const sp of s.spans) {
      for (const t of sp.folded) {
        if (t.length < 4 || isStopword(t)) continue;
        local.set(t, (local.get(t) ?? 0) + 1);
        const list = spanOf.get(t) ?? [];
        if (list.length < 40) list.push(sp);
        spanOf.set(t, list);
      }
    }
    for (const [t, n] of local) {
      df.set(t, (df.get(t) ?? 0) + 1);
      const m = tf.get(t) ?? new Map<string, number>();
      m.set(s.id, (m.get(s.id) ?? 0) + n);
      tf.set(t, m);
    }
  }

  const N = sources.length;
  const scored = [...df.entries()]
    .filter(([, n]) => n >= 2 && n <= Math.max(4, N * 0.4))
    .map(([t, n]) => {
      const idf = Math.log(1 + N / n);
      const total = [...(tf.get(t)?.values() ?? [])].reduce((a, b) => a + b, 0);
      return { term: t, score: idf * Math.log(1 + total), df: n };
    })
    .sort((a, b) => b.score - a.score);

  const topics: Topic[] = [];
  const used = new Set<string>();
  for (const cand of scored) {
    if (topics.length >= max) break;
    if (used.has(cand.term)) continue;
    // Cluster: terms whose span sets overlap this term's spans.
    const seedSpans = new Set((spanOf.get(cand.term) ?? []).map((s) => s.id));
    const terms = [cand.term];
    used.add(cand.term);
    for (const other of scored.slice(0, 120)) {
      if (terms.length >= 5 || used.has(other.term)) continue;
      const spans = spanOf.get(other.term) ?? [];
      const overlap = spans.filter((s) => seedSpans.has(s.id)).length;
      if (overlap >= 2) {
        terms.push(other.term);
        used.add(other.term);
      }
    }
    const spans = (spanOf.get(cand.term) ?? []).filter((sp) => seedSpans.has(sp.id));
    const sourceIds = [...new Set(spans.map((sp) => sp.id.split('#')[0]))];
    topics.push({
      id: `t${topics.length}`,
      label: titleCase(terms.slice(0, 2).join(' ')),
      terms,
      weight: Math.round(cand.score * 10) / 10,
      sourceIds: sourceIds.slice(0, 12),
      spanIds: spans.slice(0, 12).map((s) => s.id),
      query: `What do the sources say about ${terms.slice(0, 2).join(' ')}?`,
      color: TOPIC_COLORS[topics.length % TOPIC_COLORS.length],
    });
  }
  return topics;
}

function titleCase(s: string): string {
  return s.replace(/\b([a-zǀǁǂǃ])/g, (_, c) => c.toUpperCase());
}

// ------------------------------------------------------------------ mind map

export interface MindNode {
  id: string;
  label: string;
  query: string;
  depth: number;
  emoji?: string;
  color: string;
  children: MindNode[];
  /** Citation route, when the node maps to one source. */
  route?: string;
  count?: number;
}

export function buildMindMap(corpus: Corpus, rootLabel: string, opts: { sourceIds?: string[]; maxTopics?: number } = {}): MindNode {
  const topics = extractTopics(corpus, { max: opts.maxTopics ?? 8, sourceIds: opts.sourceIds });
  const root: MindNode = {
    id: 'root',
    label: rootLabel,
    query: `Summarise everything about ${rootLabel}`,
    depth: 0,
    emoji: '🧠',
    color: '#7a2e0e',
    children: [],
    count: corpus.sources.length,
  };
  for (const t of topics) {
    const children: MindNode[] = [];
    for (const sid of t.sourceIds.slice(0, 4)) {
      const s = corpus.source(sid);
      if (!s) continue;
      children.push({
        id: `${t.id}-${s.id}`,
        label: clip(s.title, 34),
        query: `What does ${s.title} say about ${t.label}?`,
        depth: 2,
        emoji: SOURCE_KIND_INFO[s.kind].emoji,
        color: t.color,
        children: [],
        route: s.route,
      });
    }
    root.children.push({
      id: t.id,
      label: t.label,
      query: t.query,
      depth: 1,
      emoji: '🔎',
      color: t.color,
      children,
      count: t.sourceIds.length,
    });
  }
  return root;
}

// ------------------------------------------------------------------ timeline

export interface TimelineEntry {
  year: number;
  text: string;
  sourceTitle: string;
  route: string;
  spanId: string;
  kind: Source['kind'];
}

export function buildTimeline(corpus: Corpus, opts: { sourceIds?: string[] } = {}): TimelineEntry[] {
  const pool = opts.sourceIds ? corpus.sources.filter((s) => opts.sourceIds!.includes(s.id)) : corpus.sources;
  const seen = new Set<string>();
  const out: TimelineEntry[] = [];
  for (const s of pool) {
    for (const sp of s.spans) {
      if (!sp.year) continue;
      const key = `${sp.year}:${foldAccents(sp.text.slice(0, 40).toLowerCase())}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        year: sp.year,
        text: clip(sp.text, 200),
        sourceTitle: s.title,
        route: s.route,
        spanId: sp.id,
        kind: s.kind,
      });
    }
  }
  // Year of publication from facts is also a real date on the timeline.
  for (const s of pool) {
    const y = s.facts['Year'];
    if (typeof y === 'number' && y > 1400) {
      const key = `${y}:pub:${s.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ year: y, text: `${s.title} published`, sourceTitle: s.title, route: s.route, spanId: '', kind: s.kind });
      }
    }
  }
  return out.sort((a, b) => a.year - b.year);
}

// ------------------------------------------------------------------ FAQ

export interface FaqEntry {
  q: string;
  a: GroundedAnswer;
}

export function buildFaq(corpus: Corpus, opts: { sourceIds?: string[]; max?: number } = {}): FaqEntry[] {
  const topics = extractTopics(corpus, { max: opts.max ?? 6, sourceIds: opts.sourceIds });
  return topics
    .map((t) => ({ q: t.query, a: answerQuestion(corpus, t.query, { filter: opts.sourceIds ? { sourceIds: opts.sourceIds } : undefined, id: `faq-${t.id}` }) }))
    .filter((f) => f.a.grounded);
}

// ------------------------------------------------------------------ study guide

export interface StudySection {
  title: string;
  color: string;
  points: { text: string; cite: { n: number; title: string; label: string; route: string } }[];
  keyTerms: { term: string; gloss: string; lang?: string }[];
}

export interface StudyGuide {
  title: string;
  generatedAt: string;
  summary: string;
  sections: StudySection[];
  sources: { n: number; title: string; kind: Source['kind']; trust: string; route: string }[];
  markdown: string;
}

export function buildStudyGuide(corpus: Corpus, title: string, opts: { sourceIds?: string[] } = {}): StudyGuide {
  const filter = opts.sourceIds ? { sourceIds: opts.sourceIds } : undefined;
  const topics = extractTopics(corpus, { max: 8, sourceIds: opts.sourceIds });
  const sections: StudySection[] = [];
  const sourceSet = new Map<string, { n: number; title: string; kind: Source['kind']; trust: string; route: string }>();
  const answers: GroundedAnswer[] = [];

  for (const t of topics) {
    const a = answerQuestion(corpus, t.query, { filter, k: 6, id: `sg-${t.id}` });
    answers.push(a);
    const points: StudySection['points'] = [];
    for (const c of a.citations.slice(0, 4)) {
      sourceSet.set(c.sourceId, { n: sourceSet.size + 1, title: c.sourceTitle, kind: c.sourceKind, trust: c.trustLabel, route: c.route });
      points.push({
        text: clip(c.quote, 260),
        cite: { n: sourceSet.get(c.sourceId)!.n, title: c.sourceTitle, label: c.label, route: c.route },
      });
    }
    const keyTerms: StudySection['keyTerms'] = [];
    const pool = opts.sourceIds ? corpus.sources.filter((s) => opts.sourceIds!.includes(s.id)) : corpus.sources;
    for (const s of pool) {
      for (const sp of s.spans) {
        if (sp.term && sp.gloss && keyTerms.length < 4) {
          const hay = foldAccents(sp.text.toLowerCase());
          if (t.terms.some((x) => hay.includes(x))) keyTerms.push({ term: sp.term, gloss: sp.gloss, lang: s.lang });
        }
      }
      if (keyTerms.length >= 4) break;
    }
    if (points.length) sections.push({ title: t.label, color: t.color, points, keyTerms });
  }

  const summary = summarize(corpus, opts.sourceIds);
  const sources = [...sourceSet.values()];
  const md = [
    `# ${title}`,
    '',
    `_Generated ${new Date().toISOString().slice(0, 10)} from ${corpus.sources.length} sources in your notebook._`,
    '',
    '## Summary',
    '',
    summary,
    '',
    ...sections.flatMap((s) => [
      `## ${s.title}`,
      '',
      ...s.points.map((p) => `- ${p.text} — *${p.cite.title} · ${p.cite.label}*`),
      ...(s.keyTerms.length ? ['', '**Key terms**', ...s.keyTerms.map((k) => `- **${k.term}** — ${k.gloss}`)] : []),
      '',
    ]),
    '## Sources',
    '',
    ...sources.map((s) => `${s.n}. ${SOURCE_KIND_INFO[s.kind].emoji} ${s.title} (${s.trust}) ${s.route}`),
  ].join('\n');

  return { title, generatedAt: new Date().toISOString(), summary, sections, sources, markdown: md };
}

/** MMR over the corpus's most central sentences — an extractive summary that
 *  cannot hallucinate because every sentence is verbatim. */
export function summarize(corpus: Corpus, sourceIds?: string[], sentencesWanted = 4): string {
  const pool = sourceIds ? corpus.sources.filter((s) => sourceIds.includes(s.id)) : corpus.sources;
  if (!pool.length) return '';
  // Score sentences by term centrality within the pool.
  const df = new Map<string, number>();
  const spans: { s: Source; sp: Span }[] = [];
  for (const s of pool)
    for (const sp of s.spans) {
      spans.push({ s, sp });
      for (const t of new Set(sp.folded)) df.set(t, (df.get(t) ?? 0) + 1);
    }
  const scored = spans
    .map(({ s, sp }) => {
      let score = 0;
      const seen = new Set<string>();
      for (const t of sp.folded) {
        if (seen.has(t) || t.length < 4 || isStopword(t)) continue;
        seen.add(t);
        const n = df.get(t) ?? 0;
        // Terms present in several sources are the connective tissue.
        if (n >= 2 && n <= Math.max(4, pool.length * 0.4)) score += Math.log(1 + n) * 2;
        else if (n === 1) score += 0.4;
      }
      const words = tokenize(sp.text).length;
      // Prefer informative but readable lengths.
      const lenFactor = words >= 10 && words <= 42 ? 1.25 : words < 6 ? 0.4 : 0.8;
      const trust = 1 + (s.trust === 'custodian-verified' ? 0.25 : s.trust === 'curated' ? 0.15 : 0);
      return { s, sp, score: score * lenFactor * trust };
    })
    .sort((a, b) => b.score - a.score);

  const chosen: { s: Source; sp: Span }[] = [];
  for (const c of scored) {
    if (chosen.length >= sentencesWanted) break;
    const toks = new Set(c.sp.folded);
    let overlap = 0;
    for (const k of chosen) {
      const kt = new Set(k.sp.folded);
      let inter = 0;
      for (const t of toks) if (kt.has(t)) inter++;
      overlap = Math.max(overlap, inter / Math.max(1, Math.min(toks.size, kt.size)));
    }
    if (overlap > 0.6) continue;
    if (chosen.filter((k) => k.s.id === c.s.id).length >= 2) continue;
    chosen.push(c);
  }
  return chosen.map((c) => clip(c.sp.text, 300)).join(' ');
}

// ------------------------------------------------------------------ briefing

export interface BriefingDoc {
  title: string;
  generatedAt: string;
  executiveSummary: string;
  keyFindings: { text: string; source: string; route: string; trust: string }[];
  gaps: string[];
  recommendedActions: string[];
  statistics: { label: string; value: string | number }[];
  markdown: string;
}

export function buildBriefing(corpus: Corpus, title: string, opts: { sourceIds?: string[]; audience?: string } = {}): BriefingDoc {
  const stats = corpus.stats();
  const topics = extractTopics(corpus, { max: 6, sourceIds: opts.sourceIds });
  const pool = opts.sourceIds ? corpus.sources.filter((s) => opts.sourceIds!.includes(s.id)) : corpus.sources;

  const keyFindings = topics.slice(0, 5).map((t) => {
    const src = corpus.source(t.sourceIds[0]);
    const span = corpus.span(t.spanIds[0]);
    return {
      text: `${t.label}: ${clip(span?.text ?? t.query, 220)}`,
      source: src?.title ?? '—',
      route: src?.route ?? '',
      trust: src ? TRUST_LABEL[src.trust] : '',
    };
  });

  const unverified = pool.filter((s) => s.trust === 'unverified').length;
  const noTranscript = pool.filter((s) => s.facts['Has transcript'] === false).length;
  const noConsent = pool.filter((s) => s.facts['Consent'] === false).length;

  const gaps = [
    unverified ? `${unverified} source(s) carry no verification — they cannot yet be cited as evidence.` : '',
    noTranscript ? `${noTranscript} source(s) have audio but no transcript, so they are invisible to search and translation.` : '',
    noConsent ? `${noConsent} source(s) have no recorded speaker consent and must not be published.` : '',
    topics.length < 4 ? 'Fewer than four distinct topics — the notebook is thin. Record more before generating teaching material.' : '',
    langsGap(stats),
  ].filter(Boolean);

  const recommendedActions = [
    unverified ? `Take the ${unverified} unverified source(s) to the Verification Workbench and run the "Elder attestation queue" protocol.` : 'Verification backlog is clear.',
    noTranscript ? `Transcribe the ${noTranscript} audio-only source(s); a transcript makes them searchable, citable and translatable.` : '',
    gaps.length ? 'Run the Consensus Meter on any claim you intend to teach, and record the regional variation rather than flattening it.' : '',
    topics.length ? `Turn "${topics[0].label}" into flashcards — it is the strongest topic in this notebook.` : '',
  ].filter(Boolean);

  const executiveSummary =
    `This notebook holds ${pool.length} source(s) across ${stats.byKind.length} content types and roughly ${stats.words.toLocaleString('en-ZA')} indexed words. ` +
    `The dominant themes are ${topics.slice(0, 3).map((t) => t.label.toLowerCase()).join(', ') || 'not yet detectable'}. ` +
    summarize(corpus, opts.sourceIds, 2) +
    (opts.audience ? ` Prepared for ${opts.audience}.` : '');

  const statistics = [
    { label: 'Sources', value: pool.length },
    { label: 'Citable passages', value: pool.reduce((n, s) => n + s.spans.length, 0) },
    { label: 'Distinct topics', value: topics.length },
    { label: 'Custodian-verified', value: pool.filter((s) => s.trust === 'custodian-verified').length },
    { label: 'Unverified', value: unverified },
    { label: 'Missing consent', value: noConsent },
  ];

  const markdown = [
    `# ${title}`,
    '',
    `_Briefing generated ${new Date().toISOString().slice(0, 10)} · DigiHeritage Ingqondo_`,
    '',
    '## Executive summary',
    '',
    executiveSummary,
    '',
    '## Key findings',
    '',
    ...keyFindings.map((f, i) => `${i + 1}. ${f.text} — *${f.source}* (${f.trust}) ${f.route}`),
    '',
    '## Gaps & risks',
    '',
    ...gaps.map((g) => `- ${g}`),
    '',
    '## Recommended actions',
    '',
    ...recommendedActions.map((a, i) => `${i + 1}. ${a}`),
    '',
    '## Statistics',
    '',
    '| Measure | Value |',
    '|---|---|',
    ...statistics.map((s) => `| ${s.label} | ${s.value} |`),
  ].join('\n');

  return { title, generatedAt: new Date().toISOString(), executiveSummary, keyFindings, gaps, recommendedActions, statistics, markdown };
}

function langsGap(stats: ReturnType<Corpus['stats']>): string {
  const covered = new Set(stats.byLang.map((l) => l.lang));
  const starter = ['zu', 'xh', 'af', 'nso', 'tn', 'st'];
  const missing = starter.filter((l) => !covered.has(l));
  return missing.length ? `No material indexed for: ${missing.join(', ')}. Learners of those languages get no grounded answers.` : '';
}

// ------------------------------------------------------------------ flashcards

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  kind: 'term' | 'fact' | 'cloze' | 'audio';
  cite: { title: string; label: string; route: string; spanId: string; trust: string };
  difficulty: 1 | 2 | 3;
  lang?: string;
}

export function buildFlashcards(corpus: Corpus, opts: { sourceIds?: string[]; max?: number; difficulty?: 1 | 2 | 3 } = {}): Flashcard[] {
  const max = opts.max ?? 24;
  const pool = opts.sourceIds ? corpus.sources.filter((s) => opts.sourceIds!.includes(s.id)) : corpus.sources;
  const rand = seededRandom(`cards:${pool.length}:${max}`);
  const out: Flashcard[] = [];
  const seen = new Set<string>();

  const push = (c: Flashcard) => {
    if (out.length >= max || seen.has(c.front + c.back)) return;
    seen.add(c.front + c.back);
    out.push(c);
  };

  // 1. Glossary cards — the highest-value cards in a language notebook.
  for (const s of pool) {
    for (const sp of s.spans) {
      if (!sp.term || !sp.gloss) continue;
      if (sp.term.length < 2 || sp.gloss.length < 2) continue;
      push({
        id: `fc-${out.length}`,
        front: sp.term,
        back: sp.gloss,
        kind: 'term',
        cite: { title: s.title, label: sp.label, route: s.route, spanId: sp.id, trust: TRUST_LABEL[s.trust] },
        difficulty: 1,
        lang: s.lang,
      });
    }
  }

  // 2. Fact cards from structured facts (deterministic, verifiable).
  for (const s of pool) {
    const keys = Object.keys(s.facts).filter((k) => !/^(title|id)$/i.test(k));
    for (const k of keys.slice(0, 3)) {
      const v = s.facts[k];
      if (v === '' || v === 0 || v === false || typeof v === 'boolean') continue;
      push({
        id: `fc-${out.length}`,
        front: `${s.title} — ${k}?`,
        back: String(v),
        kind: 'fact',
        cite: { title: s.title, label: k, route: s.route, spanId: s.spans[0]?.id ?? '', trust: TRUST_LABEL[s.trust] },
        difficulty: 2,
        lang: s.lang,
      });
    }
  }

  // 3. Cloze cards — blank the most distinctive term in a sentence.
  for (const s of pool) {
    if (out.length >= max) break;
    const candidates = s.spans.filter((sp) => sp.tokens.length >= 8 && sp.tokens.length <= 30);
    if (!candidates.length) continue;
    const sp = candidates[Math.floor(rand() * candidates.length)];
    const tokens = contentTokens(sp.text);
    if (tokens.length < 4) continue;
    // Blank a content word that appears in the source title or is long/distinctive.
    const target = tokens.slice().sort((a, b) => b.length - a.length)[Math.floor(rand() * Math.min(3, tokens.length))];
    const re = new RegExp(`(${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i');
    if (!re.test(sp.text)) continue;
    push({
      id: `fc-${out.length}`,
      front: sp.text.replace(re, '______'),
      back: target,
      kind: 'cloze',
      cite: { title: s.title, label: sp.label, route: s.route, spanId: sp.id, trust: TRUST_LABEL[s.trust] },
      difficulty: 3,
      lang: s.lang,
    });
  }

  const want = opts.difficulty;
  const filtered = want ? out.filter((c) => c.difficulty === want) : out;
  return (filtered.length ? filtered : out).slice(0, max);
}

// ------------------------------------------------------------------ quiz

export interface QuizQuestion {
  id: string;
  stem: string;
  options: { text: string; correct: boolean; from?: string }[];
  explain: string;
  cite: { title: string; label: string; route: string; spanId: string; trust: string };
  topic: string;
}

export interface Quiz {
  title: string;
  questions: QuizQuestion[];
  generatedAt: string;
}

/**
 * Distractors are drawn from *other real sources* — a different culture's value
 * for the same field, or a neighbouring recipe's cooking time. That makes the
 * quiz genuinely discriminative and it can never produce a nonsense option.
 */
export function buildQuiz(corpus: Corpus, opts: { title?: string; sourceIds?: string[]; count?: number; difficulty?: 1 | 2 | 3 } = {}): Quiz {
  const count = opts.count ?? 8;
  const pool = opts.sourceIds ? corpus.sources.filter((s) => opts.sourceIds!.includes(s.id)) : corpus.sources;
  const rand = seededRandom(`quiz:${pool.length}:${count}`);
  const questions: QuizQuestion[] = [];

  // Field-frequency across the pool tells us which facts are comparable.
  const fieldSources = new Map<string, { s: Source; v: string | number | boolean }[]>();
  for (const s of pool)
    for (const [k, v] of Object.entries(s.facts)) {
      if (v === '' || v === 0 || v === false) continue;
      const list = fieldSources.get(k) ?? [];
      list.push({ s, v });
      fieldSources.set(k, list);
    }

  const comparable = [...fieldSources.entries()]
    .filter(([, list]) => list.length >= 3)
    .sort((a, b) => b[1].length - a[1].length);

  for (const [field, list] of comparable) {
    if (questions.length >= count) break;
    const pick = list[Math.floor(rand() * list.length)];
    const others = list.filter((x) => x.s.id !== pick.s.id && String(x.v) !== String(pick.v));
    if (others.length < 2) continue;
    const distractors = others.slice(0, Math.min(3, others.length));
    const options = [{ text: String(pick.v), correct: true, from: pick.s.title }, ...distractors.map((d) => ({ text: String(d.v), correct: false, from: d.s.title }))];
    // Deterministic-ish shuffle
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    const uniq = dedupeOptions(options);
    if (uniq.length < 3) continue;
    questions.push({
      id: `q${questions.length}`,
      stem: `${field} of “${pick.s.title}”?`,
      options: uniq.map((o) => ({ ...o, from: o.correct ? pick.s.title : o.from })),
      explain: `${pick.s.title} records ${field.toLowerCase()} as “${pick.v}”. The other options are real values from ${distractors.map((d) => d.s.title).join(', ')} — which is why this is worth knowing precisely.`,
      cite: { title: pick.s.title, label: field, route: pick.s.route, spanId: pick.s.spans[0]?.id ?? '', trust: TRUST_LABEL[pick.s.trust] },
      topic: field,
    });
  }

  // Fill with glossary questions if we ran short.
  if (questions.length < count) {
    const glossary = pool.flatMap((s) => s.spans.filter((sp) => sp.term && sp.gloss).map((sp) => ({ s, sp })));
    for (const g of glossary) {
      if (questions.length >= count) break;
      const distractors = glossary.filter((x) => x.sp.gloss !== g.sp.gloss).slice(0, 3);
      if (distractors.length < 2) continue;
      const options = [
        { text: g.sp.gloss!, correct: true, from: g.s.title },
        ...distractors.map((d) => ({ text: d.sp.gloss!, correct: false, from: d.s.title })),
      ];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      const uniq = dedupeOptions(options);
      if (uniq.length < 3) continue;
      if (questions.some((q) => q.stem === `What does “${g.sp.term}” mean?`)) continue;
      questions.push({
        id: `q${questions.length}`,
        stem: `What does “${g.sp.term}” mean?`,
        options: uniq,
        explain: `“${g.sp.term}” — ${g.sp.gloss}. Recorded in ${g.s.title} (${g.sp.label}).`,
        cite: { title: g.s.title, label: g.sp.label, route: g.s.route, spanId: g.sp.id, trust: TRUST_LABEL[g.s.trust] },
        topic: 'vocabulary',
      });
    }
  }

  return { title: opts.title ?? 'Heritage quiz', questions: questions.slice(0, count), generatedAt: new Date().toISOString() };
}

function dedupeOptions(options: { text: string; correct: boolean; from?: string }[]) {
  const seen = new Set<string>();
  return options.filter((o) => {
    const k = o.text.toLowerCase().trim();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ------------------------------------------------------------------ audio overview

export type AudioFormat = 'deep-dive' | 'brief' | 'critique' | 'debate';

export const AUDIO_FORMAT_INFO: Record<AudioFormat, { label: string; emoji: string; blurb: string; turns: number }> = {
  'deep-dive': { label: 'Deep Dive', emoji: '🎙️', blurb: 'Two hosts work through the sources in depth, connecting themes.', turns: 12 },
  brief: { label: 'The Brief', emoji: '⚡', blurb: 'A two-minute rundown of what the sources establish.', turns: 6 },
  critique: { label: 'The Critique', emoji: '🧐', blurb: 'One host argues the evidence is strong; the other stress-tests it.', turns: 10 },
  debate: { label: 'The Debate', emoji: '⚖️', blurb: 'The hosts take opposing readings of the same material and argue it out.', turns: 10 },
};

export interface AudioTurn {
  speaker: 'A' | 'B';
  name: string;
  text: string;
  /** Span the line is drawn from, when it quotes. */
  cite?: { title: string; route: string; spanId: string; label: string };
}

export interface AudioOverview {
  format: AudioFormat;
  title: string;
  focus?: string;
  turns: AudioTurn[];
  estimatedSeconds: number;
  generatedAt: string;
  /** Roughly how many words — the UI shows a reading-time estimate. */
  words: number;
}

export const HOSTS = { A: 'Sipho', B: 'Nomvula' } as const;

/**
 * Script a two-host discussion *from the corpus*. Every substantive line is a
 * verbatim quote or a fact from a source; the connective tissue is templated.
 * Played back with two distinct device voices this is a real offline podcast —
 * which matters enormously for an audience that may be listening on a shared
 * phone with no data.
 */
export function buildAudioOverview(
  corpus: Corpus,
  opts: { format?: AudioFormat; focus?: string; sourceIds?: string[]; title?: string } = {},
): AudioOverview {
  const format = opts.format ?? 'deep-dive';
  const info = AUDIO_FORMAT_INFO[format];
  const filter = opts.sourceIds ? { sourceIds: opts.sourceIds } : undefined;
  const pool = opts.sourceIds ? corpus.sources.filter((s) => opts.sourceIds!.includes(s.id)) : corpus.sources;
  const topics = extractTopics(corpus, { max: 5, sourceIds: opts.sourceIds });
  const rand = seededRandom(`audio:${format}:${pool.length}:${opts.focus ?? ''}`);

  const focusText = opts.focus?.trim();
  const focusTopics = focusText ? topics.filter((t) => t.terms.some((x) => foldAccents(focusText.toLowerCase()).includes(x))) : [];
  const useTopics = focusTopics.length ? focusTopics : topics;

  const turns: AudioTurn[] = [];
  const say = (speaker: 'A' | 'B', text: string, cite?: AudioTurn['cite']) => turns.push({ speaker, name: HOSTS[speaker], text, cite });

  const subject = focusText ? focusText : opts.title ?? pool[0]?.title ?? 'your heritage notebook';
  say('A', `Sawubona, and welcome back to Ingqondo. I'm ${HOSTS.A}.`);
  say('B', `And I'm ${HOSTS.B}. Today we're working only from what's actually in the notebook — ${pool.length} sources, no guessing. Our subject: ${clip(subject, 60)}.`);

  if (format === 'brief') {
    const summary = summarize(corpus, opts.sourceIds, 3);
    if (summary) say('A', `Here's the short version. ${summary}`);
    const top = useTopics.slice(0, 2);
    for (const t of top) {
      const span = corpus.span(t.spanIds[0]);
      const src = corpus.source(t.sourceIds[0]);
      if (span && src) say('B', `On ${t.label.toLowerCase()}, ${src.title} puts it like this: “${clip(span.text, 160)}”.`, { title: src.title, route: src.route, spanId: span.id, label: span.label });
    }
    say('A', `That's the brief. Every line there came from a source you can open.`);
  } else if (format === 'critique') {
    say('A', `My job is to argue this notebook is solid enough to teach from. ${HOSTS.B}, yours is to break it.`);
    const stats = corpus.stats();
    const verified = pool.filter((s) => s.trust === 'custodian-verified').length;
    say('A', `Start with provenance. ${verified} of ${pool.length} sources are custodian-verified, and ${stats.byTrust.find((t) => t.trust === 'curated')?.n ?? 0} more are curated with published references.`);
    say('B', `And ${pool.filter((s) => s.trust === 'unverified').length} are unverified. That's the whole problem — an unverified claim sounds identical to a verified one when you read it aloud.`);
    for (const t of useTopics.slice(0, 3)) {
      const span = corpus.span(t.spanIds[0]);
      const src = corpus.source(t.sourceIds[0]);
      if (!span || !src) continue;
      say('A', `Take ${t.label.toLowerCase()}. ${src.title} says: “${clip(span.text, 150)}”. ${src.trust === 'curated' || src.trust === 'custodian-verified' ? 'That is sourced.' : 'That one is not sourced, and I will concede it.'}`, { title: src.title, route: src.route, spanId: span.id, label: span.label });
      say('B', pickCritique(rand, src, span));
    }
    say('B', `So: teach the verified parts, label the rest, and go get an elder to settle the gaps. That's the critique.`);
  } else if (format === 'debate') {
    say('A', `We're going to argue both readings of the same material. I'll take the first position.`);
    for (const t of useTopics.slice(0, 3)) {
      const span = corpus.span(t.spanIds[0]);
      const src = corpus.source(t.sourceIds[0]);
      if (!span || !src) continue;
      const res = retrieve(corpus, t.query, { k: 8, filter });
      const alt = res.hits.find((h) => h.source.id !== src.id);
      say('A', `Position one, from ${src.title}: “${clip(span.text, 150)}”.`, { title: src.title, route: src.route, spanId: span.id, label: span.label });
      if (alt)
        say('B', `Counter-position, from ${alt.source.title}: “${clip(alt.span.text, 150)}”. Both are in the notebook, and I don't think one cancels the other — I think they're different places.`, { title: alt.source.title, route: alt.source.route, spanId: alt.span.id, label: alt.span.label });
      else say('B', `I have no counter-source for that, which is itself the finding. The notebook is one-sided on ${t.label.toLowerCase()}.`);
    }
    say('A', `Where we land: disagreement across cultures is usually variation, not error. The meter shows that separately, and that's the right way to hold it.`);
  } else {
    // deep-dive
    for (const t of useTopics.slice(0, 4)) {
      say('A', `Let's take ${t.label.toLowerCase()}.`);
      const res = retrieve(corpus, t.query, { k: 5, filter });
      for (const h of res.hits.slice(0, 3)) {
        const speaker = turns.length % 2 === 0 ? 'B' : 'A';
        say(speaker, `From ${h.source.title} — ${h.span.label.toLowerCase()}: “${clip(h.span.text, 190)}”.`, { title: h.source.title, route: h.source.route, spanId: h.span.id, label: h.span.label });
      }
      const connective = pickConnection(rand, t.label);
      say(turns.length % 2 === 0 ? 'A' : 'B', connective);
    }
    const gaps = pool.filter((s) => s.trust === 'unverified').length;
    say('A', `One honest caveat before we close: ${gaps} source(s) in this notebook are unverified, and the studio always tells you when it could not find an answer rather than filling the gap.`);
    say('B', `Which is the whole point. Camagu — thanks for listening.`);
  }

  const words = turns.reduce((n, t) => n + tokenize(t.text).length, 0);
  return {
    format,
    title: focusText ? `Ingqondo · ${clip(focusText, 40)}` : `Ingqondo · ${clip(pool[0]?.title ?? 'Heritage overview', 40)}`,
    focus: focusText,
    turns: turns.slice(0, info.turns + 6),
    estimatedSeconds: Math.round((words / 145) * 60),
    generatedAt: new Date().toISOString(),
    words,
  };
}

function pickCritique(rand: () => number, src: Source, span: Span): string {
  const options = [
    `Fair — but notice that's one source, ${TRUST_LABEL[src.trust].toLowerCase()}, and it isn't corroborated anywhere else in the notebook.`,
    `I'd push back on the framing. “${clip(span.text, 60)}” is presented as general, and the notebook gives no region for it.`,
    `Conceded, with a caveat: nothing here says who the speaker was or when they were recorded. Provenance is thin.`,
    `That quote carries a lot of weight in the answer and it's the only evidence for it. One source is an anecdote, not a finding.`,
  ];
  return options[Math.floor(rand() * options.length)];
}

function pickConnection(rand: () => number, topic: string): string {
  const options = [
    `What strikes me about ${topic.toLowerCase()} is that the sources agree on the shape of it and differ on the detail — which is exactly what you'd expect across regions.`,
    `So ${topic.toLowerCase()} isn't one thing in this notebook. It's several, held together by the same words.`,
    `That's the pattern I keep hearing: ${topic.toLowerCase()} described from the inside by people who did it, not from the outside by people writing about it.`,
  ];
  return options[Math.floor(rand() * options.length)];
}

// ------------------------------------------------------------------ slides

export interface Slide {
  title: string;
  bullets: string[];
  cite?: { title: string; route: string };
  kind: 'title' | 'topic' | 'stat' | 'sources';
}

export function buildSlides(corpus: Corpus, title: string, opts: { sourceIds?: string[]; max?: number } = {}): Slide[] {
  const pool = opts.sourceIds ? corpus.sources.filter((s) => opts.sourceIds!.includes(s.id)) : corpus.sources;
  const topics = extractTopics(corpus, { max: opts.max ?? 6, sourceIds: opts.sourceIds });
  const stats = corpus.stats();
  const slides: Slide[] = [
    {
      kind: 'title',
      title,
      bullets: [
        `${pool.length} sources · ${stats.spans} citable passages`,
        `Generated from the DigiHeritage notebook, not from a general model`,
        new Date().toISOString().slice(0, 10),
      ],
    },
  ];
  for (const t of topics) {
    const src = corpus.source(t.sourceIds[0]);
    const span = corpus.span(t.spanIds[0]);
    slides.push({
      kind: 'topic',
      title: t.label,
      bullets: [clip(span?.text ?? t.query, 150), `Terms: ${t.terms.slice(0, 4).join(', ')}`, `${t.sourceIds.length} source(s) in the notebook`],
      cite: src ? { title: src.title, route: src.route } : undefined,
    });
  }
  slides.push({
    kind: 'stat',
    title: 'Evidence quality',
    bullets: stats.byTrust.map((t) => `${TRUST_LABEL[t.trust]}: ${t.n}`),
  });
  slides.push({
    kind: 'sources',
    title: 'Sources',
    bullets: pool.slice(0, 10).map((s) => `${SOURCE_KIND_INFO[s.kind].emoji} ${clip(s.title, 40)} — ${TRUST_LABEL[s.trust]}`),
  });
  return slides;
}

// ------------------------------------------------------------------ report

export type ReportKind = 'study-guide' | 'briefing' | 'faq' | 'timeline' | 'mind-map' | 'slides' | 'audio';

export function buildReport(corpus: Corpus, kind: ReportKind, opts: { title?: string; sourceIds?: string[] } = {}): { title: string; markdown: string } {
  const title = opts.title ?? 'Heritage notebook';
  switch (kind) {
    case 'study-guide':
      return { title, markdown: buildStudyGuide(corpus, title, opts).markdown };
    case 'briefing':
      return { title, markdown: buildBriefing(corpus, title, opts).markdown };
    case 'faq': {
      const faq = buildFaq(corpus, opts);
      const md = [`# ${title} — FAQ`, '', ...faq.flatMap((f, i) => [`## ${i + 1}. ${f.q}`, '', toMarkdown(f.a), ''])].join('\n');
      return { title, markdown: md };
    }
    case 'timeline': {
      const tl = buildTimeline(corpus, opts);
      const md = [`# ${title} — Timeline`, '', ...tl.map((t) => `- **${t.year}** — ${t.text} (${t.sourceTitle}) ${t.route}`)].join('\n');
      return { title, markdown: md };
    }
    case 'mind-map': {
      const map = buildMindMap(corpus, title, opts);
      const walk = (n: MindNode, depth: number): string[] => [
        `${'  '.repeat(depth)}- ${n.emoji ?? ''} ${n.label}${n.count ? ` (${n.count})` : ''}`,
        ...n.children.flatMap((c) => walk(c, depth + 1)),
      ];
      return { title, markdown: [`# ${title} — Mind map`, '', ...walk(map, 0)].join('\n') };
    }
    case 'slides': {
      const slides = buildSlides(corpus, title, opts);
      const md = [`# ${title} — Slide deck`, '', ...slides.flatMap((s, i) => [`## Slide ${i + 1}: ${s.title}`, '', ...s.bullets.map((b) => `- ${b}`), ...(s.cite ? [``, `_${s.cite.title}_`] : []), ''])].join('\n');
      return { title, markdown: md };
    }
    case 'audio': {
      const a = buildAudioOverview(corpus, { sourceIds: opts.sourceIds });
      const md = [`# ${title} — Audio overview (${AUDIO_FORMAT_INFO[a.format].label})`, '', ...a.turns.map((t) => `**${t.name}:** ${t.text}`)].join('\n');
      return { title, markdown: md };
    }
  }
}
