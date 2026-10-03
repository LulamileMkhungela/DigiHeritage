import { describe, expect, it } from 'vitest';
import { SR, compare, costToScore, dtw, mfcc, pitchContour, trimSilence } from '../lib/echo';

const FORMANTS: Record<string, [number, number]> = { a: [730, 1090], i: [270, 2290], u: [300, 870], e: [530, 1840], o: [570, 840] };

/** Crude vowel synthesiser: harmonics of f0 shaped by two formant resonances. */
function synth(seq: string, durSec: number, f0 = 120, seed = 1): Float32Array {
  const per = Math.floor(durSec * SR);
  const pad = Math.floor(0.2 * SR);
  const out = new Float32Array(pad * 2 + per * seq.length);
  let phase = 0;
  let r = seed;
  const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647) - 0.5;
  for (let v = 0; v < seq.length; v++) {
    const [f1, f2] = FORMANTS[seq[v]];
    for (let n = 0; n < per; n++) {
      const t = n / SR;
      phase += (2 * Math.PI * f0 * (1 + 0.05 * Math.sin(2 * Math.PI * 3 * t))) / SR;
      let s = 0;
      for (let h = 1; h * f0 < 4000; h++) {
        const f = h * f0;
        const g = 1 / (1 + ((f - f1) / 90) ** 2) + 0.6 / (1 + ((f - f2) / 120) ** 2);
        s += g * Math.sin(h * phase);
      }
      const env = Math.min(1, n / 400, (per - n) / 400) || 0;
      out[pad + v * per + n] = 0.2 * s * (seq.length === 1 ? env : 1) + 0.002 * rand();
    }
  }
  return out;
}

describe('echo DSP', () => {
  it('trims silence', () => {
    const x = synth('a', 0.5);
    const t = trimSilence(x);
    expect(t.length).toBeLessThan(x.length);
    expect(t.length).toBeGreaterThan(0.4 * SR);
  });

  it('dtw of identical sequences costs 0', () => {
    const f = mfcc(synth('aiu', 0.2));
    expect(dtw(f, f).cost).toBeCloseTo(0, 6);
    expect(costToScore(0)).toBe(100);
  });

  it('scores a slower, higher-pitched imitation well above a different word, and noise near zero', () => {
    const ref = synth('aiu', 0.22, 120, 1);
    const sameSlow = synth('aiu', 0.3, 150, 7);
    const different = synth('oea', 0.22, 120, 3);
    let n = 5;
    const noise = Float32Array.from({ length: ref.length }, () => ((n = (n * 16807) % 2147483647) / 2147483647 - 0.5) * 0.4);
    const good = compare(ref, sameSlow);
    const bad = compare(ref, different);
    const noisy = compare(ref, noise);
    // eslint-disable-next-line no-console
    console.log('echo scores', { good: [good.score, good.cost.toFixed(2)], bad: [bad.score, bad.cost.toFixed(2)], noise: [noisy.score, noisy.cost.toFixed(2)] });
    expect(good.score).toBeGreaterThan(bad.score + 15);
    expect(good.score).toBeGreaterThanOrEqual(60);
    expect(noisy.score).toBeLessThan(35);
    expect(good.durationRatio).toBeGreaterThan(1.2);
    expect(good.refEnvelope.length).toBe(120);
  });

  it('reports when nothing was heard', () => {
    const ref = synth('aiu', 0.2);
    const r = compare(ref, new Float32Array(SR));
    expect(r.score).toBe(0);
    expect(r.tips[0]).toMatch(/could not hear/);
  });

  it('tracks pitch of a voiced signal', () => {
    const p = pitchContour(synth('a', 0.6, 150)).filter((x) => x > 0);
    const median = p.sort((a, b) => a - b)[Math.floor(p.length / 2)];
    expect(Math.abs(median - 150)).toBeLessThan(15);
  });
});
