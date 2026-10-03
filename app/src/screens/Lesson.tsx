import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { Exercise, LangCode, Phrase } from '../types';
import { LANG_BY_CODE } from '../content/languages';
import { UNIT_BY_ID, phrasesFor } from '../content/phrases';
import { buildLesson, buildUnitLesson, isCorrect } from '../lib/lessons';
import { XP, duePhrases, recordAnswer, bump } from '../lib/progress';
import { findPronunciation, speak } from '../lib/audio';
import { shuffle } from '../lib/ids';
import SpeakButton from '../components/SpeakButton';

export default function Lesson({ lang, unitId }: { lang: LangCode; unitId: string }) {
  const { items, progress, award } = useApp();
  const language = LANG_BY_CODE[lang];
  const unit = UNIT_BY_ID[unitId];
  const isReview = unitId === 'review';

  const exercises = useMemo<Exercise[]>(() => {
    const recorded = new Set(items.filter((i) => i.kind === 'pronunciation' && i.audio).map((i) => i.phraseId!));
    if (isReview) return buildLesson(lang, duePhrases(progress, phrasesFor(lang)).slice(0, 6), { recorded });
    return unit ? buildUnitLesson(lang, unit.conceptIds, { recorded }) : [];
    // Build once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [queue, setQueue] = useState<Exercise[]>(exercises);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string>();
  const [status, setStatus] = useState<'answer' | 'right' | 'wrong'>('answer');
  const [answers, setAnswers] = useState<{ id: string; ok: boolean }[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [finished, setFinished] = useState(false);
  const [showIntro, setShowIntro] = useState(!isReview);

  if (!language || (!unit && !isReview)) return <p>Lesson not found.</p>;
  if (!exercises.length)
    return (
      <div className="card center">
        <p>Nothing to review yet — complete a unit first.</p>
        <button className="btn primary" onClick={() => go('learn')}>Back to lessons</button>
      </div>
    );

  if (showIntro && unit) {
    const ph = phrasesFor(lang, unit.conceptIds);
    return (
      <div className="stack">
        <section className="card">
          <p className="eyebrow">{language.name} · Unit</p>
          <h1>{unit.emoji} {unit.title}</h1>
          <p className="culture-note">💡 {unit.cultureNote}</p>
          <ul className="phrase-list">
            {ph.map((p) => (
              <li key={p.id}>
                <span className="grow">
                  <b>{p.text}</b>
                  <span className="muted small block">{p.english}</span>
                  {p.note && <span className="small block note">{p.note}</span>}
                </span>
                <SpeakButton phrase={p} />
              </li>
            ))}
          </ul>
          <button className="btn primary big" onClick={() => setShowIntro(false)}>Start practice</button>
        </section>
      </div>
    );
  }

  const total = queue.length;
  const ex = queue[idx];

  const complete = (extra: { id: string; ok: boolean }[] = [], extraMistakes = 0) => {
    const all = [...answers, ...extra];
    const correct = all.filter((a) => a.ok).length;
    const perfect = mistakes + extraMistakes === 0;
    const xp = correct * XP.correctAnswer + XP.lessonComplete + (perfect ? XP.perfectLesson : 0);
    award(xp, perfect ? 'Perfect lesson!' : 'Lesson complete', (p) => {
      let next = bump(p, 'lesson');
      if (perfect) next = bump(next, 'perfect');
      for (const a of all) next = recordAnswer(next, a.id, a.ok);
      if (unit) {
        const key = `${lang}:${unit.id}`;
        next = { ...next, completedUnits: { ...next.completedUnits, [key]: (next.completedUnits[key] ?? 0) + 1 } };
      }
      return next;
    });
    setFinished(true);
  };

  const submit = (given: string) => {
    if (status !== 'answer' || !ex || ex.kind === 'match') return;
    const ok = isCorrect(ex, given);
    setPicked(given);
    setStatus(ok ? 'right' : 'wrong');
    setAnswers((a) => [...a, { id: ex.phrase.id, ok }]);
    if (!ok) {
      setMistakes((m) => m + 1);
      // Re-queue the missed item once, at the end (no punitive "hearts").
      setQueue((q) => (q.filter((e) => e === ex).length < 2 ? [...q, ex] : q));
    }
    if (ok && findPronunciation(items, ex.phrase.id)) speak(items, ex.phrase.id, ex.phrase.lang, ex.phrase.text);
  };

  const next = (extra: { id: string; ok: boolean }[] = [], extraMistakes = 0) => {
    setPicked(undefined);
    setStatus('answer');
    if (idx + 1 >= queue.length) complete(extra, extraMistakes);
    else setIdx(idx + 1);
  };

  if (finished) {
    const correct = answers.filter((a) => a.ok).length;
    return (
      <div className="card center celebrate">
        <div className="confetti" aria-hidden>🎉</div>
        <h1>{mistakes === 0 ? 'Perfect!' : 'Lesson complete!'}</h1>
        <p>
          {correct} correct · {mistakes} to review
        </p>
        <p className="muted small">Words you missed will appear in your Review.</p>
        <div className="row gap center">
          <button className="btn" onClick={() => go(`phrasebook/${lang}`)}>📒 Phrasebook</button>
          <button className="btn primary" onClick={() => go('learn')}>Continue</button>
        </div>
      </div>
    );
  }

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => back('learn')} aria-label="Quit lesson">✕</button>
        <div className="bar grow"><span style={{ width: `${(idx / total) * 100}%` }} /></div>
        <span className="small muted">{idx + 1}/{total}</span>
      </div>

      {ex.kind === 'match' ? (
        <MatchRound key={idx} pairs={ex.pairs} onDone={(ok, wrong) => {
          const extra = ok.map((p) => ({ id: p.id, ok: true }));
          setAnswers((a) => [...a, ...extra]);
          setMistakes((m) => m + wrong);
          // pass the round's results through: state updates above aren't visible yet
          next(extra, wrong);
        }} />
      ) : (
        <section className="card exercise">
          <p className="eyebrow">
            {ex.kind === 'meaning' && 'What does this mean?'}
            {ex.kind === 'say' && `How do you say this in ${language.name}?`}
            {ex.kind === 'listen' && 'Listen — which phrase did you hear?'}
          </p>
          <div className="prompt">
            {ex.kind === 'meaning' && (<><h2>{ex.phrase.text}</h2><SpeakButton phrase={ex.phrase} size="lg" /></>)}
            {ex.kind === 'say' && <h2>{ex.phrase.english}</h2>}
            {ex.kind === 'listen' && (
              <button className="speak xl" onClick={() => speak(items, ex.phrase.id, ex.phrase.lang, ex.phrase.text)} aria-label="Play">🔊</button>
            )}
          </div>
          <div className="options">
            {ex.options.map((o) => {
              const cls = status === 'answer' ? '' : o === ex.answer ? 'right' : o === picked ? 'wrong' : 'dim';
              return (
                <button key={o} className={`option ${cls}`} onClick={() => submit(o)} disabled={status !== 'answer'}>
                  {o}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {status !== 'answer' && ex.kind !== 'match' && (
        <div className={`feedback ${status}`}>
          <div className="grow">
            <b>{status === 'right' ? 'Correct! 🎉' : 'Not quite.'}</b>
            <p className="small">
              <b>{ex.phrase.text}</b> = {ex.phrase.english}
            </p>
            {ex.phrase.note && <p className="small">{ex.phrase.note}</p>}
          </div>
          <button className="btn primary" onClick={() => next()} autoFocus>Continue</button>
        </div>
      )}
    </div>
  );
}

function MatchRound({ pairs, onDone }: { pairs: Phrase[]; onDone: (ok: Phrase[], wrong: number) => void }) {
  const left = useMemo(() => shuffle(pairs), [pairs]);
  const right = useMemo(() => shuffle(pairs), [pairs]);
  const [sel, setSel] = useState<Phrase>();
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [bad, setBad] = useState<string>();
  const [wrong, setWrong] = useState(0);

  const pickRight = (p: Phrase) => {
    if (!sel || matched.has(p.id)) return;
    if (sel.id === p.id) {
      const m = new Set(matched).add(p.id);
      setMatched(m);
      setSel(undefined);
      if (m.size === pairs.length) window.setTimeout(() => onDone(pairs, wrong), 450);
    } else {
      setBad(p.id);
      setWrong((w) => w + 1);
      window.setTimeout(() => setBad(undefined), 500);
    }
  };

  return (
    <section className="card exercise">
      <p className="eyebrow">Tap the matching pairs</p>
      <div className="match">
        <div className="col">
          {left.map((p) => (
            <button key={p.id} className={`option ${matched.has(p.id) ? 'matched' : sel?.id === p.id ? 'selected' : ''}`} disabled={matched.has(p.id)} onClick={() => setSel(p)}>
              {p.text}
            </button>
          ))}
        </div>
        <div className="col">
          {right.map((p) => (
            <button key={p.id} className={`option ${matched.has(p.id) ? 'matched' : bad === p.id ? 'wrong' : ''}`} disabled={matched.has(p.id)} onClick={() => pickRight(p)}>
              {p.english}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
