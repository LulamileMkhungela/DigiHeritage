/**
 * Hybrid retrieval for Ingqondo.
 *
 * Three signals, combined:
 *  1. **BM25** over the exact token field (diacritic-sensitive) — precise hits
 *     on `ṱhoho` vs `thoho`, `š` vs `s`.
 *  2. **BM25** over the folded field plus character n-grams — recall when the
 *     user types without diacritics, uses a synonym, or a Bantu noun-class
 *     prefix differs (umuntu / abantu / ubuntu share the stem `-ntu`).
 *  3. **Trust weighting** — custodian-verified evidence outranks an unverified
 *     community post at equal lexical score, because in heritage work the
 *     provenance of a claim is part of its truth value.
 *
 * Then MMR (Maximal Marginal Relevance) reranks so the answer cites several
 * independent sources instead of five near-duplicate sentences from one item.
 */
import type { Corpus, Source, Span, TrustLevel } from './corpus';
import { TRUST_RANK } from './corpus';
import { charNgrams, contentTokens, foldAccents, stemWord, tokenize } from './text';

export interface RetrievalFilter {
  kinds?: Source['kind'][];
  langs?: string[];
  cultures?: string[];
  categories?: string[];
  /** Minimum trust level required. */
  minTrust?: TrustLevel;
  /** Restrict to an explicit set of source ids (the NotebookLM "select sources" gesture). */
  sourceIds?: string[];
  /** Exclude items the user marked restricted/family — enforced, not advisory. */
  maxAccess?: 'public' | 'community' | 'family' | 'restricted';
}

export interface SpanHit {
  span: Span;
  source: Source;
  /** BM25 lexical score for this span against the query. */
  score: number;
  /** Trust multiplier applied. */
  trust: number;
  /** Final blended score. */
  final: number;
  /** Query terms actually matched, for highlighting. */
  matched: string[];
}

export interface RetrievalResult {
  query: string;
  hits: SpanHit[];
  sources: Source[];
  /** Distinct source ids in rank order. */
  sourceIds: string[];
  tookMs: number;
  /** True when nothing scored above the evidence floor. */
  empty: boolean;
}

const K1 = 1.45;
const B = 0.72;

/** Weight of the trust prior. Deliberately small: relevance still dominates. */
const TRUST_WEIGHT = 0.18;

const ACCESS_ORDER = { public: 3, community: 2, family: 1, restricted: 0 } as const;

function trustMultiplier(t: TrustLevel, endorsements: number): number {
  const base = 1 + (TRUST_RANK[t] / 4) * TRUST_WEIGHT;
  // Endorsements add up to a further 10%, with diminishing returns.
  const bonus = endorsements > 0 ? 0.1 * (1 - Math.exp(-endorsements / 12)) : 0;
  return base + bonus;
}

function idf(n: number, N: number): number {
  return Math.log(1 + (N - n + 0.5) / (n + 0.5));
}

/** Document frequency lookup built once per query, over both index fields. */
function makeIdf(corpus: Corpus): (term: string) => number {
  const N = corpus.sources.length;
  const cache = new Map<string, number>();
  return (term: string) => {
    const hit = cache.get(term);
    if (hit !== undefined) return hit;
    const n = Math.max(corpus.postings.get(term)?.size ?? 0, corpus.exactPostings.get(term)?.size ?? 0);
    const v = idf(n, N);
    cache.set(term, v);
    return v;
  };
}

/** Expand a query with stems and folded forms so recall is high. */
export function queryTerms(q: string): { exact: string[]; folded: string[]; grams: string[] } {
  const raw = tokenize(q);
  const exact = raw.filter((w) => w.length > 0);
  const content = raw.filter((w) => w.length > 1);
  const foldedSet = new Set<string>();
  for (const w of content) {
    foldedSet.add(foldAccents(w));
    const st = stemWord(foldAccents(w));
    if (st.length > 2) foldedSet.add(st);
  }
  const grams = new Set<string>();
  for (const w of content) if (w.length >= 3) for (const g of charNgrams(foldAccents(w), 3, 3)) grams.add(g);
  return { exact, folded: [...foldedSet], grams: [...grams] };
}

function passesFilter(s: Source, f: RetrievalFilter): boolean {
  if (f.sourceIds && !f.sourceIds.includes(s.id)) return false;
  if (f.kinds?.length && !f.kinds.includes(s.kind)) return false;
  if (f.langs?.length && (!s.lang || !f.langs.includes(s.lang))) return false;
  if (f.cultures?.length) {
    const hay = `${s.culture ?? ''} ${s.tags.join(' ')}`.toLowerCase();
    if (!f.cultures.some((c) => hay.includes(c.toLowerCase()))) return false;
  }
  if (f.categories?.length && (!s.category || !f.categories.includes(s.category))) return false;
  if (f.minTrust && TRUST_RANK[s.trust] < TRUST_RANK[f.minTrust]) return false;
  // `maxAccess` names the widest access level the caller is allowed to see.
  // restricted < family < community < public, so anything *below* the ceiling
  // must be dropped — this is an enforced gate, not a hint.
  if (f.maxAccess && s.access && ACCESS_ORDER[s.access] < ACCESS_ORDER[f.maxAccess]) return false;
  return true;
}

/** Score one span against the query terms. */
function scoreSpan(
  span: Span,
  terms: ReturnType<typeof queryTerms>,
  avgLen: number,
  idfOf: (term: string) => number,
): { score: number; matched: string[] } {
  if (span.tokens.length === 0) return { score: 0, matched: [] };
  const matched = new Set<string>();
  let score = 0;

  // Exact-token BM25-style term frequency over the span.
  const tf = new Map<string, number>();
  for (const t of span.tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  const len = span.tokens.length;
  const norm = 1 - B + B * (len / Math.max(1, avgLen));

  // Track which folded forms already scored, so an accented query is not
  // counted twice and an *unaccented* query still finds the accented source.
  const scored = new Set<string>();
  for (const q of terms.exact) {
    const fq = foldAccents(q);
    const f = tf.get(q) ?? tf.get(fq) ?? 0;
    if (f > 0) {
      // Rare terms are worth more: "ivula-mnyango" beats "the".
      score += ((f * (K1 + 1)) / (f + K1 * norm)) * 1.6 * (0.5 + idfOf(fq));
      matched.add(q);
      scored.add(fq);
    }
  }
  // Folded / stemmed matches score a little lower.
  const foldedTf = new Map<string, number>();
  for (const t of span.folded) foldedTf.set(t, (foldedTf.get(t) ?? 0) + 1);
  for (const q of terms.folded) {
    if (scored.has(q)) continue;
    const f = foldedTf.get(q) ?? 0;
    if (f > 0) {
      score += ((f * (K1 + 1)) / (f + K1 * norm)) * 1.0 * (0.5 + idfOf(q));
      matched.add(q);
      scored.add(q);
    }
    const st = stemWord(q);
    if (st !== q && st.length > 2 && (foldedTf.get(st) ?? 0) > 0) {
      score += 0.5;
      matched.add(q);
    }
  }
  // Character-trigram overlap gives partial credit for near-miss spellings.
  if (terms.grams.length) {
    const spanGrams = new Set<string>();
    for (const t of span.folded) for (const g of charNgrams(t, 3, 3)) spanGrams.add(g);
    let hit = 0;
    for (const g of terms.grams) if (spanGrams.has(g)) hit++;
    const overlap = hit / terms.grams.length;
    if (overlap > 0.15) score += overlap * 1.2;
  }
  // Short, dense spans (a definition, a rule) are better evidence than padding.
  score *= len > 4 ? 1 : 0.75;
  return { score, matched: [...matched] };
}

const EVIDENCE_FLOOR = 0.35;

export interface RetrieveOptions {
  k?: number;
  filter?: RetrievalFilter;
  /** MMR lambda: 1 = pure relevance, 0 = maximum diversity. */
  lambda?: number;
  /** Raise to require stronger evidence before answering at all. */
  floor?: number;
}

export function retrieve(corpus: Corpus, query: string, opts: RetrieveOptions = {}): RetrievalResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const k = opts.k ?? 12;
  const lambda = opts.lambda ?? 0.72;
  const floor = opts.floor ?? EVIDENCE_FLOOR;
  const terms = queryTerms(query);
  const filter = opts.filter ?? {};

  // Candidate sources: those containing at least one query term.
  const candidates = new Set<string>();
  for (const q of [...terms.exact, ...terms.folded]) {
    const p = corpus.postings.get(q);
    if (p) for (const id of p.keys()) candidates.add(id);
    const pe = corpus.exactPostings.get(q);
    if (pe) for (const id of pe.keys()) candidates.add(id);
  }
  // Gram-only fallback for very short / misspelled queries.
  if (candidates.size === 0) {
    for (const g of terms.grams) {
      const p = corpus.postings.get(g);
      if (p) for (const id of p.keys()) candidates.add(id);
    }
  }

  const avgSpanLen = 22;
  const idfOf = makeIdf(corpus);
  const hits: SpanHit[] = [];
  for (const id of candidates) {
    const source = corpus.source(id);
    if (!source || !passesFilter(source, filter)) continue;
    const trust = trustMultiplier(source.trust, source.endorsements);
    // Title bonus: a source whose title matches is a strong signal.
    const titleTokens = new Set(contentTokens(source.title).map(foldAccents));
    const titleBoost =
      terms.folded.reduce((n, q) => n + (titleTokens.has(q) ? 1 : 0), 0) > 0 ? 1.35 : 1;
    for (const span of source.spans) {
      const { score, matched } = scoreSpan(span, terms, avgSpanLen, idfOf);
      if (score <= 0) continue;
      const final = score * trust * titleBoost;
      hits.push({ span, source, score, trust, final, matched });
    }
  }
  hits.sort((a, b) => b.final - a.final);

  // MMR diversity: keep a hit only if it is not too similar to one already kept.
  const kept: SpanHit[] = [];
  const keptTokens: Set<string>[] = [];
  for (const h of hits) {
    if (kept.length >= k) break;
    // Below the evidence floor we keep only the single best hit, so the UI can
    // show "weak match" honestly instead of silently returning nothing.
    if (h.final < floor && kept.length > 0) continue;
    const toks = new Set(h.span.folded);
    let bestSim = 0;
    for (const kt of keptTokens) bestSim = Math.max(bestSim, jaccard(toks, kt));
    // Same-source spans are penalised less harshly: procedures need order.
    const penalty = h.source.kind === 'ceremony' || h.source.kind === 'recipe' || h.source.kind === 'game' ? 0.92 : 0.62;
    const mmr = lambda * h.final - (1 - lambda) * bestSim * penalty * h.final;
    if (mmr <= 0 && kept.length > 0) continue;
    kept.push({ ...h, final: h.final });
    keptTokens.push(toks);
    // Cap at 4 spans from one source unless it's a procedure.
    const fromSame = kept.filter((x) => x.source.id === h.source.id).length;
    const isProcedure = h.source.kind === 'ceremony' || h.source.kind === 'recipe' || h.source.kind === 'game';
    if (fromSame >= (isProcedure ? 8 : 4)) {
      // Stop adding from this source by removing its token set advantage.
      keptTokens.push(new Set(['__block__', h.source.id]));
    }
  }

  const sourceIds = [...new Set(kept.map((h) => h.source.id))];
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    query,
    hits: kept,
    sources: sourceIds.map((id) => corpus.source(id)!).filter(Boolean),
    sourceIds,
    tookMs: Math.round((t1 - t0) * 100) / 100,
    empty: kept.length === 0 || kept[0].final < floor,
  };
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** Nearest-neighbour search over sources (powers the citation graph). */
export function similarSources(corpus: Corpus, sourceId: string, limit = 8): { id: string; score: number }[] {
  const src = corpus.source(sourceId);
  if (!src) return [];
  const profile = new Map<string, number>();
  for (const sp of src.spans) for (const t of sp.folded) profile.set(t, (profile.get(t) ?? 0) + 1);
  const out: { id: string; score: number }[] = [];
  for (const cand of corpus.sources) {
    if (cand.id === sourceId) continue;
    let dot = 0;
    let na = 0;
    let nb = 0;
    const cprof = new Map<string, number>();
    for (const sp of cand.spans) for (const t of sp.folded) cprof.set(t, (cprof.get(t) ?? 0) + 1);
    for (const [t, f] of profile) {
      na += f * f;
      const g = cprof.get(t);
      if (g) dot += f * g;
    }
    for (const f of cprof.values()) nb += f * f;
    const score = dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-9);
    if (score > 0.05) out.push({ id: cand.id, score });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, limit);
}

/**
 * Pick ONE coherent source for a procedure.
 *
 * MMR diversity is right for evidence and wrong for a method. "How do you cook
 * umngqusho?" must return umngqusho's steps in order — not step 3 of seven
 * different dishes, which is what a diversity-ranked list gives you. So we
 * group the step-shaped hits by source and take the source that covers most of
 * the procedure while matching best, then return its spans in document order.
 */
export function pickProcedure(hits: SpanHit[], opts: { fields?: string[]; min?: number } = {}): SpanHit[] {
  const fields = opts.fields ?? ['steps', 'setup'];
  const stepHits = hits.filter((h) => fields.includes(h.span.field) || /step|setup/i.test(h.span.label));
  const pool = stepHits.length >= (opts.min ?? 2) ? stepHits : hits;
  if (!pool.length) return [];

  const bySource = new Map<string, SpanHit[]>();
  for (const h of pool) {
    const list = bySource.get(h.source.id) ?? [];
    list.push(h);
    bySource.set(h.source.id, list);
  }
  const ranked = [...bySource.entries()]
    .map(([id, list]) => ({
      id,
      list: [...list].sort((a, b) => a.span.order - b.span.order),
      // Coverage matters more than a single high-scoring sentence.
      score: list.reduce((n, h) => n + h.final, 0) * (1 + Math.log(1 + list.length)),
    }))
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.list ?? [];
}
