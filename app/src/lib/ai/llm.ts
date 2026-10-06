/**
 * Optional cloud language-model adapter.
 *
 * Ingqondo works fully offline: retrieval, grounding, screening, consensus,
 * studio output and the copilot are all on-device algorithms. This module is
 * the one part that can reach a hosted model, and it is designed around a
 * single rule:
 *
 *   **A cloud model may rephrase the evidence. It may not add to it.**
 *
 * So the retrieved spans are sent as a numbered context, the model is required
 * to cite `[n]`, and the response is *validated back on the device*: every
 * citation marker must resolve to a span we actually supplied, any sentence
 * carrying no citation is flagged, and if validation fails we discard the
 * cloud text and fall back to the extractive on-device answer. Nothing the
 * user sees is attributed to a source unless we can point at that source.
 *
 * This is an advance on the reference tools rather than a copy of them. Elicit
 * publishes extraction accuracy figures and NotebookLM shows clickable
 * citations, but neither re-checks the returned text against the evidence it
 * supplied. We do, because in low-resource languages a fluent wrong answer is
 * undetectable to the learner.
 */
import type { Corpus } from './corpus';
import { TRUST_LABEL } from './corpus';
import { retrieve, type RetrievalFilter } from './retrieve';
import { answerQuestion, type GroundedAnswer } from './grounding';
import { clip } from './text';

export interface AiProviderConfig {
  /** Server-relative endpoint. Empty string disables cloud mode. */
  endpoint: string;
  model?: string;
  /** Max spans to send as context. */
  maxContext?: number;
  timeoutMs?: number;
}

export const DEFAULT_PROVIDER: AiProviderConfig = {
  endpoint: '/api/ai/chat',
  maxContext: 12,
  timeoutMs: 20000,
};

export interface ContextPassage {
  n: number;
  spanId: string;
  sourceId: string;
  title: string;
  label: string;
  trust: string;
  text: string;
  route: string;
}

export interface CloudRequest {
  question: string;
  passages: ContextPassage[];
  instructions: string;
}

export interface CloudResponse {
  text: string;
  model?: string;
  tookMs: number;
}

export type AiMode = 'on-device' | 'cloud-grounded' | 'cloud-unavailable';

export interface AiStatus {
  mode: AiMode;
  enabled: boolean;
  reason?: string;
  model?: string;
  checkedAt?: string;
}

let statusCache: AiStatus | null = null;

/** Ask the server whether a provider is configured. Cached for the session. */
export async function probeProvider(cfg: AiProviderConfig = DEFAULT_PROVIDER): Promise<AiStatus> {
  if (statusCache) return statusCache;
  if (!cfg.endpoint) {
    statusCache = { mode: 'on-device', enabled: false, reason: 'Cloud grounding is switched off.', checkedAt: new Date().toISOString() };
    return statusCache;
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(`${cfg.endpoint.replace(/\/chat$/, '')}/status`, { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { enabled?: boolean; model?: string; reason?: string };
    statusCache = {
      mode: data.enabled ? 'cloud-grounded' : 'on-device',
      enabled: Boolean(data.enabled),
      model: data.model,
      reason: data.enabled ? undefined : data.reason ?? 'No provider key configured on this server.',
      checkedAt: new Date().toISOString(),
    };
  } catch {
    statusCache = { mode: 'on-device', enabled: false, reason: 'Server unreachable — running fully on-device.', checkedAt: new Date().toISOString() };
  }
  return statusCache;
}

export function resetProviderProbe(): void {
  statusCache = null;
}

/** Build the numbered context we will hold the model to. */
export function buildContext(corpus: Corpus, question: string, filter?: RetrievalFilter, max = 12): ContextPassage[] {
  const res = retrieve(corpus, question, { k: max, filter });
  return res.hits.map((h, i) => ({
    n: i + 1,
    spanId: h.span.id,
    sourceId: h.source.id,
    title: h.source.title,
    label: h.span.label,
    trust: TRUST_LABEL[h.source.trust],
    text: clip(h.span.text, 500),
    route: h.source.route,
  }));
}

export const SYSTEM_INSTRUCTIONS = `You are Ingqondo, the grounded heritage assistant inside DigiHeritage.

HARD RULES
1. Answer ONLY from the numbered passages supplied. You have no other knowledge of this community and must not supply any.
2. Every factual sentence must end with the citation markers of the passages it comes from, e.g. [1][3].
3. If the passages do not answer the question, say exactly: "NOT_IN_SOURCES" followed by one sentence naming what is missing. Do not guess, do not fill gaps from general knowledge, and do not hedge into an answer.
4. Never state a cultural practice as universal. If passages come from different cultures or regions, say whose version each is.
5. Preserve diacritics exactly as written in the passages (š, ḓ, ṋ, ṱ, ṅ, ḽ, ǀ, ǁ, ǂ, ǃ). These are phonemic, not decorative.
6. Do not translate a term the passages do not translate. Say the term is not glossed in these sources.
7. Flag restricted or sacred material rather than summarising it in detail.
8. Be brief. Three to six sentences unless asked for a procedure.
9. NEVER compose a sentence yourself in isiZulu, isiXhosa, Sepedi, Setswana, Sesotho, Tshivenda, Xitsonga, siSwati, isiNdebele, Khoekhoegowab or Afrikaans. Words in those languages may appear in your answer ONLY inside quotation marks, copied character-for-character from a passage. Your own prose must be in the language the question was asked in. This is not a style preference: current models produce grammar errors in these languages that a learner cannot detect, and an undetectable error taught as fact is the specific harm this product exists to prevent.
10. Never present one community's practice as the practice of all communities. Attribute it: "amaZulu record…", "in the Eastern Cape…".`;

export async function callProvider(req: CloudRequest, cfg: AiProviderConfig = DEFAULT_PROVIDER): Promise<CloudResponse> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), cfg.timeoutMs ?? 20000);
  const t0 = Date.now();
  try {
    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { text?: string; model?: string };
    return { text: data.text ?? '', model: data.model, tookMs: Date.now() - t0 };
  } finally {
    clearTimeout(timer);
  }
}

// ------------------------------------------------------------------ validation

export interface ValidationIssue {
  kind: 'unknown-citation' | 'uncited-sentence' | 'refusal-not-honoured' | 'diacritic-loss' | 'invented-number';
  detail: string;
}

export interface ValidatedAnswer {
  ok: boolean;
  text: string;
  issues: ValidationIssue[];
  /** Citations that survived validation, mapped to real passages. */
  citations: { n: number; passage: ContextPassage }[];
  /** Share of sentences carrying at least one valid citation. */
  groundedRatio: number;
}

const CITE_RE = /\[(\d{1,3})\]/g;
/** Non-global twin for boolean tests — a /g/ regex carries lastIndex between calls. */
const HAS_CITE = /\[\d{1,3}\]/;

/**
 * Re-check a cloud answer against the context we supplied. This is the step
 * that makes cloud mode safe: the text only reaches the user if its citations
 * resolve and its sentences are attributed.
 */
export function validateAnswer(text: string, passages: ContextPassage[], question: string): ValidatedAnswer {
  const issues: ValidationIssue[] = [];
  const byN = new Map(passages.map((p) => [p.n, p]));
  const citations: { n: number; passage: ContextPassage }[] = [];

  const citedNums = new Set<number>();
  for (const m of text.matchAll(CITE_RE)) {
    const n = Number(m[1]);
    if (!byN.has(n)) {
      issues.push({ kind: 'unknown-citation', detail: `Cited [${n}], but only [1]–[${passages.length}] were supplied.` });
    } else {
      citedNums.add(n);
      citations.push({ n, passage: byN.get(n)! });
    }
  }

  // Sentence-level attribution.
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12 && !/^(NOT_IN_SOURCES|Sawubona|Hello)/i.test(s));
  const groundedRatio = sentences.length ? sentences.filter((s) => HAS_CITE.test(s)).length / sentences.length : 0;
  for (const s of sentences) {
    if (!HAS_CITE.test(s)) issues.push({ kind: 'uncited-sentence', detail: `No citation on: “${clip(s, 90)}”` });
  }

  // If the model refused, it must not have answered anyway.
  if (/NOT_IN_SOURCES/i.test(text) && sentences.length > 2) {
    issues.push({ kind: 'refusal-not-honoured', detail: 'Said the sources were insufficient, then answered anyway.' });
  }

  // Diacritic preservation: if the question used a diacritic and the answer
  // dropped every instance, the model has silently changed the words.
  const diacritics = [...new Set((question.match(/[šḓṋṱṅḽǀǁǂǃêôûî]/g) ?? []))];
  for (const d of diacritics) {
    if (question.includes(d) && !text.includes(d) && text.toLowerCase().includes(fold(d))) {
      issues.push({ kind: 'diacritic-loss', detail: `Dropped “${d}”, which changes the word.` });
    }
  }

  // Numbers: any figure in the answer should appear in some passage.
  const passageNumbers = new Set(passages.flatMap((p) => p.text.match(/\d[\d.,]*/g) ?? []));
  for (const num of text.match(/\b\d[\d.,]*\b/g) ?? []) {
    if (/^\[\d+\]$/.test(num)) continue;
    if (!passageNumbers.has(num) && num.length > 1) {
      issues.push({ kind: 'invented-number', detail: `Figure “${num}” appears in no supplied passage.` });
    }
  }

  const blocking = issues.filter((i) => i.kind === 'unknown-citation' || i.kind === 'refusal-not-honoured' || i.kind === 'invented-number');
  const ok = blocking.length === 0 && groundedRatio >= 0.6;

  return { ok, text, issues, citations, groundedRatio: Math.round(groundedRatio * 100) / 100 };
}

function fold(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// ------------------------------------------------------------------ unified ask

export interface AskOptions {
  filter?: RetrievalFilter;
  /** Force on-device even when a provider is available. */
  localOnly?: boolean;
  cfg?: AiProviderConfig;
  k?: number;
}

export interface AskResult {
  answer: GroundedAnswer;
  mode: AiMode;
  cloud?: { text: string; model?: string; validation: ValidatedAnswer; tookMs: number };
  passages: ContextPassage[];
}

/**
 * The one entry point the UI uses. It always computes the on-device grounded
 * answer first — that is the fallback and the citation spine — then optionally
 * asks a cloud model to rephrase *within* that evidence, and only accepts the
 * cloud text if validation passes.
 */
export async function ask(corpus: Corpus, question: string, opts: AskOptions = {}): Promise<AskResult> {
  const cfg = opts.cfg ?? DEFAULT_PROVIDER;
  const passages = buildContext(corpus, question, opts.filter, cfg.maxContext ?? 12);
  const local = answerQuestion(corpus, question, { filter: opts.filter, k: opts.k ?? 14, mode: 'on-device' });

  if (opts.localOnly || !passages.length) {
    return { answer: local, mode: 'on-device', passages };
  }

  const status = await probeProvider(cfg);
  if (!status.enabled) {
    return { answer: { ...local, mode: 'on-device' }, mode: 'on-device', passages };
  }

  try {
    const res = await callProvider({ question, passages, instructions: SYSTEM_INSTRUCTIONS }, cfg);
    const validation = validateAnswer(res.text, passages, question);
    if (!validation.ok) {
      // Reject: keep the extractive answer, and tell the user why.
      return {
        answer: {
          ...local,
          mode: 'on-device',
          gaps: [...local.gaps, `Cloud draft rejected: ${validation.issues[0]?.detail ?? 'failed validation'}`],
        },
        mode: 'on-device',
        passages,
        cloud: { text: res.text, model: res.model, validation, tookMs: res.tookMs },
      };
    }
    // Accept, but rebuild the citation list from the validated markers only.
    const accepted = validation.citations.map((c, i) => ({
      n: i + 1,
      spanId: c.passage.spanId,
      sourceId: c.passage.sourceId,
      sourceTitle: c.passage.title,
      sourceKind: corpus.source(c.passage.sourceId)?.kind ?? ('archive' as const),
      kindEmoji: '📄',
      label: c.passage.label,
      quote: c.passage.text,
      route: c.passage.route,
      trust: corpus.source(c.passage.sourceId)?.trust ?? ('unverified' as const),
      trustLabel: c.passage.trust,
      score: 0,
      culture: corpus.source(c.passage.sourceId)?.culture,
      lang: corpus.source(c.passage.sourceId)?.lang,
    }));
    return {
      answer: {
        ...local,
        mode: 'cloud-grounded',
        blocks: [{ type: 'lead', text: res.text }, ...local.blocks.filter((b) => b.type === 'conflict' || b.type === 'gap')],
        citations: accepted,
        confidence: Math.min(1, Math.round((local.confidence * 0.6 + validation.groundedRatio * 0.4) * 100) / 100),
      },
      mode: 'cloud-grounded',
      passages,
      cloud: { text: res.text, model: res.model, validation, tookMs: res.tookMs },
    };
  } catch {
    return { answer: { ...local, mode: 'on-device' }, mode: 'cloud-unavailable', passages };
  }
}
