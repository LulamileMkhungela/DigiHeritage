import { seededRandom } from './ids';

/**
 * Drum Circle — call-and-response rhythm game. Call-and-response is the
 * backbone of Southern African song (the leader calls, the group answers), so
 * the game teaches listening and timing the same way: the drum calls, you echo.
 */

export type Pad = 0 | 1; // 0 = low "dum" (centre of the drum), 1 = high "ta" (rim)

export interface Note {
  beat: number; // position in beats from the start of the response
  pad: Pad;
}

export interface Pattern {
  level: number;
  bpm: number;
  beats: number; // length of the response window in beats
  notes: Note[];
}

export const MAX_LEVEL = 12;

export function makePattern(level: number, seed: string): Pattern {
  const r = seededRandom(`${seed}:${level}`);
  const lv = Math.max(1, Math.min(MAX_LEVEL, level));
  const bpm = Math.min(132, 84 + lv * 4);
  const beats = lv <= 4 ? 4 : 8;
  const step = lv >= 3 ? 0.5 : 1; // eighth notes from level 3
  const count = Math.min(Math.floor(beats / step), 3 + lv);
  const twoPads = lv >= 4;
  const slots = Array.from({ length: beats / step }, (_, i) => i * step);
  // always start on the downbeat so the response has an anchor
  const chosen = new Set<number>([0]);
  while (chosen.size < count) chosen.add(slots[Math.floor(r() * slots.length)]);
  const notes = Array.from(chosen)
    .sort((a, b) => a - b)
    .map((beat) => ({ beat, pad: (twoPads ? (r() < 0.4 ? 1 : 0) : 0) as Pad }));
  return { level: lv, bpm, beats, notes };
}

export interface Tap {
  ms: number; // ms since response start
  pad: Pad;
}

export interface RhythmScore {
  accuracy: number; // 0..100
  perNote: { note: Note; errorMs: number | null; grade: 'perfect' | 'good' | 'ok' | 'miss' }[];
  extras: number;
  passed: boolean;
  meanErrorMs: number;
}

const WINDOWS = { perfect: 70, good: 130, ok: 210 } as const;

export function scoreTaps(p: Pattern, taps: Tap[]): RhythmScore {
  const beatMs = 60_000 / p.bpm;
  const used = new Set<number>();
  const perNote = p.notes.map((note) => {
    const target = note.beat * beatMs;
    let best = -1;
    let bestErr = Infinity;
    taps.forEach((t, i) => {
      if (used.has(i) || t.pad !== note.pad) return;
      const err = Math.abs(t.ms - target);
      if (err < bestErr) {
        bestErr = err;
        best = i;
      }
    });
    if (best >= 0 && bestErr <= WINDOWS.ok) {
      used.add(best);
      const grade = bestErr <= WINDOWS.perfect ? 'perfect' : bestErr <= WINDOWS.good ? 'good' : 'ok';
      return { note, errorMs: Math.round(bestErr), grade } as const;
    }
    return { note, errorMs: null, grade: 'miss' } as const;
  });
  const pts = { perfect: 100, good: 75, ok: 45, miss: 0 };
  const extras = taps.length - used.size;
  const raw = perNote.reduce((s, n) => s + pts[n.grade], 0) / Math.max(1, perNote.length);
  const accuracy = Math.max(0, Math.round(raw - extras * 10));
  const hits = perNote.filter((n) => n.errorMs !== null);
  return {
    accuracy,
    perNote,
    extras,
    passed: accuracy >= 60 && perNote.every((n) => n.grade !== 'miss'),
    meanErrorMs: hits.length ? Math.round(hits.reduce((s, n) => s + (n.errorMs ?? 0), 0) / hits.length) : 0,
  };
}

// ---------------------------------------------------------------- synth

type Ctx = AudioContext;

export function getAudioContext(): Ctx | undefined {
  if (typeof window === 'undefined') return undefined;
  const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return C ? new C() : undefined;
}

/** Synthesised drum: a pitched membrane thump (low) or a slap with noise (high). */
export function playDrum(ctx: Ctx, pad: Pad | 'click', at = ctx.currentTime) {
  const out = ctx.createGain();
  out.connect(ctx.destination);
  if (pad === 'click') {
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = 1200;
    out.gain.setValueAtTime(0.08, at);
    out.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
    o.connect(out);
    o.start(at);
    o.stop(at + 0.05);
    return;
  }
  const o = ctx.createOscillator();
  o.type = 'sine';
  const f0 = pad === 0 ? 140 : 330;
  const f1 = pad === 0 ? 55 : 180;
  o.frequency.setValueAtTime(f0, at);
  o.frequency.exponentialRampToValueAtTime(f1, at + (pad === 0 ? 0.35 : 0.12));
  const dur = pad === 0 ? 0.5 : 0.18;
  out.gain.setValueAtTime(pad === 0 ? 0.9 : 0.5, at);
  out.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
  if (pad === 1) {
    const len = Math.floor(ctx.sampleRate * 0.06);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const n = ctx.createBufferSource();
    n.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2500;
    const g = ctx.createGain();
    g.gain.value = 0.4;
    n.connect(bp).connect(g).connect(ctx.destination);
    n.start(at);
  }
}
