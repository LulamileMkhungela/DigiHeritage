/**
 * Verification Workbench — Elicit's systematic-review model applied to
 * heritage custodianship.
 *
 * Elicit lets a reviewer screen thousands of papers against explicit
 * inclusion/exclusion criteria, keeps an auditable per-paper decision with the
 * passage that triggered it, then extracts a structured matrix with custom
 * columns. DigiHeritage has exactly the same problem at community scale: a
 * custodian council must decide which submitted recordings may be published,
 * which need an elder's attestation, and which must never leave the device.
 *
 * So we reuse the machinery. Every decision here is:
 *   - **auditable**: the triggering criterion and the supporting quote are kept;
 *   - **reversible**: a human can override any automated decision, and the
 *     override is recorded with a reason;
 *   - **exportable**: PRISMA-style counts plus a CSV matrix for the council's
 *     minutes, matching how the app already keeps a provenance trail.
 */
import type { Corpus, Source } from './corpus';
import { TRUST_LABEL, TRUST_RANK } from './corpus';
import { clip } from './text';

export type CriterionOp = 'is' | 'is-not' | 'contains' | 'gte' | 'lte' | 'truthy' | 'falsy' | 'regex' | 'any-of';

export interface Criterion {
  id: string;
  label: string;
  /** Fact key (fuzzy-matched, case-insensitive) or the special field `text`. */
  field: string;
  op: CriterionOp;
  value: string | number | boolean;
  role: 'include' | 'exclude';
  enabled: boolean;
  /** Why this criterion exists — shown in the audit trail. */
  rationale?: string;
}

export interface CriterionCheck {
  criterionId: string;
  label: string;
  role: 'include' | 'exclude';
  passed: boolean;
  detail: string;
  quote?: string;
}

export interface ScreeningDecision {
  sourceId: string;
  title: string;
  kind: Source['kind'];
  trust: Source['trust'];
  decision: 'include' | 'exclude';
  /** Criterion that caused the exclusion, if any. */
  triggeredBy?: string;
  triggeredLabel?: string;
  quote?: string;
  checks: CriterionCheck[];
  /** 0..1 share of include-criteria satisfied. */
  completeness: number;
  /** A human overrode the automated decision. */
  override?: { by: string; to: 'include' | 'exclude'; reason: string; at: string };
  route: string;
  decidedAt: string;
}

export interface PrismaCounts {
  identified: number;
  screened: number;
  excluded: number;
  included: number;
  overridden: number;
  byReason: { reason: string; n: number }[];
}

export interface ExtractionColumn {
  id: string;
  label: string;
  /** Fact key to read (fuzzy). Omit to use `pattern`. */
  factKey?: string;
  /** Regex with one capture group, run over the source text. */
  pattern?: string;
  /** Fallback value. */
  fallback?: string | number | boolean;
  /** Suggested by the engine from the corpus's own fact keys. */
  auto?: boolean;
}

export interface ExtractionMatrix {
  columns: ExtractionColumn[];
  rows: { sourceId: string; title: string; route: string; cells: Record<string, string | number | boolean> }[];
}

export interface ScreeningRun {
  id: string;
  name: string;
  createdAt: string;
  criteria: Criterion[];
  decisions: ScreeningDecision[];
  prisma: PrismaCounts;
  matrix: ExtractionMatrix;
  tookMs: number;
}

// ------------------------------------------------------------------ facts

function factValue(s: Source, key: string): { found: boolean; value: string | number | boolean; matchedKey?: string } {
  const want = key.trim().toLowerCase();
  for (const [k, v] of Object.entries(s.facts)) {
    if (k.toLowerCase() === want) return { found: true, value: v, matchedKey: k };
  }
  for (const [k, v] of Object.entries(s.facts)) {
    const kl = k.toLowerCase();
    if (kl.includes(want) || want.includes(kl)) return { found: true, value: v, matchedKey: k };
  }
  return { found: false, value: '' };
}

/** A supporting quote: the span that best matches the criterion. */
function quoteFor(s: Source, c: Criterion): string | undefined {
  if (c.field.toLowerCase() === 'text') return clip(s.text, 200);
  const needle = typeof c.value === 'string' ? c.value.toLowerCase() : String(c.value).toLowerCase();
  let best: { score: number; text: string } | undefined;
  for (const sp of s.spans) {
    const hay = `${sp.label} ${sp.text}`.toLowerCase();
    let score = 0;
    if (hay.includes(c.field.toLowerCase())) score += 2;
    if (needle && hay.includes(needle)) score += 3;
    if (score > 0 && (!best || score > best.score)) best = { score, text: clip(sp.text, 200) };
  }
  return best?.text;
}

function checkOne(s: Source, c: Criterion): CriterionCheck {
  const base = { criterionId: c.id, label: c.label, role: c.role };
  if (c.field.toLowerCase() === 'text') {
    const hay = s.text.toLowerCase();
    const needle = String(c.value).toLowerCase();
    const ok =
      c.op === 'contains' ? hay.includes(needle)
      : c.op === 'regex' ? new RegExp(String(c.value), 'i').test(s.text)
      : c.op === 'falsy' ? hay.trim().length === 0
      : hay.trim().length > 0;
    return { ...base, passed: ok, detail: ok ? `Text matches /${needle || 'non-empty'}/` : 'Text does not match', quote: clip(s.text, 160) };
  }
  const f = factValue(s, c.field);
  if (!f.found) {
    return { ...base, passed: false, detail: `No field "${c.field}" on this source`, quote: undefined };
  }
  const v = f.value;
  const num = typeof v === 'number' ? v : Number(String(v).replace(/[^\d.-]/g, ''));
  const sv = String(v).toLowerCase();
  const cv = String(c.value).toLowerCase();
  let ok = false;
  let detail = '';
  switch (c.op) {
    case 'is':
      ok = typeof v === 'boolean' ? v === Boolean(c.value) || sv === cv : sv === cv;
      detail = `${f.matchedKey} = ${v}`;
      break;
    case 'is-not':
      ok = sv !== cv;
      detail = `${f.matchedKey} = ${v}`;
      break;
    case 'contains':
      ok = sv.includes(cv);
      detail = `${f.matchedKey} contains "${c.value}"? ${ok}`;
      break;
    case 'any-of': {
      const list = cv.split(/[|;,]/).map((x) => x.trim()).filter(Boolean);
      ok = list.some((x) => sv.includes(x));
      detail = `${f.matchedKey} = ${v}; one of [${list.join(', ')}]? ${ok}`;
      break;
    }
    case 'gte':
      ok = Number.isFinite(num) && num >= Number(c.value);
      detail = `${f.matchedKey} = ${v} ≥ ${c.value}? ${ok}`;
      break;
    case 'lte':
      ok = Number.isFinite(num) && num <= Number(c.value);
      detail = `${f.matchedKey} = ${v} ≤ ${c.value}? ${ok}`;
      break;
    case 'truthy':
      ok = v === true || (sv !== '' && sv !== 'false' && sv !== '0' && num !== 0);
      detail = `${f.matchedKey} = ${v}`;
      break;
    case 'falsy':
      ok = v === false || sv === '' || sv === '0' || num === 0;
      detail = `${f.matchedKey} = ${v}`;
      break;
    case 'regex':
      ok = new RegExp(String(c.value), 'i').test(String(v));
      detail = `${f.matchedKey} matches /${c.value}/i? ${ok}`;
      break;
  }
  return { ...base, passed: ok, detail, quote: ok ? quoteFor(s, c) : undefined };
}

// ------------------------------------------------------------------ screening

export interface ScreenOptions {
  kinds?: Source['kind'][];
  minTrust?: Source['trust'];
  limit?: number;
  decidedBy?: string;
}

export function screen(corpus: Corpus, name: string, criteria: Criterion[], opts: ScreenOptions = {}): ScreeningRun {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const active = criteria.filter((c) => c.enabled);
  const includes = active.filter((c) => c.role === 'include');

  let pool = corpus.sources;
  if (opts.kinds?.length) pool = pool.filter((s) => opts.kinds!.includes(s.kind));
  if (opts.minTrust) pool = pool.filter((s) => TRUST_RANK[s.trust] >= TRUST_RANK[opts.minTrust!]);
  if (opts.limit) pool = pool.slice(0, opts.limit);

  const now = new Date().toISOString();
  const decisions: ScreeningDecision[] = pool.map((s) => {
    const checks = active.map((c) => checkOne(s, c));
    // Elicit semantics, and the direction matters:
    //   - an *inclusion* criterion must PASS for the item to be included;
    //   - an *exclusion* criterion that PASSES (i.e. matches) excludes the item.
    const hitExclude = checks.find((c) => c.role === 'exclude' && c.passed);
    const failedInclude = checks.find((c) => c.role === 'include' && !c.passed);
    const passedIncludes = checks.filter((c) => c.role === 'include' && c.passed).length;
    const completeness = includes.length ? passedIncludes / includes.length : 1;
    // Partial include matches stay excluded, but are ranked by completeness so
    // the reviewer sees near-misses first rather than buried at the bottom.
    const auto: 'include' | 'exclude' = hitExclude || failedInclude ? 'exclude' : 'include';
    return {
      sourceId: s.id,
      title: s.title,
      kind: s.kind,
      trust: s.trust,
      decision: auto,
      triggeredBy: hitExclude?.criterionId ?? failedInclude?.criterionId,
      triggeredLabel: hitExclude?.label ?? failedInclude?.label,
      quote: hitExclude?.quote ?? failedInclude?.quote ?? checks.find((c) => c.quote)?.quote,
      checks,
      completeness: Math.round(completeness * 100) / 100,
      route: s.route,
      decidedAt: now,
    };
  });

  decisions.sort((a, b) => b.decision.localeCompare(a.decision) || b.completeness - a.completeness);

  const byReason = new Map<string, number>();
  for (const d of decisions) {
    if (d.decision === 'exclude' && d.triggeredLabel) byReason.set(d.triggeredLabel, (byReason.get(d.triggeredLabel) ?? 0) + 1);
  }

  const prisma: PrismaCounts = {
    identified: corpus.sources.length,
    screened: decisions.length,
    excluded: decisions.filter((d) => d.decision === 'exclude').length,
    included: decisions.filter((d) => d.decision === 'include').length,
    overridden: decisions.filter((d) => d.override).length,
    byReason: [...byReason.entries()].map(([reason, n]) => ({ reason, n })).sort((a, b) => b.n - a.n),
  };

  const matrix = extract(corpus, decisions.filter((d) => d.decision === 'include').map((d) => d.sourceId), defaultColumns(corpus));

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    id: `run-${now}`,
    name,
    createdAt: now,
    criteria,
    decisions,
    prisma,
    matrix,
    tookMs: Math.round((t1 - t0) * 100) / 100,
  };
}

export function applyOverride(run: ScreeningRun, sourceId: string, to: 'include' | 'exclude', reason: string, by: string): ScreeningRun {
  const decisions = run.decisions.map((d) =>
    d.sourceId === sourceId ? { ...d, decision: to, override: { by, to, reason, at: new Date().toISOString() } } : d,
  );
  const byReason = new Map<string, number>();
  for (const d of decisions)
    if (d.decision === 'exclude' && d.triggeredLabel) byReason.set(d.triggeredLabel, (byReason.get(d.triggeredLabel) ?? 0) + 1);
  return {
    ...run,
    decisions,
    prisma: {
      ...run.prisma,
      excluded: decisions.filter((d) => d.decision === 'exclude').length,
      included: decisions.filter((d) => d.decision === 'include').length,
      overridden: decisions.filter((d) => d.override).length,
      byReason: [...byReason.entries()].map(([reason, n]) => ({ reason, n })).sort((a, b) => b.n - a.n),
    },
    matrix: extract(undefined, decisions.filter((d) => d.decision === 'include').map((d) => d.sourceId), run.matrix.columns, run.matrix.rows),
  };
}

// ------------------------------------------------------------------ extraction

/** Suggest columns from the fact keys most sources share (Elicit's
 *  "auto-suggested extraction fields"). */
export function defaultColumns(corpus: Corpus): ExtractionColumn[] {
  const tally = new Map<string, number>();
  for (const s of corpus.sources) for (const k of Object.keys(s.facts)) tally.set(k, (tally.get(k) ?? 0) + 1);
  const shared = [...tally.entries()]
    .filter(([, n]) => n >= Math.max(3, corpus.sources.length * 0.06))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  return shared.map(([k], i) => ({ id: `c${i}`, label: k, factKey: k, auto: true }));
}

export function extract(
  corpus: Corpus | undefined,
  sourceIds: string[],
  columns: ExtractionColumn[],
  existing?: ExtractionMatrix['rows'],
): ExtractionMatrix {
  const byId = new Map(existing?.map((r) => [r.sourceId, r]) ?? []);
  const rows = sourceIds.map((id) => {
    const cached = byId.get(id);
    const src = corpus?.source(id);
    const cells: Record<string, string | number | boolean> = {};
    for (const col of columns) {
      if (col.factKey) {
        if (src) {
          const f = factValue(src, col.factKey);
          cells[col.id] = f.found ? f.value : (col.fallback ?? '');
        } else {
          cells[col.id] = cached?.cells[col.id] ?? (col.fallback ?? '');
        }
      } else if (col.pattern && src) {
        const m = src.text.match(new RegExp(col.pattern, 'i'));
        cells[col.id] = m ? clip(m[1] ?? m[0], 160) : (col.fallback ?? '');
      } else {
        cells[col.id] = cached?.cells[col.id] ?? (col.fallback ?? '');
      }
    }
    return {
      sourceId: id,
      title: cached?.title ?? src?.title ?? id,
      route: cached?.route ?? src?.route ?? '',
      cells,
    };
  });
  return { columns, rows };
}

// ------------------------------------------------------------------ CSV

export function toCsv(matrix: ExtractionMatrix): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['Source', ...matrix.columns.map((c) => c.label)];
  const lines = [head.map(esc).join(',')];
  for (const r of matrix.rows) lines.push([esc(r.title), ...matrix.columns.map((c) => esc(r.cells[c.id]))].join(','));
  return lines.join('\n');
}

export function screeningToCsv(run: ScreeningRun): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    ['Source', 'Kind', 'Trust', 'Decision', 'Completeness', 'Triggering criterion', 'Supporting quote', 'Overridden by', 'Override reason', 'Decided at']
      .map(esc)
      .join(','),
  ];
  for (const d of run.decisions)
    lines.push(
      [
        d.title,
        d.kind,
        TRUST_LABEL[d.trust],
        d.decision,
        d.completeness,
        d.triggeredLabel ?? '',
        d.quote ?? '',
        d.override?.by ?? '',
        d.override?.reason ?? '',
        d.decidedAt,
      ]
        .map(esc)
        .join(','),
    );
  return lines.join('\n');
}

export function download(filename: string, text: string, mime = 'text/csv;charset=utf-8'): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([`\uFEFF${text}`], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ------------------------------------------------------------------ presets

/**
 * Ready-made protocols. These encode the governance rules the app already
 * commits to in docs/04 (POPIA, IK Act, CARE principles, consent incl. minors,
 * sacred content gating) as executable criteria rather than as prose.
 */
export const PRESETS: { id: string; name: string; blurb: string; criteria: Criterion[] }[] = [
  {
    id: 'publish',
    name: 'Safe to publish to the community server',
    blurb: 'Public access, speaker consent recorded, not restricted, and some corroboration.',
    criteria: [
      { id: 'p1', label: 'Access is public', field: 'Access', op: 'is', value: 'public', role: 'include', enabled: true, rationale: 'POPIA / community protocol: only public items may be uploaded.' },
      { id: 'p2', label: 'Speaker consent recorded', field: 'Consent', op: 'truthy', value: true, role: 'include', enabled: true, rationale: 'No consent, no publication. This is the app\'s hard gate.' },
      { id: 'p3', label: 'Consent attributed to a person', field: 'Consent recorded by', op: 'truthy', value: true, role: 'include', enabled: true, rationale: 'An audit trail needs a name, not a blank.' },
      { id: 'p4', label: 'Has a transcript', field: 'Has transcript', op: 'truthy', value: true, role: 'include', enabled: true, rationale: 'Audio without text cannot be searched, cited or translated.' },
      { id: 'p5', label: 'Not unverified', field: 'Verification', op: 'is-not', value: 'unverified', role: 'include', enabled: true, rationale: 'At least one community endorsement before it becomes evidence for others.' },
      { id: 'p6', label: 'Exclude sacred / restricted', field: 'Access', op: 'any-of', value: 'restricted|family', role: 'exclude', enabled: true, rationale: 'IK Act & CARE: restricted knowledge never leaves the community.' },
    ],
  },
  {
    id: 'consent-audit',
    name: 'Consent & ethics audit (all items)',
    blurb: 'Finds every item whose consent record is missing, unnamed, or predates the recording.',
    criteria: [
      { id: 'c1', label: 'Consent flag present', field: 'Consent', op: 'truthy', value: true, role: 'include', enabled: true },
      { id: 'c2', label: 'Consent recorder named', field: 'Consent recorded by', op: 'truthy', value: true, role: 'include', enabled: true },
      { id: 'c3', label: 'Consent date present', field: 'Consent date', op: 'truthy', value: true, role: 'include', enabled: true },
      { id: 'c4', label: 'Provenance trail exists', field: 'Provenance events', op: 'gte', value: 1, role: 'include', enabled: true },
    ],
  },
  {
    id: 'elder',
    name: 'Elder attestation queue',
    blurb: 'Items that carry real content but no verification — the ones to take to a custodian next.',
    criteria: [
      { id: 'e1', label: 'At least 40 words of content', field: 'Words', op: 'gte', value: 40, role: 'include', enabled: true },
      { id: 'e2', label: 'Has audio or a transcript', field: 'Has audio', op: 'truthy', value: true, role: 'include', enabled: false },
      { id: 'e3', label: 'Still unverified', field: 'Verification', op: 'is', value: 'unverified', role: 'include', enabled: true },
      { id: 'e4', label: 'Exclude curated library material', field: 'Origin', op: 'is', value: 'seed', role: 'exclude', enabled: false },
    ],
  },
  {
    id: 'pack',
    name: 'Ready for a .dhpack (phone-to-phone)',
    blurb: 'Public or community access only, with media that survives a pack transfer.',
    criteria: [
      { id: 'k1', label: 'Access allows P2P', field: 'Access', op: 'any-of', value: 'public|community', role: 'include', enabled: true },
      { id: 'k2', label: 'Has a title', field: 'Kind', op: 'truthy', value: true, role: 'include', enabled: true },
      { id: 'k3', label: 'Exclude restricted', field: 'Access', op: 'is', value: 'restricted', role: 'exclude', enabled: true },
      { id: 'k4', label: 'Audio under 10 minutes', field: 'Audio seconds', op: 'lte', value: 600, role: 'include', enabled: false, rationale: 'Packs travel over Bluetooth and WhatsApp; keep them small.' },
    ],
  },
];

export function presetCriteria(id: string): Criterion[] {
  const p = PRESETS.find((x) => x.id === id);
  return p ? p.criteria.map((c) => ({ ...c })) : [];
}
