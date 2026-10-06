/**
 * Grounded answering for Ingqondo.
 *
 * The contract is the one NotebookLM and Elicit both enforce, and it is the
 * only defensible one for heritage content: **the model may only say what a
 * source says, and must point at it.** There is no free generation here. The
 * answer is assembled from retrieved spans, and each sentence carries an
 * inline citation the user can click to open the exact passage.
 *
 * When the corpus has nothing, we refuse and name the gap. Inventing a
 * plausible cultural fact is the failure mode this app exists to prevent.
 */
import type { Corpus, Source, Span } from './corpus';
import { SOURCE_KIND_INFO, TRUST_LABEL, TRUST_RANK } from './corpus';
import { pickProcedure, retrieve, type RetrievalFilter, type SpanHit } from './retrieve';
import { clip, contentTokens, foldAccents, tokenize } from './text';

export type Intent =
  | 'procedure'
  | 'definition'
  | 'timeline'
  | 'compare'
  | 'list'
  | 'reason'
  | 'person'
  | 'place'
  | 'quantity'
  | 'general';

export interface Citation {
  n: number;
  spanId: string;
  sourceId: string;
  sourceTitle: string;
  sourceKind: Source['kind'];
  kindEmoji: string;
  label: string;
  quote: string;
  route: string;
  trust: Source['trust'];
  trustLabel: string;
  score: number;
  culture?: string;
  lang?: string;
  year?: number;
}

export type Block =
  | { type: 'lead'; text: string }
  | { type: 'bullets'; items: { text: string; cites: number[] }[] }
  | { type: 'steps'; items: { n: number; text: string; label: string; cites: number[] }[] }
  | { type: 'table'; head: string[]; rows: (string | number)[][] }
  | { type: 'timeline'; items: { year: number; text: string; cites: number[] }[] }
  | { type: 'quote'; text: string; attribution: string; cites: number[] }
  | { type: 'conflict'; text: string; sides: { label: string; cites: number[] }[] }
  | { type: 'gap'; text: string };

export interface GroundedAnswer {
  id: string;
  question: string;
  intent: Intent;
  blocks: Block[];
  citations: Citation[];
  /** 0..1 — strength of the evidence, shown to the user as a badge. */
  confidence: number;
  /** 0..1 — share of the query's content terms that some source addressed. */
  coverage: number;
  grounded: boolean;
  refusal?: string;
  gaps: string[];
  /** Independent sources behind the answer. */
  independentSources: number;
  tookMs: number;
  mode: 'on-device' | 'cloud-grounded';
}

// ------------------------------------------------------------------ intents

const PATTERNS: { intent: Intent; re: RegExp }[] = [
  { intent: 'compare', re: /\b(difference|differ|versus|vs\.?|compare|compared|both|unlike|similar)\b/i },
  { intent: 'procedure', re: /\b(how (do|to|does|is|are|was|were|can)|steps?|process|method|way to|prepare|cook|perform|conduct|play|make|do you)\b/i },
  { intent: 'timeline', re: /\b(when|history|historical|year|origin|originate|since|century|started|began|timeline|before)\b/i },
  { intent: 'reason', re: /\b(why|reason|because|purpose|meaning behind|significance|important|signifies|symboli[sz]e)\b/i },
  { intent: 'person', re: /\b(who|whom|whose|author|speaker|elder|told by|written by|people)\b/i },
  { intent: 'place', re: /\b(where|region|province|place|location|from which|origin of)\b/i },
  { intent: 'quantity', re: /\b(how (many|much|long|often)|number of|amount|quantity|serves?|portions|cost)\b/i },
  { intent: 'list', re: /\b(list|which|name (all|the|some)|what are the|examples|kinds|types|options)\b/i },
  { intent: 'definition', re: /\b(what (is|are|does|do|was|were)|define|definition|meaning|mean by|translate|glossary)\b/i },
];

const STRONG_LIST = /\b(list|name all|name the|name some|what are the|which)\b/i;
const STRONG_PROCEDURE = /\b(how (do|to|does|is|are|was|were|can|would)|step by step|steps? (to|for|of)|process of)\b/i;

export function detectIntent(q: string): Intent {
  // Compare and quantity are unambiguous, so they win outright.
  for (const p of PATTERNS) if (p.intent === 'compare' && p.re.test(q)) return 'compare';
  for (const p of PATTERNS) if (p.intent === 'quantity' && p.re.test(q)) return 'quantity';
  // An explicit list verb beats an incidental "play"/"make"/"steps".
  if (STRONG_LIST.test(q) && !STRONG_PROCEDURE.test(q)) return 'list';
  for (const p of PATTERNS) if (p.re.test(q)) return p.intent;
  return 'general';
}

// ------------------------------------------------------------------ polarity

/** Contrast / negation markers across English and the starter languages. */
const CONTRAST = /\b(but|however|although|though|whereas|instead|differs?|varies?|variation|unlike|not the same|contrary|kodwa|kanti|noko|ha se|asiyo|akusiyo|maar|nie\b.*\bnie)\b/i;
const NEGATION = /\b(not|no|never|cannot|can't|don't|doesn't|isn't|without|avoid|must not|never)\b/i;

export type Polarity = 'support' | 'contrast' | 'neutral';

export function polarityOf(text: string, queryTerms: string[]): Polarity {
  const t = text.toLowerCase();
  if (CONTRAST.test(t)) return 'contrast';
  // A negation applied near a query term counts as contrast.
  if (NEGATION.test(t)) {
    const idx = t.search(NEGATION);
    const window = t.slice(Math.max(0, idx - 60), idx + 60);
    if (queryTerms.some((q) => window.includes(q))) return 'contrast';
    return 'neutral';
  }
  return queryTerms.some((q) => t.includes(q)) ? 'support' : 'neutral';
}

// ------------------------------------------------------------------ answering

export interface AnswerOptions {
  filter?: RetrievalFilter;
  k?: number;
  mode?: GroundedAnswer['mode'];
  id?: string;
}

const CAUSAL = /(because|so that|in order to|which means|signifies|represents|symboli[sz]es?|therefore|thus|this ensures|purpose is)/i;
const PERSON_RE = /([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){0,2})/g;

export function answerQuestion(corpus: Corpus, question: string, opts: AnswerOptions = {}): GroundedAnswer {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const intent = detectIntent(question);
  const res = retrieve(corpus, question, { k: opts.k ?? 14, filter: opts.filter });
  const qTerms = contentTokens(question).map(foldAccents);

  const elapsed = () => {
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return Math.max(res.tookMs, Math.round((t1 - t0) * 100) / 100);
  };

  const citations: Citation[] = [];
  const citeOf = new Map<string, number>();

  const cite = (h: SpanHit): number => {
    const existing = citeOf.get(h.span.id);
    if (existing) return existing;
    const n = citations.length + 1;
    citeOf.set(h.span.id, n);
    citations.push({
      n,
      spanId: h.span.id,
      sourceId: h.source.id,
      sourceTitle: h.source.title,
      sourceKind: h.source.kind,
      kindEmoji: SOURCE_KIND_INFO[h.source.kind].emoji,
      label: h.span.label,
      quote: clip(h.span.text, 400),
      route: spanRoute(h.source, h.span),
      trust: h.source.trust,
      trustLabel: TRUST_LABEL[h.source.trust],
      score: Math.round(h.final * 100) / 100,
      culture: h.source.culture,
      lang: h.source.lang,
      year: h.span.year,
    });
    return n;
  };

  // ---------------------------------------------------------- refusal path
  const coverage = coverageOf(qTerms, res.hits);
  // The longer the question, the more of it must actually be addressed.
  // Otherwise a query can be "answered" by matching one common word while the
  // real subject is absent — the failure mode that produces confident nonsense.
  const needed = qTerms.length >= 4 ? 0.5 : qTerms.length >= 2 ? 0.34 : 0.15;
  if (res.empty || res.hits.length === 0 || coverage < needed) {
    const gaps = gapTerms(qTerms, res.hits);
    return {
      id: opts.id ?? `a-${Date.now()}`,
      question,
      intent,
      blocks: [
        {
          type: 'gap',
          text: `Nothing in your ${res.sources.length ? 'selected ' : ''}sources answers this yet. ${
            gaps.length ? `The terms I could not find evidence for: ${gaps.join(', ')}.` : ''
          }`,
        },
      ],
      citations: [],
      confidence: 0,
      coverage,
      grounded: false,
      refusal:
        'I only answer from your own archive and the curated heritage library. I will not guess at cultural facts — an invented answer here does real harm.',
      gaps,
      independentSources: 0,
      tookMs: elapsed(),
      mode: opts.mode ?? 'on-device',
    };
  }

  const hits = res.hits;
  const blocks: Block[] = [];
  const gaps = gapTerms(qTerms, hits);

  // ---------------------------------------------------------- compare intent
  if (intent === 'compare') {
    const sides = splitCompare(question);
    if (sides) {
      const a = retrieve(corpus, sides[0], { k: 6, filter: opts.filter });
      const bRet = retrieve(corpus, sides[1], { k: 6, filter: opts.filter });
      const head = ['', clip(sides[0], 40), clip(sides[1], 40)];
      const rows: (string | number)[][] = [];
      const dims = ['Culture', 'Language', 'Origin', 'Steps', 'Key point'];
      for (const dim of dims) {
        const va = pickFact(a.sources, dim) ?? pickSpanText(a.hits);
        const vb = pickFact(bRet.sources, dim) ?? pickSpanText(bRet.hits);
        if (!va && !vb) continue;
        rows.push([dim, va ?? '—', vb ?? '—']);
      }
      if (rows.length) {
        blocks.push({ type: 'table', head, rows });
        for (const h of [...a.hits.slice(0, 2), ...bRet.hits.slice(0, 2)]) cite(h);
        blocks.push({
          type: 'bullets',
          items: [
            {
              text: `Both appear in your sources; ${a.hits.length} passage(s) for "${clip(sides[0], 30)}" and ${bRet.hits.length} for "${clip(sides[1], 30)}".`,
              cites: citations.map((c) => c.n),
            },
          ],
        });
      }
    }
  }

  // ---------------------------------------------------------- timeline intent
  if (intent === 'timeline') {
    const dated = hits.filter((h) => h.span.year).sort((x, y) => (x.span.year! - y.span.year!) || y.final - x.final);
    if (dated.length >= 2) {
      const seen = new Set<number>();
      const items = dated
        .filter((h) => (seen.has(h.span.year!) ? false : (seen.add(h.span.year!), true)))
        .slice(0, 8)
        .map((h) => ({ year: h.span.year!, text: clip(h.span.text, 200), cites: [cite(h)] }));
      blocks.push({ type: 'timeline', items });
    }
  }

  // ---------------------------------------------------------- procedure intent
  if (intent === 'procedure' && blocks.length === 0) {
    // One coherent source, in document order — not a spread of unrelated steps.
    const chosen = pickProcedure(hits).slice(0, 10);
    if (chosen.length >= 2) {
      blocks.push({ type: 'lead', text: leadFor(intent, chosen[0].source) });
      blocks.push({
        type: 'steps',
        items: chosen.map((h, i) => ({
          n: i + 1,
          text: clip(h.span.text, 320),
          label: h.span.label,
          cites: [cite(h)],
        })),
      });
    }
  }

  // ---------------------------------------------------------- quantity intent
  if (intent === 'quantity' && blocks.length === 0) {
    const numeric = hits.find((h) => /\d/.test(h.span.text));
    if (numeric) {
      const nums = numeric.span.text.match(/\d[\d.,]*/g)?.slice(0, 4) ?? [];
      blocks.push({
        type: 'bullets',
        items: [
          {
            text: `${numeric.source.title}: ${nums.length ? nums.join(' · ') : clip(numeric.span.text, 80)} — ${clip(numeric.span.text, 160)}`,
            cites: [cite(numeric)],
          },
        ],
      });
    }
  }

  // ---------------------------------------------------------- person intent
  if (intent === 'person' && blocks.length === 0) {
    const people = new Map<string, SpanHit>();
    for (const h of hits) {
      if (h.source.speaker) people.set(h.source.speaker, people.get(h.source.speaker) ?? h);
      for (const m of h.span.text.match(PERSON_RE) ?? []) {
        if (m.split(' ').length >= 2 && m.length > 6 && !people.has(m)) people.set(m, h);
      }
      if (people.size >= 5) break;
    }
    if (people.size) {
      blocks.push({
        type: 'bullets',
        items: [...people.entries()].map(([name, h]) => ({
          text: `${name} — ${clip(h.span.text, 140)}`,
          cites: [cite(h)],
        })),
      });
    }
  }

  // ---------------------------------------------------------- reason intent
  if (intent === 'reason' && blocks.length === 0) {
    const causal = hits.filter((h) => CAUSAL.test(h.span.text));
    if (causal.length) {
      blocks.push({ type: 'lead', text: leadFor(intent, causal[0].source) });
      blocks.push({
        type: 'bullets',
        items: causal.slice(0, 6).map((h) => ({ text: clip(h.span.text, 300), cites: [cite(h)] })),
      });
    }
  }

  // ---------------------------------------------------------- definition intent
  if (intent === 'definition' && blocks.length === 0) {
    const gloss = hits.find((h) => h.span.gloss || h.span.term) ?? hits.find((h) => h.span.field === 'phrase');
    if (gloss && (gloss.span.gloss || gloss.span.term)) {
      blocks.push({
        type: 'quote',
        text: gloss.span.text,
        attribution: `${gloss.source.title} · ${gloss.span.label}`,
        cites: [cite(gloss)],
      });
      const rest = hits.filter((h) => h.span.id !== gloss.span.id).slice(0, 5);
      if (rest.length)
        blocks.push({
          type: 'bullets',
          items: rest.map((h) => ({ text: clip(h.span.text, 280), cites: [cite(h)] })),
        });
    }
  }

  // ---------------------------------------------------------- default: themed bullets
  if (blocks.length === 0) {
    const themed = groupBySource(hits).slice(0, 6);
    blocks.push({ type: 'lead', text: leadFor(intent, hits[0].source) });
    blocks.push({
      type: 'bullets',
      items: themed.map(({ hit, label }) => ({
        text: `${label ? `**${label}.** ` : ''}${clip(hit.span.text, 300)}`,
        cites: [cite(hit)],
      })),
    });
  }

  // ---------------------------------------------------------- conflicts
  const conflict = detectConflict(question, hits);
  if (conflict) {
    blocks.push({
      type: 'conflict',
      text: conflict.text,
      sides: conflict.sides.map((s) => ({
        label: `${s.label} — ${clip(s.hit.span.text, 180)}`,
        cites: [cite(s.hit)],
      })),
    });
  }

  if (gaps.length) {
    blocks.push({
      type: 'gap',
      text: `Not covered by these sources: ${gaps.join(', ')}. ${suggestNext(corpus, gaps)}`,
    });
  }

  const independentSources = new Set(citations.map((c) => c.sourceId)).size;
  const confidence = confidenceOf(hits, coverage, independentSources);

  return {
    id: opts.id ?? `a-${Date.now()}`,
    question,
    intent,
    blocks,
    citations,
    confidence,
    coverage,
    grounded: true,
    gaps,
    independentSources,
    tookMs: elapsed(),
    mode: opts.mode ?? 'on-device',
  };
}

// ------------------------------------------------------------------ helpers

function spanRoute(source: Source, span: Span): string {
  if (source.kind === 'library' && span.chapterId) return `#/read/${source.refId}/${span.chapterId}`;
  return source.route;
}

function coverageOf(qTerms: string[], hits: SpanHit[]): number {
  if (!qTerms.length) return 0;
  const hay = hits.map((h) => h.span.folded.join(' ')).join(' ').toLowerCase();
  let n = 0;
  for (const t of qTerms) if (hay.includes(t)) n++;
  return n / qTerms.length;
}

function gapTerms(qTerms: string[], hits: SpanHit[]): string[] {
  const hay = hits.map((h) => h.span.folded.join(' ')).join(' ').toLowerCase();
  return qTerms.filter((t) => !hay.includes(t)).slice(0, 6);
}

function leadFor(intent: Intent, top: Source): string {
  const kind = SOURCE_KIND_INFO[top.kind].label.toLowerCase();
  switch (intent) {
    case 'procedure':
      return `Here is the procedure as recorded in your sources, led by ${top.title} (${kind}).`;
    case 'reason':
      return `Your sources explain the reason as follows, strongest evidence first.`;
    case 'timeline':
      return `Dated events found across your sources, oldest first.`;
    case 'compare':
      return `Side-by-side, from the passages each side appears in.`;
    case 'definition':
      return `The closest definition in your sources:`;
    default:
      return `From ${top.title} (${kind}) and the other sources in your notebook.`;
  }
}

function groupBySource(hits: SpanHit[]): { hit: SpanHit; label?: string }[] {
  const perSource = new Map<string, SpanHit[]>();
  for (const h of hits) {
    const list = perSource.get(h.source.id) ?? [];
    if (list.length < 2) list.push(h);
    perSource.set(h.source.id, list);
  }
  const out: { hit: SpanHit; label?: string }[] = [];
  for (const list of perSource.values()) {
    const src = list[0].source;
    for (const h of list) out.push({ hit: h, label: src.culture ?? SOURCE_KIND_INFO[src.kind].label });
    if (out.length >= 8) break;
  }
  return out.sort((a, b) => b.hit.final - a.hit.final);
}

function pickFact(sources: Source[], key: string): string | undefined {
  for (const s of sources) {
    for (const [k, v] of Object.entries(s.facts)) {
      if (k.toLowerCase().includes(key.toLowerCase()) && v !== '' && v !== 0) return String(v);
    }
  }
  return undefined;
}

function pickSpanText(hits: SpanHit[]): string | undefined {
  return hits[0] ? clip(hits[0].span.text, 160) : undefined;
}

function splitCompare(q: string): [string, string] | undefined {
  const m =
    q.match(/(?:difference between|compare|versus|vs\.?)\s+(.+?)\s+(?:and|&)\s+(.+)/i) ??
    q.match(/(.+?)\s+(?:vs\.?|versus)\s+(.+)/i);
  if (!m) return undefined;
  const a = m[1].replace(/^(what is the|what are the|the|how do|does|do)\s+/i, '').trim();
  const b = m[2].replace(/\?$/, '').trim();
  if (!a || !b) return undefined;
  return [a, b];
}

export interface Conflict {
  text: string;
  sides: { label: string; hit: SpanHit }[];
}

/** Find sources that disagree — the raw material for the Consensus Meter. */
export function detectConflict(question: string, hits: SpanHit[]): Conflict | undefined {
  const qTerms = contentTokens(question).map(foldAccents);
  const contrast = hits.filter((h) => polarityOf(h.span.text, qTerms) === 'contrast');
  const support = hits.filter((h) => polarityOf(h.span.text, qTerms) === 'support');
  if (!contrast.length || !support.length) return undefined;
  const c = contrast[0];
  const s = support[0];
  if (c.source.id === s.source.id) return undefined;
  return {
    text: `Sources differ on this point. ${c.source.title} contrasts with ${s.source.title}.`,
    sides: [
      { label: `${SOURCE_KIND_INFO[s.source.kind].emoji} ${s.source.title}`, hit: s },
      { label: `${SOURCE_KIND_INFO[c.source.kind].emoji} ${c.source.title}`, hit: c },
    ],
  };
}

function confidenceOf(hits: SpanHit[], coverage: number, independent: number): number {
  const top = hits[0]?.final ?? 0;
  const relevance = Math.min(1, top / 12);
  const breadth = Math.min(1, (independent - 1) / 3);
  const trust = hits.length
    ? Math.min(1, hits.slice(0, 5).reduce((n, h) => n + TRUST_RANK[h.source.trust], 0) / (5 * 4))
    : 0;
  return Math.round((0.45 * relevance + 0.25 * coverage + 0.2 * breadth + 0.1 * trust) * 100) / 100;
}

function suggestNext(corpus: Corpus, gaps: string[]): string {
  if (!gaps.length) return '';
  const kinds = corpus.stats().byKind.slice(0, 3).map((k) => SOURCE_KIND_INFO[k.kind].label.toLowerCase());
  return `Try recording it (Contribute), or ask in the Indaba — the strongest evidence in this notebook is ${kinds.join(', ')}.`;
}

/** Render the answer blocks as plain markdown text (for export / sharing). */
export function toMarkdown(a: GroundedAnswer): string {
  const out: string[] = [`### ${a.question}`, ''];
  if (!a.grounded) {
    out.push(`> ${a.refusal ?? 'No grounded answer.'}`, '');
    return out.join('\n');
  }
  for (const b of a.blocks) {
    switch (b.type) {
      case 'lead':
        out.push(b.text, '');
        break;
      case 'bullets':
        for (const i of b.items) out.push(`- ${i.text} ${i.cites.map((n) => `[${n}]`).join('')}`);
        out.push('');
        break;
      case 'steps':
        for (const s of b.items) out.push(`${s.n}. **${s.label}** — ${s.text} [${s.cites[0]}]`);
        out.push('');
        break;
      case 'timeline':
        for (const t of b.items) out.push(`- **${t.year}** — ${t.text} [${t.cites[0]}]`);
        out.push('');
        break;
      case 'table':
        out.push(`| ${b.head.join(' | ')} |`, `|${b.head.map(() => '---').join('|')}|`);
        for (const r of b.rows) out.push(`| ${r.join(' | ')} |`);
        out.push('');
        break;
      case 'quote':
        out.push(`> ${b.text}`, `> — ${b.attribution} [${b.cites[0]}]`, '');
        break;
      case 'conflict':
        out.push(`⚠️ ${b.text}`);
        for (const s of b.sides) out.push(`- ${s.label} [${s.cites[0]}]`);
        out.push('');
        break;
      case 'gap':
        out.push(`_Gap: ${b.text}_`, '');
        break;
    }
  }
  out.push('**Sources**', '');
  for (const c of a.citations)
    out.push(`${c.n}. ${c.kindEmoji} ${c.sourceTitle} — ${c.label} (${c.trustLabel}) ${c.route}`);
  return out.join('\n');
}

/** Terms worth highlighting in a passage for a given query. */
export function highlightTerms(query: string): string[] {
  return [...new Set(tokenize(query).filter((w) => w.length > 2 && !/^(\d+)$/.test(w)))];
}
