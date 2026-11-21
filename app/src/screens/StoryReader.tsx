import { useState, type ReactNode } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import { STORY_BY_ID } from '../content/stories';
import { LANG_BY_CODE } from '../content/languages';
import type { LangCode } from '../types';
import { XP, bump } from '../lib/progress';
import MediaModalViewer, { type MediaViewerItem } from '../components/MediaModalViewer';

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
  const [mediaModalMode, setMediaModalMode] = useState<'read' | 'listen' | 'video' | null>(null);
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

  const storyAsMediaItem: MediaViewerItem = {
    id: story.id,
    title: story.title,
    nativeTitle: story.title,
    category: story.category ?? 'intsomi',
    origin: story.origin,
    emoji: story.emoji,
    coverColor: '#b91c1c',
    paragraphs: story.body,
    moral: story.moral,
    audioNarration: story.audioNarration,
    videoDemonstration: story.videoDemonstration,
    questions: story.questions,
  };

  return (
    <div className="stack">
      <div className="row between items-center wrap-sm" style={{ marginBottom: 8 }}>
        <button className="btn ghost self-start" onClick={() => back('stories')}>‹ Stories</button>
        <div className="row gap-xs">
          <button
            className="btn small"
            onClick={() => setMediaModalMode('read')}
            style={{ fontWeight: 600 }}
          >
            📖 Focus Reader
          </button>
          <button
            className="btn small"
            onClick={() => setMediaModalMode('listen')}
            style={{ fontWeight: 600, background: '#fef3c7', color: '#92400e', borderColor: '#fde68a' }}
          >
            🎧 Listen (Audio)
          </button>
          <button
            className="btn small"
            onClick={() => setMediaModalMode('video')}
            style={{ fontWeight: 600, background: '#fee2e2', color: '#991b1b', borderColor: '#fecaca' }}
          >
            📹 Video info
          </button>
        </div>
      </div>

      {mode === 'read' && (
        <article className="card story fb-card">
          <div className="row between items-center wrap-sm">
            <p className="eyebrow" style={{ margin: 0 }}>{story.origin}</p>
            <div className="row gap-xs">
              <span className="tag" style={{ background: '#fdf2e9', color: '#9e3d1b', fontWeight: 700 }}>
                {story.category === 'intsomi' ? '🔥 Intsomi / Tsomo' : story.category === 'fairytale' ? '🧚 South African Fairytale' : '🐾 Animal Fable'}
              </span>
            </div>
          </div>
          <h1>{story.emoji} {story.title}</h1>

          {/* Quick media player launcher */}
          <div
            style={{
              display: 'flex',
              gap: 10,
              padding: '10px 14px',
              background: '#f8f9fa',
              borderRadius: 8,
              border: '1px solid var(--fb-border)',
              margin: '10px 0 16px',
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <span className="small muted" style={{ fontWeight: 700 }}>Choose your experience:</span>
            <button
              className="chip on"
              onClick={() => {}}
              style={{ cursor: 'default' }}
            >
              📖 Reading
            </button>
            <button
              className="chip"
              onClick={() => setMediaModalMode('listen')}
              style={{ background: '#fef3c7', color: '#92400e' }}
            >
              🎧 Listen with device voice
            </button>
            <button
              className="chip"
              onClick={() => setMediaModalMode('video')}
              style={{ background: '#fee2e2', color: '#991b1b' }}
            >
              📹 Check video availability
            </button>
          </div>

          {story.body.map((p, i) => (
            <p key={i}>{renderParagraph(p, setWord)}</p>
          ))}
          <p className="moral">🌱 {story.moral}</p>
          <p className="muted small">Source: {story.source}</p>
          <button className="btn primary big" onClick={() => setMode('quiz')}>Answer {story.questions.length} questions</button>
        </article>
      )}
      {mode === 'quiz' && (
        <section className="card exercise fb-card">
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
        <section className="card center celebrate fb-card">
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

      {/* Universal Multi-Modal Viewer */}
      {mediaModalMode && (
        <MediaModalViewer
          isOpen={true}
          onClose={() => setMediaModalMode(null)}
          item={storyAsMediaItem}
          initialMode={mediaModalMode}
        />
      )}
    </div>
  );
}

