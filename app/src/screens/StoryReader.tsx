import { useState, type ReactNode } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import { STORY_BY_ID } from '../content/stories';
import { LANG_BY_CODE } from '../content/languages';
import type { LangCode } from '../types';
import { XP, bump } from '../lib/progress';

/** Render [[word|lang|meaning]] markers as tappable vocab chips. */
function renderParagraph(text: string, onWord: (w: { word: string; lang: LangCode; meaning: string }) => void): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\[\[([^|\]]+)\|([^|\]]+)\|([^\]]+)\]\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    parts.push(text.slice(last, m.index));
    const [, word, lang, meaning] = m;
    parts.push(
      <button key={m.index} className="vocab" onClick={() => onWord({ word, lang: lang as LangCode, meaning })}>
        {word}
      </button>,
    );
    last = m.index + m[0].length;
  }
  parts.push(text.slice(last));
  return parts;
}

export default function StoryReader({ id }: { id: string }) {
  const { progress, award } = useApp();
  const story = STORY_BY_ID[id];
  const [word, setWord] = useState<{ word: string; lang: LangCode; meaning: string }>();
  const [mode, setMode] = useState<'read' | 'quiz' | 'done'>('read');
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number>();
  const [score, setScore] = useState(0);

  if (!story) return <p>Story not found.</p>;
  const already = progress.completedStories.includes(story.id);
  const q = story.questions[qi];

  const answer = (i: number) => {
    if (picked !== undefined) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  };

  const nextQ = () => {
    if (qi + 1 < story.questions.length) {
      setQi(qi + 1);
      setPicked(undefined);
      return;
    }
    const finalScore = score;
    const xp = already ? finalScore * 5 : XP.storyRead + finalScore * XP.storyQuizCorrect;
    award(xp, already ? 'Story re-read' : 'Story complete', (p) => {
      const next = bump(p, 'story');
      return next.completedStories.includes(story.id) ? next : { ...next, completedStories: [...next.completedStories, story.id] };
    });
    setMode('done');
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('stories')}>‹ Stories</button>
      {mode === 'read' && (
        <article className="card story">
          <p className="eyebrow">{story.origin}</p>
          <h1>{story.emoji} {story.title}</h1>
          {story.body.map((p, i) => (
            <p key={i}>{renderParagraph(p, setWord)}</p>
          ))}
          <p className="moral">🌱 {story.moral}</p>
          <p className="muted small">Source: {story.source}</p>
          <button className="btn primary big" onClick={() => setMode('quiz')}>Answer {story.questions.length} questions</button>
        </article>
      )}
      {mode === 'quiz' && (
        <section className="card exercise">
          <p className="eyebrow">Question {qi + 1} of {story.questions.length}</p>
          <h2>{q.q}</h2>
          <div className="options">
            {q.options.map((o, i) => (
              <button
                key={o}
                className={`option ${picked === undefined ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : 'dim'}`}
                onClick={() => answer(i)}
                disabled={picked !== undefined}
              >
                {o}
              </button>
            ))}
          </div>
          {picked !== undefined && <button className="btn primary big" onClick={nextQ}>Continue</button>}
        </section>
      )}
      {mode === 'done' && (
        <section className="card center celebrate">
          <div className="confetti">📖</div>
          <h1>{score}/{story.questions.length} correct</h1>
          <p>{story.moral}</p>
          <p className="muted small">Know a different version of this story? Your family’s telling matters.</p>
          <div className="row gap center">
            <button className="btn" onClick={() => go('contribute?kind=folklore')}>🎙️ Record your version</button>
            <button className="btn primary" onClick={() => go('stories')}>More stories</button>
          </div>
        </section>
      )}
      {word && (
        <div className="sheet" onClick={() => setWord(undefined)}>
          <div className="sheet-body" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">{LANG_BY_CODE[word.lang]?.name}</p>
            <h2>{word.word}</h2>
            <p>{word.meaning}</p>
            <button className="btn primary" onClick={() => setWord(undefined)}>Got it</button>
          </div>
        </div>
      )}
    </div>
  );
}
