import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../state/store';
import { back } from '../router';
import { dayKey } from '../lib/ids';
import { bump, bumpMax } from '../lib/progress';
import { MAX_LEVEL, getAudioContext, makePattern, playDrum, scoreTaps, type Pad, type RhythmScore, type Tap } from '../lib/rhythm';

type Phase = 'ready' | 'listen' | 'countin' | 'play' | 'result';

export default function Drum() {
  const { progress, award } = useApp();
  const [level, setLevel] = useState(1);
  const [phase, setPhase] = useState<Phase>('ready');
  const [flash, setFlash] = useState<Pad | null>(null);
  const [count, setCount] = useState(0);
  const [score, setScore] = useState<RhythmScore>();
  const [noSound, setNoSound] = useState(false);
  const ctxRef = useRef<AudioContext>();
  const timers = useRef<number[]>([]);
  const taps = useRef<Tap[]>([]);
  const responseStart = useRef(0);
  const pattern = makePattern(level, `drum:${dayKey()}`);
  const beatMs = 60_000 / pattern.bpm;
  const twoPads = pattern.notes.some((n) => n.pad === 1) || level >= 4;

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => () => {
    clearTimers();
    void ctxRef.current?.close().catch(() => undefined);
  }, []);

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const hit = (pad: Pad | 'click', atMs: number) => {
    const ctx = ctxRef.current;
    if (ctx) playDrum(ctx, pad, ctx.currentTime + Math.max(0, atMs) / 1000);
  };

  const finish = useCallback(() => {
    const s = scoreTaps(pattern, taps.current);
    setScore(s);
    setPhase('result');
    if (s.passed) {
      award(5 + pattern.level, `Drum level ${pattern.level} cleared`, (p) =>
        bumpMax(bump({ ...p, bestDrum: Math.max(p.bestDrum ?? 0, pattern.level) }, 'drum'), 'drumLevel', pattern.level),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  const start = () => {
    clearTimers();
    setScore(undefined);
    taps.current = [];
    if (!ctxRef.current) {
      ctxRef.current = getAudioContext();
      setNoSound(!ctxRef.current);
    }
    void ctxRef.current?.resume?.();
    const lead = 500;
    setPhase('listen');
    // the call
    for (const n of pattern.notes) {
      const at = lead + n.beat * beatMs;
      hit(n.pad, at);
      later(at, () => setFlash(n.pad));
      later(at + 140, () => setFlash(null));
    }
    // count-in: 4 clicks
    const countStart = lead + pattern.beats * beatMs;
    later(countStart, () => setPhase('countin'));
    for (let i = 0; i < 4; i++) {
      const at = countStart + i * beatMs;
      hit('click', at);
      later(at, () => setCount(4 - i));
    }
    const resp = countStart + 4 * beatMs;
    // Compensate for output latency: the user hears the count-in slightly late
    // (much later on Bluetooth speakers), so their taps are shifted by that much.
    const ctx = ctxRef.current;
    const latencyMs = ctx ? ((ctx as AudioContext & { outputLatency?: number }).outputLatency || ctx.baseLatency || 0) * 1000 : 0;
    responseStart.current = performance.now() + resp + latencyMs;
    later(resp, () => {
      setCount(0);
      setPhase('play');
    });
    later(resp + (pattern.beats + 0.75) * beatMs, finish);
  };

  const tap = (pad: Pad) => {
    if (phase !== 'play' && phase !== 'countin') return;
    const ctx = ctxRef.current;
    if (ctx) playDrum(ctx, pad);
    setFlash(pad);
    window.setTimeout(() => setFlash(null), 100);
    const ms = performance.now() - responseStart.current;
    // slightly early taps on the first beat (during the count-in) still count
    if (ms < -250) return;
    taps.current.push({ ms, pad });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (['f', 'F', ' ', 'ArrowLeft'].includes(e.key)) {
        e.preventDefault();
        tap(0);
      } else if (['j', 'J', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        tap(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const status =
    phase === 'ready' ? 'Press Start, listen to the drum’s call, then echo it.' :
    phase === 'listen' ? '👂 Listen to the call…' :
    phase === 'countin' ? `Get ready… ${count}` :
    phase === 'play' ? '🥁 Your turn — echo the rhythm!' : '';

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('play')}>‹ Play</button>
      <section className="card">
        <p className="eyebrow">Daily patterns · best level {progress.bestDrum ?? 0}</p>
        <h1>🥁 Drum Circle</h1>
        <p className="small muted">Call and response is at the heart of Southern African music: the leader calls, everyone answers. The drum calls — you echo it back in time.</p>
        <div className="row gap wrap">
          <span className="tag">Level {pattern.level}/{MAX_LEVEL}</span>
          <span className="tag">{pattern.bpm} BPM</span>
          <span className="tag">{pattern.notes.length} beats to echo</span>
        </div>
        {noSound && <p className="small warn">Sound isn’t available in this browser — follow the flashing drum instead.</p>}
      </section>

      <p className="center drum-status" aria-live="polite">{status}</p>

      <div className={`drums ${twoPads ? 'two' : ''}`}>
        <button className={`drum low ${flash === 0 ? 'hit' : ''}`} onPointerDown={() => tap(0)} aria-label="Low drum (dum)">
          <span>Dum</span><small>centre · F / Space</small>
        </button>
        {twoPads && (
          <button className={`drum high ${flash === 1 ? 'hit' : ''}`} onPointerDown={() => tap(1)} aria-label="High drum (ta)">
            <span>Ta</span><small>rim · J</small>
          </button>
        )}
      </div>

      {(phase === 'ready' || phase === 'result') && (
        <div className="row gap center">
          {phase === 'result' && score?.passed && level < MAX_LEVEL ? (
            <button className="btn primary big" onClick={() => { setLevel(level + 1); setPhase('ready'); }}>Next level ›</button>
          ) : (
            <button className="btn primary big" onClick={start}>{phase === 'result' ? '↺ Try again' : '▶ Start'}</button>
          )}
          {phase === 'result' && score?.passed && <button className="btn" onClick={start}>Replay this level</button>}
          {level > 1 && phase === 'ready' && <button className="btn ghost" onClick={() => setLevel(level - 1)}>‹ Easier</button>}
        </div>
      )}

      {phase === 'result' && score && (
        <section className="card center">
          <h2>{score.passed ? 'Ngiyabonga — you kept the rhythm! 🎉' : 'Almost — listen again'}</h2>
          <p><b>{score.accuracy}%</b> accuracy · average timing error {score.meanErrorMs} ms{score.extras ? ` · ${score.extras} extra tap(s)` : ''}</p>
          <div className="beat-dots">
            {score.perNote.map((n, i) => (
              <span key={i} className={`beat ${n.grade}`} title={`${n.grade}${n.errorMs !== null ? ` (${n.errorMs} ms)` : ''}`}>{n.note.pad === 1 ? 'T' : 'D'}</span>
            ))}
          </div>
          <p className="small muted">🟢 perfect ≤70 ms · 🟡 good ≤130 ms · 🟠 ok ≤210 ms · ⚪ missed</p>
        </section>
      )}
    </div>
  );
}
