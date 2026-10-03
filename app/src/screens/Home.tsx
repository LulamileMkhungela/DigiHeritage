import { useApp } from '../state/store';
import { go } from '../router';
import { LANGUAGES, LANG_BY_CODE } from '../content/languages';
import { PROVERBS } from '../content/stories';
import { UNITS, phrasesFor } from '../content/phrases';
import { dayKey } from '../lib/ids';
import { displayStreak, duePhrases, levelFor } from '../lib/progress';
import ProgressRing from '../components/ProgressRing';

export default function Home() {
  const { profile, progress, items } = useApp();
  if (!profile) return null;
  const lang = LANG_BY_CODE[profile.learningLang];
  const today = progress.xpByDay[dayKey()] ?? 0;
  const lvl = levelFor(progress.xp);
  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const proverb = PROVERBS[dayIndex % PROVERBS.length];
  const nextUnit = UNITS.find((u) => !progress.completedUnits[`${lang.code}:${u.id}`]) ?? UNITS[0];
  const due = duePhrases(progress, phrasesFor(lang.code));
  const mine = items.filter((i) => i.origin === 'local');
  const minutes = Math.round(items.reduce((s, i) => s + (i.audio?.durationSec ?? 0), 0) / 60);

  return (
    <div className="stack">
      <section className="card greet" style={{ ['--lc' as string]: lang.color }}>
        <div>
          <p className="muted small">{lang.name}</p>
          <h1>{lang.greeting}, {profile.name}!</h1>
          <p className="muted">
            {lvl.emoji} {lvl.name} · 🔥 {displayStreak(progress)}-day streak
          </p>
        </div>
        <ProgressRing value={today / profile.dailyGoal} label={`${today}/${profile.dailyGoal}`} sub="XP today" />
      </section>

      <section className="card action-card" onClick={() => go(`lesson/${lang.code}/${nextUnit.id}`)} role="button">
        <span className="big-emoji">{nextUnit.emoji}</span>
        <div className="grow">
          <h3>Continue: {nextUnit.title}</h3>
          <p className="muted small">{nextUnit.description}</p>
        </div>
        <span className="chev">›</span>
      </section>

      {due.length > 0 && (
        <section className="card action-card" onClick={() => go(`lesson/${lang.code}/review`)} role="button">
          <span className="big-emoji">🔁</span>
          <div className="grow">
            <h3>Review {due.length} words</h3>
            <p className="muted small">Spaced practice keeps words from slipping away.</p>
          </div>
          <span className="chev">›</span>
        </section>
      )}

      <section className="card proverb">
        <p className="eyebrow">Proverb of the day · {LANG_BY_CODE[proverb.lang].name}</p>
        <blockquote>{proverb.text}</blockquote>
        <p className="small"><i>“{proverb.literal}”</i></p>
        <p className="small muted">{proverb.meaning}</p>
      </section>

      <section>
        <h2 className="section-title">Preserve your heritage</h2>
        <div className="quick-grid">
          <button className="quick" onClick={() => go('contribute?kind=oral-history')}>
            <span>🎙️</span>Record an elder
          </button>
          <button className="quick" onClick={() => go('contribute?kind=recipe')}>
            <span>🍲</span>Save a recipe
          </button>
          <button className="quick" onClick={() => go('contribute?kind=song')}>
            <span>🎶</span>Record a song
          </button>
          <button className="quick" onClick={() => go('contribute?kind=folklore')}>
            <span>🦁</span>Tell a folktale
          </button>
        </div>
      </section>

      <section className="card impact">
        <h3>Your impact</h3>
        <div className="stats">
          <div><b>{mine.length}</b><span>items you preserved</span></div>
          <div><b>{minutes}</b><span>minutes of voices archived</span></div>
          <div><b>{progress.counters.sharedPacks}</b><span>packs shared</span></div>
        </div>
      </section>

      <section>
        <h2 className="section-title">12 official languages</h2>
        <div className="lang-strip">
          {LANGUAGES.map((l) => (
            <div key={l.code} className={`lang-mini ${l.pack}`} style={{ ['--lc' as string]: l.color }}>
              <b>{l.name}</b>
              <span className="small">{l.pack === 'starter' ? 'Lessons ready' : 'Help build it'}</span>
            </div>
          ))}
        </div>
        <p className="muted small">
          Speak a language marked “Help build it”? Record pronunciations, stories and proverbs in it — community packs become lessons.
        </p>
      </section>
    </div>
  );
}
