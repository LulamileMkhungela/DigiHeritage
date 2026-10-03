import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go, back } from '../router';
import { GAMES, GAME_BY_ID, ERA_INFO } from '../content/games';
import { bump } from '../lib/progress';

export default function GamesHub({ gameId }: { gameId?: string }) {
  const { profile, award, toast } = useApp();
  const [eraFilter, setEraFilter] = useState<'all' | 'olden' | 'today'>('all');
  const [areaFilter] = useState<'all' | 'board' | 'outdoors' | 'anywhere'>('all');
  const [q, setQ] = useState('');
  const [loggedToday, setLoggedToday] = useState(false);

  const active = gameId ? GAME_BY_ID[gameId] : undefined;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return GAMES.filter((g) => {
      if (eraFilter !== 'all' && g.era !== eraFilter && g.era !== 'both') return false;
      if (areaFilter !== 'all' && g.where !== areaFilter) return false;
      if (needle) {
        const text = [g.name, ...g.names, g.origin, g.goal, ...g.skills].join(' ').toLowerCase();
        return text.includes(needle);
      }
      return true;
    });
  }, [eraFilter, areaFilter, q]);

  if (!profile) return null;

  // Single Game Detail view
  if (active) {
    const logPlay = () => {
      if (loggedToday) return;
      setLoggedToday(true);
      award(20, 'Logged a game played', (p) => {
        const next = bump(p, 'heritageGame');
        return {
          ...next,
          counters: {
            ...next.counters,
            heritageGames: (next.counters.heritageGames ?? 0) + 1,
          },
        };
      });
      toast(`Played ${active.name}! +20 XP`, '🎯');
    };

    return (
      <div className="stack">
        <button className="btn ghost self-start" onClick={() => back('games')}>‹ All games</button>

        <section className="card">
          <div className="row between">
            <div>
              <span className="big-emoji">{active.emoji}</span>
              <h1>{active.name}</h1>
              {active.names.length > 0 && <p className="small muted">Also known as: {active.names.join(' · ')}</p>}
            </div>
            {active.digital === 'morabaraba' && (
              <button className="btn primary" onClick={() => go('games/morabaraba')}>
                🎮 Play on phone
              </button>
            )}
          </div>
          <p>{active.origin}</p>
          <div className="tags">
            <span className="tag">{ERA_INFO[active.era].emoji} {ERA_INFO[active.era].label}</span>
            <span className="tag">👥 {active.players}</span>
            <span className="tag">📍 {active.where}</span>
            {active.officialCode && <span className="tag" style={{ background: '#e5f4ea', color: '#137333' }}>🏆 National Code (DSAC)</span>}
          </div>
        </section>

        {/* Equipment & Setup */}
        <section className="card">
          <h3>📦 What you need</h3>
          <ul className="small" style={{ paddingLeft: 20, lineHeight: 1.6 }}>
            {active.equipment.map((eq, i) => (
              <li key={i}>{eq}</li>
            ))}
          </ul>
          <h3>🏁 Setup</h3>
          <ol className="small" style={{ paddingLeft: 20, lineHeight: 1.6 }}>
            {active.setup.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </section>

        {/* Steps / Rules */}
        <section className="card">
          <h3>🎮 How to play (step by step)</h3>
          <ol className="recipe-steps" style={{ paddingLeft: 20, lineHeight: 1.6 }}>
            {active.steps.map((st, i) => (
              <li key={i} style={{ marginBottom: 10 }}>{st}</li>
            ))}
          </ol>
          <div className="banner" style={{ background: '#fff9e6', border: '1px solid #f2d48a', padding: '10px 14px', borderRadius: 12, marginTop: 12 }}>
            <b>🏆 How to win:</b> {active.winning}
          </div>
        </section>

        {/* Safety Warning (if applicable) */}
        {active.safety && (
          <section className="card" style={{ background: '#fdf3f2', borderColor: '#f7c4c0' }}>
            <h3 style={{ color: 'var(--warn)' }}>⚠️ Safety first</h3>
            <p className="small" style={{ margin: 0 }}>{active.safety}</p>
          </section>
        )}

        {/* Skills & Variations */}
        <section className="card">
          <h3>🧠 Skills developed</h3>
          <div className="tags" style={{ marginBottom: 12 }}>
            {active.skills.map((sk) => (
              <span key={sk} className="tag">{sk}</span>
            ))}
          </div>

          {active.variations.length > 0 && (
            <>
              <h3>🔄 Regional variations</h3>
              <ul className="small" style={{ paddingLeft: 20, lineHeight: 1.5 }}>
                {active.variations.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Interactive Logger & Community Variation */}
        <section className="card">
          <div className="row between">
            <div>
              <h3>Did you play this?</h3>
              <p className="small muted">Play in real life with friends or family and log it for daily engagement.</p>
            </div>
            <button className="btn primary" onClick={logPlay} disabled={loggedToday}>
              {loggedToday ? '✓ Logged today' : '🎯 I played this! (+20 XP)'}
            </button>
          </div>
          <div className="row gap wrap" style={{ marginTop: 12 }}>
            <button className="btn" onClick={() => go(`contribute?kind=game&title=${encodeURIComponent(`How we play ${active.name}`)}`)}>
              📝 Record our local variation
            </button>
            <button className="btn" onClick={() => go(`indaba?topic=games&game=${active.id}`)}>
              💬 Ask about this game
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Browse all games
  return (
    <div className="stack">
      <section className="card">
        <div className="row between">
          <div>
            <h1>🎯 Heritage Games</h1>
            <p className="small muted">Traditional games from the olden days and street games played in townships and villages today.</p>
          </div>
          <button className="btn primary" onClick={() => go('games/morabaraba')}>
            🐄 Play Morabaraba
          </button>
        </div>

        {/* Featured playable banner */}
        <div
          className="banner"
          style={{ background: '#fff5e6', border: '2px solid #e09f4c', padding: '12px 16px', borderRadius: 16, margin: '12px 0', cursor: 'pointer' }}
          onClick={() => go('games/morabaraba')}
        >
          <div className="row between center">
            <div className="row gap center">
              <span style={{ fontSize: '2rem' }}>🐄</span>
              <div>
                <b>Play Morabaraba on your phone!</b>
                <p className="small muted" style={{ margin: 0 }}>Play vs Computer (Easy / Medium / Hard) or 2-player pass-and-play.</p>
              </div>
            </div>
            <button className="btn primary small">Play now ›</button>
          </div>
        </div>

        <input
          className="input"
          placeholder="Search games, skills, or names (e.g. Diketo, Kgati, Three Tins)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <div className="chip-row">
          <button className={`chip ${eraFilter === 'all' ? 'on' : ''}`} onClick={() => setEraFilter('all')}>All eras</button>
          <button className={`chip ${eraFilter === 'olden' ? 'on' : ''}`} onClick={() => setEraFilter('olden')}>🪶 Olden days</button>
          <button className={`chip ${eraFilter === 'today' ? 'on' : ''}`} onClick={() => setEraFilter('today')}>🏙️ Today (street/kasi)</button>
        </div>
      </section>

      <div className="kind-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
        {filtered.map((g) => (
          <button key={g.id} className="kind" onClick={() => go(`games/${g.id}`)}>
            <div className="row between">
              <span className="big-emoji">{g.emoji}</span>
              <span className="tag small">{ERA_INFO[g.era].label}</span>
            </div>
            <b>{g.name}</b>
            {g.names.length > 0 && <span className="small muted">{g.names[0]}</span>}
            <span className="small muted" style={{ lineHeight: 1.4 }}>{g.goal}</span>
            <div className="tags" style={{ marginTop: 8 }}>
              <span className="tag">👥 {g.players}</span>
              {g.officialCode && <span className="tag" style={{ color: '#137333' }}>🏆 National Code</span>}
              {g.digital && <span className="tag" style={{ color: 'var(--accent)', fontWeight: 800 }}>🎮 Play on phone</span>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
