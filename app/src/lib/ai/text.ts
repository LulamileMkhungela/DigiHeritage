/**
 * Text primitives for the Ingqondo heritage-intelligence layer.
 *
 * South African orthography is not English orthography. A tokenizer that folds
 * diacritics away destroys real distinctions:
 *   - Sepedi / Tshivenda: š ≠ s, ṱ ≠ t, ḓ ≠ d, ṋ ≠ n, ṅ ≠ n
 *   - isiXhosa / isiZulu click digraphs: c, q, x (and gc, gq, gx, nc, nq, nx…)
 *   - Khoesan-derived letters in |Xam: ǀ ǁ ǂ ǃ
 *   - Afrikaans: ê, ô, û, î, ï, è, é
 * So we keep diacritics by default and only fold them in a *secondary* field
 * used for fuzzy matching. Both fields are indexed.
 */

/** Unicode letters, digits, and the click/apostrophe characters used in SA texts. */
const TOKEN_RE = /[\p{L}\p{N}'’ǀǁǂǃ|]+/gu;

/** Characters that must survive lowercasing untouched. */
const KEEP = new Set(['ǀ', 'ǁ', 'ǂ', 'ǃ']);

/** NFD-strip accents, but only for the fuzzy field. */
export function foldAccents(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Lowercase without destroying click symbols or pipe characters. */
export function normalizeWord(w: string): string {
  const out = w.replace(/’/g, "'").toLowerCase();
  return out
    .split('')
    .filter((ch) => KEEP.has(ch) || ch !== '|')
    .join('');
}

/** Split into surface tokens, preserving order and diacritics. */
export function tokenize(text: string): string[] {
  if (!text) return [];
  const raw = text.match(TOKEN_RE) ?? [];
  const out: string[] = [];
  for (const r of raw) {
    const w = normalizeWord(r);
    if (w.length > 0) out.push(w);
  }
  return out;
}

/** Folded variant used for accent-insensitive fuzzy matching. */
export function tokenizeFolded(text: string): string[] {
  return tokenize(foldAccents(text));
}

// ------------------------------------------------------------------ stopwords

/**
 * Stopwords for English plus the six starter languages. Agglutinating Bantu
 * languages carry most meaning in stems, so function prefixes/concord markers
 * are safe to drop for retrieval — but never for display.
 */
const STOP = new Set(
  `
  a an the and or but if then than that this these those of to in on at by for with without from into onto over under
  is are was were be been being am do does did doing have has had having will would shall should can could may might must
  it its as not no nor so such very just only also about after before between during each every few more most other some
  same too up down out off again further once here there when where why how all any both either neither
  i you he she we they them his her their our your my me him us
  uku kwi nga na ke le ya wa za ze ku si ku u a e o ba bo re le se sa go tsa tse di le mo go e e
  um ng ku ze la ma mi na ku ti hi ta ha si ku ku
  ke ne o a e ba le go tsa sa tse di mo
  wat die en is van vir met nie op in te dat 'n het was maar ons jy ek hy sy hulle
  een twee drie by tot uit oor ook al nog net soos
  `.split(/\s+/).filter(Boolean),
);

export function isStopword(w: string): boolean {
  return STOP.has(w) || STOP.has(foldAccents(w));
}

/** Content-bearing tokens: stopwords and 1-character noise removed. */
export function contentTokens(text: string): string[] {
  return tokenize(text).filter((w) => w.length > 1 && !isStopword(w));
}

// ------------------------------------------------------------------ n-grams

/** Character n-grams (default 3..4) — the cheap "semantic" signal that works
 *  across languages without a trained embedder, and tolerates spelling drift
 *  and the noun-class prefixes of Bantu languages (um-, aba-, isi-, iin-…). */
export function charNgrams(word: string, min = 3, max = 4): string[] {
  const padded = `^${word}$`;
  const out: string[] = [];
  for (let n = min; n <= max; n++) {
    for (let i = 0; i + n <= padded.length; i++) out.push(padded.slice(i, i + n));
  }
  return out;
}

/** Strip a leading Bantu noun-class prefix to get a stem-ish form. */
const NOUN_PREFIXES = [
  'abantu', 'umuntu', 'abant', 'ama', 'aba', 'imi', 'iin', 'izi', 'ubu', 'ukwa', 'um', 'in', 'is', 'im', 'ii', 'i', 'u', 'o', 'e',
];

export function stemWord(w: string): string {
  for (const p of NOUN_PREFIXES) {
    if (w.length > p.length + 2 && w.startsWith(p)) return w.slice(p.length);
  }
  return w;
}

// ------------------------------------------------------------------ sentences

/** Split a paragraph into sentences. Keeps offsets so citations can point at
 *  an exact character range in the original text. */
export function sentences(text: string): { text: string; from: number; to: number }[] {
  if (!text.trim()) return [];
  const out: { text: string; from: number; to: number }[] = [];
  let start = 0;
  // Manual scan is more reliable than split() when we need offsets.
  const re = /[.!?…]+["'”’)\]]*\s+/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const end = m.index + m[0].length;
    const chunk = text.slice(start, end).trim();
    if (chunk) out.push({ text: chunk, from: start, to: start + chunk.length });
    start = end;
  }
  const tail = text.slice(start).trim();
  if (tail) out.push({ text: tail, from: start, to: start + tail.length });
  return out.filter((s) => s.text.length > 1);
}

/** Collapse internal whitespace, trim, and cap length with an ellipsis. */
export function clip(text: string, max = 220): string {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/** Remove the app's [[word|lang|meaning]] vocab-chip markup, keeping the word
 *  and appending the gloss so retrieval still sees both. */
export function stripChips(text: string): string {
  return text.replace(/\[\[([^\]|]+)\|([^\]|]+)\|([^\]]+)\]\]/g, '$1 ($3)');
}

/** Deterministic similarity of two strings in 0..1 (Dice coefficient over
 *  bigrams). Used for fuzzy duplicate/near-match detection. */
export function diceSimilarity(a: string, b: string): number {
  const grams = (s: string) => {
    const g = new Map<string, number>();
    const t = foldAccents(s.toLowerCase().replace(/\s+/g, ' '));
    for (let i = 0; i < t.length - 1; i++) {
      const k = t.slice(i, i + 2);
      g.set(k, (g.get(k) ?? 0) + 1);
    }
    return g;
  };
  const ga = grams(a);
  const gb = grams(b);
  let overlap = 0;
  let total = 0;
  for (const [k, v] of ga) {
    total += v;
    overlap += Math.min(v, gb.get(k) ?? 0);
  }
  for (const v of gb.values()) total += v;
  if (total === 0) return 0;
  return (2 * overlap) / total;
}
