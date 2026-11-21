import { useApp } from '../state/store';
import { go } from '../router';
import { LANG_BY_CODE, STARTER_LANGS } from '../content/languages';
import { UNITS, phrasesFor } from '../content/phrases';
import { duePhrases, mastery } from '../lib/progress';

export default function Learn() {
  const { profile, progress, saveProfile } = useApp();
  if (!profile) return null;
  const lang = LANG_BY_CODE[profile.learningLang];
  const phrases = phrasesFor(lang.code);
  const due = duePhrases(progress, phrases);
  const m = mastery(progress, phrases);

  return (
    <div className="stack learn-screen">
      <div className="lang-switch" role="tablist" aria-label="Language">
        {STARTER_LANGS.map((l) => (
          <button
            key={l.code}
            className={`chip ${l.code === lang.code ? 'on' : ''}`}
            style={{ ['--lc' as string]: l.color }}
            onClick={() => saveProfile({ ...profile, learningLang: l.code })}
          >
            {l.name}
          </button>
        ))}
      </div>

      <section className="card" style={{ ['--lc' as string]: lang.color }}>
        <div className="row between">
          <div>
            <h2>{lang.name}</h2>
            <p className="muted small">{lang.family} family · {lang.homePct}% home-language speakers (Census 2022)</p>
          </div>
          <div className="mastery">
            <b>{Math.round(m * 100)}%</b>
            <span className="small muted">mastered</span>
          </div>
        </div>
        <div className="bar"><span style={{ width: `${m * 100}%` }} /></div>
        <div className="row gap">
          <button className="btn" onClick={() => go(`phrasebook/${lang.code}`)}>📒 Phrasebook</button>
          <button className="btn" disabled={!due.length} onClick={() => go(`lesson/${lang.code}/review`)}>
            🔁 Review {due.length ? `(${due.length})` : ''}
          </button>
        </div>
      </section>

      <div className="path">
        {UNITS.map((u, i) => {
          const done = progress.completedUnits[`${lang.code}:${u.id}`] ?? 0;
          const um = mastery(progress, phrasesFor(lang.code, u.conceptIds));
          return (
            <button key={u.id} className={`unit ${done ? 'done' : ''}`} onClick={() => go(`lesson/${lang.code}/${u.id}`)} style={{ ['--lc' as string]: lang.color }}>
              <span className="unit-badge">{done ? '✓' : u.emoji}</span>
              <span className="grow left">
                <b>Unit {i + 1}: {u.title}</b>
                <span className="small muted block">{u.description}</span>
                <span className="bar thin"><span style={{ width: `${um * 100}%` }} /></span>
              </span>
              <span className="small muted">{done ? `×${done}` : 'Start'}</span>
            </button>
          );
        })}
        <div className="unit locked">
          <span className="unit-badge">🎵</span>
          <span className="grow left">
            <b>Songs & sayings</b>
            <span className="small muted block">Unlocks as the community records songs and proverbs in {lang.name}.</span>
          </span>
        </div>
      </div>
    </div>
  );
}
