import { useApp } from '../state/store';
import { go } from '../router';
import { LANGUAGES, LANG_BY_CODE } from '../content/languages';
import { PROVERBS } from '../content/stories';
import { UNITS, phrasesFor } from '../content/phrases';
import { dayKey } from '../lib/ids';
import { displayStreak, duePhrases, levelFor } from '../lib/progress';
import ProgressRing from '../components/ProgressRing';
import { QUEST_BEADS, canOpenChest, claimQuest, openChest, questStatus, repairInfo } from '../lib/engage';
import { dailyPrompt, monthTheme, upcoming } from '../lib/calendar';
import { puzzleKey } from '../lib/puzzle';

export default function Home() {
  const { profile, progress, items, update, toast } = useApp();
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
  const quests = questStatus(progress);
  const chestReady = canOpenChest(progress);
  const chestOpened = progress.quests?.day === dayKey() && progress.quests.chest;
  const prompt = dailyPrompt();
  const theme = monthTheme();
  const nextDay = upcoming(dayKey(), 1)[0];
  const igama = progress.puzzles?.[puzzleKey(dayKey(), lang.code)];
  const streakNow = displayStreak(progress);
  const atRisk = streakNow > 0 && today === 0;
  const repair = repairInfo(progress);

  const claim = (id: string) => {
    update((p) => claimQuest(p, id));
    toast(`+${QUEST_BEADS} beads`, '📿');
  };
  const chest = () => {
    let reward = { beads: 0, freeze: false };
    update((p) => {
      const r = openChest(p);
      reward = r.reward;
      return r.progress;
    });
    toast(`Chest opened: +${reward.beads} beads${reward.freeze ? ' and a streak freeze!' : ''}`, '🎁');
  };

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

      {repair.possible && (
        <section className="card banner warn-banner" onClick={() => go('shop')} role="button">
          💔 Your {progress.streak}-day streak broke. <b>Repair it with beads →</b>
        </section>
      )}
      {atRisk && !repair.possible && (
        <section className="card banner" onClick={() => go(igama?.done ? `lesson/${lang.code}/${nextUnit.id}` : 'play/igama')} role="button">
          🔥 Keep your {streakNow}-day streak alive — {igama?.done ? 'a 3-minute lesson' : 'today’s Igama puzzle'} will do it.{progress.freezes > 0 ? ` (🧊 ${progress.freezes} freeze${progress.freezes > 1 ? 's' : ''} equipped)` : ''}
        </section>
      )}

      <section className="card quests">
        <div className="row between">
          <h3>🎯 Daily quests</h3>
          <span className="small muted">resets at midnight</span>
        </div>
        {quests.map((q) => (
          <div key={q.id} className={`quest ${q.claimed ? 'claimed' : ''}`}>
            <span className="quest-emoji">{q.emoji}</span>
            <div className="grow">
              <button className="link quest-title" onClick={() => go(q.route)}>{q.title}</button>
              <div className="bar thin"><span style={{ width: `${(q.value / q.target) * 100}%` }} /></div>
              <span className="small muted">{q.value}/{q.target}</span>
            </div>
            {q.claimed ? <span className="small">✓</span> : <button className="btn small" disabled={!q.done} onClick={() => claim(q.id)}>📿 {QUEST_BEADS}</button>}
          </div>
        ))}
        <button className={`btn chest ${chestReady ? 'primary' : ''}`} disabled={!chestReady} onClick={chest}>
          {chestOpened ? '🎁 Chest opened — come back tomorrow' : chestReady ? '🎁 Open your reward chest!' : '🎁 Complete all 3 quests to open the chest'}
        </button>
      </section>

      <div className="chip-row" style={{ margin: '6px 0 10px' }}>
        <button className="chip" onClick={() => go('games/morabaraba')}>🐄 Play Morabaraba</button>
        <button className="chip" onClick={() => go('kitchen')}>🍲 Traditional Food</button>
        <button className="chip" onClick={() => go('library')}>📚 Books & Poems</button>
        <button className="chip" onClick={() => go('explore')}>🌍 11 Cultures</button>
        <button className="chip" onClick={() => go('indaba')}>💬 Indaba Q&A</button>
      </div>

      <div className="grid2">
        <section className="card action-card compact" onClick={() => go('play/igama')} role="button">
          <span className="big-emoji">🔤</span>
          <div className="grow">
            <h3>Igama</h3>
            <p className="muted small">{igama?.done ? (igama.won ? `Solved in ${igama.guesses.length} ✓` : 'Try again tomorrow') : `Today’s ${lang.name} word`}</p>
          </div>
        </section>
        <section className="card action-card compact" onClick={() => go('wrapped')} role="button">
          <span className="big-emoji">🎞️</span>
          <div className="grow">
            <h3>My week</h3>
            <p className="muted small">Your shareable recap</p>
          </div>
        </section>
      </div>

      <section className="card heritage-day" onClick={() => go('calendar')} role="button">
        <p className="eyebrow">{prompt.day ? `${prompt.day.emoji} Today: ${prompt.day.name}` : theme ? `${theme.emoji} ${theme.name}` : '🗓️ Today’s heritage prompt'}</p>
        <p>{prompt.text}</p>
        <div className="row between">
          <button className="btn small primary" onClick={(e) => { e.stopPropagation(); go(prompt.action.route); }}>{prompt.action.label}</button>
          {nextDay && !prompt.day && <span className="small muted">Next: {nextDay.emoji} {nextDay.name} {nextDay.inDays === 0 ? 'today' : `in ${nextDay.inDays}d`}</span>}
        </div>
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
          <button className="quick" onClick={() => go('contribute?kind=oral-history&interview=1')}>
            <span>🎤</span>Interview mode
          </button>
          <button className="quick" onClick={() => go('contribute?kind=picture')}>
            <span>📸</span>Picture word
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
