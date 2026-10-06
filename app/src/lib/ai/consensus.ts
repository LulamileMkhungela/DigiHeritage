/**
 * Consensus Meter for heritage claims — the Consensus.ai idea, adapted.
 *
 * Consensus.ai measures whether the *scientific literature* agrees. Here the
 * equivalent question is whether the *community record* agrees — and the
 * honest answer in South African heritage is often "it depends on where you
 * are". So instead of a single bar we produce:
 *
 *   - an agreement meter (support / mixed / contrast), trust-weighted;
 *   - a **regional variation** breakdown, because disagreement across cultures
 *     is usually not error but legitimate variation (umngqusho is claimed by
 *     amaXhosa and amaZulu alike, with different names and methods);
 *   - an **evidence grade** following the app's own verification ladder
 *     (custodian-verified → community-endorsed → curated → unverified);
 *   - a **corroboration count** — how many independent devices/speakers say it.
 *
 * Treating regional variation as disagreement-to-be-resolved would be a
 * category error, so it is reported separately and never lowers the grade of
 * the individual claims.
 */
import type { Corpus, Source } from './corpus';
import { TRUST_LABEL, TRUST_RANK } from './corpus';
import { retrieve, type RetrievalFilter, type SpanHit } from './retrieve';
import { polarityOf, type Polarity } from './grounding';
import { clip, contentTokens, foldAccents } from './text';

export type Verdict = 'strong-agreement' | 'agreement' | 'mixed' | 'disagreement' | 'insufficient';

export const VERDICT_INFO: Record<Verdict, { label: string; emoji: string; blurb: string; color: string }> = {
  'strong-agreement': {
    label: 'Strong agreement',
    emoji: '🟢',
    blurb: 'Independent sources concur, and the strongest ones are verified.',
    color: '#2f7d4f',
  },
  agreement: {
    label: 'General agreement',
    emoji: '🟡',
    blurb: 'Sources mostly concur, with minor differences in detail.',
    color: '#7a6a1c',
  },
  mixed: {
    label: 'Mixed / varies by region',
    emoji: '🟠',
    blurb: 'Legitimate variation. Read the regional breakdown before quoting one version as the only one.',
    color: '#c4511f',
  },
  disagreement: {
    label: 'Disagreement',
    emoji: '🔴',
    blurb: 'Sources actively contradict each other. This needs a custodian to adjudicate.',
    color: '#b3261e',
  },
  insufficient: {
    label: 'Insufficient evidence',
    emoji: '⚪',
    blurb: 'Not enough independent material in your notebook to say either way.',
    color: '#6b6b6b',
  },
};

export interface EvidenceItem {
  spanId: string;
  sourceId: string;
  title: string;
  culture?: string;
  lang?: string;
  region?: string;
  trust: Source['trust'];
  trustLabel: string;
  polarity: Polarity;
  quote: string;
  route: string;
  speaker?: string;
  weight: number;
  score: number;
}

export interface RegionRow {
  key: string;
  label: string;
  support: number;
  contrast: number;
  items: EvidenceItem[];
}

export interface ConsensusResult {
  claim: string;
  verdict: Verdict;
  /** 0..100 agreement, trust-weighted. */
  meter: number;
  supportPct: number;
  contrastPct: number;
  evidenceGrade: 'A' | 'B' | 'C' | 'D';
  gradeWhy: string;
  independent: number;
  corroboration: number;
  total: number;
  evidence: EvidenceItem[];
  regions: RegionRow[];
  /** True when the disagreement looks like regional variation, not error. */
  variationNotError: boolean;
  tookMs: number;
}

const GRADE_WHY: Record<'A' | 'B' | 'C' | 'D', string> = {
  A: 'Custodian-verified sources, corroborated independently, no contradiction.',
  B: 'Curated or community-endorsed sources with corroboration.',
  C: 'A single credible source, or several unverified ones.',
  D: 'Unverified, uncorroborated, or contradicted. Do not publish without a custodian.',
};

function weightOf(h: SpanHit): number {
  return h.final * (0.6 + TRUST_RANK[h.source.trust] * 0.1);
}

export function measureConsensus(
  corpus: Corpus,
  claim: string,
  filter?: RetrievalFilter,
): ConsensusResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const res = retrieve(corpus, claim, { k: 18, filter, lambda: 0.55 });
  const qTerms = contentTokens(claim).map(foldAccents);

  const evidence: EvidenceItem[] = res.hits.map((h) => ({
    spanId: h.span.id,
    sourceId: h.source.id,
    title: h.source.title,
    culture: h.source.culture,
    lang: h.source.lang,
    region: h.source.region,
    trust: h.source.trust,
    trustLabel: TRUST_LABEL[h.source.trust],
    polarity: polarityOf(h.span.text, qTerms),
    quote: clip(h.span.text, 240),
    route: h.source.route,
    speaker: h.source.speaker,
    weight: weightOf(h),
    score: Math.round(h.final * 100) / 100,
  }));

  const support = evidence.filter((e) => e.polarity === 'support');
  const contrast = evidence.filter((e) => e.polarity === 'contrast');
  const wSupport = support.reduce((n, e) => n + e.weight, 0);
  const wContrast = contrast.reduce((n, e) => n + e.weight, 0);
  const wTotal = wSupport + wContrast;

  const independent = new Set(evidence.map((e) => e.sourceId)).size;
  const corroboration = new Set(
    evidence.filter((e) => e.speaker).map((e) => `${e.speaker}|${e.region ?? ''}`),
  ).size;

  const supportPct = wTotal ? Math.round((wSupport / wTotal) * 100) : 0;
  const contrastPct = wTotal ? 100 - supportPct : 0;

  // A meter with no polarised evidence at all is "insufficient", not 100%.
  const meter = wTotal === 0 ? 0 : supportPct;

  const verdict = verdictOf(meter, independent, evidence.length, wTotal);

  // Regional breakdown
  const byRegion = new Map<string, EvidenceItem[]>();
  for (const e of evidence) {
    const key = e.culture || e.region || e.lang || 'General';
    const list = byRegion.get(key) ?? [];
    list.push(e);
    byRegion.set(key, list);
  }
  const regions: RegionRow[] = [...byRegion.entries()]
    .map(([key, items]) => ({
      key,
      label: key,
      support: items.filter((i) => i.polarity === 'support').length,
      contrast: items.filter((i) => i.polarity === 'contrast').length,
      items,
    }))
    .sort((a, b) => b.items.length - a.items.length);

  // Variation-vs-error: if disagreement lines up with distinct cultures/regions
  // and none of the sources is custodian-verified against another, it is
  // variation. If two sources *of the same culture* contradict, that is error.
  const sameCultureClash = regions.some((r) => r.support > 0 && r.contrast > 0);
  const variationNotError = verdict === 'mixed' && regions.length >= 2 && !sameCultureClash;

  const grade = gradeOf(evidence, verdict, independent, corroboration);

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    claim,
    verdict,
    meter,
    supportPct,
    contrastPct,
    evidenceGrade: grade,
    gradeWhy: GRADE_WHY[grade],
    independent,
    corroboration,
    total: evidence.length,
    evidence,
    regions,
    variationNotError,
    tookMs: Math.round((t1 - t0) * 100) / 100,
  };
}

function verdictOf(meter: number, independent: number, total: number, wTotal: number): Verdict {
  if (total < 2 || independent < 2 || wTotal === 0) return 'insufficient';
  if (meter >= 85 && independent >= 3) return 'strong-agreement';
  if (meter >= 65) return 'agreement';
  if (meter >= 35) return 'mixed';
  return 'disagreement';
}

function gradeOf(
  evidence: EvidenceItem[],
  verdict: Verdict,
  independent: number,
  corroboration: number,
): 'A' | 'B' | 'C' | 'D' {
  const hasVerified = evidence.some((e) => e.trust === 'custodian-verified');
  const hasCurated = evidence.some((e) => e.trust === 'curated' || e.trust === 'community-endorsed');
  if (verdict === 'disagreement') return 'D';
  if (hasVerified && verdict === 'strong-agreement') return 'A';
  if (hasCurated && independent >= 2) return 'B';
  if (independent >= 2 || corroboration >= 2) return 'C';
  return 'D';
}

// ------------------------------------------------------------------ graph

export interface GraphNode {
  id: string;
  title: string;
  kind: Source['kind'];
  emoji: string;
  culture?: string;
  trust: Source['trust'];
  /** Deep link into the app, so a graph node is one tap from its source. */
  route: string;
  degree: number;
  x: number;
  y: number;
  r: number;
}

export interface GraphEdge {
  a: string;
  b: string;
  weight: number;
  /** Shared significant terms — the "why are these connected" tooltip. */
  via: string[];
}

export interface CitationGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  clusters: { id: number; label: string; color: string; members: string[] }[];
  width: number;
  height: number;
}

/**
 * Build a co-occurrence graph over sources and lay it out with
 * Fruchterman–Reingold. Deterministic: seeded from the corpus so every device
 * draws the same map (important because the map is shareable evidence).
 */
export function buildCitationGraph(corpus: Corpus, opts: { maxNodes?: number; seed?: string } = {}): CitationGraph {
  const maxNodes = opts.maxNodes ?? 60;
  const sources = corpus.sources.slice(0, maxNodes);

  // Term → sources, restricted to distinctive terms.
  const docFreq = new Map<string, number>();
  const profiles = new Map<string, Set<string>>();
  for (const s of sources) {
    const set = new Set<string>();
    for (const sp of s.spans) for (const t of sp.folded) if (t.length > 3) set.add(t);
    profiles.set(s.id, set);
    for (const t of set) docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
  }
  const distinctive = new Set(
    [...docFreq.entries()].filter(([, n]) => n >= 2 && n <= Math.max(3, sources.length * 0.25)).map(([t]) => t),
  );

  const edgeMap = new Map<string, { weight: number; via: Set<string> }>();
  for (let i = 0; i < sources.length; i++) {
    for (let j = i + 1; j < sources.length; j++) {
      const a = profiles.get(sources[i].id)!;
      const b = profiles.get(sources[j].id)!;
      let w = 0;
      const via = new Set<string>();
      const [small, large] = a.size < b.size ? [a, b] : [b, a];
      for (const t of small) {
        if (!distinctive.has(t)) continue;
        if (large.has(t)) {
          w += 1;
          if (via.size < 4) via.add(t);
        }
      }
      if (w >= 3) {
        edgeMap.set(`${sources[i].id}|${sources[j].id}`, { weight: w, via });
      }
    }
  }

  const edges: GraphEdge[] = [...edgeMap.entries()].map(([key, v]) => {
    const [a, b] = key.split('|');
    return { a, b, weight: v.weight, via: [...v.via] };
  });

  const degree = new Map<string, number>();
  for (const e of edges) {
    degree.set(e.a, (degree.get(e.a) ?? 0) + 1);
    degree.set(e.b, (degree.get(e.b) ?? 0) + 1);
  }

  const W = 900;
  const H = 620;
  const nodes: GraphNode[] = sources.map((s) => ({
    id: s.id,
    title: s.title,
    kind: s.kind,
    emoji: emojiOf(s.kind),
    culture: s.culture,
    trust: s.trust,
    route: s.route,
    degree: degree.get(s.id) ?? 0,
    x: 0,
    y: 0,
    r: 6 + Math.min(14, (degree.get(s.id) ?? 0) * 1.6),
  }));

  layout(nodes, edges, W, H, opts.seed ?? 'ingqondo');
  const clusters = clusterOf(sources, edges);

  return { nodes, edges, clusters, width: W, height: H };
}

function emojiOf(kind: Source['kind']): string {
  return (
    {
      archive: '🗃️',
      story: '🦁',
      recipe: '🍲',
      ceremony: '💍',
      library: '📚',
      game: '🎯',
      culture: '🌍',
      phrase: '🗣️',
      indaba: '💬',
    } as const
  )[kind];
}

/** Fruchterman–Reingold with a seeded start, so the layout is reproducible. */
function layout(nodes: GraphNode[], edges: GraphEdge[], W: number, H: number, seed: string): void {
  const rand = mulberry(seed);
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  for (const n of nodes) {
    n.x = W / 2 + (rand() - 0.5) * W * 0.7;
    n.y = H / 2 + (rand() - 0.5) * H * 0.7;
  }
  const area = W * H;
  const k = Math.sqrt(area / Math.max(1, nodes.length)) * 0.85;
  let temp = W / 8;
  const disp = nodes.map(() => ({ x: 0, y: 0 }));
  const ITER = 260;
  for (let it = 0; it < ITER; it++) {
    for (const d of disp) {
      d.x = 0;
      d.y = 0;
    }
    // Repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        let dx = nodes[i].x - nodes[j].x;
        let dy = nodes[i].y - nodes[j].y;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.01) {
          dx = (rand() - 0.5) * 0.1;
          dy = (rand() - 0.5) * 0.1;
          dist = 0.01;
        }
        const f = (k * k) / dist;
        disp[i].x += (dx / dist) * f;
        disp[i].y += (dy / dist) * f;
        disp[j].x -= (dx / dist) * f;
        disp[j].y -= (dy / dist) * f;
      }
    }
    // Attraction along edges, stronger for heavier edges
    for (const e of edges) {
      const i = idx.get(e.a);
      const j = idx.get(e.b);
      if (i === undefined || j === undefined) continue;
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dist = Math.max(0.01, Math.hypot(dx, dy));
      const f = (dist * dist) / k / (1 + Math.log(1 + e.weight) * 0.5);
      disp[i].x -= (dx / dist) * f;
      disp[i].y -= (dy / dist) * f;
      disp[j].x += (dx / dist) * f;
      disp[j].y += (dy / dist) * f;
    }
    // Apply with cooling
    for (let i = 0; i < nodes.length; i++) {
      const d = disp[i];
      const len = Math.max(0.01, Math.hypot(d.x, d.y));
      nodes[i].x += (d.x / len) * Math.min(len, temp);
      nodes[i].y += (d.y / len) * Math.min(len, temp);
      nodes[i].x = Math.max(24, Math.min(W - 24, nodes[i].x));
      nodes[i].y = Math.max(24, Math.min(H - 24, nodes[i].y));
    }
    temp *= 0.965;
  }
  // Centre and scale to the canvas
  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  if (!xs.length) return;
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const sx = (W - 80) / Math.max(1, maxX - minX);
  const sy = (H - 80) / Math.max(1, maxY - minY);
  const s = Math.min(sx, sy, 4);
  for (const n of nodes) {
    n.x = 40 + (n.x - minX) * s;
    n.y = 40 + (n.y - minY) * s;
    n.x = Math.round(n.x * 10) / 10;
    n.y = Math.round(n.y * 10) / 10;
  }
}

function mulberry(seedStr: string): () => number {
  let a = 0;
  for (let i = 0; i < seedStr.length; i++) a = (Math.imul(a, 31) + seedStr.charCodeAt(i)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLUSTER_COLORS = ['#b5432a', '#2f6f62', '#5b4a9e', '#c4511f', '#2c6aa0', '#7a6a1c', '#3f7f2f', '#8c2f5c'];

/** Labelled connected components (simple BFS over edges). */
function clusterOf(sources: Source[], edges: GraphEdge[]) {
  const adj = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    const list = adj.get(a);
    if (list) list.push(b);
    else adj.set(a, [b]);
  };
  for (const e of edges) {
    link(e.a, e.b);
    link(e.b, e.a);
  }
  const seen = new Set<string>();
  const clusters: CitationGraph['clusters'] = [];
  for (const s of sources) {
    if (seen.has(s.id) || !adj.has(s.id)) continue;
    const members: string[] = [];
    const queue = [s.id];
    seen.add(s.id);
    while (queue.length) {
      const cur = queue.shift()!;
      members.push(cur);
      for (const nb of adj.get(cur) ?? []) {
        if (!seen.has(nb)) {
          seen.add(nb);
          queue.push(nb);
        }
      }
    }
    if (members.length < 2) continue;
    // Label from the most frequent culture/kind in the cluster.
    const tally = new Map<string, number>();
    for (const m of members) {
      const src = sources.find((x) => x.id === m);
      if (!src) continue;
      const key = src.culture || src.kind;
      tally.set(key, (tally.get(key) ?? 0) + 1);
    }
    const label = [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Mixed';
    clusters.push({
      id: clusters.length,
      label,
      color: CLUSTER_COLORS[clusters.length % CLUSTER_COLORS.length],
      members,
    });
  }
  return clusters.sort((a, b) => b.members.length - a.members.length);
}
