/**
 * Echo — on-device pronunciation comparison with no speech recogniser.
 *
 * Why this approach: there is no reliable speech recognition for most South
 * African languages, and a recogniser would need data and a server. Comparing a
 * learner's attempt to a native *template* recording with Dynamic Time Warping
 * (DTW) needs neither, and is the established technique for low-resource
 * languages (e.g. Lee & Glass, MIT 2013; DTW alignment-based scoring 2026).
 *
 * Pipeline: decode → mono 16 kHz → trim silence → 25 ms frames / 10 ms hop →
 * 13 MFCC-style features (log-mel + DCT, mean/variance normalised) → DTW with
 * a Sakoe-Chiba band → normalised path cost → 0–100 similarity score, plus
 * which part of the phrase differed most and a pitch contour (tone matters in
 * Nguni and Sotho-Tswana languages).
 *
 * Honest framing in the UI: this measures similarity to ONE reference speaker,
 * not "correctness". Accents and voices differ; it is a practice mirror.
 */

export const SR = 16000;
const FRAME = 400; // 25 ms
const HOP = 160; // 10 ms
const NFFT = 512;
const NMEL = 26;
const NCEP = 13;

// ---------------------------------------------------------------- FFT

function fftPower(re: Float64Array): Float64Array {
  const n = re.length;
  const im = new Float64Array(n);
  // bit reversal
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k + len / 2] = re[i + k] - ar;
        im[i + k + len / 2] = im[i + k] - ai;
        re[i + k] += ar;
        im[i + k] += ai;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
  const out = new Float64Array(n / 2 + 1);
  for (let i = 0; i <= n / 2; i++) out[i] = (re[i] * re[i] + im[i] * im[i]) / n;
  return out;
}

// ---------------------------------------------------------------- mel bank

const hz2mel = (f: number) => 2595 * Math.log10(1 + f / 700);
const mel2hz = (m: number) => 700 * (10 ** (m / 2595) - 1);

let melBank: Float64Array[] | undefined;
function getMelBank(): Float64Array[] {
  if (melBank) return melBank;
  const lo = hz2mel(80);
  const hi = hz2mel(7600);
  const pts = Array.from({ length: NMEL + 2 }, (_, i) => mel2hz(lo + ((hi - lo) * i) / (NMEL + 1)));
  const bins = pts.map((f) => Math.floor(((NFFT + 1) * f) / SR));
  melBank = Array.from({ length: NMEL }, (_, m) => {
    const w = new Float64Array(NFFT / 2 + 1);
    for (let k = bins[m]; k < bins[m + 1]; k++) w[k] = (k - bins[m]) / Math.max(1, bins[m + 1] - bins[m]);
    for (let k = bins[m + 1]; k < bins[m + 2]; k++) w[k] = (bins[m + 2] - k) / Math.max(1, bins[m + 2] - bins[m + 1]);
    return w;
  });
  return melBank;
}

const hamming = Float64Array.from({ length: FRAME }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (FRAME - 1)));

// ---------------------------------------------------------------- framing

export function frameEnergies(x: Float32Array): number[] {
  const out: number[] = [];
  for (let s = 0; s + FRAME <= x.length; s += HOP) {
    let e = 0;
    for (let i = 0; i < FRAME; i++) e += x[s + i] * x[s + i];
    out.push(Math.sqrt(e / FRAME));
  }
  return out;
}

/** Remove leading/trailing silence (frames below 8% of peak RMS, min floor). */
export function trimSilence(x: Float32Array): Float32Array {
  const e = frameEnergies(x);
  if (!e.length) return x;
  const peak = Math.max(...e);
  const th = Math.max(peak * 0.08, 0.003);
  let a = e.findIndex((v) => v >= th);
  let b = e.length - 1 - [...e].reverse().findIndex((v) => v >= th);
  if (a < 0) return x.subarray(0, 0);
  a = Math.max(0, a - 3);
  b = Math.min(e.length - 1, b + 3);
  return x.subarray(a * HOP, Math.min(x.length, b * HOP + FRAME));
}

/** 13 cepstral coefficients per frame, utterance-level mean/variance normalised. */
export function mfcc(x: Float32Array): Float64Array[] {
  const bank = getMelBank();
  const frames: Float64Array[] = [];
  for (let s = 0; s + FRAME <= x.length; s += HOP) {
    const buf = new Float64Array(NFFT);
    // pre-emphasis + window
    for (let i = 0; i < FRAME; i++) {
      const prev = s + i > 0 ? x[s + i - 1] : 0;
      buf[i] = (x[s + i] - 0.97 * prev) * hamming[i];
    }
    const pow = fftPower(buf);
    const logMel = bank.map((w) => {
      let sum = 0;
      for (let k = 0; k < w.length; k++) sum += w[k] * pow[k];
      return Math.log(sum + 1e-10);
    });
    const c = new Float64Array(NCEP);
    for (let n = 0; n < NCEP; n++) {
      let sum = 0;
      for (let m = 0; m < NMEL; m++) sum += logMel[m] * Math.cos((Math.PI * n * (m + 0.5)) / NMEL);
      c[n] = sum;
    }
    frames.push(c);
  }
  // CMVN
  if (frames.length) {
    for (let d = 0; d < NCEP; d++) {
      let mean = 0;
      for (const f of frames) mean += f[d];
      mean /= frames.length;
      let v = 0;
      for (const f of frames) v += (f[d] - mean) ** 2;
      const sd = Math.sqrt(v / frames.length) || 1;
      for (const f of frames) f[d] = (f[d] - mean) / sd;
    }
  }
  return frames;
}

// ---------------------------------------------------------------- DTW

function dist(a: Float64Array, b: Float64Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}

export interface DtwResult {
  cost: number; // average per-step distance along the path
  path: [number, number][];
  localCosts: number[];
}

/** DTW with a Sakoe-Chiba band (adapts to length ratio). */
export function dtw(A: Float64Array[], B: Float64Array[]): DtwResult {
  const n = A.length;
  const m = B.length;
  if (!n || !m) return { cost: Infinity, path: [], localCosts: [] };
  const band = Math.max(Math.abs(n - m) + 5, Math.ceil(Math.max(n, m) * 0.3));
  const D = new Float64Array((n + 1) * (m + 1)).fill(Infinity);
  const idx = (i: number, j: number) => i * (m + 1) + j;
  D[0] = 0;
  for (let i = 1; i <= n; i++) {
    const center = Math.round((i * m) / n);
    const jFrom = Math.max(1, center - band);
    const jTo = Math.min(m, center + band);
    for (let j = jFrom; j <= jTo; j++) {
      const c = dist(A[i - 1], B[j - 1]);
      D[idx(i, j)] = c + Math.min(D[idx(i - 1, j)], D[idx(i, j - 1)], D[idx(i - 1, j - 1)]);
    }
  }
  // backtrack
  const path: [number, number][] = [];
  const localCosts: number[] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    path.push([i - 1, j - 1]);
    localCosts.push(dist(A[i - 1], B[j - 1]));
    const diag = D[idx(i - 1, j - 1)];
    const up = D[idx(i - 1, j)];
    const left = D[idx(i, j - 1)];
    if (diag <= up && diag <= left) {
      i--;
      j--;
    } else if (up < left) i--;
    else j--;
  }
  path.reverse();
  localCosts.reverse();
  const cost = localCosts.reduce((s, c) => s + c, 0) / Math.max(1, localCosts.length);
  return { cost, path, localCosts };
}

// ---------------------------------------------------------------- pitch

/** Autocorrelation pitch per 10 ms hop (Hz, 0 = unvoiced), 70–400 Hz. */
export function pitchContour(x: Float32Array, step = 2): number[] {
  const out: number[] = [];
  const minLag = Math.floor(SR / 400);
  const maxLag = Math.floor(SR / 70);
  const win = 640; // 40 ms
  const energies = frameEnergies(x);
  const peak = Math.max(0, ...energies);
  for (let f = 0, s = 0; s + win + maxLag <= x.length; f += step, s = f * HOP) {
    if ((energies[f] ?? 0) < peak * 0.15) {
      out.push(0);
      continue;
    }
    let r0 = 0;
    for (let i = 0; i < win; i++) r0 += x[s + i] * x[s + i];
    let best = 0;
    let bestLag = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let r = 0;
      for (let i = 0; i < win; i++) r += x[s + i] * x[s + i + lag];
      if (r > best) {
        best = r;
        bestLag = lag;
      }
    }
    out.push(r0 > 0 && best / r0 > 0.45 ? SR / bestLag : 0);
  }
  return out;
}

// ---------------------------------------------------------------- scoring

export interface EchoResult {
  score: number; // 0..100
  cost: number;
  durationRatio: number; // learner / reference
  weakest: 'beginning' | 'middle' | 'end' | null;
  tips: string[];
  refEnvelope: number[];
  youEnvelope: number[];
  refPitch: number[];
  youPitch: number[];
}

// Calibration: per-frame euclidean distance between CMVN'd 13-dim vectors.
// Two uncorrelated unit-variance vectors are ≈ √(2·13) ≈ 5.1 apart, so that is
// the "nothing in common" ceiling; identical audio is 0. Map [GOOD, BAD] →
// [100, 0]. These anchors are provisional: the pilot collects native/learner
// pairs rated by teachers to re-fit them per language (see docs/10).
const GOOD = 2.2;
const BAD = 5.0;

export function costToScore(cost: number): number {
  if (!Number.isFinite(cost)) return 0;
  return Math.round(100 * Math.min(1, Math.max(0, (BAD - cost) / (BAD - GOOD))));
}

function envelope(x: Float32Array, points = 120): number[] {
  const e = frameEnergies(x);
  if (!e.length) return [];
  const peak = Math.max(...e) || 1;
  return Array.from({ length: points }, (_, i) => {
    const a = Math.floor((i * e.length) / points);
    const b = Math.max(a + 1, Math.floor(((i + 1) * e.length) / points));
    let mx = 0;
    for (let k = a; k < b && k < e.length; k++) mx = Math.max(mx, e[k]);
    return mx / peak;
  });
}

export function compare(reference: Float32Array, attempt: Float32Array): EchoResult {
  const ref = trimSilence(reference);
  const you = trimSilence(attempt);
  const empty: EchoResult = { score: 0, cost: Infinity, durationRatio: 0, weakest: null, tips: [], refEnvelope: envelope(ref), youEnvelope: envelope(you), refPitch: [], youPitch: [] };
  if (you.length < FRAME * 5) return { ...empty, tips: ['We could not hear you — move closer to the microphone and try again.'] };
  if (ref.length < FRAME * 5) return { ...empty, tips: ['The reference recording is too quiet or short to compare.'] };

  const A = mfcc(ref);
  const B = mfcc(you);
  const { cost, localCosts } = dtw(A, B);
  const score = costToScore(cost);
  const durationRatio = you.length / ref.length;

  let weakest: EchoResult['weakest'] = null;
  if (localCosts.length >= 9) {
    const third = Math.floor(localCosts.length / 3);
    const avg = (a: number, b: number) => localCosts.slice(a, b).reduce((s, c) => s + c, 0) / Math.max(1, b - a);
    const parts = [avg(0, third), avg(third, 2 * third), avg(2 * third, localCosts.length)];
    const maxI = parts.indexOf(Math.max(...parts));
    if (parts[maxI] > cost * 1.12) weakest = (['beginning', 'middle', 'end'] as const)[maxI];
  }

  const tips: string[] = [];
  if (durationRatio > 1.5) tips.push('You were quite a bit slower than the reference — try a more natural pace.');
  else if (durationRatio < 0.67) tips.push('You were faster than the reference — slow down and give each syllable its time.');
  if (weakest) tips.push(`The ${weakest} of the phrase differed most. Listen to that part again.`);
  if (score >= 80) tips.push('Very close to the reference speaker. Excellent!');
  else if (score >= 60) tips.push('Good — the overall shape matches. Polish the details.');
  else tips.push('Listen a few times, then copy the rhythm and melody (tone) before the individual sounds.');

  return { score, cost, durationRatio, weakest, tips, refEnvelope: envelope(ref), youEnvelope: envelope(you), refPitch: pitchContour(ref), youPitch: pitchContour(you) };
}

// ---------------------------------------------------------------- browser decode

/** Decode any recorded blob into mono 16 kHz samples (browser only). */
export async function decodeToMono16k(blob: Blob): Promise<Float32Array> {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx || typeof OfflineAudioContext === 'undefined') throw new Error('This browser cannot analyse audio.');
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const length = Math.max(1, Math.ceil(decoded.duration * SR));
    const off = new OfflineAudioContext(1, length, SR);
    const src = off.createBufferSource();
    src.buffer = decoded;
    src.connect(off.destination);
    src.start();
    const rendered = await off.startRendering();
    return rendered.getChannelData(0).slice();
  } finally {
    void ctx.close();
  }
}

// ---------------------------------------------------------------- click guide

export const CLICKS = [
  {
    letter: 'c',
    name: 'Dental click',
    how: 'Tongue tip behind the upper front teeth, then pull it back sharply — like the “tsk tsk” of disapproval.',
    examples: [
      { word: 'cela', lang: 'zu', meaning: 'to ask (for)' },
      { word: 'Cha', lang: 'zu', meaning: 'No (aspirated c)' },
    ],
  },
  {
    letter: 'q',
    name: 'Alveolar (palatal) click',
    how: 'Tongue tip on the ridge behind the teeth, then snap it down — a hollow pop, like pulling a cork from a bottle.',
    examples: [
      { word: 'iqanda', lang: 'zu', meaning: 'egg' },
      { word: 'ukuqala', lang: 'xh', meaning: 'to begin' },
    ],
  },
  {
    letter: 'x',
    name: 'Lateral click',
    how: 'Tongue against the roof of the mouth; release air at the SIDE of the tongue — the sound used to urge on a horse.',
    examples: [
      { word: 'isiXhosa', lang: 'xh', meaning: 'the Xhosa language (aspirated x)' },
      { word: 'ixoxo', lang: 'zu', meaning: 'frog' },
    ],
  },
];

export const CLICK_VARIANTS = 'Each click has variants: plain (c, q, x), aspirated with a puff of air (ch, qh, xh), voiced (gc, gq, gx) and nasal (nc, nq, nx).';
