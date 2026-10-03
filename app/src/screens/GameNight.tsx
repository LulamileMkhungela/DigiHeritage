import { useEffect, useRef, useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { LangCode } from '../types';
import { LANG_BY_CODE, STARTER_LANGS } from '../content/languages';
import { QUESTION_SECONDS, buildDeck, points, type GNQuestion } from '../lib/gamenight';
import { bump } from '../lib/progress';

type Phase = 'setup' | 'handoff' | 'question' | 'reveal' | 'final';
const AVATARS = ['🦁', '🐘', '🦓', '🦒', '🐆', '🦏'];

export default function GameNight() {
  const { profile, award } = useApp();
  const [phase, setPhase] = useState<Phase>('setup');
  const [names, setNames] = useState<string[]>([profile?.name ?? 'Player 1', '']);
  const [lang, setLang] = useState<LangCode>(profile?.learningLang ?? 'zu');
  const [rounds, setRounds] = useState(3);
  const [deck, setDeck] = useState<GNQuestion[]>([]);
  const [players, setPlayers] = useState<{ name: string; score: number; correct: number }[]>([]);
  const [qi, setQi] = useState(0);
  const [left, setLeft] = useState(QUESTION_SECONDS);
  const [picked, setPicked] = useState<number | null>(null);
  const [gained, setGained] = useState(0);
  const timer = useRef<number>();

  const validNames = names.map((n) => n.trim()).filter(Boolean);
  const current = players.length ? qi % players.length : 0;
  const q = deck[qi];

  useEffect(() => () => window.clearInterval(timer.current), []);

  const startGame = () => {
    const ps = validNames.map((name) => ({ name, score: 0, correct: 0 }));
    setPlayers(ps);
    setDeck(buildDeck(lang, ps.length * rounds, String(Date.now())));
    setQi(0);
    setPhase('handoff');
  };

  const reveal = (choice: number | null, secondsLeft: number) => {
    window.clearInterval(timer.current);
    setPicked(choice);
    const ok = choice !== null && choice === q.answer;
    const pts = points(ok, secondsLeft);
    setGained(pts);
    setPlayers((ps) => ps.map((p, i) => (i === current ? { ...p, score: p.score + pts, correct: p.correct + (ok ? 1 : 0) } : p)));
    setPhase('reveal');
  };

  const beginQuestion = () => {
    setPicked(null);
    setLeft(QUESTION_SECONDS);
    setPhase('question');
    const started = performance.now();
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      const l = Math.max(0, QUESTION_SECONDS - (performance.now() - started) / 1000);
      setLeft(l);
      if (l <= 0) reveal(null, 0);
    }, 100);
  };

  const nextTurn = () => {
    if (qi + 1 >= deck.length) {
      setPhase('final');
      award(25, 'Family Game Night', (p) => bump({ ...p, counters: { ...p.counters, gamesPlayed: (p.counters.gamesPlayed ?? 0) + 1 } }, 'game'));
      return;
    }
    setQi(qi + 1);
    setPhase('handoff');
  };

  const ranking = [...players].map((p, i) => ({ ...p, i })).sort((a, b) => b.score - a.score);

  if (phase === 'setup') {
    return (
      <div className="stack">
        <button className="btn ghost self-start" onClick={() => back('play')}>‹ Play</button>
        <section className="card">
          <h1>🎲 Family Game Night</h1>
          <p className="small muted">Pass-the-phone quiz for 2–6 players — words, proverbs and stories. Elders know the proverbs, youth know the lessons: everyone has a chance. Works with no internet.</p>
        </section>
        <section className="card form">
          <h3>Players</h3>
          {names.map((n, i) => (
            <div key={i} className="row gap">
              <span className="big-emoji">{AVATARS[i]}</span>
              <input className="input grow" value={n} onChange={(e) => setNames((ns) => ns.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`Player ${i + 1} name`} aria-label={`Player ${i + 1} name`} maxLength={20} />
              {names.length > 2 && <button className="icon-btn" onClick={() => setNames((ns) => ns.filter((_, j) => j !== i))} aria-label={`Remove player ${i + 1}`}>✕</button>}
            </div>
          ))}
          {names.length < 6 && <button className="btn ghost self-start" onClick={() => setNames((ns) => [...ns, ''])}>+ Add player</button>}
          <label>Language
            <select className="input" value={lang} onChange={(e) => setLang(e.target.value as LangCode)}>
              {STARTER_LANGS.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </label>
          <label>Questions per player
            <select className="input" value={rounds} onChange={(e) => setRounds(Number(e.target.value))}>
              {[2, 3, 5].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <button className="btn primary big" disabled={validNames.length < 2} onClick={startGame}>
            {validNames.length < 2 ? 'Add at least 2 players' : `Start with ${validNames.length} players`}
          </button>
        </section>
      </div>
    );
  }

  if (phase === 'final') {
    return (
      <div className="stack">
        <section className="card center celebrate">
          <div className="confetti" aria-hidden>🏆</div>
          <h1>{ranking[0]?.name} wins!</h1>
          <ol className="podium">
            {ranking.map((p, r) => (
              <li key={p.i} className={r === 0 ? 'gold' : ''}>
                <span>{['🥇', '🥈', '🥉'][r] ?? `${r + 1}.`} {AVATARS[p.i]} {p.name}</span>
                <b>{p.score}</b>
                <span className="small muted">{p.correct} correct</span>
              </li>
            ))}
          </ol>
          <p className="small muted">Tradition: the winner chooses tonight’s story — or asks an elder to tell one. Record it!</p>
          <div className="row gap center wrap">
            <button className="btn primary" onClick={startGame}>Rematch</button>
            <button className="btn" onClick={() => setPhase('setup')}>Change players</button>
            <button className="btn" onClick={() => go('contribute?kind=folklore')}>🎙️ Record tonight’s story</button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => { window.clearInterval(timer.current); if (confirm('End this game?')) setPhase('setup'); else if (phase === 'question') beginQuestion(); }} aria-label="End game">✕</button>
        <div className="bar grow"><span style={{ width: `${(qi / deck.length) * 100}%` }} /></div>
        <span className="small muted">{qi + 1}/{deck.length}</span>
      </div>

      {phase === 'handoff' && (
        <section className="card center handoff">
          <p className="eyebrow">Pass the phone to</p>
          <h1>{AVATARS[current]} {players[current]?.name}</h1>
          <button className="btn primary big" onClick={beginQuestion}>I’m ready</button>
          <div className="mini-board">
            {ranking.map((p) => <span key={p.i}>{AVATARS[p.i]} {p.name}: <b>{p.score}</b></span>)}
          </div>
        </section>
      )}

      {(phase === 'question' || phase === 'reveal') && q && (
        <section className="card exercise">
          <div className="row between">
            <span className="small">{AVATARS[current]} {players[current]?.name}</span>
            <span className={`timer ${left < 5 ? 'low' : ''}`}>{Math.ceil(left)}s</span>
          </div>
          <div className="bar thin"><span style={{ width: `${(left / QUESTION_SECONDS) * 100}%` }} /></div>
          <p className="eyebrow">{q.prompt}</p>
          {q.big && <div className="prompt"><h2 className={q.kind === 'picture' ? 'giant-emoji' : ''}>{q.big}</h2></div>}
          <div className="options">
            {q.options.map((o, i) => {
              const cls = phase !== 'reveal' ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : 'dim';
              return <button key={i} className={`option ${cls}`} disabled={phase === 'reveal'} onClick={() => reveal(i, left)}>{o}</button>;
            })}
          </div>
          {phase === 'reveal' && (
            <div className={`feedback ${gained ? 'ok' : 'bad'}`}>
              <b>{gained ? `+${gained} points!` : picked === null ? '⏰ Time’s up!' : 'Not this time'}</b>
              <button className="btn primary" onClick={nextTurn} autoFocus>{qi + 1 >= deck.length ? 'See results' : 'Next player'}</button>
            </div>
          )}
        </section>
      )}
      <p className="small muted center">{LANG_BY_CODE[lang].name} · {players.length} players</p>
    </div>
  );
}
