import { useState, useRef, useEffect } from 'react';
import { playClick, playFanfare } from '../../lib/audio';
import { useApp } from '../../state/store';

export default function DrieStokkiesSimulator({ onShare }: { onShare?: (distance: number, level: number) => void }) {
  const { award, toast } = useApp();

  const [level, setLevel] = useState(1);
  const [distance, setDistance] = useState(1.8); // distance in meters between stick 2 and 3
  const [stepPhase, setStepPhase] = useState<'ready' | 'running' | 'stride1' | 'stride2' | 'leap' | 'landed' | 'foul'>('ready');
  const [power, setPower] = useState(50);
  const [log, setLog] = useState<string>('Press "Start Run-up" to test your strides across the three sticks!');
  const [isGameOver, setIsGameOver] = useState(false);

  const powerTimerRef = useRef<number | null>(null);

  const handleStartRun = () => {
    playClick();
    setStepPhase('running');
    setLog('Timing meter oscillating! Click "Take Stride 1" when meter is in the GREEN zone!');

    let ascending = true;
    powerTimerRef.current = window.setInterval(() => {
      setPower((prev) => {
        if (prev >= 95) ascending = false;
        if (prev <= 15) ascending = true;
        return ascending ? prev + 5 : prev - 5;
      });
    }, 30);
  };

  const handleStride1 = () => {
    if (powerTimerRef.current) clearInterval(powerTimerRef.current);
    playClick();

    if (power < 30) {
      handleFoul('Stumbled before Stick 1! Too weak run-up.');
      return;
    }

    setStepPhase('stride1');
    setLog('Stride 1 clean between Stick 1 & 2! Quickly take Stride 2!');

    // Restart timer faster
    let ascending = true;
    powerTimerRef.current = window.setInterval(() => {
      setPower((prev) => {
        if (prev >= 95) ascending = false;
        if (prev <= 15) ascending = true;
        return ascending ? prev + 7 : prev - 7;
      });
    }, 25);
  };

  const handleStride2 = () => {
    if (powerTimerRef.current) clearInterval(powerTimerRef.current);
    playClick();

    if (power < 35) {
      handleFoul('Stepped on Stick 2! Foul.');
      return;
    }

    setStepPhase('stride2');
    setLog('Stride 2 landed safely between Stick 2 & 3! Now LAUNCH THE FINAL LEAP!');

    // Final leap window
    let ascending = true;
    powerTimerRef.current = window.setInterval(() => {
      setPower((prev) => {
        if (prev >= 98) ascending = false;
        if (prev <= 20) ascending = true;
        return ascending ? prev + 8 : prev - 8;
      });
    }, 20);
  };

  const handleLeap = () => {
    if (powerTimerRef.current) clearInterval(powerTimerRef.current);
    playClick();

    // Required power scales with distance
    const required = 45 + level * 5;
    if (power >= required) {
      // SUCCESSFUL JUMP!
      playFanfare();
      setStepPhase('landed');
      const nextDist = parseFloat((distance + 0.35).toFixed(2));
      const nextLvl = level + 1;
      setDistance(nextDist);
      setLevel(nextLvl);
      setLog(`🎉 SPECTACULAR LEAP! Cleared ${distance}m! Stick 3 moves back to ${nextDist}m.`);

      award(30, 'Cleared Drie Stokkies level', (p) => ({ ...p, beads: p.beads + 2 }));
      toast(`Cleared Level ${level}! ${distance}m leap! +30 XP +2 Beads`, '🏃🏿');
    } else {
      handleFoul(`Touched Stick 3! Needed ${required}% power, but leaped with ${power}%.`);
    }
  };

  const handleFoul = (reason: string) => {
    if (powerTimerRef.current) clearInterval(powerTimerRef.current);
    setStepPhase('foul');
    setLog(`❌ ${reason}`);
    setIsGameOver(true);
  };

  const handleRestart = () => {
    if (powerTimerRef.current) clearInterval(powerTimerRef.current);
    setLevel(1);
    setDistance(1.8);
    setStepPhase('ready');
    setPower(50);
    setLog('Press "Start Run-up" to test your strides across the three sticks!');
    setIsGameOver(false);
  };

  useEffect(() => {
    return () => {
      if (powerTimerRef.current) clearInterval(powerTimerRef.current);
    };
  }, []);

  return (
    <div className="fb-card driestokkies-simulator" style={{ padding: 20, textAlign: 'center' }}>
      <div className="row between items-center wrap-sm" style={{ marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--fb-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🏃🏿</span> Drie Stokkies (Three Sticks) Leap Challenge
          </h2>
          <span className="small muted">Progressive Stride & Triple-Bound Athletic Leaping</span>
        </div>
        <div className="row gap-xs items-center">
          <span className="tag" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
            Level {level}
          </span>
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            Gap: {distance}m
          </span>
        </div>
      </div>

      {/* Power Gauge */}
      <div style={{ marginBottom: 16 }}>
        <div className="row between small muted" style={{ marginBottom: 4 }}>
          <span>Stride Power & Timing</span>
          <span style={{ fontWeight: 700, color: power > 60 ? '#16a34a' : '#d97706' }}>{power}%</span>
        </div>
        <div style={{ height: 14, background: '#e2e8f0', borderRadius: 7, position: 'relative', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${power}%`,
              background: power > 65 ? '#10b981' : power > 40 ? '#f59e0b' : '#ef4444',
              transition: 'width 0.03s linear',
            }}
          />
        </div>
      </div>

      {/* Field Visual with 3 Sticks */}
      <div
        style={{
          height: 160,
          background: 'linear-gradient(180deg, #15803d 0%, #166534 100%)',
          borderRadius: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 30px',
          position: 'relative',
          marginBottom: 16,
          boxShadow: 'inset 0 4px 12px rgba(0,0,0,0.4)',
        }}
      >
        {/* Runner Marker */}
        <div
          style={{
            position: 'absolute',
            bottom: 25,
            left:
              stepPhase === 'ready' || stepPhase === 'running'
                ? '5%'
                : stepPhase === 'stride1'
                ? '35%'
                : stepPhase === 'stride2'
                ? '65%'
                : stepPhase === 'landed'
                ? '90%'
                : '50%',
            fontSize: '2.5rem',
            transition: 'left 0.25s ease',
            transform: stepPhase === 'leap' || stepPhase === 'landed' ? 'translateY(-20px)' : 'none',
          }}
        >
          {stepPhase === 'foul' ? '💥' : '🏃🏿'}
        </div>

        {/* Stick 1 */}
        <div style={{ textAlign: 'center', zIndex: 1 }}>
          <div style={{ width: 14, height: 75, background: '#fef08a', borderRadius: 6, margin: '0 auto', border: '2px solid #ca8a04' }} />
          <span className="small" style={{ color: '#ffffff', fontWeight: 700, marginTop: 4, display: 'block' }}>Stick 1</span>
        </div>

        {/* Stick 2 */}
        <div style={{ textAlign: 'center', zIndex: 1 }}>
          <div style={{ width: 14, height: 75, background: '#fef08a', borderRadius: 6, margin: '0 auto', border: '2px solid #ca8a04' }} />
          <span className="small" style={{ color: '#ffffff', fontWeight: 700, marginTop: 4, display: 'block' }}>Stick 2</span>
        </div>

        {/* Stick 3 (Moves further right as distance increases) */}
        <div style={{ textAlign: 'center', zIndex: 1 }}>
          <div style={{ width: 14, height: 75, background: '#fef08a', borderRadius: 6, margin: '0 auto', border: '2px solid #ca8a04' }} />
          <span className="small" style={{ color: '#ffffff', fontWeight: 700, marginTop: 4, display: 'block' }}>
            Stick 3 ({distance}m)
          </span>
        </div>
      </div>

      {/* Status Log */}
      <div
        style={{
          background: stepPhase === 'foul' ? '#fee2e2' : stepPhase === 'landed' ? '#ecfdf5' : '#f8fafc',
          color: stepPhase === 'foul' ? '#991b1b' : stepPhase === 'landed' ? '#065f46' : 'var(--fb-text)',
          padding: '10px 16px',
          borderRadius: 8,
          fontWeight: 700,
          marginBottom: 16,
          fontSize: '0.92rem',
        }}
      >
        {log}
      </div>

      {/* Controls */}
      <div className="row center wrap gap">
        {stepPhase === 'ready' && (
          <button className="btn primary big" onClick={handleStartRun} style={{ maxWidth: 220 }}>
            ⚡ Start Run-up
          </button>
        )}

        {stepPhase === 'running' && (
          <button className="btn primary" onClick={handleStride1} style={{ minWidth: 160 }}>
            🦶 Take Stride 1 (Stick 1-2)
          </button>
        )}

        {stepPhase === 'stride1' && (
          <button className="btn primary" onClick={handleStride2} style={{ minWidth: 160, background: '#d97706', borderColor: '#b45309' }}>
            🦶 Take Stride 2 (Stick 2-3)
          </button>
        )}

        {stepPhase === 'stride2' && (
          <button className="btn primary" onClick={handleLeap} style={{ minWidth: 180, background: '#10b981', borderColor: '#059669' }}>
            🚀 LAUNCH FINAL LEAP!
          </button>
        )}

        {stepPhase === 'landed' && (
          <button className="btn primary" onClick={handleStartRun}>
            Next Round ({distance}m Gap) ›
          </button>
        )}

        {isGameOver && (
          <button className="btn primary" onClick={handleRestart}>
            🔄 Try Again
          </button>
        )}

        {onShare && (
          <button className="btn ghost" onClick={() => onShare(distance, level)}>
            🚀 Share Leap Record to Kraal
          </button>
        )}
      </div>

      <p className="small muted" style={{ margin: '12px 0 0', lineHeight: 1.4 }}>
        💡 <b>Rules of Drie Stokkies:</b> Run up, place 1 foot between Stick 1 & 2, 1 foot between Stick 2 & 3, and take a mighty leap past Stick 3. If you touch any stick or double-step, it is an automatic foul!
      </p>
    </div>
  );
}
