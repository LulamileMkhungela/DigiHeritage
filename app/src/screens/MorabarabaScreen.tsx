import { useEffect, useState } from 'react';
import { useApp } from '../state/store';
import { back } from '../router';
import {
  POINTS,
  MILLS,
  ADJACENT,
  initialGameState,
  placeCow,
  moveCow,
  shootCow,
  computeAiMove,
  isPointInMill,
  shootablePoints,
  type MorabarabaState,
  type Player,
  type Difficulty,
} from '../lib/morabaraba';
import { playClick, playFanfare } from '../lib/audio';

export default function MorabarabaScreen() {
  const { profile, award, toast } = useApp();
  const [mode, setMode] = useState<'cpu' | 'pvp'>('cpu');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [game, setGame] = useState<MorabarabaState>(initialGameState);
  const [selectedPoint, setSelectedPoint] = useState<number>(); // For moving phase
  const [cpuThinking, setCpuThinking] = useState(false);
  const [showRules, setShowRules] = useState(false);

  // SVG dimensions
  const viewBoxSize = 420;
  const padding = 35;
  const step = (viewBoxSize - padding * 2) / 6;

  const pointCoord = (idx: number) => {
    const pt = POINTS[idx];
    return {
      cx: padding + pt.x * step,
      cy: padding + pt.y * step,
    };
  };

  // CPU turn trigger
  useEffect(() => {
    if (mode === 'cpu' && game.turn === 2 && !game.winner && !cpuThinking) {
      setCpuThinking(true);
      const timer = window.setTimeout(() => {
        setGame((prev) => computeAiMove(prev, difficulty));
        setCpuThinking(false);
      }, 600);
      return () => window.clearTimeout(timer);
    }
  }, [mode, game.turn, game.shooting, game.phase, game.winner, cpuThinking, difficulty]);

  // Award rewards on win
  useEffect(() => {
    if (game.winner === 1) {
      playFanfare();
      award(50, 'Morabaraba victory!', (p) => {
        const m = p.morabaraba ?? { played: 0, wins: { easy: 0, medium: 0, hard: 0 } };
        return {
          ...p,
          beads: p.beads + 20,
          morabaraba: {
            played: m.played + 1,
            wins: { ...m.wins, [difficulty]: (m.wins[difficulty] ?? 0) + 1 },
          },
        };
      });
      toast('🏆 You won! +50 XP & +20 beads', '🐄');
    }
  }, [game.winner]);

  if (!profile) return null;

  const handlePointClick = (idx: number) => {
    if (game.winner || cpuThinking) return;
    if (mode === 'cpu' && game.turn === 2) return;

    // 1. Shooting phase
    if (game.shooting) {
      const opp: Player = game.turn === 1 ? 2 : 1;
      const validTargets = shootablePoints(game.board, opp);
      if (validTargets.includes(idx)) {
        playClick();
        setGame((prev) => shootCow(prev, idx));
        setSelectedPoint(undefined);
      } else {
        toast('Choose an opponent’s cow that is not in a mill', '⚠️');
      }
      return;
    }

    // 2. Placing phase
    if (game.phase === 'placing') {
      if (game.board[idx] === 0) {
        playClick();
        setGame((prev) => placeCow(prev, idx));
      }
      return;
    }

    // 3. Moving phase
    if (game.phase === 'moving') {
      const p = game.turn;
      // If clicking own cow, select it for moving
      if (game.board[idx] === p) {
        setSelectedPoint(idx);
        return;
      }

      // If clicking an empty spot with a cow already selected, attempt move
      if (selectedPoint !== undefined && game.board[idx] === 0) {
        const isFlying = game.cowsOnBoard[p] === 3;
        const isAdjacent = ADJACENT[selectedPoint].includes(idx);
        if (isFlying || isAdjacent) {
          playClick();
          setGame((prev) => moveCow(prev, selectedPoint, idx));
          setSelectedPoint(undefined);
        } else {
          toast('Must move along a connected line (unless flying with 3 cows)', '⚠️');
        }
      }
    }
  };

  const restart = () => {
    if (!confirm('Start a new game of Morabaraba?')) return;
    setGame(initialGameState());
    setSelectedPoint(undefined);
    setCpuThinking(false);
  };

  const oppShootTargets = game.shooting ? shootablePoints(game.board, game.turn === 1 ? 2 : 1) : [];

  return (
    <div className="stack">
      <div className="row between">
        <button className="btn ghost self-start" onClick={() => back('games')}>‹ Back</button>
        <div className="row gap">
          <button className="btn ghost small" onClick={() => setShowRules(!showRules)}>
            {showRules ? 'Hide rules' : '📖 Rules'}
          </button>
          <button className="btn small" onClick={restart}>↺ New Game</button>
        </div>
      </div>

      {showRules && (
        <section className="card small">
          <h3>How to play Morabaraba</h3>
          <ul style={{ paddingLeft: 18, lineHeight: 1.5 }}>
            <li><b>Phase 1:</b> Take turns placing 12 cows each on empty junctions.</li>
            <li><b>Mills:</b> 3 of your cows in a row (edges, crosses or diagonals) forms a mill. Shoot an opponent cow!</li>
            <li><b>Phase 2:</b> Move cows to adjacent empty junctions. Making a mill shoots again.</li>
            <li><b>Phase 3:</b> When down to 3 cows, your cows can fly to ANY empty junction!</li>
            <li><b>Win:</b> Reduce your opponent to 2 cows or block all their legal moves.</li>
          </ul>
        </section>
      )}

      {/* Game Mode / Difficulty Picker */}
      <section className="card" style={{ padding: '12px 16px' }}>
        <div className="row between">
          <div className="chip-row" style={{ margin: 0 }}>
            <button className={`chip small ${mode === 'cpu' ? 'on' : ''}`} onClick={() => { setMode('cpu'); restart(); }}>
              🤖 vs Computer
            </button>
            <button className={`chip small ${mode === 'pvp' ? 'on' : ''}`} onClick={() => { setMode('pvp'); restart(); }}>
              👥 2 Players
            </button>
          </div>
          {mode === 'cpu' && (
            <div className="row gap center">
              <span className="small muted">Level:</span>
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  className={`chip small ${difficulty === d ? 'on' : ''}`}
                  style={{ textTransform: 'capitalize', padding: '3px 8px' }}
                  onClick={() => { setDifficulty(d); restart(); }}
                >
                  {d}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Status Bar */}
      <div className="card" style={{ textAlign: 'center', background: game.winner ? '#fef6e4' : '#fff' }}>
        <div className="row between center" style={{ marginBottom: 6 }}>
          <div className="row gap center">
            <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: '50%', background: '#2b1d14', border: '2px solid #ecdcc8' }} />
            <span className="small"><b>Dark:</b> {game.unplaced[1] > 0 ? `${game.unplaced[1]} in hand` : `${game.cowsOnBoard[1]} on board`}</span>
          </div>
          <span className="tag" style={{ textTransform: 'capitalize' }}>{game.phase} phase</span>
          <div className="row gap center">
            <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: '50%', background: '#fffdf9', border: '2px solid #2b1d14' }} />
            <span className="small"><b>Light:</b> {game.unplaced[2] > 0 ? `${game.unplaced[2]} in hand` : `${game.cowsOnBoard[2]} on board`}</span>
          </div>
        </div>
        <p className="bold" style={{ margin: 0, fontSize: '1.05rem', color: game.winner ? 'var(--deep)' : 'var(--ink)' }}>
          {cpuThinking ? '🤖 Thinking…' : game.message}
        </p>
      </div>

      {/* SVG Board */}
      <div className="card center" style={{ padding: 10, touchAction: 'manipulation', background: '#f5ead8', borderRadius: 24 }}>
        <svg viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`} style={{ width: '100%', maxWidth: 440, display: 'block' }}>
          {/* Background wood texture tint */}
          <rect x={8} y={8} width={viewBoxSize - 16} height={viewBoxSize - 16} rx={20} fill="#efe0c7" stroke="#b89369" strokeWidth={3} />

          {/* 3 Concentric Squares */}
          {[0, 1, 2].map((ring) => {
            const minX = padding + ring * step;
            const maxX = padding + (6 - ring) * step;
            const size = maxX - minX;
            return <rect key={ring} x={minX} y={minX} width={size} height={size} fill="none" stroke="#7a5230" strokeWidth={3} />;
          })}

          {/* 4 Cross lines (midpoints) */}
          <line x1={padding + 3 * step} y1={padding} x2={padding + 3 * step} y2={padding + 2 * step} stroke="#7a5230" strokeWidth={3} />
          <line x1={padding + 3 * step} y1={padding + 4 * step} x2={padding + 3 * step} y2={padding + 6 * step} stroke="#7a5230" strokeWidth={3} />
          <line x1={padding} y1={padding + 3 * step} x2={padding + 2 * step} y2={padding + 3 * step} stroke="#7a5230" strokeWidth={3} />
          <line x1={padding + 4 * step} y1={padding + 3 * step} x2={padding + 6 * step} y2={padding + 3 * step} stroke="#7a5230" strokeWidth={3} />

          {/* 4 Corner Diagonals (Morabaraba distinct feature!) */}
          <line x1={padding} y1={padding} x2={padding + 2 * step} y2={padding + 2 * step} stroke="#7a5230" strokeWidth={3} />
          <line x1={padding + 6 * step} y1={padding} x2={padding + 4 * step} y2={padding + 2 * step} stroke="#7a5230" strokeWidth={3} />
          <line x1={padding + 6 * step} y1={padding + 6 * step} x2={padding + 4 * step} y2={padding + 4 * step} stroke="#7a5230" strokeWidth={3} />
          <line x1={padding} y1={padding + 6 * step} x2={padding + 2 * step} y2={padding + 4 * step} stroke="#7a5230" strokeWidth={3} />

          {/* Glowing highlight for active mills */}
          {MILLS.map(([a, b, c], i) => {
            const owner = game.board[a];
            if (owner !== 0 && owner === game.board[b] && owner === game.board[c]) {
              const ca = pointCoord(a);
              const cc = pointCoord(c);
              return <line key={`mill-${i}`} x1={ca.cx} y1={ca.cy} x2={cc.cx} y2={cc.cy} stroke="#f2b544" strokeWidth={8} strokeLinecap="round" opacity={0.65} />;
            }
            return null;
          })}

          {/* 24 Junctions */}
          {POINTS.map((pt, idx) => {
            const { cx, cy } = pointCoord(idx);
            const val = game.board[idx];
            const isSelected = selectedPoint === idx;
            const isShootTarget = oppShootTargets.includes(idx);
            const inMill = val !== 0 && isPointInMill(game.board, idx, val);

            return (
              <g key={pt.id} onClick={() => handlePointClick(idx)} style={{ cursor: 'pointer' }}>
                {/* Hit area */}
                <circle cx={cx} cy={cy} r={22} fill="transparent" />

                {/* Base point circle */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={val === 0 ? 8 : 17}
                  fill={val === 0 ? '#dfcaa8' : val === 1 ? '#2b1d14' : '#fffdf9'}
                  stroke={isSelected ? '#c4511f' : isShootTarget ? '#b3261e' : val === 0 ? '#7a5230' : val === 1 ? '#ecdcc8' : '#2b1d14'}
                  strokeWidth={isSelected ? 4 : isShootTarget ? 3.5 : 2}
                />

                {/* Selected pulsing ring */}
                {isSelected && <circle cx={cx} cy={cy} r={23} fill="none" stroke="#c4511f" strokeWidth={2} strokeDasharray="4 4" />}

                {/* Shoot target reticle */}
                {isShootTarget && (
                  <circle cx={cx} cy={cy} r={24} fill="none" stroke="#b3261e" strokeWidth={2} strokeDasharray="3 3" />
                )}

                {/* Mill badge */}
                {inMill && <circle cx={cx + 10} cy={cy - 10} r={5} fill="#f2b544" stroke="#7a2e0e" strokeWidth={1} />}

                {/* Point label (subtle) */}
                {val === 0 && (
                  <text x={cx} y={cy + 16} fontSize={8} fill="#8a6f53" textAnchor="middle" fontFamily="monospace">
                    {pt.id}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Move History / Log */}
      {game.history.length > 0 && (
        <details className="card small">
          <summary><b>Moves history ({game.history.length})</b></summary>
          <ol className="small" style={{ maxHeight: 160, overflowY: 'auto', paddingLeft: 20, marginTop: 8 }}>
            {game.history.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
