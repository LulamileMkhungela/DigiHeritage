import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go, back } from '../router';
import { CULTURES, CULTURE_BY_ID } from '../content/cultures';
import { RECIPE_BY_ID } from '../content/recipes';
import { GAME_BY_ID } from '../content/games';
import { LANG_BY_CODE } from '../content/languages';
import { XP } from '../lib/progress';

export default function Explore({ cultureId }: { cultureId?: string }) {
  const { profile, items, award } = useApp();
  const [q, setQ] = useState('');
  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState<number>();
  const [quizDone, setQuizDone] = useState(false);
  const [score, setScore] = useState(0);

  const active = cultureId ? CULTURE_BY_ID[cultureId] : undefined;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return CULTURES;
    return CULTURES.filter(
      (c) =>
        c.name.toLowerCase().includes(needle) ||
        c.selfName.toLowerCase().includes(needle) ||
        c.summary.toLowerCase().includes(needle) ||
        c.regions.some((r) => r.toLowerCase().includes(needle)),
    );
  }, [q]);

  if (!profile) return null;

  // Single culture detail view
  if (active) {
    const linkedRecipes = active.recipeIds.map((id) => RECIPE_BY_ID[id]).filter(Boolean);
    const linkedGames = active.gameIds.map((id) => GAME_BY_ID[id]).filter(Boolean);
    const linkedItems = items.filter((i) => i.culture === active.id || (i.lang && active.langs.includes(i.lang)));
    const quiz = active.quiz;
    const currentQ = quiz[quizIdx];

    const answerQuiz = (optionIdx: number) => {
      if (picked !== undefined) return;
      setPicked(optionIdx);
      const isCorrect = optionIdx === currentQ.answer;
      if (isCorrect) {
        setScore((s) => s + 1);
        award(XP.correctAnswer, 'Quiz answer');
      }
    };

    const nextQuiz = () => {
      if (quizIdx + 1 < quiz.length) {
        setQuizIdx((i) => i + 1);
        setPicked(undefined);
      } else {
        setQuizDone(true);
        award(15, 'Completed culture quiz', (p) => ({
          ...p,
          culturesSeen: Array.from(new Set([...(p.culturesSeen ?? []), active.id])),
        }));
      }
    };

    const resetQuiz = () => {
      setQuizIdx(0);
      setPicked(undefined);
      setQuizDone(false);
      setScore(0);
    };

    return (
      <div className="stack">
        <button className="btn ghost self-start" onClick={() => back('explore')}>‹ All cultures</button>

        <section className="card" style={{ borderLeft: `6px solid ${active.color}` }}>
          <div className="row between">
            <div>
              <span className="big-emoji">{active.emoji}</span>
              <h1>{active.name}</h1>
              <p className="muted small">{active.selfName}</p>
            </div>
            <button className="btn" onClick={() => go(`indaba?culture=${active.id}`)}>Ask a question</button>
          </div>
          <div className="banner" style={{ background: '#fff9f0', padding: '10px 14px', borderRadius: 12, margin: '8px 0' }}>
            <b>Greeting: “{active.greeting.text}”</b>
            <p className="small muted" style={{ margin: '4px 0 0' }}>{active.greeting.meaning}</p>
          </div>
          <p>{active.summary}</p>
          <div className="tags">
            {active.langs.map((l) => (
              <span key={l} className="tag">🗣️ {LANG_BY_CODE[l]?.name ?? l}</span>
            ))}
            {active.regions.map((r) => (
              <span key={r} className="tag">📍 {r}</span>
            ))}
          </div>
        </section>

        {/* History */}
        <section className="card">
          <h3>🕰️ History & heritage</h3>
          <ul className="small" style={{ paddingLeft: 20, lineHeight: 1.6 }}>
            {active.history.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
          <p className="small"><b>Core values:</b> {active.values}</p>
        </section>

        {/* Cultural life */}
        <section className="card">
          <h3>🎭 Living culture</h3>
          <div className="stack-sm">
            <p className="small"><b>Traditional dress & beadwork:</b> {active.dress}</p>
            <p className="small"><b>Music, instruments & dance:</b> {active.music}</p>
            <p className="small"><b>Ceremonies:</b> {active.ceremonies}</p>
            <p className="small"><b>Traditional crafts:</b> {active.crafts}</p>
            <p className="small"><b>Traditional food:</b> {active.food}</p>
            <p className="small"><b>Sacred landmarks:</b> {active.places.join(' · ')}</p>
          </div>
        </section>

        {/* Respect & Cultural Protocol */}
        <section className="card" style={{ background: '#fffcf7', borderColor: '#ecdcc8' }}>
          <h3>🤝 Respect & cultural protocol</h3>
          <p className="small" style={{ lineHeight: 1.6 }}>{active.respect}</p>
          <p className="small muted">DigiHeritage follows community protocols: sacred rituals and initiation are named with respect, never recorded or shown without permission.</p>
        </section>

        {/* Linked Recipes */}
        {linkedRecipes.length > 0 && (
          <section className="card">
            <div className="row between">
              <h3>🍲 Traditional food</h3>
              <button className="link" onClick={() => go('kitchen')}>See all in Kitchen</button>
            </div>
            <div className="play-grid">
              {linkedRecipes.map((r) => (
                <button key={r.id} className="play-tile" onClick={() => go(`kitchen/${r.id}`)}>
                  <span className="big-emoji">{r.emoji}</span>
                  <b>{r.localName || r.title}</b>
                  <span className="small muted">{r.title}</span>
                  <span className="tile-badge">{r.cookMin + r.prepMin} min</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Linked Games */}
        {linkedGames.length > 0 && (
          <section className="card">
            <div className="row between">
              <h3>🎯 Games played</h3>
              <button className="link" onClick={() => go('games')}>See all games</button>
            </div>
            <div className="play-grid">
              {linkedGames.map((g) => (
                <button key={g.id} className="play-tile" onClick={() => go(`games/${g.id}`)}>
                  <span className="big-emoji">{g.emoji}</span>
                  <b>{g.name}</b>
                  <span className="small muted">{g.players}</span>
                  {g.digital && <span className="tile-badge">Play online</span>}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Community Archive items */}
        {linkedItems.length > 0 && (
          <section className="card">
            <h3>🎙️ From the community archive</h3>
            <div className="list">
              {linkedItems.slice(0, 4).map((item) => (
                <button key={item.id} className="list-item" onClick={() => go(`item/${item.id}`)}>
                  <span className="emoji">🎙️</span>
                  <span className="grow left">
                    <b>{item.title}</b>
                    <span className="small muted block">{item.speaker || 'Community'} · {item.region || 'South Africa'}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Culture Quiz */}
        {quiz.length > 0 && (
          <section className="card">
            <div className="row between">
              <h3>🧠 Test what you learned</h3>
              <span className="small muted">{quizIdx + 1} of {quiz.length}</span>
            </div>
            {!quizDone ? (
              <div className="stack-sm">
                <p className="interview-q">{currentQ.q}</p>
                <div className="options">
                  {currentQ.options.map((opt, i) => {
                    let cls = 'option';
                    if (picked !== undefined) {
                      if (i === currentQ.answer) cls += ' correct';
                      else if (i === picked) cls += ' wrong';
                    }
                    return (
                      <button key={i} className={cls} onClick={() => answerQuiz(i)} disabled={picked !== undefined}>
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {picked !== undefined && (
                  <div className="row between" style={{ marginTop: 8 }}>
                    <span className="small">{picked === currentQ.answer ? '✅ Correct! +10 XP' : '❌ Not quite!'}</span>
                    <button className="btn primary" onClick={nextQuiz}>
                      {quizIdx + 1 < quiz.length ? 'Next question ›' : 'Finish quiz'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="center stack-sm">
                <span className="big-emoji">🎉</span>
                <p><b>You scored {score} out of {quiz.length}!</b></p>
                <div className="row gap center">
                  <button className="btn" onClick={resetQuiz}>Try again</button>
                  <button className="btn primary" onClick={() => go('explore')}>Explore other cultures</button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Sources */}
        <details className="card small muted">
          <summary><b>Sources & verification</b></summary>
          <ul style={{ paddingLeft: 20, marginTop: 8 }}>
            {active.sources.map((s, i) => (
              <li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>
            ))}
          </ul>
        </details>
      </div>
    );
  }

  // List of all cultures
  return (
    <div className="stack explore-screen">
      <section className="card fb-page-header-card">
        <div className="row between items-center wrap-sm" style={{ marginBottom: 12 }}>
          <div>
            <h1 className="fb-page-header-title">🌍 Peoples & Cultures</h1>
            <p className="fb-page-header-subtitle" style={{ marginBottom: 0 }}>
              Explore the diverse traditions, histories, music, food and games of South Africa.
            </p>
          </div>
          <button className="btn primary" onClick={() => go('indaba')}>💬 Indaba Q&A</button>
        </div>
        <input
          className="input"
          placeholder="Search by culture, language, or region (e.g. Limpopo, Zulu, Bo-Kaap)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ width: '100%', marginBottom: 12 }}
        />
        <div className="chip-row">
          <button className="chip" onClick={() => go('ceremonies')}>💍 Ceremonies & Lobola</button>
          <button className="chip" onClick={() => go('kitchen')}>🍲 Traditional recipes</button>
          <button className="chip" onClick={() => go('games')}>🎯 Heritage games</button>
          <button className="chip" onClick={() => go('library')}>📖 Literature</button>
        </div>
      </section>

      <div className="kind-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}>
        {filtered.map((c) => (
          <button
            key={c.id}
            className="kind"
            style={{ borderLeft: `6px solid ${c.color}`, padding: '14px 16px' }}
            onClick={() => go(`explore/${c.id}`)}
          >
            <div className="row between">
              <span className="big-emoji">{c.emoji}</span>
              <span className="small muted">{c.regions[0]}</span>
            </div>
            <b>{c.name}</b>
            <span className="small" style={{ color: 'var(--accent)', fontWeight: 700 }}>“{c.greeting.text}”</span>
            <span className="small muted" style={{ lineHeight: 1.4 }}>{c.summary.slice(0, 110)}…</span>
            <div className="tags" style={{ marginTop: 6 }}>
              {c.recipeIds.length > 0 && <span className="tag">🍲 {c.recipeIds.length} dishes</span>}
              {c.gameIds.length > 0 && <span className="tag">🎯 {c.gameIds.length} games</span>}
              <span className="tag">🧠 Quiz</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
