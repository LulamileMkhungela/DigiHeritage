import { useState, useEffect, useRef } from 'react';
import { playClick, playFanfare } from '../../lib/audio';
import { useApp } from '../../state/store';

export default function DiketoSimulator({ onShare }: { onShare?: (score: number, round: number) => void }) {
  const { award, toast } = useApp();

  const [round, setRound] = useState(1); // Round 1 to 10
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [inHole, setInHole] = useState(10);
  const [scooped, setScooped] = useState(0);
  const [ghoenState, setGhoenState] = useState<'ground' | 'air' | 'caught' | 'dropped'>('ground');
  const [airProgress, setAirProgress] = useState(0); // 0 to 100%
  const [feedback, setFeedback] = useState<string>('Press "Toss Ghoen" to start Round 1!');
  const [isGameOver, setIsGameOver] = useState(false);

  const airTimerRef = useRef<number | null>(null);

  const targetCount = round; // In round N, target to scoop out is N stones

  const handleToss = () => {
    if (isGameOver || ghoenState === 'air') return;
    playClick();

    setGhoenState('air');
    setAirProgress(100);
    setFeedback(`Ghoen in air! Scoop ${targetCount} stone${targetCount > 1 ? 's' : ''} and catch!`);

    const duration = 2200; // 2.2 seconds in air
    const startTime = Date.now();

    if (airTimerRef.current) clearInterval(airTimerRef.current);

    airTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setAirProgress(remaining);

      if (elapsed >= duration) {
        // Ghoen dropped!
        clearInterval(airTimerRef.current!);
        handleDrop();
      }
    }, 40);
  };

  const handleScoop = () => {
    if (ghoenState !== 'air') {
      setFeedback('You must toss the ghoen into the air first!');
      return;
    }
    if (inHole <= 0) return;
    playClick();
    setInHole((prev) => prev - 1);
    setScooped((prev) => prev + 1);
  };

  const handleReturn = () => {
    if (ghoenState !== 'air') return;
    if (scooped <= 0) return;
    playClick();
    setScooped((prev) => prev - 1);
    setInHole((prev) => prev + 1);
  };

  const handleCatch = () => {
    if (ghoenState !== 'air') return;
    if (airTimerRef.current) clearInterval(airTimerRef.current);

    // Validate scoop count
    if (scooped === targetCount) {
      // SUCCESS!
      playFanfare();
      const roundPts = 50 * round;
      setScore((s) => s + roundPts);
      setGhoenState('caught');

      if (round === 10) {
        setIsGameOver(true);
        setFeedback('🏆 INCREDIBLE! You mastered all 10 rounds of Diketo / Upuca!');
        award(50, 'Mastered Diketo', (p) => ({ ...p, beads: p.beads + 5 }));
        toast('Mastered all 10 rounds of Diketo! +50 XP +5 Beads', '🪨');
      } else {
        setFeedback(`✓ Round ${round} Cleared! Caught ${scooped} stones! (+${roundPts} pts)`);
        setRound((r) => r + 1);
        // Reset stones for next round
        setTimeout(() => {
          setInHole(10);
          setScooped(0);
          setGhoenState('ground');
        }, 1200);
      }
    } else {
      // Caught with wrong stone count
      handleFoul(`Wrong count! Required ${targetCount} stones, but scooped ${scooped}.`);
    }
  };

  const handleDrop = () => {
    handleFoul('Ghoen hit the ground! (Foul)');
  };

  const handleFoul = (reason: string) => {
    setGhoenState('dropped');
    const nextLives = lives - 1;
    setLives(nextLives);

    if (nextLives <= 0) {
      setIsGameOver(true);
      setFeedback(`Game Over! ${reason}`);
      award(15, 'Played Diketo arcade', (p) => p);
    } else {
      setFeedback(`Foul! ${reason} (${nextLives} live${nextLives > 1 ? 's' : ''} left)`);
      setTimeout(() => {
        setInHole(10);
        setScooped(0);
        setGhoenState('ground');
      }, 1500);
    }
  };

  const handleRestart = () => {
    if (airTimerRef.current) clearInterval(airTimerRef.current);
    setRound(1);
    setScore(0);
    setLives(3);
    setInHole(10);
    setScooped(0);
    setGhoenState('ground');
    setAirProgress(0);
    setFeedback('Press "Toss Ghoen" to start Round 1!');
    setIsGameOver(false);
  };

  useEffect(() => {
    return () => {
      if (airTimerRef.current) clearInterval(airTimerRef.current);
    };
  }, []);

  return (
    <div className="fb-card diketo-simulator" style={{ padding: 20, textAlign: 'center' }}>
      <div className="row between items-center wrap-sm" style={{ marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--fb-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🪨</span> Diketo / Upuca Interactive Arena
          </h2>
          <span className="small muted">Hand-Eye Dexterity & Stone Scooping Simulator</span>
        </div>
        <div className="row gap-xs items-center">
          <span className="tag" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
            Round {round} / 10
          </span>
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            Score: {score}
          </span>
          <span className="tag" style={{ background: '#fee2e2', color: '#991b1b', fontWeight: 700 }}>
            {Array.from({ length: lives }).map(() => '❤️').join(' ')}
          </span>
        </div>
      </div>

      {/* Flight Air Meter */}
      <div style={{ marginBottom: 16 }}>
        <div className="row between small muted" style={{ marginBottom: 4 }}>
          <span>Ghoen Air Time</span>
          <span>{ghoenState === 'air' ? `${(airProgress * 0.022).toFixed(1)}s` : 'Ready'}</span>
        </div>
        <div style={{ height: 12, background: '#e5e7eb', borderRadius: 6, overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${airProgress}%`,
              background: airProgress > 30 ? 'var(--fb-primary)' : '#dc2626',
              transition: 'width 0.04s linear',
            }}
          />
        </div>
      </div>

      {/* Interactive Playing Surface / Pit */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          background: 'linear-gradient(135deg, #d97706 0%, #b45309 50%, #78350f 100%)',
          borderRadius: 16,
          padding: 24,
          color: '#ffffff',
          minHeight: 220,
          position: 'relative',
          marginBottom: 16,
          boxShadow: 'inset 0 4px 12px rgba(0, 0, 0, 0.4)',
        }}
      >
        {/* The Ghoen Stone (Mother) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 120 }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: '#475569',
              border: '3px solid #f8fafc',
              boxShadow: ghoenState === 'air' ? '0 16px 24px rgba(0,0,0,0.5)' : '0 4px 8px rgba(0,0,0,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.8rem',
              transform: ghoenState === 'air' ? 'translateY(-40px) scale(1.2)' : 'none',
              transition: 'transform 0.1s ease',
            }}
          >
            🪨
          </div>
          <b style={{ marginTop: 8, fontSize: '0.88rem' }}>Ghoen (Mother Stone)</b>
          <span className="small" style={{ opacity: 0.85 }}>
            {ghoenState === 'air' ? '🚀 In Air!' : ghoenState === 'caught' ? '✓ Caught!' : ghoenState === 'dropped' ? '💥 Dropped' : 'In Hand'}
          </span>
        </div>

        {/* The Shallow Ground Hole (Pit) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div
            style={{
              width: 150,
              height: 150,
              borderRadius: '50%',
              background: 'radial-gradient(circle, #451a03 40%, #78350f 90%)',
              border: '4px dashed #fef3c7',
              boxShadow: 'inset 0 6px 16px rgba(0, 0, 0, 0.6)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 10,
              gap: 4,
            }}
          >
            {Array.from({ length: inHole }).map((_, i) => (
              <span
                key={i}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: '#f1f5f9',
                  border: '1px solid #94a3b8',
                  display: 'inline-block',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
                }}
              />
            ))}
            {inHole === 0 && <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>Hole empty</span>}
          </div>
          <b style={{ marginTop: 8, fontSize: '0.88rem' }}>Hole ({inHole} stone{inHole !== 1 ? 's' : ''})</b>
        </div>

        {/* Scooped Outside (Player Pile) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 120 }}>
          <div
            style={{
              width: 100,
              height: 100,
              borderRadius: 16,
              background: 'rgba(255, 255, 255, 0.15)',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 8,
              gap: 4,
            }}
          >
            {Array.from({ length: scooped }).map((_, i) => (
              <span
                key={i}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#fef08a',
                  border: '1px solid #ca8a04',
                  display: 'inline-block',
                }}
              />
            ))}
            {scooped === 0 && <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>0 scooped</span>}
          </div>
          <b style={{ marginTop: 8, fontSize: '0.88rem' }}>Scooped ({scooped})</b>
          <span className="small" style={{ color: scooped === targetCount ? '#86efac' : '#fed7aa', fontWeight: 700 }}>
            Goal: {targetCount}
          </span>
        </div>
      </div>

      {/* Live Feedback Banner */}
      <div
        style={{
          background: isGameOver ? '#fee2e2' : ghoenState === 'air' ? '#fef3c7' : '#f0fdf4',
          color: isGameOver ? '#991b1b' : ghoenState === 'air' ? '#92400e' : '#166534',
          padding: '10px 16px',
          borderRadius: 8,
          fontWeight: 700,
          marginBottom: 16,
          fontSize: '0.94rem',
        }}
      >
        {feedback}
      </div>

      {/* Interactive Controls */}
      <div className="row center wrap gap" style={{ marginBottom: 12 }}>
        {ghoenState !== 'air' && !isGameOver && (
          <button className="btn primary big" onClick={handleToss} style={{ maxWidth: 260 }}>
            🚀 Toss Ghoen (Round {round})
          </button>
        )}

        {ghoenState === 'air' && (
          <>
            <button className="btn" onClick={handleScoop} disabled={inHole <= 0} style={{ minWidth: 130 }}>
              ✋ Scoop 1 Out ({inHole} left)
            </button>
            <button className="btn" onClick={handleReturn} disabled={scooped <= 0} style={{ minWidth: 130 }}>
              ↩ Return 1
            </button>
            <button
              className="btn primary"
              onClick={handleCatch}
              style={{ minWidth: 150, background: '#10b981', borderColor: '#059669' }}
            >
              🤲 Catch Ghoen!
            </button>
          </>
        )}

        {isGameOver && (
          <button className="btn primary" onClick={handleRestart}>
            🔄 Play Again
          </button>
        )}

        {onShare && (
          <button
            className="btn ghost"
            onClick={() => onShare(score, round)}
          >
            🚀 Share High Score to Kraal
          </button>
        )}
      </div>

      <p className="small muted" style={{ margin: '8px 0 0', lineHeight: 1.4 }}>
        💡 <b>Rules of Upuca/Diketo:</b> Toss the ghoen upward. In Round {round}, you must scoop exactly {round} stone{round > 1 ? 's' : ''} out of the pit and catch the ghoen before it touches the ground!
      </p>
    </div>
  );
}
