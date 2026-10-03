import { useApp } from '../state/store';
import { go } from '../router';
import { STORIES } from '../content/stories';
import { LANG_BY_CODE } from '../content/languages';

export default function Stories() {
  const { progress, items } = useApp();
  const community = items.filter((i) => i.kind === 'folklore' || i.kind === 'oral-history' || i.kind === 'song');

  return (
    <div className="stack">
      <section className="card">
        <h1>📖 Stories</h1>
        <p className="muted small">Read a story, learn a few words, then answer questions to earn XP.</p>
      </section>
      <div className="story-grid">
        {STORIES.map((s) => (
          <button key={s.id} className="story-card" onClick={() => go(`stories/${s.id}`)}>
            <span className="story-emoji">{s.emoji}</span>
            <b>{s.title}</b>
            <span className="small muted">{s.origin}</span>
            <span className="small">{s.minutes} min {progress.completedStories.includes(s.id) && '· ✓ done'}</span>
          </button>
        ))}
      </div>

      <h2 className="section-title">From the community archive</h2>
      {community.length === 0 ? (
        <div className="card center">
          <p>No community stories yet on this phone.</p>
          <button className="btn primary" onClick={() => go('contribute?kind=folklore')}>🎙️ Record a folktale</button>
        </div>
      ) : (
        <div className="list">
          {community.map((i) => (
            <button key={i.id} className="list-item" onClick={() => go(`item/${i.id}`)}>
              <span className="emoji">{i.kind === 'song' ? '🎶' : i.kind === 'folklore' ? '🦁' : '👵🏾'}</span>
              <span className="grow left">
                <b>{i.title}</b>
                <span className="small muted block">{LANG_BY_CODE[i.lang]?.name} · {i.speaker || 'Unknown speaker'}</span>
              </span>
              {i.audio && <span className="small">🔊</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
