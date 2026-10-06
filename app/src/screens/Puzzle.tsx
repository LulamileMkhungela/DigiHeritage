import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { LangCode } from '../types';
import { LANG_BY_CODE, STARTER_LANGS } from '../content/languages';
import { CONCEPT_BY_ID, UNITS } from '../content/phrases';
import { dayKey } from '../lib/ids';
import { bump } from '../lib/progress';
import { MAX_GUESSES, dailyWord, evaluateGuess, keyStates, keyboardRows, puzzleBeads, puzzleKey, puzzleStats, shareText as igamaShare } from '../lib/puzzle';
import { shareText } from '../lib/share';
import SpeakButton from '../components/SpeakButton';

export default function Puzzle() {
  const { profile, progress, award, toast } = useApp();
  const [lang, setLang] = useState<LangCode>(profile?.learningLang ?? 'zu');
  const today = dayKey();
  const { phrase, word, number } = useMemo(() => dailyWord(lang, today), [lang, today]);
  const key = puzzleKey(today, lang);
  const state = progress.puzzles?.[key] ?? { guesses: [], done: false, won: false };
  const [input, setInputState] = useState('');
  // The ref is the source of truth so fast key bursts (letter + Enter in one tick) never read a stale guess.
  const inputRef = useRef('');
  const setInput = useCallback((v: string) => {
    inputRef.current = v;
    setInputState(v);
  }, []);
  const [shake, setShake] = useState(false);
  const [clue, setClue] = useState(false);
  const letters = Array.from(word);
  const len = letters.length;
  const keys = keyStates(state.guesses, word);
  const stats = puzzleStats(progress, lang, today);
  const concept = CONCEPT_BY_ID[phrase.conceptId];
  const unit = UNITS.find((u) => u.conceptIds.includes(phrase.conceptId));

  useEffect(() => {
    setInput('');
    setClue(false);
  }, [lang]);

  const submit = useCallback(() => {
    if (state.done) return;
    const input = inputRef.current;
    if (Array.from(input).length !== len) {
      setShake(true);
      window.setTimeout(() => setShake(false), 400);
      toast(`The word has ${len} letters`, '🔤');
      return;
    }
    const guesses = [...state.guesses, input];
    const won = input === word;
    const done = won || guesses.length >= MAX_GUESSES;
    const nextState = { guesses, done, won };
    setInput('');
    if (won) {
      const beads = puzzleBeads(guesses.length);
      award(20, 'Igama solved!', (p) => bump({ ...p, beads: p.beads + beads, puzzles: { ...p.puzzles, [key]: nextState } }, 'puzzle'));
      toast(`+${beads} beads`, '📿');
    } else if (done) {
      award(5, 'Igama attempted', (p) => ({ ...p, puzzles: { ...p.puzzles, [key]: nextState } }));
    } else {
      award(0, undefined, (p) => ({ ...p, puzzles: { ...p.puzzles, [key]: nextState } }));
    }
  }, [state, len, word, key, award, toast, setInput]);

  const press = useCallback(
    (k: string) => {
      if (state.done) return;
      if (k === 'enter') return submit();
      const cur = inputRef.current;
      if (k === 'back') return setInput(Array.from(cur).slice(0, -1).join(''));
      if (Array.from(cur).length < len) setInput(cur + k);
    },
    [state.done, submit, len, setInput],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Enter') press('enter');
      else if (e.key === 'Backspace') press('back');
      else if (/^[a-zš]$/i.test(e.key)) press(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  const share = async () => {
    const res = await shareText(igamaShare(LANG_BY_CODE[lang].name, number, state.guesses, word, state.won), 'Igama');
    if (res === 'copied') toast('Result copied — paste it anywhere', '📋');
    if (res === 'failed') toast('Could not share on this device', '⚠️');
  };

  const rows = Array.from({ length: MAX_GUESSES }, (_, r) => {
    if (r < state.guesses.length) {
      const g = state.guesses[r];
      const marks = evaluateGuess(g, word);
      return Array.from(g).map((ch, i) => ({ ch, cls: marks[i] }));
    }
    if (r === state.guesses.length && !state.done) {
      const chars = Array.from(input);
      return letters.map((_, i) => ({ ch: chars[i] ?? '', cls: chars[i] ? 'typed' : '' }));
    }
    return letters.map(() => ({ ch: '', cls: '' }));
  });

  const maxDist = Math.max(1, ...stats.dist);

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('play')}>‹ Play</button>
      <section className="card">
        <p className="eyebrow">Igama #{number} · daily word puzzle</p>
        <h1>🔤 Igama</h1>
        <p className="small muted">Guess today’s {len}-letter word in {LANG_BY_CODE[lang].name}. Green = right letter, right place · Yellow = in the word, wrong place · Grey = not in the word. Everyone gets the same word today.</p>
        <div className="lang-switch">
          {STARTER_LANGS.map((l) => (
            <button key={l.code} className={`chip ${l.code === lang ? 'on' : ''}`} onClick={() => setLang(l.code)} style={{ ['--lc' as string]: l.color }}>
              {l.name}{progress.puzzles?.[puzzleKey(today, l.code)]?.won ? ' ✓' : ''}
            </button>
          ))}
        </div>
      </section>

      <div className={`igama-board ${shake ? 'shake' : ''}`} style={{ ['--cols' as string]: len }} aria-label="Puzzle board">
        {rows.map((row, r) => (
          <div key={r} className="igama-row">
            {row.map((t, i) => (
              <span key={i} className={`tile ${t.cls}`}>{t.ch}</span>
            ))}
          </div>
        ))}
      </div>

      {!state.done && (
        <>
          {state.guesses.length >= 3 && (
            <div className="center">
              {clue ? (
                <p className="clue"><span className="big-emoji">{concept?.emoji}</span> Picture clue{state.guesses.length >= 5 ? `: “${phrase.english}”` : ''}</p>
              ) : (
                <button className="btn ghost" onClick={() => setClue(true)}>💡 Show picture clue</button>
              )}
            </div>
          )}
          <div className="keyboard" aria-label="Keyboard">
            {keyboardRows(lang).map((row, r) => (
              <div key={r} className="kb-row">
                {r === 2 && <button className="key wide" onClick={() => press('enter')}>Enter</button>}
                {row.map((k) => (
                  <button key={k} className={`key ${keys[k] ?? ''}`} onClick={() => press(k)} aria-label={k}>{k}</button>
                ))}
                {r === 2 && <button className="key wide" onClick={() => press('back')} aria-label="Delete">⌫</button>}
              </div>
            ))}
          </div>
        </>
      )}

      {state.done && (
        <section className="card center">
          <h2>{state.won ? `Solved in ${state.guesses.length}! 🎉` : 'So close — tomorrow is a new word'}</h2>
          <div className="row gap center">
            <span className="big-emoji">{concept?.emoji}</span>
            <div className="left">
              <h3>{phrase.text}</h3>
              <p className="muted">{phrase.english}</p>
            </div>
            <SpeakButton phrase={phrase} size="lg" />
          </div>
          {phrase.note && <p className="small note">{phrase.note}</p>}
          <div className="row gap center wrap">
            <button className="btn primary" onClick={share}>📤 Share result</button>
            {unit && <button className="btn" onClick={() => go(`lesson/${lang}/${unit.id}`)}>📚 Learn more words like this</button>}
            <button className="btn" onClick={() => go(`contribute?phrase=${encodeURIComponent(phrase.id)}`)}>🎙️ Record how you say it</button>
          </div>
        </section>
      )}

      <section className="card">
        <h3>Your {LANG_BY_CODE[lang].name} stats</h3>
        <div className="stats">
          <div><b>{stats.played}</b><span>played</span></div>
          <div><b>{stats.winPct}%</b><span>won</span></div>
          <div><b>{stats.streak}</b><span>win streak</span></div>
        </div>
        <div className="dist">
          {stats.dist.map((n, i) => (
            <div key={i} className="dist-row">
              <span>{i + 1}</span>
              <span className={`dist-bar ${state.won && state.guesses.length === i + 1 ? 'on' : ''}`} style={{ width: `${Math.max(6, (n / maxDist) * 100)}%` }}>{n}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
