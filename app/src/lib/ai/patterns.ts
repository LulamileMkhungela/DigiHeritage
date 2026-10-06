/**
 * Pattern Studio — the Figma AI / Visily / Uizard gesture (text → design,
 * sketch → design, screenshot → design, theme generator, component library),
 * applied to something this app can actually be authoritative about: Southern
 * African beadwork grammar.
 *
 * Three input modes, all on-device:
 *   - **text → pattern**: describe a feeling or occasion, get a panel built
 *     from named motifs and the attested colour vocabulary;
 *   - **sketch/photo → pattern**: quantise a real image onto the bead grid by
 *     nearest colour, exactly as Visily converts a screenshot into editable
 *     components — here the "components" are beads;
 *   - **culture → theme**: a palette and default motif set derived from a
 *     culture profile.
 *
 * The meaning readings are quoted from the app's own beadwork content with its
 * existing caveat: colour symbolism is documented, but it varies by region, era
 * and combination, so we never present a single fixed code.
 */
import { BEAD_COLORS, type BeadColor } from '../../content/beadwork';
import { CULTURES } from '../../content/cultures';
import { seededRandom } from '../ids';
import { foldAccents } from './text';

export type MotifId = 'diamond' | 'chevron' | 'zigzag' | 'triangles' | 'bars' | 'cross' | 'border' | 'field';

export const MOTIFS: { id: MotifId; name: string; blurb: string; emoji: string }[] = [
  { id: 'diamond', name: 'Idayimane (diamond)', blurb: 'The central lozenge — the most common focus motif on a Zulu panel, often read as the person wearing it.', emoji: '◆' },
  { id: 'chevron', name: 'Chevron', blurb: 'Nested V shapes pointing inward; used as a frame that leads the eye to the centre.', emoji: '⋀' },
  { id: 'zigzag', name: 'Zigzag (umgqa)', blurb: 'A running zigzag band, frequently marking a border or a change of section.', emoji: '〰' },
  { id: 'triangles', name: 'Triangles', blurb: 'Alternating triangles; in Ndebele wall art the triangle is the basic unit of the whole composition.', emoji: '▲' },
  { id: 'bars', name: 'Bars', blurb: 'Horizontal registers. Bead panels are often read in rows, top to bottom.', emoji: '▬' },
  { id: 'cross', name: 'Cross / star', blurb: 'A small repeated cross, used as filler between larger motifs.', emoji: '✚' },
  { id: 'border', name: 'Border', blurb: 'A framing edge in one or two colours that separates the panel from the garment.', emoji: '▢' },
  { id: 'field', name: 'Field', blurb: 'A plain ground colour. The ground is not empty — it sets the reading of everything on it.', emoji: '▫' },
];

export interface PatternSpec {
  cols: number;
  rows: number;
  /** Row-major palette indices into BEAD_COLORS. -1 = no bead (ground). */
  grid: number[];
  motif: MotifId;
  palette: number[];
  symmetric: boolean;
}

export interface PatternReading {
  dominant: { color: BeadColor; pct: number }[];
  meanings: { color: BeadColor; positive: string; negative?: string }[];
  caveat: string;
  /** The prompt words that drove each colour choice — the "why". */
  rationale: { color: BeadColor; word: string; note: string }[];
}

// ------------------------------------------------------------------ colour meaning

interface MeaningRule {
  re: RegExp;
  colorId: number;
  note: string;
}

/**
 * Word → colour, derived from the meanings already documented in
 * content/beadwork.ts rather than invented here. Each rule names the sense it
 * is responding to, so the studio can show its working.
 */
const MEANING_RULES: MeaningRule[] = [
  { re: /\b(love|uthando|heart|romance|valentine|dating)\b/i, colorId: 2, note: 'Red carries intense love and passion.' },
  { re: /\b(marriage|wedding|umshado|umabo|union|commit)\b/i, colorId: 1, note: 'Black is read as marriage and rebirth in this tradition.' },
  { re: /\b(pure|peace|calm|light|spiritual|bless|prayer|clean)\b/i, colorId: 0, note: 'White is purity, love and spiritual light — the one colour with no negative reading.' },
  { re: /\b(faithful|loyal|trust|request|ask|longing|miss)\b/i, colorId: 3, note: 'Blue is faithfulness, and also a request.' },
  { re: /\b(growth|new|hope|content|happy|harvest|spring)\b/i, colorId: 4, note: 'Green is contentment and new growth.' },
  { re: /\b(wealth|money|prosper|fertile|family|children|abundance|cattle)\b/i, colorId: 5, note: 'Yellow is wealth and fertility.' },
  { re: /\b(status|promise|high|honour|respect|royal|chief)\b/i, colorId: 6, note: 'Pink is high status and a promise.' },
  { re: /\b(sorrow|grief|mourning|loss|death|funeral)\b/i, colorId: 1, note: 'Black also carries sorrow — context decides which reading applies.' },
  { re: /\b(anger|conflict|heartache|pain|jealous)\b/i, colorId: 2, note: 'Red also carries anger and heartache.' },
  { re: /\b(lonely|alone|distance|apart|far)\b/i, colorId: 3, note: 'Blue also carries loneliness.' },
  { re: /\b(sick|ill|wither|fading|weak)\b/i, colorId: 5, note: 'Yellow also carries withering.' },
  { re: /\b(poor|poverty|hardship|struggle)\b/i, colorId: 6, note: 'Pink also carries poverty.' },
  { re: /\b(celebrat|festival|joy|dance|party|heritage day)\b/i, colorId: 5, note: 'Celebration reads bright: yellow and red together.' },
];

export function colorById(id: number): BeadColor {
  return BEAD_COLORS[id] ?? BEAD_COLORS[0];
}

/** Choose a palette from a prompt, with an explicit rationale for each pick. */
export function paletteFromText(prompt: string, size = 4): { palette: number[]; rationale: PatternReading['rationale'] } {
  const hits: { colorId: number; word: string; note: string; weight: number }[] = [];
  for (const rule of MEANING_RULES) {
    const m = prompt.match(rule.re);
    if (m) hits.push({ colorId: rule.colorId, word: m[0], note: rule.note, weight: m[0].length });
  }
  const tally = new Map<number, { word: string; note: string; n: number }>();
  for (const h of hits) {
    const cur = tally.get(h.colorId);
    if (cur) cur.n += 1;
    else tally.set(h.colorId, { word: h.word, note: h.note, n: 1 });
  }
  const ranked = [...tally.entries()].sort((a, b) => b[1].n - a[1].n);
  const palette = ranked.map(([id]) => id);
  const rationale = ranked.map(([id, r]) => ({ color: colorById(id), word: r.word, note: r.note }));

  // Pad deterministically so a sparse prompt still yields a workable panel.
  const rand = seededRandom(`pal:${prompt}`);
  while (palette.length < size) {
    const cand = Math.floor(rand() * BEAD_COLORS.length);
    if (!palette.includes(cand)) palette.push(cand);
  }
  // The *last* entry is the ground, and the ground must be a deliberate neutral
  // rather than whatever padding colour landed there. White is the neutral
  // ground in this tradition (and the one colour with no negative reading);
  // black is the fallback when white is already carrying meaning.
  const semantic = palette.slice(0, Math.max(1, size - 1));
  const ground = semantic.includes(0) ? (semantic.includes(1) ? 6 : 1) : 0;
  return { palette: [...semantic, ground], rationale };
}

// ------------------------------------------------------------------ motifs

function inGrid(cols: number, rows: number, c: number, r: number): boolean {
  return c >= 0 && c < cols && r >= 0 && r < rows;
}

export function generatePattern(opts: {
  cols?: number;
  rows?: number;
  motif?: MotifId;
  palette: number[];
  seed?: string;
  symmetric?: boolean;
}): PatternSpec {
  const cols = opts.cols ?? 12;
  const rows = opts.rows ?? 8;
  const palette = opts.palette.length ? opts.palette : [0, 1, 2];
  const rand = seededRandom(opts.seed ?? `${cols}x${rows}:${palette.join(',')}:${opts.motif ?? 'auto'}`);
  const motif: MotifId = opts.motif ?? (['diamond', 'chevron', 'zigzag', 'triangles'] as MotifId[])[Math.floor(rand() * 4)];
  const symmetric = opts.symmetric ?? true;
  const grid = new Array<number>(cols * rows).fill(palette[palette.length - 1] ?? 0);
  const [ground, a, b, c] = [palette[palette.length - 1] ?? 0, palette[0] ?? 1, palette[1] ?? 2, palette[2] ?? 0];
  grid.fill(ground);

  const set = (col: number, row: number, v: number) => {
    if (!inGrid(cols, rows, col, row)) return;
    grid[row * cols + col] = v;
    if (symmetric) grid[row * cols + (cols - 1 - col)] = v;
  };

  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;

  switch (motif) {
    case 'diamond': {
      const maxD = Math.min(cx + 0.5, cy + 0.5);
      for (let r = 0; r < rows; r++)
        for (let col = 0; col < cols; col++) {
          const d = Math.abs(col - cx) / Math.max(0.5, cx) + Math.abs(r - cy) / Math.max(0.5, cy);
          const scaled = d * maxD;
          if (scaled <= maxD * 0.34) set(col, r, a);
          else if (scaled <= maxD * 0.62) set(col, r, b);
          else if (scaled <= maxD * 0.88) set(col, r, c);
        }
      break;
    }
    case 'chevron': {
      for (let r = 0; r < rows; r++)
        for (let col = 0; col < cols; col++) {
          const d = Math.abs(col - cx) + Math.abs(r - cy);
          const band = Math.floor(d) % 3;
          set(col, r, band === 0 ? a : band === 1 ? b : ground);
        }
      break;
    }
    case 'zigzag': {
      for (let col = 0; col < cols; col++) {
        const phase = Math.abs(((col % 4) - 2));
        for (let r = 0; r < rows; r++) {
          const mid = cy;
          const amp = rows / 3;
          const y = Math.round(mid + (phase - 1) * (amp / 2));
          if (Math.abs(r - y) <= 0) set(col, r, a);
          else if (Math.abs(r - y) === 1) set(col, r, b);
        }
      }
      break;
    }
    case 'triangles': {
      for (let r = 0; r < rows; r++)
        for (let col = 0; col < cols; col++) {
          const unit = Math.floor(cols / 4) || 1;
          const local = col % unit;
          const up = (r + Math.floor(col / unit)) % 2 === 0;
          const inside = up ? local <= Math.floor(r / Math.max(1, rows / unit)) : local >= unit - 1 - Math.floor(r / Math.max(1, rows / unit));
          set(col, r, inside ? ((Math.floor(col / unit) + r) % 2 === 0 ? a : b) : ground);
        }
      break;
    }
    case 'bars': {
      for (let r = 0; r < rows; r++)
        for (let col = 0; col < cols; col++) set(col, r, [a, ground, b, ground][r % 4]);
      break;
    }
    case 'cross': {
      for (let r = 0; r < rows; r++)
        for (let col = 0; col < cols; col++) {
          const on = (col + r) % 2 === 0 && col % 3 !== 2;
          set(col, r, on ? a : ground);
        }
      break;
    }
    case 'border': {
      for (let r = 0; r < rows; r++)
        for (let col = 0; col < cols; col++) {
          const edge = r === 0 || r === rows - 1 || col === 0 || col === cols - 1;
          const inner = r === 1 || r === rows - 2 || col === 1 || col === cols - 2;
          set(col, r, edge ? a : inner ? b : ground);
        }
      break;
    }
    case 'field': {
      for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) set(col, r, ground);
      break;
    }
  }
  return { cols, rows, grid, motif, palette, symmetric };
}

/** Text → pattern, the Figma "First Draft" / Uizard "Autodesigner" gesture. */
export function patternFromText(prompt: string, opts: { cols?: number; rows?: number; motif?: MotifId } = {}): { spec: PatternSpec; reading: PatternReading } {
  const { palette, rationale } = paletteFromText(prompt);
  const motif = opts.motif ?? motifFromText(prompt);
  const spec = generatePattern({ ...opts, palette, motif, seed: prompt });
  return { spec, reading: readPattern(spec, rationale) };
}

function motifFromText(prompt: string): MotifId {
  const p = prompt.toLowerCase();
  if (/(diamond|loyenge|centre|center|focus|lozenge)/.test(p)) return 'diamond';
  if (/(chevron|arrow|point|inward|frame)/.test(p)) return 'chevron';
  if (/(zigzag|wave|running|band|river|water)/.test(p)) return 'zigzag';
  if (/(triangle|ndebele|geometric|angular)/.test(p)) return 'triangles';
  if (/(bars?|stripes?|rows?|register|simple|minimal)/.test(p)) return 'bars';
  if (/(border|edge|frame|outline)/.test(p)) return 'border';
  if (/(cross|star|filler|small|dot)/.test(p)) return 'cross';
  if (/(plain|field|ground|solid|blank)/.test(p)) return 'field';
  return 'diamond';
}

export function readPattern(spec: PatternSpec, rationale: PatternReading['rationale'] = []): PatternReading {
  const tally = new Map<number, number>();
  for (const v of spec.grid) if (v >= 0) tally.set(v, (tally.get(v) ?? 0) + 1);
  const total = [...tally.values()].reduce((a, b) => a + b, 0) || 1;
  const dominant = [...tally.entries()]
    .map(([id, n]) => ({ color: colorById(id), pct: Math.round((n / total) * 100) }))
    .sort((a, b) => b.pct - a.pct);
  return {
    dominant,
    meanings: dominant.map((d) => ({ color: d.color, positive: d.color.positive, negative: d.color.negative })),
    caveat:
      'Colour symbolism in Zulu and Ndebele beadwork is well documented, but meaning shifts with region, era and — above all — combination. The same red can be passion or anger. Treat this as a prompt for conversation with a beadworker, not as a fixed code.',
    rationale,
  };
}

// ------------------------------------------------------------------ culture themes

export interface BeadTheme {
  id: string;
  name: string;
  palette: number[];
  motif: MotifId;
  rationale: string;
  gradient: string;
}

/** Culture → theme, the Visily/Uizard "theme generator" gesture. */
export function themeForCulture(cultureId: string): BeadTheme {
  const c = CULTURES.find((x) => x.id === cultureId) ?? CULTURES[0];
  const rand = seededRandom(`theme:${c.id}`);
  // Derive the palette from the culture's own colour, mapped to the nearest bead.
  const seedHex = c.color;
  const nearest = nearestBead(seedHex);
  const palette = [nearest, 0, ...shuffleRange(BEAD_COLORS.length, 2, rand)].filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 4);
  const motif: MotifId = /ndebele|zulu/i.test(c.name) ? 'triangles' : /xhosa|sotho|tswana|pedi/i.test(c.name) ? 'chevron' : 'diamond';
  return {
    id: `theme-${c.id}`,
    name: `${c.selfName || c.name} panel`,
    palette,
    motif,
    rationale: `Palette seeded from ${c.name}'s profile colour (${seedHex}), paired with white ground and the ${motif} motif common to ${c.regions[0] ?? 'the region'} panel work.`,
    gradient: `linear-gradient(135deg, ${seedHex}, ${colorById(palette[1] ?? 0).hex})`,
  };
}

function shuffleRange(n: number, count: number, rand: () => number): number[] {
  const out: number[] = [];
  while (out.length < count) {
    const v = Math.floor(rand() * n);
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

/** Perceptual-ish distance (weighted RGB, cheap and good enough for 7 colours). */
export function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  const rMean = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt((2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db);
}

export function nearestBead(hex: string): number {
  const rgb = hexToRgb(hex);
  let best = 0;
  let bestD = Infinity;
  for (const c of BEAD_COLORS) {
    const d = colorDistance(rgb, hexToRgb(c.hex));
    if (d < bestD) {
      bestD = d;
      best = c.id;
    }
  }
  return best;
}

// ------------------------------------------------------------------ image → pattern

export interface ImageLike {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/**
 * Sketch / photo → pattern. The Visily "screenshot to editable design" move:
 * take a picture of a hand-drawn bead pattern, an existing panel, or a
 * competitor's motif, and get back an editable grid.
 *
 * Method: box-sample the image to the target grid, then snap each cell to the
 * nearest bead colour in weighted-RGB space. Fully on-device, deterministic,
 * no cloud vision — which is the point, since the material may be a family
 * heirloom that must never leave the phone.
 */
export function patternFromImage(
  image: ImageLike,
  opts: { cols?: number; rows?: number; transparentThreshold?: number; symmetric?: boolean } = {},
): { spec: PatternSpec; reading: PatternReading; coverage: number } {
  const cols = opts.cols ?? 12;
  const rows = opts.rows ?? 8;
  const grid = new Array<number>(cols * rows).fill(-1);
  let filled = 0;
  const threshold = opts.transparentThreshold ?? 245;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Box-sample the source region.
      const x0 = Math.floor((c / cols) * image.width);
      const x1 = Math.max(x0 + 1, Math.floor(((c + 1) / cols) * image.width));
      const y0 = Math.floor((r / rows) * image.height);
      const y1 = Math.max(y0 + 1, Math.floor(((r + 1) / rows) * image.height));
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let n = 0;
      let lightSum = 0;
      for (let y = y0; y < y1 && y < image.height; y++) {
        for (let x = x0; x < x1 && x < image.width; x++) {
          const i = (y * image.width + x) * 4;
          const a = image.data[i + 3];
          if (a < 32) continue;
          sr += image.data[i];
          sg += image.data[i + 1];
          sb += image.data[i + 2];
          lightSum += (image.data[i] + image.data[i + 1] + image.data[i + 2]) / 3;
          n++;
        }
      }
      if (!n) continue;
      const avg: [number, number, number] = [sr / n, sg / n, sb / n];
      // Near-white cells are treated as paper/ground and left empty, so a
      // photographed pencil sketch yields a pattern rather than a white panel.
      if (lightSum / n > threshold) {
        grid[r * cols + c] = -1;
        continue;
      }
      let best = 0;
      let bestD = Infinity;
      for (const bc of BEAD_COLORS) {
        const d = colorDistance(avg, hexToRgb(bc.hex));
        if (d < bestD) {
          bestD = d;
          best = bc.id;
        }
      }
      grid[r * cols + c] = best;
      filled++;
    }
  }

  if (opts.symmetric) {
    // Mirror the denser half onto the lighter one, as real panel work is worked.
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < Math.floor(cols / 2); c++) {
        const l = grid[r * cols + c];
        const ri = grid[r * cols + (cols - 1 - c)];
        if (l === -1 && ri !== -1) grid[r * cols + c] = ri;
        else if (ri === -1 && l !== -1) grid[r * cols + (cols - 1 - c)] = l;
      }
    }
    filled = grid.filter((v) => v >= 0).length;
  }

  const palette = [...new Set(grid.filter((v) => v >= 0))].sort((a, b) => a - b);
  const spec: PatternSpec = { cols, rows, grid, motif: 'field', palette, symmetric: opts.symmetric ?? false };
  return { spec, reading: readPattern(spec), coverage: filled / (cols * rows) };
}

/** Guess which motif a grid most resembles — the "component detection" step. */
export function detectMotif(spec: PatternSpec): { motif: MotifId; confidence: number }[] {
  const scores: { motif: MotifId; confidence: number }[] = [];
  for (const m of MOTIFS) {
    const candidate = generatePattern({ cols: spec.cols, rows: spec.rows, palette: spec.palette.length ? spec.palette : [0, 1, 2], motif: m.id, symmetric: false });
    let same = 0;
    for (let i = 0; i < spec.grid.length; i++) if (spec.grid[i] === candidate.grid[i]) same++;
    scores.push({ motif: m.id, confidence: Math.round((same / spec.grid.length) * 100) / 100 });
  }
  return scores.sort((a, b) => b.confidence - a.confidence);
}

// ------------------------------------------------------------------ export

export function patternToSvg(spec: PatternSpec, bead = 16, gap = 1): string {
  const w = spec.cols * bead;
  const h = spec.rows * bead;
  const cells: string[] = [];
  for (let r = 0; r < spec.rows; r++) {
    for (let c = 0; c < spec.cols; c++) {
      const v = spec.grid[r * spec.cols + c];
      if (v < 0) continue;
      const color = colorById(v).hex;
      cells.push(
        `<rect x="${c * bead + gap / 2}" y="${r * bead + gap / 2}" width="${bead - gap}" height="${bead - gap}" rx="${(bead - gap) / 2}" fill="${color}" stroke="rgba(0,0,0,.18)" stroke-width="0.6"/>`,
      );
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#f5f1e8"/>${cells.join('')}</svg>`;
}

export function patternToDataUrl(spec: PatternSpec, bead = 16): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(patternToSvg(spec, bead))}`;
}

/** Render to a canvas and return a PNG data URL (for sharing / saving). */
export async function patternToPng(spec: PatternSpec, bead = 24): Promise<string | undefined> {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = spec.cols * bead;
  canvas.height = spec.rows * bead;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.fillStyle = '#f5f1e8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < spec.rows; r++) {
    for (let c = 0; c < spec.cols; c++) {
      const v = spec.grid[r * spec.cols + c];
      if (v < 0) continue;
      ctx.fillStyle = colorById(v).hex;
      ctx.beginPath();
      ctx.arc(c * bead + bead / 2, r * bead + bead / 2, bead / 2 - 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  return canvas.toDataURL('image/png');
}

/** Grid → compact run-length text, for packs and clipboard sharing. */
export function patternToText(spec: PatternSpec): string {
  const rows: string[] = [];
  for (let r = 0; r < spec.rows; r++) {
    const row = spec.grid.slice(r * spec.cols, (r + 1) * spec.cols).map((v) => (v < 0 ? '.' : v.toString(36)));
    rows.push(row.join(''));
  }
  return `dhbead v1 ${spec.cols}x${spec.rows} motif=${spec.motif}\n${rows.join('\n')}`;
}

export function patternFromText_(text: string): PatternSpec | undefined {
  const head = text.match(/dhbead v1 (\d+)x(\d+) motif=(\w+)/);
  if (!head) return undefined;
  const cols = Number(head[1]);
  const rows = Number(head[2]);
  const lines = text.split('\n').slice(1).filter((l) => l.trim().length === cols);
  if (lines.length < rows) return undefined;
  const grid: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (const ch of lines[r]) grid.push(ch === '.' ? -1 : parseInt(ch, 36));
  }
  const palette = [...new Set(grid.filter((v) => v >= 0))].sort((a, b) => a - b);
  return { cols, rows, grid, motif: head[3] as MotifId, palette, symmetric: false };
}

export function colorNameQuery(prompt: string): BeadColor[] {
  const q = foldAccents(prompt.toLowerCase());
  return BEAD_COLORS.filter((c) => q.includes(foldAccents(c.name.toLowerCase())) || q.includes(foldAccents(c.zulu.toLowerCase())));
}
