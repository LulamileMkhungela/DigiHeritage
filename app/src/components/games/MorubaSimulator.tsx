import { useState } from 'react';
import { playClick, playFanfare } from '../../lib/audio';
import { useApp } from '../../state/store';

// 4 rows of 4 holes (16 holes total) for responsive, intuitive play
// Opponent rows: Row 0 (outer), Row 1 (inner)
// Player rows:   Row 2 (inner), Row 3 (outer)

export default function MorubaSimulator({ onShare }: { onShare?: (playerScore: number) => void }) {
  const { award, toast } = useApp();

  // Initial board: 2 seeds per hole
  const initialHoles = [
    [2, 2, 2, 2], // Row 0 (Opponent Outer)
    [2, 2, 2, 2], // Row 1 (Opponent Inner)
    [2, 2, 2, 2], // Row 2 (Player Inner)
    [2, 2, 2, 2], // Row 3 (Player Outer)
  ];

  const [board, setBoard] = useState<number[][]>(initialHoles);
  const [turn, setTurn] = useState<'player' | 'cpu'>('player');
  const [capturedPlayer, setCapturedPlayer] = useState(0);
  const [capturedCpu, setCapturedCpu] = useState(0);
  const [log, setLog] = useState<string>('Your turn! Select a hole with 2+ seeds to sow your cattle.');
  const [winner, setWinner] = useState<'player' | 'cpu' | null>(null);

  // Player loop path: Row 3 left-to-right (0 to 3), then Row 2 right-to-left (3 to 0)
  // Indices: (3,0)->(3,1)->(3,2)->(3,3) -> (2,3)->(2,2)->(2,1)->(2,0)
  const playerPath: [number, number][] = [
    [3, 0], [3, 1], [3, 2], [3, 3],
    [2, 3], [2, 2], [2, 1], [2, 0],
  ];

  // CPU loop path: Row 0 right-to-left (3 to 0), then Row 1 left-to-right (0 to 3)
  const cpuPath: [number, number][] = [
    [0, 3], [0, 2], [0, 1], [0, 0],
    [1, 0], [1, 1], [1, 2], [1, 3],
  ];

  const handlePlayerMove = (r: number, c: number) => {
    if (turn !== 'player' || winner) return;
    if (r < 2) {
      setLog('You can only sow from your own rows (Bottom two rows).');
      return;
    }
    const count = board[r][c];
    if (count < 2) {
      setLog('You must choose a hole with 2 or more seeds to start sowing.');
      return;
    }

    playClick();

    // Find starting index in player path
    let pathIdx = playerPath.findIndex(([pr, pc]) => pr === r && pc === c);
    if (pathIdx === -1) return;

    const newBoard = board.map((row) => [...row]);
    newBoard[r][c] = 0;
    let seeds = count;

    while (seeds > 0) {
      pathIdx = (pathIdx + 1) % playerPath.length;
      const [currR, currC] = playerPath[pathIdx];
      newBoard[currR][currC] += 1;
      seeds -= 1;
    }

    const [lastR, lastC] = playerPath[pathIdx];

    // Check capture condition: last seed landed in inner row (Row 2) which was empty before this seed (now count === 1)
    let captures = 0;
    if (lastR === 2 && newBoard[lastR][lastC] === 1) {
      const oppInnerR = 1;
      const oppInnerC = lastC;
      const oppOuterR = 0;
      const oppOuterC = lastC;

      if (newBoard[oppInnerR][oppInnerC] > 0) {
        captures += newBoard[oppInnerR][oppInnerC];
        newBoard[oppInnerR][oppInnerC] = 0;

        if (newBoard[oppOuterR][oppOuterC] > 0) {
          captures += newBoard[oppOuterR][oppOuterC];
          newBoard[oppOuterR][oppOuterC] = 0;
        }
      }
    }

    if (captures > 0) {
      playFanfare();
      const newCaptured = capturedPlayer + captures;
      setCapturedPlayer(newCaptured);
      setLog(`🐂 Cattle captured! You captured ${captures} opposing cows!`);

      // Check win condition
      const oppRemaining = newBoard[0].reduce((a, b) => a + b, 0) + newBoard[1].reduce((a, b) => a + b, 0);
      if (oppRemaining <= 2) {
        setWinner('player');
        setBoard(newBoard);
        award(40, 'Won Ncuva match', (p) => ({ ...p, beads: p.beads + 4 }));
        toast('Ncuva Master! You captured the opponent kraal! +40 XP +4 Beads', '🏆');
        return;
      }
    } else {
      setLog('Turn complete. Opponent is strategizing…');
    }

    setBoard(newBoard);
    setTurn('cpu');

    // Trigger CPU move
    setTimeout(() => {
      executeCpuMove(newBoard);
    }, 900);
  };

  const executeCpuMove = (currentBoard: number[][]) => {
    // Find valid CPU holes with >= 2 seeds
    const validMoves: [number, number][] = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        if (currentBoard[r][c] >= 2) validMoves.push([r, c]);
      }
    }

    if (validMoves.length === 0) {
      setWinner('player');
      setLog('Opponent has no valid cattle to sow. You Win!');
      return;
    }

    // Pick best move (prioritize inner row or first available)
    const move = validMoves.find(([r]) => r === 1) || validMoves[0];
    const [r, c] = move;

    let pathIdx = cpuPath.findIndex(([pr, pc]) => pr === r && pc === c);
    const newBoard = currentBoard.map((row) => [...row]);
    let seeds = newBoard[r][c];
    newBoard[r][c] = 0;

    while (seeds > 0) {
      pathIdx = (pathIdx + 1) % cpuPath.length;
      const [currR, currC] = cpuPath[pathIdx];
      newBoard[currR][currC] += 1;
      seeds -= 1;
    }

    const [lastR, lastC] = cpuPath[pathIdx];
    let captures = 0;
    if (lastR === 1 && newBoard[lastR][lastC] === 1) {
      if (newBoard[2][lastC] > 0) {
        captures += newBoard[2][lastC];
        newBoard[2][lastC] = 0;
        if (newBoard[3][lastC] > 0) {
          captures += newBoard[3][lastC];
          newBoard[3][lastC] = 0;
        }
      }
    }

    if (captures > 0) {
      setCapturedCpu((prev) => prev + captures);
      setLog(`Opponent captured ${captures} of your cows! Your turn.`);
    } else {
      setLog('Opponent sowed their cattle. Your turn!');
    }

    const playerRemaining = newBoard[2].reduce((a, b) => a + b, 0) + newBoard[3].reduce((a, b) => a + b, 0);
    if (playerRemaining <= 2) {
      setWinner('cpu');
      setLog('Game Over. Opponent took your cattle.');
    } else {
      setTurn('player');
    }

    setBoard(newBoard);
  };

  const handleReset = () => {
    setBoard(initialHoles);
    setTurn('player');
    setCapturedPlayer(0);
    setCapturedCpu(0);
    setLog('Your turn! Select a hole with 2+ seeds to sow your cattle.');
    setWinner(null);
  };

  return (
    <div className="fb-card moruba-simulator" style={{ padding: 20, textAlign: 'center' }}>
      <div className="row between items-center wrap-sm" style={{ marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--fb-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🕳️</span> Ncuva / Moruba (4-Row Mancala)
          </h2>
          <span className="small muted">Ancient Southern African Board Strategy & Cattle Sowing</span>
        </div>
        <div className="row gap-xs items-center">
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            Your Cows: +{capturedPlayer}
          </span>
          <span className="tag" style={{ background: '#fee2e2', color: '#991b1b', fontWeight: 700 }}>
            Opponent Cows: +{capturedCpu}
          </span>
        </div>
      </div>

      {/* Board Layout (Wooden Carved Pit Aesthetic) */}
      <div
        style={{
          background: 'linear-gradient(180deg, #78350f 0%, #451a03 100%)',
          borderRadius: 20,
          padding: '20px 14px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4), inset 0 2px 6px rgba(255, 255, 255, 0.2)',
          marginBottom: 16,
        }}
      >
        <span className="small" style={{ color: '#fed7aa', display: 'block', marginBottom: 8 }}>
          Opponent Kraal (Top 2 Rows)
        </span>

        {/* 4 Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {board.map((row, rIdx) => (
            <div key={rIdx} style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              {row.map((seeds, cIdx) => {
                const isPlayerSide = rIdx >= 2;
                const canPlay = isPlayerSide && turn === 'player' && seeds >= 2 && !winner;

                return (
                  <button
                    key={cIdx}
                    onClick={() => isPlayerSide && handlePlayerMove(rIdx, cIdx)}
                    disabled={!canPlay}
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle, #291205 30%, #451a03 80%)',
                      border: canPlay ? '3px solid #38bdf8' : isPlayerSide ? '2px solid #a16207' : '1px solid #78350f',
                      boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.8)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: canPlay ? 'pointer' : 'default',
                      position: 'relative',
                      transform: canPlay ? 'scale(1.04)' : 'none',
                      transition: 'transform 0.15s ease',
                      padding: 0,
                    }}
                    title={canPlay ? `Click to sow ${seeds} seeds` : `${seeds} seeds`}
                  >
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: seeds > 0 ? '#fef08a' : '#713f12' }}>
                      {seeds}
                    </span>
                    <div style={{ display: 'flex', gap: 2, marginTop: 2 }}>
                      {Array.from({ length: Math.min(seeds, 4) }).map((_, i) => (
                        <span key={i} style={{ width: 4, height: 4, borderRadius: '50%', background: '#f8fafc' }} />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <span className="small" style={{ color: '#7dd3fc', display: 'block', marginTop: 10, fontWeight: 700 }}>
          Your Kraal (Bottom 2 Rows - Click to Sow)
        </span>
      </div>

      {/* Live Log */}
      <div
        style={{
          background: winner === 'player' ? '#ecfdf5' : winner === 'cpu' ? '#fee2e2' : '#f8fafc',
          color: winner === 'player' ? '#065f46' : winner === 'cpu' ? '#991b1b' : 'var(--fb-text)',
          padding: '10px 16px',
          borderRadius: 8,
          fontWeight: 700,
          marginBottom: 16,
          fontSize: '0.92rem',
        }}
      >
        {log}
      </div>

      <div className="row center wrap gap">
        <button className="btn" onClick={handleReset}>
          🔄 Reset Match
        </button>
        {onShare && (
          <button className="btn primary" onClick={() => onShare(capturedPlayer)}>
            🚀 Share Ncuva Score to Kraal
          </button>
        )}
      </div>

      <p className="small muted" style={{ margin: '10px 0 0', lineHeight: 1.4 }}>
        💡 <b>How to play:</b> Pick a hole with 2+ seeds in your 2 bottom rows. Sowing travels anti-clockwise. When your final seed lands in an empty inner-row hole, you capture the opposing cattle!
      </p>
    </div>
  );
}
