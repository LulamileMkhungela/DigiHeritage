/**
 * Composition Copilot — the GitHub Copilot / Claude inline-assist idea, applied
 * to writing heritage content in South African languages.
 *
 * Copilot's real trick is that it suggests from *your* codebase, not from the
 * internet. O suggests from *your* archive: the vocabulary, the phrasing and
 * the cultural notes are all drawn from verified sources already in the
 * notebook, so a suggestion is also a citation.
 *
 * Deliberately absent: free-form generative prose in a target language. A model
 * that invents fluent-looking isiZulu produces errors a learner cannot detect,
 * which is the specific harm this app exists to prevent. What is here is
 * retrieval-backed: completions from an n-gram model trained on the corpus,
 * spelling fixes against the corpus's own vocabulary, and review checks against
 * the governance rules in docs/04.
 */
import type { Corpus, Source } from './corpus';
import { TRUST_LABEL } from './corpus';
import { charNgrams, clip, contentTokens, foldAccents, isStopword, tokenize } from './text';
import { seededRandom } from '../ids';

// ------------------------------------------------------------------ n-gram LM

export class NgramModel {
  /** order -> Map<contextKey, Map<next, count>> */
  private counts = new Map<number, Map<string, Map<string, number>>>();
  private totals = new Map<number, Map<string, number>>();
  private vocab = new Map<string, number>();
  private unigramTotal = 0;
  readonly trained: number;

  constructor(corpus: Corpus, orders = [1, 2, 3]) {
    for (const o of orders) {
      this.counts.set(o, new Map());
      this.totals.set(o, new Map());
    }
    let tokens = 0;
    for (const s of corpus.sources) {
      for (const sp of s.spans) {
        const seq = tokenize(sp.text).filter((w) => w.length > 0);
        for (const w of seq) this.vocab.set(w, (this.vocab.get(w) ?? 0) + 1);
        for (let i = 0; i < seq.length; i++) {
          for (const o of orders) {
            if (i + 1 < o) continue;
            const ctx = seq.slice(i + 1 - o, i + 1).join(' ');
            const next = seq[i + 1];
            const m = this.counts.get(o)!;
            let inner = m.get(ctx);
            if (!inner) m.set(ctx, (inner = new Map()));
            inner.set(next, (inner.get(next) ?? 0) + 1);
            const t = this.totals.get(o)!;
            t.set(ctx, (t.get(ctx) ?? 0) + 1);
          }
        }
        tokens += seq.length;
      }
    }
    this.trained = tokens;
    this.unigramTotal = [...this.vocab.values()].reduce((a, b) => a + b, 0);
  }

  /**
   * Interpolated (Jelinek–Mercer smoothed) probability of `next` after a
   * context. The context for order `o` is the last `o` tokens — the same
   * window the counts were built with.
   */
  probability(ctxTokens: string[], next: string): number {
    const totalUnigram = this.unigramTotal || 1;
    // Small unigram floor so an unseen word is unlikely rather than impossible.
    let p = 0.03 * ((this.vocab.get(next) ?? 0) / totalUnigram || 1e-6);
    for (const [o, w] of [[3, 0.55], [2, 0.3], [1, 0.12]] as const) {
      if (ctxTokens.length < o) continue;
      const ctx = ctxTokens.slice(-o).join(' ');
      const inner = this.counts.get(o)?.get(ctx);
      const total = this.totals.get(o)?.get(ctx) ?? 0;
      if (!inner || !total) continue;
      p += w * ((inner.get(next) ?? 0) / total);
    }
    return p;
  }

  /**
   * Candidate continuations for a context, read straight out of the count
   * tables — no corpus rescan, so this is cheap enough to run per keystroke.
   */
  continuations(ctxTokens: string[], limit = 40): { word: string; count: number; order: number }[] {
    const out: { word: string; count: number; order: number }[] = [];
    for (const o of [3, 2, 1]) {
      if (ctxTokens.length < o) continue;
      const inner = this.counts.get(o)?.get(ctxTokens.slice(-o).join(' '));
      if (!inner) continue;
      for (const [word, count] of inner) out.push({ word, count, order: o });
      if (out.length >= limit * 2) break;
    }
    return out.sort((a, b) => b.order - a.order || b.count - a.count).slice(0, limit);
  }

  has(word: string): boolean {
    return this.vocab.has(word);
  }

  frequency(word: string): number {
    return this.vocab.get(word) ?? 0;
  }

  get vocabularySize(): number {
    return this.vocab.size;
  }
}

// ------------------------------------------------------------------ complete

export interface Completion {
  text: string;
  /** How the suggestion is grounded. */
  why: string;
  score: number;
  /** Source that attests the continuation, when one does. */
  cite?: { title: string; route: string; label: string; trust: string };
  kind: 'continuation' | 'term' | 'gloss' | 'culture-note';
}

export function complete(corpus: Corpus, model: NgramModel, textBefore: string, limit = 5): Completion[] {
  const tokens = tokenize(textBefore);
  if (tokens.length === 0) return [];
  const tail = tokens.slice(-3);

  // Candidates come from the model's own count tables: highest order first.
  const cand = new Map<string, number>();
  for (const c of model.continuations(tail, 60)) {
    if (c.word.length < 2 || isStopword(c.word)) continue;
    cand.set(c.word, (cand.get(c.word) ?? 0) + c.order * Math.log(1 + c.count));
  }

  const scored = [...cand.entries()]
    .map(([w, n]) => ({ w, p: model.probability(tail, w) * (1 + n) }))
    .sort((a, b) => b.p - a.p)
    .slice(0, limit * 3);

  const out: Completion[] = [];
  for (const c of scored) {
    if (out.length >= limit) break;
    const attestation = attest(corpus, c.w, tokens[tokens.length - 1]);
    out.push({
      text: c.w,
      why: attestation
        ? `Attested in ${attestation.title} (${TRUST_LABEL[attestation.trust]})`
        : `Frequent in your notebook (${model.frequency(c.w)}×)`,
      score: Math.round(c.p * 1e6) / 1e6,
      cite: attestation
        ? { title: attestation.title, route: attestation.route, label: attestation.spans[0]?.label ?? '', trust: TRUST_LABEL[attestation.trust] }
        : undefined,
      kind: 'continuation',
    });
  }

  // If the last token is an attested term with a gloss, offer the gloss.
  const last = tokens[tokens.length - 1];
  for (const s of corpus.sources) {
    if (out.length >= limit) break;
    for (const sp of s.spans) {
      if (sp.term && sp.gloss && foldAccents(sp.term.toLowerCase()) === foldAccents(last)) {
        out.push({
          text: `— ${sp.gloss}`,
          why: `Glossary entry in ${s.title}`,
          score: 9,
          cite: { title: s.title, route: s.route, label: sp.label, trust: TRUST_LABEL[s.trust] },
          kind: 'gloss',
        });
        break;
      }
    }
  }
  return out.slice(0, limit);
}

function attest(corpus: Corpus, word: string, prev?: string): Source | undefined {
  const w = foldAccents(word.toLowerCase());
  let best: Source | undefined;
  for (const s of corpus.sources) {
    for (const sp of s.spans) {
      const seq = sp.folded;
      for (let i = 0; i < seq.length; i++) {
        if (seq[i] !== w) continue;
        if (prev && i > 0 && seq[i - 1] !== foldAccents(prev.toLowerCase())) continue;
        if (!best || s.trust === 'custodian-verified') return s;
        best = s;
      }
    }
    if (best) break;
  }
  return best;
}

// ------------------------------------------------------------------ corrections

export interface Correction {
  from: string;
  to: string;
  reason: string;
  confidence: number;
  cite?: { title: string; route: string; label: string };
  kind: 'spelling' | 'diacritic' | 'capitalisation' | 'agreement';
}

/** Damerau–Levenshtein, capped for speed. */
export function editDistance(a: string, b: string, max = 4): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const n = a.length;
  const m = b.length;
  // Full matrix: the transposition term reaches back two rows, and a rolling
  // window gets that wrong at the boundary. Inputs are single words, so the
  // cost is trivial.
  const d: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[n][m];
}

/**
 * Base letter → the accented letters that replace it in SA orthographies.
 * Sepedi, Setswana, Sesotho and Tshivenda are phonemically distinct on these:
 * `thopo` and `ṱhopo` are different words, and a learner who drops the dot
 * below has silently changed the meaning.
 */
const DIACRITIC_VARIANTS: Record<string, string[]> = {
  s: ['š'], t: ['ṱ'], d: ['ḓ'], n: ['ṋ', 'ṅ'], l: ['ḽ'], h: ['ḫ'],
  e: ['ê', 'é', 'è'], o: ['ô', 'ö'], u: ['û', 'ü'], i: ['î', 'ï'], a: ['â', 'à'],
  c: ['ç'], C: ['Č'], S: ['Š'], T: ['Ṱ'], D: ['Ḓ'], N: ['Ṋ', 'Ṅ'], L: ['Ḽ'],
};

/** All accented variants of a word that differ by one substituted letter. */
export function diacriticVariants(word: string): string[] {
  const out = new Set<string>();
  for (let i = 0; i < word.length; i++) {
    const alts = DIACRITIC_VARIANTS[word[i]];
    if (!alts) continue;
    for (const a of alts) out.add(word.slice(0, i) + a + word.slice(i + 1));
  }
  return [...out];
}

export function suggestCorrections(corpus: Corpus, model: NgramModel, text: string, limit = 6): Correction[] {
  const words = text.split(/(\s+)/);
  const out: Correction[] = [];
  const seen = new Set<string>();

  for (const raw of words) {
    if (out.length >= limit) break;
    const w = raw.trim();
    if (w.length < 3 || /^\d+$/.test(w)) continue;
    if (/[^\p{L}'’-]/u.test(w)) continue;
    const lower = w.toLowerCase();
    if (model.has(lower) || model.has(foldAccents(lower))) continue;
    if (isStopword(lower)) continue;
    const key = lower;
    if (seen.has(key)) continue;
    seen.add(key);

    // Candidate vocabulary: frequent words only, so the search stays fast.
    const foldedLower = foldAccents(lower);

    // First: does an accented variant of this exact word exist in the corpus?
    for (const variant of diacriticVariants(lower)) {
      if (!model.has(variant)) continue;
      const vsrc = attest(corpus, variant);
      out.push({
        from: w,
        to: preserveCase(w, variant),
        reason: `“${variant}” is the attested spelling — the diacritic is phonemic here, so “${w}” is a different word.`,
        confidence: 0.97,
        cite: vsrc ? { title: vsrc.title, route: vsrc.route, label: vsrc.spans[0]?.label ?? '' } : undefined,
        kind: 'diacritic',
      });
      break;
    }
    if (out.some((o) => o.from === w)) continue;
    let best: { word: string; d: number; freq: number } | undefined;
    for (const cand of vocabulary(corpus)) {
      if (cand.length < 3) continue;
      const fc = foldAccents(cand);
      if (fc === foldedLower) {
        // Pure diacritic difference — highest-value correction for Sepedi/Venda.
        best = { word: cand, d: 0, freq: model.frequency(cand) };
        break;
      }
      const d = editDistance(foldedLower, fc, 2);
      if (d > 2) continue;
      const freq = model.frequency(cand);
      if (!best || d < best.d || (d === best.d && freq > best.freq)) best = { word: cand, d, freq };
    }
    if (!best) continue;
    const src = attest(corpus, best.word);
    const diacritic = foldAccents(best.word) === foldedLower;
    out.push({
      from: w,
      to: preserveCase(w, best.word),
      reason: diacritic
        ? `“${best.word}” carries a diacritic that changes the word in Sepedi / Tshivenda / Afrikaans. It is attested ${model.frequency(best.word)}× in your notebook.`
        : `“${w}” is not in your notebook's vocabulary; the closest attested word is “${best.word}” (edit distance ${best.d}).`,
      confidence: Math.round((diacritic ? 0.95 : 1 - best.d / 4) * 100) / 100,
      cite: src ? { title: src.title, route: src.route, label: src.spans[0]?.label ?? '' } : undefined,
      kind: diacritic ? 'diacritic' : 'spelling',
    });
  }
  return out;
}

let vocabCache: { text: string[]; at: number } | null = null;
function vocabulary(corpus: Corpus): string[] {
  // Rebuild only when the corpus identity changes (cheap for a notebook).
  const key = `${corpus.sources.length}:${corpus.totalTokens}`;
  if (vocabCache && vocabCache.at === hashKey(key)) return vocabCache.text;
  const set = new Set<string>();
  for (const s of corpus.sources) for (const sp of s.spans) for (const t of tokenize(sp.text)) if (t.length > 2) set.add(t);
  const text = [...set].slice(0, 6000);
  vocabCache = { text, at: hashKey(key) };
  return text;
}
function hashKey(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  return h;
}

function preserveCase(original: string, replacement: string): string {
  if (original === original.toUpperCase() && original.length > 1) return replacement.toUpperCase();
  if (original[0] === original[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}

// ------------------------------------------------------------------ respect register

export interface RegisterHint {
  found: string;
  suggest: string;
  why: string;
  cite?: { title: string; route: string };
}

/**
 * Hlonipha / respect register. Many SA languages have a formal register used
 * with elders and in-laws. We never rewrite the user's words — we surface the
 * attested formal alternative from the corpus and let them choose.
 */
const REGISTER_MAP: { informal: RegExp; formal: string; note: string }[] = [
  { informal: /\bhey\b|\byoh\b|\beita\b/i, formal: 'Sawubona / Dumela', note: 'A greeting is expected before a request when addressing an elder.' },
  { informal: /\bgive me\b|\bi want\b/i, formal: 'Ngicela / Ke kopa', note: '“Please” (ngicela, ke kopa, ndi khou humbela) softens a request; the bare imperative is rude to an elder.' },
  { informal: /\bthanks\b|\bta\b/i, formal: 'Ngiyabonga / Ke a leboga / Enkosi', note: 'Use the full form in the language of the person you are thanking.' },
  { informal: /\bold man\b|\bold lady\b/i, formal: 'umncane / umdala, Gogo, Mkhulu, Ntate, Mme', note: 'Address elders by kinship title, not by age description.' },
  { informal: /\bdead\b/i, formal: 'ushonile / uswelekile / o hlokofetse', note: 'Many communities avoid the plain word for death; the euphemism is the respectful form.' },
];

export function registerHints(corpus: Corpus, text: string): RegisterHint[] {
  const out: RegisterHint[] = [];
  for (const r of REGISTER_MAP) {
    const m = text.match(r.informal);
    if (!m) continue;
    // Prefer an attested formal form from the corpus over our static list.
    const attested = findAttested(corpus, r.formal.split(' / ')[0]);
    out.push({
      found: m[0],
      suggest: r.formal,
      why: r.note,
      cite: attested ? { title: attested.title, route: attested.route } : undefined,
    });
  }
  return out;
}

function findAttested(corpus: Corpus, word: string): Source | undefined {
  const w = foldAccents(word.toLowerCase());
  for (const s of corpus.sources) for (const sp of s.spans) if (sp.folded.includes(w)) return s;
  return undefined;
}

// ------------------------------------------------------------------ review

export interface ReviewIssue {
  id: string;
  severity: 'blocker' | 'warning' | 'note';
  title: string;
  detail: string;
  fix?: string;
  rule: string;
}

export interface ReviewResult {
  score: number;
  verdict: 'ready' | 'needs-work' | 'blocked';
  issues: ReviewIssue[];
  passed: string[];
}

/**
 * Pre-publish review — Copilot's PR review, applied to a heritage submission.
 * The rules come straight from docs/04 (POPIA, IK Act, CARE principles):
 * consent, attribution, access level, sacred-content gating, translatability.
 */
export function reviewSubmission(input: {
  title: string;
  description?: string;
  transcript?: string;
  translation?: string;
  speaker: string;
  region?: string;
  lang?: string;
  tags?: string[];
  access: 'public' | 'community' | 'family' | 'restricted';
  consent: { speakerConsented: boolean; recordedBy: string; date: string };
  kind?: string;
  audioSeconds?: number;
}): ReviewResult {
  const issues: ReviewIssue[] = [];
  const passed: string[] = [];
  const body = `${input.title} ${input.description ?? ''} ${input.transcript ?? ''}`;

  const rule = (cond: boolean, ok: string, issue?: ReviewIssue) => {
    if (cond) passed.push(ok);
    else if (issue) issues.push(issue);
  };

  rule(input.consent.speakerConsented, 'Speaker consent recorded', {
    id: 'consent',
    severity: 'blocker',
    title: 'No speaker consent',
    detail: 'Nothing may be published, synced or shared without recorded consent. This is the app\'s hard gate and a POPIA requirement.',
    fix: 'Record the speaker\'s consent (name, date, who recorded it) before submitting.',
    rule: 'docs/04 §Consent',
  });

  rule(Boolean(input.consent.recordedBy.trim()), 'Consent attributed to a named person', {
    id: 'consent-by',
    severity: 'blocker',
    title: 'Consent has no recorder',
    detail: 'An audit trail needs a name. “Consent given” with nobody attributed is not verifiable.',
    fix: 'Add who recorded the consent.',
    rule: 'docs/04 §Consent',
  });

  rule(input.title.trim().length >= 3, 'Title present', {
    id: 'title',
    severity: 'warning',
    title: 'Title is missing or too short',
    detail: 'A title is what makes this item findable in search, in packs, and in citations.',
    fix: 'Give it a descriptive title in the source language, with an English gloss if you have one.',
    rule: 'Findability',
  });

  rule((input.transcript?.trim().length ?? 0) >= 20 || (input.description?.trim().length ?? 0) >= 20, 'Has text content', {
    id: 'text',
    severity: 'warning',
    title: 'Audio with no transcript',
    detail: 'Without text this item cannot be searched, cited, translated or checked by a custodian. It will not appear in grounded answers.',
    fix: 'Add at least a short transcript or description. Chapter markers help too.',
    rule: 'docs/03 §Findability',
  });

  rule(Boolean(input.translation?.trim()), 'Translation present', {
    id: 'translation',
    severity: 'note',
    title: 'No translation',
    detail: 'A translation lets learners and researchers outside the language community use this, and it doubles the item\'s reach.',
    fix: 'Optional, but strongly encouraged — especially for oral histories.',
    rule: 'CARE §Benefit',
  });

  rule(input.speaker.trim().length >= 2, 'Speaker named', {
    id: 'speaker',
    severity: 'warning',
    title: 'Speaker not named',
    detail: 'Attribution is how a community can corroborate or correct a claim later.',
    fix: 'Add the speaker\'s name (or a community-agreed pseudonym for sensitive material).',
    rule: 'docs/04 §Attribution',
  });

  rule((input.tags?.length ?? 0) >= 2, 'Tagged', {
    id: 'tags',
    severity: 'note',
    title: 'Fewer than two tags',
    detail: 'Tags drive the citation graph and the Consensus Meter\'s regional breakdown.',
    fix: 'Add a culture, a place, or a subject tag.',
    rule: 'Findability',
  });

  rule(input.access !== 'public' || input.consent.speakerConsented, 'Public access is consented', {
    id: 'public-consent',
    severity: 'blocker',
    title: 'Public access without consent',
    detail: 'Public items sync to the community server. That requires explicit consent.',
    fix: 'Either record consent or lower the access level to Family.',
    rule: 'docs/04 §Access levels',
  });

  // Sacred-content heuristic: warn, never auto-decide.
  const sacred = /(initiation|ulwaluko|isiko labafana|sacred|ancestral rit|secret|ancestors? only|isangoma training|umkhonjana|girls'? school|boys'? school)/i;
  if (sacred.test(body) && input.access !== 'restricted' && input.access !== 'family') {
    issues.push({
      id: 'sacred',
      severity: 'warning',
      title: 'Possibly restricted content at a public access level',
      detail:
        'The text mentions initiation, ancestral ritual or sacred practice. Under the IK Act and community protocol this material may not be shareable outside the community, and some of it may not be shareable at all.',
      fix: 'Ask the custodian council. When in doubt, set access to Restricted — it then never leaves the device.',
      rule: 'docs/04 §Restricted / IK Act',
    });
  } else {
    passed.push('No restricted-content markers at this access level');
  }

  // Minor / vulnerable speaker
  if (/\b(child|minor|school learner|grade \d|under 18)\b/i.test(body)) {
    issues.push({
      id: 'minor',
      severity: 'warning',
      title: 'A minor may be the speaker or subject',
      detail: 'Recording a minor needs a parent or guardian\'s consent in addition to the child\'s assent (POPIA s34–35).',
      fix: 'Record guardian consent, or remove identifying detail.',
      rule: 'docs/04 §Consent for minors',
    });
  }

  if ((input.audioSeconds ?? 0) > 900) {
    issues.push({
      id: 'size',
      severity: 'note',
      title: 'Long recording',
      detail: `${Math.round((input.audioSeconds ?? 0) / 60)} minutes will not travel well over Bluetooth or WhatsApp in a .dhpack.`,
      fix: 'Split it into chapters, or share the pack by USB / SD card.',
      rule: 'docs/03 §Packs',
    });
  }

  const blockers = issues.filter((i) => i.severity === 'blocker').length;
  const warnings = issues.filter((i) => i.severity === 'warning').length;
  const score = Math.max(0, Math.round(((passed.length - warnings * 0.5) / Math.max(1, passed.length + issues.length)) * 100));

  return {
    score: blockers ? 0 : score,
    verdict: blockers ? 'blocked' : warnings >= 3 ? 'needs-work' : 'ready',
    issues,
    passed,
  };
}

// ------------------------------------------------------------------ diff / explain

export interface DiffOp {
  type: 'same' | 'insert' | 'delete' | 'replace';
  a?: string;
  b?: string;
}

/** Word-level LCS diff — enough to explain an edit honestly. */
export function diffWords(a: string, b: string): DiffOp[] {
  const A = a.split(/\s+/).filter(Boolean);
  const B = b.split(/\s+/).filter(Boolean);
  const n = A.length;
  const m = B.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops: DiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      ops.push({ type: 'same', a: A[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'delete', a: A[i] });
      i++;
    } else {
      ops.push({ type: 'insert', b: B[j] });
      j++;
    }
  }
  while (i < n) ops.push({ type: 'delete', a: A[i++] });
  while (j < m) ops.push({ type: 'insert', b: B[j++] });
  // Merge adjacent delete+insert into replace for readability.
  const merged: DiffOp[] = [];
  for (let k = 0; k < ops.length; k++) {
    if (ops[k].type === 'delete' && ops[k + 1]?.type === 'insert') {
      merged.push({ type: 'replace', a: ops[k].a, b: ops[k + 1].b });
      k++;
    } else merged.push(ops[k]);
  }
  return merged;
}

export function explainEdit(corpus: Corpus, before: string, after: string): string[] {
  const ops = diffWords(before, after);
  const notes: string[] = [];
  const inserted = ops.filter((o) => o.type === 'insert' || o.type === 'replace').map((o) => o.b!);
  const removed = ops.filter((o) => o.type === 'delete' || o.type === 'replace').map((o) => o.a!);

  if (!ops.some((o) => o.type !== 'same')) return ['No change.'];

  for (const w of inserted) {
    const src = attest(corpus, w.replace(/[^\p{L}'’-]/gu, ''));
    if (src) notes.push(`“${w}” is attested in ${src.title} (${TRUST_LABEL[src.trust]}).`);
    else notes.push(`“${w}” is new — it is not in your notebook's vocabulary yet, so nothing can corroborate it.`);
  }
  for (const w of removed) {
    const had = attest(corpus, w.replace(/[^\p{L}'’-]/gu, ''));
    if (had) notes.push(`Removed “${w}”, which was attested in ${had.title}.`);
  }
  const beforeDiac = [...before].filter((c) => /[šḓṋṱṅḽǀǁǂǃêôûî]/.test(c)).length;
  const afterDiac = [...after].filter((c) => /[šḓṋṱṅḽǀǁǂǃêôûî]/.test(c)).length;
  if (afterDiac > beforeDiac) notes.push(`Added ${afterDiac - beforeDiac} diacritic(s) — these are phonemic in Sepedi, Tshivenda and Afrikaans, not decorative.`);
  if (afterDiac < beforeDiac) notes.push(`Removed ${beforeDiac - afterDiac} diacritic(s). Check this did not change the word.`);

  const wcA = tokenize(before).length;
  const wcB = tokenize(after).length;
  if (Math.abs(wcB - wcA) > 4) notes.push(`Length changed from ${wcA} to ${wcB} words.`);
  return notes.length ? notes : ['Wording changed; nothing gained or lost grounding.'];
}

// ------------------------------------------------------------------ enrich

export interface Enrichment {
  label: string;
  text: string;
  cite: { title: string; route: string; label: string; trust: string };
}

/** Offer a real, cited culture note the writer can append — never invented text. */
export function suggestCultureNote(corpus: Corpus, text: string, limit = 3): Enrichment[] {
  const terms = contentTokens(text).map(foldAccents);
  if (!terms.length) return [];
  const out: Enrichment[] = [];
  const seen = new Set<string>();
  for (const s of corpus.sources) {
    if (out.length >= limit) break;
    if (s.kind !== 'culture' && s.kind !== 'ceremony' && s.kind !== 'story') continue;
    for (const sp of s.spans) {
      if (out.length >= limit) break;
      if (!['respect', 'values', 'facts', 'importance', 'moral', 'etiquette'].includes(sp.field)) continue;
      const overlap = sp.folded.filter((t) => terms.includes(t)).length;
      if (overlap < 1) continue;
      if (seen.has(sp.id)) continue;
      seen.add(sp.id);
      out.push({
        label: sp.label,
        text: clip(sp.text, 300),
        cite: { title: s.title, route: s.route, label: sp.label, trust: TRUST_LABEL[s.trust] },
      });
    }
  }
  return out.sort((a, b) => a.cite.trust.localeCompare(b.cite.trust));
}

/** Deterministic "polish" that only reorders/normalises what the user wrote. */
export function tidy(text: string): string {
  return text
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,.;:!?])(?=\S)/g, '$1 ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\b([a-zǀǁǂǃ])/g, (m, c, off: number) => (off === 0 || /[\n.!?]\s+$/.test(text.slice(0, off)) ? c.toUpperCase() : m))
    .trim();
}

/** Pick a deterministic example sentence from the corpus for a term. */
export function exampleFor(corpus: Corpus, term: string): { sentence: string; cite: { title: string; route: string } } | undefined {
  const t = foldAccents(term.toLowerCase());
  for (const s of corpus.sources) {
    for (const sp of s.spans) {
      if (!sp.folded.includes(t)) continue;
      const words = tokenize(sp.text).length;
      if (words < 5 || words > 34) continue;
      return { sentence: sp.text, cite: { title: s.title, route: s.route } };
    }
  }
  return undefined;
}

/** Similar-sounding words in the corpus (helps learners and catches typos). */
export function nearHomophones(corpus: Corpus, word: string, limit = 4): { word: string; similarity: number }[] {
  const target = charNgrams(foldAccents(word.toLowerCase()), 3, 3);
  const tset = new Set(target);
  const out: { word: string; similarity: number }[] = [];
  for (const cand of vocabulary(corpus)) {
    if (foldAccents(cand) === foldAccents(word.toLowerCase())) continue;
    if (Math.abs(cand.length - word.length) > 3) continue;
    const cg = new Set(charNgrams(foldAccents(cand), 3, 3));
    let inter = 0;
    for (const g of cg) if (tset.has(g)) inter++;
    const sim = inter / Math.max(1, Math.min(cg.size, tset.size));
    if (sim > 0.6) out.push({ word: cand, similarity: Math.round(sim * 100) / 100 });
  }
  return out.sort((a, b) => b.similarity - a.similarity).slice(0, limit);
}

export function seededSuggestion(seed: string, options: string[]): string {
  const r = seededRandom(seed);
  return options[Math.floor(r() * options.length)];
}
