import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go, back } from '../router';
import { GAMES, GAME_BY_ID, ERA_INFO, type HeritageGame } from '../content/games';
import { bump } from '../lib/progress';
import GroupItemModal from '../components/GroupItemModal';
import DiketoSimulator from '../components/games/DiketoSimulator';
import MorubaSimulator from '../components/games/MorubaSimulator';
import KgatiSimulator from '../components/games/KgatiSimulator';
import IntongaSimulator from '../components/games/IntongaSimulator';
import DrieStokkiesSimulator from '../components/games/DrieStokkiesSimulator';
import ThreeTinsSimulator from '../components/games/ThreeTinsSimulator';
import DsacCourtSchematic from '../components/games/DsacCourtSchematic';
import TournamentScorekeeperModal from '../components/games/TournamentScorekeeperModal';
import MediaModalViewer, { type MediaViewerItem } from '../components/MediaModalViewer';

function gameToMediaItem(g: HeritageGame): MediaViewerItem {
  return {
    id: g.id,
    title: g.name,
    nativeTitle: g.names[0] ?? g.name,
    subtitle: g.names.join(' · '),
    category: 'game',
    origin: g.origin,
    culture: g.cultures.join(', '),
    emoji: g.emoji,
    coverColor: '#9e3d1b',
    paragraphs: [
      `Origin & Cultural Background:\n${g.origin}`,
      `Goal of the Game:\n${g.goal}`,
      `Players & Setup:\nDesigned for ${g.players} (${g.where}). Equipment needed: ${g.equipment.join(', ')}.`,
      `How to Play (Step-by-Step):\n${g.steps.map((st, i) => `${i + 1}. ${st}`).join('\n')}`,
      `Winning Condition:\n${g.winning}`,
      g.variations.length > 0 ? `Regional Variations:\n${g.variations.join('; ')}` : '',
      g.skills.length > 0 ? `Skills Developed:\n${g.skills.join(', ')}.` : '',
    ].filter(Boolean),
    rules: {
      players: g.players,
      where: g.where,
      goal: g.goal,
      setup: g.setup,
      steps: g.steps,
      winning: g.winning,
    },
    digitalGameId: g.digital,
    audioNarration: {
      durationSec: 105,
      speaker: 'Elder Games Referee',
      ambientSound: 'drums',
    },
    videoDemonstration: {
      durationSec: 130,
      title: `${g.name} — Cultural Demonstration & Action`,
      scenes: [
        {
          id: 'scene-1',
          title: 'Opening Circle & Cultural Origin',
          narration: `Welcome to ${g.name}. ${g.origin}`,
          characterName: 'Elder Master',
          visualBackground: 'courtyard',
          animationType: 'pulse',
          durationSec: 35,
        },
        {
          id: 'scene-2',
          title: 'Demonstrating Key Rules & Technique',
          narration: `Observe the technique closely: ${g.steps[0] ?? ''} ${g.steps[1] ?? ''}`,
          characterName: 'Champion Player',
          visualBackground: 'village',
          animationType: 'bounce',
          durationSec: 50,
        },
        {
          id: 'scene-3',
          title: 'The Winning Moment & Ubuntu Spirit',
          narration: `Scoring and winning: ${g.winning}. Beyond winning, the game reinforces ubuntu and community solidarity!`,
          characterName: 'Circle Elders',
          visualBackground: 'kraal',
          animationType: 'glow',
          durationSec: 45,
        },
      ],
    },
  };
}

export default function GamesHub({ gameId }: { gameId?: string }) {
  const { profile, award, toast, savePost } = useApp();
  const [filterMode, setFilterMode] = useState<'all' | 'dsac' | 'interactive' | 'kasi' | 'board'>('all');
  const [q, setQ] = useState('');
  const [loggedToday, setLoggedToday] = useState(false);
  const [groupingGame, setGroupingGame] = useState<{ id: string; title: string; kind?: 'game' } | null>(null);
  const [isScorekeeperOpen, setIsScorekeeperOpen] = useState(false);
  const [activeMediaItem, setActiveMediaItem] = useState<{ item: MediaViewerItem; mode: 'read' | 'listen' | 'video' } | null>(null);

  const active = gameId ? GAME_BY_ID[gameId] : undefined;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return GAMES.filter((g) => {
      if (filterMode === 'dsac' && !g.officialCode) return false;
      if (filterMode === 'interactive' && !g.digital) return false;
      if (filterMode === 'kasi' && g.era !== 'today' && g.era !== 'both') return false;
      if (filterMode === 'board' && g.where !== 'board') return false;

      if (needle) {
        const text = [g.name, ...g.names, g.origin, g.goal, ...g.skills].join(' ').toLowerCase();
        return text.includes(needle);
      }
      return true;
    });
  }, [filterMode, q]);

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

    const handleShareSimulatorResult = async (title: string, text: string) => {
      if (!profile) return;
      await savePost({
        id: `post-game-result-${Date.now()}`,
        author: {
          name: profile.name,
          handle: profile.handle || `@${profile.name.toLowerCase().replace(/\s+/g, '_')}`,
          clan: profile.clan,
          avatarEmoji: active.emoji,
        },
        text,
        createdAt: new Date().toISOString(),
        category: 'games',
        attachedItemTitle: title,
        attachedItemKind: 'game',
        attachedItemExcerpt: active.goal,
        reactions: { respect: 2, beads: 2, love: 1, fire: 3 },
        userReactions: ['fire'],
        comments: [],
        shares: 0,
      });
      toast('Achievement shared to Kraal feed!', '🚀');
    };

    return (
      <div className="stack games-detail-screen">
        <button className="btn ghost self-start" onClick={() => back('games')}>‹ All games & activities</button>

        <section className="fb-card">
          <div className="row between items-center wrap-sm" style={{ marginBottom: 12 }}>
            <div>
              <span className="big-emoji">{active.emoji}</span>
              <h1 style={{ margin: '4px 0 2px' }}>{active.name}</h1>
              {active.names.length > 0 && <p className="small muted" style={{ margin: 0 }}>Also known as: {active.names.join(' · ')}</p>}
            </div>
            <div className="row gap-xs wrap">
              <button
                className="btn"
                onClick={() => setGroupingGame({ id: `game-${active.id}`, title: active.name, kind: 'game' })}
              >
                📁 Group
              </button>
              <button
                className="btn"
                onClick={() => setIsScorekeeperOpen(true)}
              >
                📋 Match Scorekeeper
              </button>
              <button
                className="btn primary"
                onClick={async () => {
                  if (!profile) return;
                  await savePost({
                    id: `post-game-${Date.now()}`,
                    author: {
                      name: profile.name,
                      handle: profile.handle || `@${profile.name.toLowerCase().replace(/\s+/g, '_')}`,
                      clan: profile.clan,
                      avatarEmoji: active.emoji,
                    },
                    text: `Preserving our indigenous games: "${active.name}"! ${active.goal} 🇿🇦🎯`,
                    createdAt: new Date().toISOString(),
                    category: 'games',
                    attachedItemTitle: active.name,
                    attachedItemKind: 'game',
                    attachedItemExcerpt: active.goal,
                    reactions: { respect: 2, beads: 1, love: 2, fire: 1 },
                    userReactions: ['respect'],
                    comments: [],
                    shares: 0,
                  });
                  toast('Game shared to Kraal!', '🚀');
                }}
              >
                🚀 Share to Kraal
              </button>
              {active.digital === 'morabaraba' && (
                <button className="btn primary" onClick={() => go('games/morabaraba')}>
                  🎮 Play on phone
                </button>
              )}
            </div>
          </div>

          <p style={{ lineHeight: 1.5, margin: '8px 0 12px' }}>{active.origin}</p>

          <div className="tags">
            <span className="tag">{ERA_INFO[active.era].emoji} {ERA_INFO[active.era].label}</span>
            <span className="tag">👥 {active.players}</span>
            <span className="tag">📍 {active.where}</span>
            {active.officialCode && (
              <span className="tag" style={{ background: '#e5f4ea', color: '#137333', fontWeight: 800 }}>
                🏆 National Code (DSAC)
              </span>
            )}
            {active.digital && (
              <span className="tag" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 800 }}>
                🕹️ Interactive Simulator
              </span>
            )}
          </div>

          {/* 3-Mode Unified Cultural Media Selector */}
          <div
            style={{
              display: 'flex',
              gap: 8,
              padding: '12px 14px',
              background: '#f8f9fa',
              borderRadius: 8,
              border: '1px solid var(--fb-border)',
              marginTop: 14,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <span className="small muted" style={{ fontWeight: 700 }}>Choose Experience:</span>
            <button
              className="btn small"
              onClick={() => setActiveMediaItem({ item: gameToMediaItem(active), mode: 'read' })}
              style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <span>📖</span> Read Rules & Heritage
            </button>
            <button
              className="btn small"
              onClick={() => setActiveMediaItem({ item: gameToMediaItem(active), mode: 'listen' })}
              style={{
                fontWeight: 600,
                background: '#fef3c7',
                color: '#92400e',
                borderColor: '#fde68a',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>🎧</span> Listen to the rules
            </button>
            <button
              className="btn small"
              onClick={() => setActiveMediaItem({ item: gameToMediaItem(active), mode: 'video' })}
              style={{
                fontWeight: 600,
                background: '#fee2e2',
                color: '#991b1b',
                borderColor: '#fecaca',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>📹</span> Check video availability
            </button>
          </div>
        </section>

        {/* Interactive Playable Simulators */}
        {active.id === 'diketo' && (
          <DiketoSimulator
            onShare={(score, round) =>
              handleShareSimulatorResult(
                `Diketo Score: ${score} pts (Round ${round})`,
                `Just played Diketo / Upuca in the DigiHeritage simulator! Scored ${score} points through Round ${round}! 🪨✨`
              )
            }
          />
        )}

        {active.id === 'moruba' && (
          <MorubaSimulator
            onShare={(captured) =>
              handleShareSimulatorResult(
                `Ncuva / Moruba: ${captured} Cows Captured`,
                `Just completed a match of Ncuva / Moruba 4-row Mancala! Captured ${captured} opposing cows! 🕳️🐂`
              )
            }
          />
        )}

        {active.id === 'kgati' && (
          <KgatiSimulator
            onShare={(score, combo) =>
              handleShareSimulatorResult(
                `Kgati Skipping: ${combo}x Jump Combo (${score} pts)`,
                `Rhythm jumping in Kgati / Ugqaphu! Maintained a ${combo}x jump combo to traditional chants! 🪢🎵`
              )
            }
          />
        )}

        {active.id === 'iintonga' && (
          <IntongaSimulator
            onShare={(pts, honor) =>
              handleShareSimulatorResult(
                `Iintonga Bout: ${pts} pts (${honor}% honor)`,
                `Honored the ancestral code of respect in an Iintonga stick fighting bout! Scored ${pts} customary points with full discipline! ⚔️🛡️`
              )
            }
          />
        )}

        {active.id === 'drie-stokkies' && (
          <DrieStokkiesSimulator
            onShare={(dist, lvl) =>
              handleShareSimulatorResult(
                `Drie Stokkies Record: ${dist}m Leap (Level ${lvl})`,
                `Cleared the sticks in Drie Stokkies! Launched a ${dist}m triple-bound leap at Level ${lvl}! 🏃🏿🥢`
              )
            }
          />
        )}

        {active.id === 'three-tins' && (
          <ThreeTinsSimulator
            onShare={(score) =>
              handleShareSimulatorResult(
                `Three Tins (Dithini): ${score} pts`,
                `“DITHINI!” Rebuilt the 3-can pyramid before the defense tagged me! Scored ${score} pts! 🥫🎾`
              )
            }
          />
        )}

        {active.id === 'morabaraba' && (
          <div className="fb-card banner" style={{ background: '#fff9f0', border: '1px solid #f2b544', padding: 18, textAlign: 'center' }}>
            <span style={{ fontSize: '2.5rem' }}>🐄</span>
            <h3 style={{ margin: '8px 0 4px', color: '#7a2e0e' }}>Play Morabaraba Board Game</h3>
            <p className="small muted" style={{ margin: '0 0 12px' }}>
              Play against Computer AI (Easy / Medium / Hard) or 2-player local pass-and-play.
            </p>
            <button className="btn primary" onClick={() => go('games/morabaraba')}>
              🎮 Open Morabaraba Board ›
            </button>
          </div>
        )}

        {/* DSAC Court Schematics for field codes */}
        {(active.id === 'dibeke' || active.id === 'kho-kho' || active.id === 'jukskei') && (
          <DsacCourtSchematic codeId={active.id} />
        )}

        {/* Equipment & Setup */}
        <section className="fb-card">
          <h3 style={{ margin: '0 0 10px' }}>📦 What you need</h3>
          <ul className="small" style={{ paddingLeft: 20, lineHeight: 1.6, margin: '0 0 14px' }}>
            {active.equipment.map((eq, i) => (
              <li key={i}>{eq}</li>
            ))}
          </ul>
          <h3 style={{ margin: '0 0 10px' }}>🏁 Setup</h3>
          <ol className="small" style={{ paddingLeft: 20, lineHeight: 1.6, margin: 0 }}>
            {active.setup.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </section>

        {/* Steps / Rules */}
        <section className="fb-card">
          <h3 style={{ margin: '0 0 10px' }}>🎮 How to play (step by step)</h3>
          <ol className="recipe-steps" style={{ paddingLeft: 20, lineHeight: 1.6, margin: 0 }}>
            {active.steps.map((st, i) => (
              <li key={i} style={{ marginBottom: 10 }}>{st}</li>
            ))}
          </ol>
          <div className="banner" style={{ background: '#fff9e6', border: '1px solid #f2d48a', padding: '10px 14px', borderRadius: 8, marginTop: 12 }}>
            <b>🏆 How to win:</b> {active.winning}
          </div>
        </section>

        {/* Safety Warning (if applicable) */}
        {active.safety && (
          <section className="fb-card" style={{ background: '#fdf3f2', borderColor: '#f7c4c0' }}>
            <h3 style={{ color: 'var(--warn)', margin: '0 0 6px' }}>⚠️ Safety & Respect First</h3>
            <p className="small" style={{ margin: 0 }}>{active.safety}</p>
          </section>
        )}

        {/* Skills & Variations */}
        <section className="fb-card">
          <h3 style={{ margin: '0 0 10px' }}>🧠 Skills developed</h3>
          <div className="tags" style={{ marginBottom: 14 }}>
            {active.skills.map((sk) => (
              <span key={sk} className="tag">{sk}</span>
            ))}
          </div>

          {active.variations.length > 0 && (
            <>
              <h3 style={{ margin: '0 0 10px' }}>🔄 Regional variations</h3>
              <ul className="small" style={{ paddingLeft: 20, lineHeight: 1.5, margin: 0 }}>
                {active.variations.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Interactive Logger & Community Variation */}
        <section className="fb-card">
          <div className="row between items-center wrap-sm">
            <div>
              <h3 style={{ margin: '0 0 4px' }}>Did you play this today?</h3>
              <p className="small muted" style={{ margin: 0 }}>Play with friends or family in real life and log it for daily XP.</p>
            </div>
            <button className="btn primary" onClick={logPlay} disabled={loggedToday}>
              {loggedToday ? '✓ Logged today' : '🎯 I played this! (+20 XP)'}
            </button>
          </div>
          <div className="row gap wrap" style={{ marginTop: 14 }}>
            <button className="btn" onClick={() => go(`contribute?kind=game&title=${encodeURIComponent(`How we play ${active.name}`)}`)}>
              📝 Record our local variation
            </button>
            <button className="btn" onClick={() => go(`indaba?topic=games&game=${active.id}`)}>
              💬 Ask about this game in Indaba
            </button>
          </div>
        </section>

        {/* Tournament Scorekeeper Modal */}
        {isScorekeeperOpen && (
          <TournamentScorekeeperModal
            gameName={active.name}
            isOpen={true}
            onClose={() => setIsScorekeeperOpen(false)}
          />
        )}

        {groupingGame && (
          <GroupItemModal
            item={groupingGame}
            isOpen={true}
            onClose={() => setGroupingGame(null)}
          />
        )}

        {activeMediaItem && (
          <MediaModalViewer
            isOpen={true}
            onClose={() => setActiveMediaItem(null)}
            item={activeMediaItem.item}
            initialMode={activeMediaItem.mode}
          />
        )}
      </div>
    );
  }

  // Browse all games & play activities
  return (
    <div className="stack games-screen">
      <section className="fb-card fb-page-header-card">
        <div className="row between items-center wrap-sm" style={{ marginBottom: 14 }}>
          <div>
            <h1 className="fb-page-header-title">🎯 Heritage Games & Indigenous Play Activities</h1>
            <p className="fb-page-header-subtitle" style={{ marginBottom: 0 }}>
              Official South African sporting codes (DSAC), traditional board strategies, and iconic township street play.
            </p>
          </div>
          <div className="row gap-xs">
            <button className="btn" onClick={() => setIsScorekeeperOpen(true)}>
              📋 Match Scorekeeper
            </button>
            <button className="btn primary" onClick={() => go('games/morabaraba')}>
              🐄 Play Morabaraba
            </button>
          </div>
        </div>

        {/* Interactive Simulators Showcase Carousel */}
        <div style={{ margin: '14px 0' }}>
          <span className="small muted" style={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🕹️ Playable Interactive Simulators (Click to Play)
          </span>
          <div
            className="chip-row"
            style={{
              gap: 10,
              padding: '10px 0',
              overflowX: 'auto',
            }}
          >
            {[
              { id: 'morabaraba', name: 'Morabaraba Arena', emoji: '🐄', desc: '12-Cow Board Strategy' },
              { id: 'diketo', name: 'Diketo Arena', emoji: '🪨', desc: 'Stone Scooping & Dexterity' },
              { id: 'moruba', name: 'Ncuva / Moruba', emoji: '🕳️', desc: '4-Row Mancala Board' },
              { id: 'kgati', name: 'Kgati / Ugqaphu', emoji: '🪢', desc: 'Rhythm Skipping & Chants' },
              { id: 'iintonga', name: 'Iintonga Stick Fight', emoji: '⚔️', desc: 'Nguni Martial Arts Sparring' },
              { id: 'drie-stokkies', name: 'Drie Stokkies', emoji: '🏃🏿', desc: 'Triple-Bound Leaping' },
              { id: 'three-tins', name: 'Three Tins (Dithini)', emoji: '🥫', desc: 'Target Dodge & Pyramid' },
            ].map((sim) => (
              <button
                key={sim.id}
                className="fb-card"
                onClick={() => (sim.id === 'morabaraba' ? go('games/morabaraba') : go(`games/${sim.id}`))}
                style={{
                  minWidth: 175,
                  padding: 12,
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: '1px solid var(--fb-border)',
                  borderRadius: 10,
                  background: '#ffffff',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: '1.8rem', marginBottom: 4 }}>{sim.emoji}</div>
                <b style={{ display: 'block', fontSize: '0.94rem', color: 'var(--fb-primary)' }}>{sim.name}</b>
                <span className="small muted" style={{ display: 'block', marginTop: 2 }}>{sim.desc}</span>
                <span className="tag small" style={{ marginTop: 6, background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
                  Play Now ›
                </span>
              </button>
            ))}
          </div>
        </div>

        <input
          className="input"
          placeholder="Search games, native terms, rules, or skills (e.g. Upuca, Ncuva, Stick Fighting, Dibeke)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ width: '100%', marginBottom: 12 }}
        />

        {/* Filter Chips */}
        <div className="chip-row">
          <button className={`chip ${filterMode === 'all' ? 'on' : ''}`} onClick={() => setFilterMode('all')}>
            🌟 All Games ({GAMES.length})
          </button>
          <button className={`chip ${filterMode === 'dsac' ? 'on' : ''}`} onClick={() => setFilterMode('dsac')}>
            🏆 9 National Codes (DSAC)
          </button>
          <button className={`chip ${filterMode === 'interactive' ? 'on' : ''}`} onClick={() => setFilterMode('interactive')}>
            🕹️ Playable Simulators
          </button>
          <button className={`chip ${filterMode === 'kasi' ? 'on' : ''}`} onClick={() => setFilterMode('kasi')}>
            🏙️ Street & Kasi Play
          </button>
          <button className={`chip ${filterMode === 'board' ? 'on' : ''}`} onClick={() => setFilterMode('board')}>
            🪶 Board Strategy
          </button>
        </div>
      </section>

      {/* Grid of Games */}
      <div className="kind-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))' }}>
        {filtered.map((g) => (
          <div
            key={g.id}
            className="kind fb-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '16px',
              textAlign: 'left',
              gap: 6,
            }}
          >
            <div
              style={{ cursor: 'pointer' }}
              onClick={() => (g.id === 'morabaraba' ? go('games/morabaraba') : go(`games/${g.id}`))}
            >
              <div className="row between items-center" style={{ marginBottom: 6 }}>
                <span className="big-emoji">{g.emoji}</span>
                <span className="tag small">{ERA_INFO[g.era].label}</span>
              </div>
              <b style={{ fontSize: '1.05rem', color: 'var(--fb-text)', display: 'block' }}>{g.name}</b>
              {g.names.length > 0 && <span className="small muted" style={{ display: 'block' }}>{g.names[0]}</span>}
              <span className="small muted" style={{ lineHeight: 1.4, display: 'block', margin: '6px 0' }}>
                {g.goal}
              </span>
              <div className="tags" style={{ marginTop: 8 }}>
                <span className="tag">👥 {g.players}</span>
                {g.officialCode && (
                  <span className="tag" style={{ background: '#e5f4ea', color: '#137333', fontWeight: 700 }}>
                    🏆 DSAC Code
                  </span>
                )}
                {g.digital && (
                  <span className="tag" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 800 }}>
                    🕹️ Playable
                  </span>
                )}
              </div>
            </div>

            {/* Direct 3-Mode Action Bar */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 6,
                marginTop: 'auto',
                paddingTop: 8,
                borderTop: '1px solid var(--fb-border)',
              }}
            >
              <button
                className="btn small"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveMediaItem({ item: gameToMediaItem(g), mode: 'read' });
                }}
                title="Read rules & heritage"
                style={{ padding: '6px 4px', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
              >
                <span>📖</span> Read
              </button>
              <button
                className="btn small"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveMediaItem({ item: gameToMediaItem(g), mode: 'listen' });
                }}
                title="Listen to rules using your device voice"
                style={{
                  padding: '6px 4px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  background: '#fef3c7',
                  color: '#92400e',
                  borderColor: '#fde68a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}
              >
                <span>🎧</span> Listen
              </button>
              <button
                className="btn small"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveMediaItem({ item: gameToMediaItem(g), mode: 'video' });
                }}
                title="Check video availability"
                style={{
                  padding: '6px 4px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  background: '#fee2e2',
                  color: '#991b1b',
                  borderColor: '#fecaca',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}
              >
                <span>📹</span> Video info
              </button>
            </div>
          </div>
        ))}
      </div>

      {isScorekeeperOpen && (
        <TournamentScorekeeperModal
          gameName="Indigenous Games Festival"
          isOpen={true}
          onClose={() => setIsScorekeeperOpen(false)}
        />
      )}

      {groupingGame && (
        <GroupItemModal
          item={groupingGame}
          isOpen={true}
          onClose={() => setGroupingGame(null)}
        />
      )}

      {activeMediaItem && (
        <MediaModalViewer
          isOpen={true}
          onClose={() => setActiveMediaItem(null)}
          item={activeMediaItem.item}
          initialMode={activeMediaItem.mode}
        />
      )}
    </div>
  );
}
