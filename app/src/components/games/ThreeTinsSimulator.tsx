import { useState, useRef, useEffect } from 'react';
import { playClick, playFanfare } from '../../lib/audio';
import { useApp } from '../../state/store';

export default function ThreeTinsSimulator({ onShare }: { onShare?: (score: number) => void }) {
  const { award, toast } = useApp();

  const [phase, setPhase] = useState<'aim' | 'rebuild' | 'won' | 'tagged'>('aim');
  const [stackedCount, setStackedCount] = useState(0); // 0 to 3
  const [dangerProgress, setDangerProgress] = useState(0); // 0 to 100%
  const [score, setScore] = useState(0);
  const [log, setLog] = useState<string>('Throw the tennis ball to topple the 3 tins!');

  const dangerTimerRef = useRef<number | null>(null);

  const handleThrow = () => {
    playClick();
    setStackedCount(0);
    setPhase('rebuild');
    setDangerProgress(0);
    setLog('💥 Tins toppled! Rush into the square to stack all 3 tins before the defense tags you!');

    // Start danger countdown
    const duration = 5000; // 5 seconds to stack 3 tins
    const start = Date.now();

    dangerTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(100, (elapsed / duration) * 100);
      setDangerProgress(progress);

      if (elapsed >= duration) {
        clearInterval(dangerTimerRef.current!);
        handleTagged();
      }
    }, 50);
  };

  const handleStackOne = () => {
    if (phase !== 'rebuild') return;
    playClick();

    const nextStacked = stackedCount + 1;
    setStackedCount(nextStacked);

    if (nextStacked === 3) {
      // Rebuilt all 3 tins!
      if (dangerTimerRef.current) clearInterval(dangerTimerRef.current);
      playFanfare();
      setPhase('won');
      const roundPts = 100 + Math.floor((100 - dangerProgress) * 2);
      setScore((s) => s + roundPts);
      setLog(`🏆 “DITHINI!” You stacked all 3 tins and avoided the tag! (+${roundPts} pts)`);

      award(35, 'Won Three Tins round', (p) => ({ ...p, beads: p.beads + 3 }));
      toast('DITHINI! Rebuilt the pyramid! +35 XP +3 Beads', '🥫');
    }
  };

  const handleTagged = () => {
    setPhase('tagged');
    setLog('💥 Struck by the tennis ball! Defense tagged you before pyramid was rebuilt.');
  };

  const handleReset = () => {
    if (dangerTimerRef.current) clearInterval(dangerTimerRef.current);
    setPhase('aim');
    setStackedCount(0);
    setDangerProgress(0);
    setLog('Throw the tennis ball to topple the 3 tins!');
  };

  useEffect(() => {
    return () => {
      if (dangerTimerRef.current) clearInterval(dangerTimerRef.current);
    };
  }, []);

  return (
    <div className="fb-card threetins-simulator" style={{ padding: 20, textAlign: 'center' }}>
      <div className="row between items-center wrap-sm" style={{ marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--fb-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🥫</span> Three Tins / Dithini / Amagende Arena
          </h2>
          <span className="small muted">Township Street Play: Target Ball & Fast Pyramid Rebuild</span>
        </div>
        <div className="row gap-xs items-center">
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            Score: {score}
          </span>
        </div>
      </div>

      {/* Danger Gauge when in rebuild phase */}
      {phase === 'rebuild' && (
        <div style={{ marginBottom: 16 }}>
          <div className="row between small muted" style={{ marginBottom: 4 }}>
            <span>⚠️ Defense Ball Threat (Incoming Tag)</span>
            <span style={{ color: dangerProgress > 70 ? '#dc2626' : '#d97706', fontWeight: 700 }}>
              {dangerProgress > 70 ? 'INCOMING!' : `${(5 - dangerProgress * 0.05).toFixed(1)}s left`}
            </span>
          </div>
          <div style={{ height: 14, background: '#e2e8f0', borderRadius: 7, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${dangerProgress}%`,
                background: dangerProgress > 70 ? '#ef4444' : '#f59e0b',
                transition: 'width 0.05s linear',
              }}
            />
          </div>
        </div>
      )}

      {/* Game Visual Surface */}
      <div
        style={{
          height: 180,
          background: 'radial-gradient(circle, #fde047 10%, #ca8a04 90%)',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          marginBottom: 16,
          boxShadow: 'inset 0 4px 12px rgba(0,0,0,0.3)',
        }}
      >
        {phase === 'aim' ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {/* Pyramid of 3 tins */}
            <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>🥫</div>
            <div style={{ display: 'flex', gap: 8, fontSize: '2.5rem', lineHeight: 1 }}>
              <span>🥫</span>
              <span>🥫</span>
            </div>
            <b style={{ color: '#451a03', marginTop: 8 }}>3 Cans Pyramid</b>
          </div>
        ) : phase === 'rebuild' ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {/* Pyramid rebuild state */}
            <div style={{ height: 40 }}>
              {stackedCount === 3 && <span style={{ fontSize: '2.5rem' }}>🥫</span>}
            </div>
            <div style={{ display: 'flex', gap: 8, height: 40 }}>
              {stackedCount >= 1 && <span style={{ fontSize: '2.5rem' }}>🥫</span>}
              {stackedCount >= 2 && <span style={{ fontSize: '2.5rem' }}>🥫</span>}
            </div>
            <b style={{ color: '#451a03', marginTop: 12 }}>
              Rebuilding Pyramid: {stackedCount} / 3 Stacked!
            </b>
          </div>
        ) : phase === 'won' ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: '3rem' }}>🎉 🥫 🥫 🥫 🎉</div>
            <b style={{ fontSize: '1.4rem', color: '#14532d', marginTop: 8 }}>“DITHINI!”</b>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: '3rem' }}>💥 🎾 😵‍💫</div>
            <b style={{ fontSize: '1.2rem', color: '#7f1d1d', marginTop: 8 }}>Tagged Out!</b>
          </div>
        )}
      </div>

      {/* Log Banner */}
      <div
        style={{
          background: phase === 'won' ? '#ecfdf5' : phase === 'tagged' ? '#fee2e2' : '#f8fafc',
          color: phase === 'won' ? '#065f46' : phase === 'tagged' ? '#991b1b' : 'var(--fb-text)',
          padding: '10px 16px',
          borderRadius: 8,
          fontWeight: 700,
          marginBottom: 16,
          fontSize: '0.94rem',
        }}
      >
        {log}
      </div>

      {/* Controls */}
      <div className="row center wrap gap">
        {phase === 'aim' && (
          <button className="btn primary big" onClick={handleThrow} style={{ maxWidth: 240 }}>
            🎾 Throw Tennis Ball!
          </button>
        )}

        {phase === 'rebuild' && (
          <button
            className="btn primary big"
            onClick={handleStackOne}
            style={{ maxWidth: 260, background: '#10b981', borderColor: '#059669' }}
          >
            🥫 Stack Can #{stackedCount + 1}!
          </button>
        )}

        {(phase === 'won' || phase === 'tagged') && (
          <button className="btn primary" onClick={handleReset}>
            🔄 Play Next Round
          </button>
        )}

        {onShare && (
          <button className="btn ghost" onClick={() => onShare(score)}>
            🚀 Share Three Tins Score to Kraal
          </button>
        )}
      </div>

      <p className="small muted" style={{ margin: '12px 0 0', lineHeight: 1.4 }}>
        💡 <b>Rules of Three Tins:</b> Throw the ball to knock down the cans. Once toppled, rush to the center square to restack all 3 cans into a pyramid and shout <i>“DITHINI!”</i> before the opposing fielders strike you with the ball!
      </p>
    </div>
  );
}
