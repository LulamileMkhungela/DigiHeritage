import { useState, useEffect, useRef } from 'react';
import { playClick, playFanfare } from '../../lib/audio';
import { useApp } from '../../state/store';

const CHANTS = [
  {
    lang: 'Sesotho',
    title: 'Ntimo Ntimo',
    lyrics: '“Ntimo ntimo, he bana ba sekolo! Tlohelang ho lla, qalang ho tlola! Mohatsela o fedile!”',
  },
  {
    lang: 'isiZulu',
    title: 'Ugqaphu Lwenkosi',
    lyrics: '“Ugqaphu gqaphu, mntwana wenkosi! Shaya ngejubane, sukuma phezulu, zungeza kabili!”',
  },
  {
    lang: 'Sepedi',
    title: 'Mogwanto wa Kgati',
    lyrics: '“Mogwanto wa Kgati, tlola godimo! O seke wa kgopša, bontšha bokgoni bja gago!”',
  },
];

export default function KgatiSimulator({ onShare }: { onShare?: (score: number, combo: number) => void }) {
  const { award, toast } = useApp();

  const [isPlaying, setIsPlaying] = useState(false);
  const [chantIndex, setChantIndex] = useState(0);
  const [beatProgress, setBeatProgress] = useState(0); // 0 to 100
  const [jumps, setJumps] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string>('Press "Start Skipping" and jump on the beat!');
  const [characterState, setCharacterState] = useState<'idle' | 'jumping' | 'trick' | 'tangled'>('idle');

  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const beatPeriod = 1100; // 1.1s per rope swing

  const handleStart = () => {
    playClick();
    setIsPlaying(true);
    setJumps(0);
    setCombo(0);
    setScore(0);
    setCharacterState('idle');
    setFeedback('Rope swinging! Jump when the indicator enters the GREEN sweet spot!');
    lastTimeRef.current = Date.now();
  };

  const handleStop = () => {
    setIsPlaying(false);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
  };

  // Rope beat animation loop
  useEffect(() => {
    if (!isPlaying) return;

    const loop = () => {
      const now = Date.now();
      const elapsed = (now - lastTimeRef.current) % beatPeriod;
      const progress = (elapsed / beatPeriod) * 100;
      setBeatProgress(progress);

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying]);

  const handleJump = (trickType: 'normal' | 'spin' | 'touch' = 'normal') => {
    if (!isPlaying) return;
    playClick();

    // Sweet spot is when progress is between 40% and 60% (rope at ground)
    const inSweetSpot = beatProgress >= 40 && beatProgress <= 60;
    const isClose = beatProgress >= 30 && beatProgress <= 70;

    if (inSweetSpot) {
      const multiplier = trickType === 'spin' ? 3 : trickType === 'touch' ? 4 : 1;
      const pts = 50 * multiplier * (1 + Math.floor(combo / 5));
      const nextCombo = combo + 1;
      const nextScore = score + pts;

      setJumps((j) => j + 1);
      setCombo(nextCombo);
      if (nextCombo > maxCombo) setMaxCombo(nextCombo);
      setScore(nextScore);
      setCharacterState(trickType === 'normal' ? 'jumping' : 'trick');

      playFanfare();
      setFeedback(`✨ PERFECT JUMP! ${trickType !== 'normal' ? `(${trickType.toUpperCase()} +${pts} pts)` : `(+${pts} pts)`}`);

      if (nextCombo === 10) {
        award(30, '10-jump Kgati streak', (p) => ({ ...p, beads: p.beads + 3 }));
        toast('10-Jump Combo! Inhlanhla! +30 XP +3 Beads', '🪢');
      }

      setTimeout(() => {
        if (isPlaying) setCharacterState('idle');
      }, 400);
    } else if (isClose) {
      setJumps((j) => j + 1);
      setScore((s) => s + 20);
      setFeedback('👍 Good timing! (+20 pts)');
      setCharacterState('jumping');
      setTimeout(() => {
        if (isPlaying) setCharacterState('idle');
      }, 400);
    } else {
      // Tangled / Missed!
      setCharacterState('tangled');
      setCombo(0);
      setFeedback('💥 Tangled in the rope! Keep to the rhythm of the chant!');
      setTimeout(() => {
        if (isPlaying) setCharacterState('idle');
      }, 700);
    }
  };

  const currentChant = CHANTS[chantIndex];

  return (
    <div className="fb-card kgati-simulator" style={{ padding: 20, textAlign: 'center' }}>
      <div className="row between items-center wrap-sm" style={{ marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--fb-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🪢</span> Kgati / Ugqaphu / Ntimo Rhythm Skipping
          </h2>
          <span className="small muted">Traditional Rhythmic Jumping, Call-and-Response Chants & Footwork</span>
        </div>
        <div className="row gap-xs items-center">
          <span className="tag" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
            Jumps: {jumps}
          </span>
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            Combo: {combo}x (Max: {maxCombo})
          </span>
          <span className="tag" style={{ background: '#eff6ff', color: '#1e40af', fontWeight: 700 }}>
            Score: {score}
          </span>
        </div>
      </div>

      {/* Traditional Chant Box */}
      <div
        style={{
          background: 'linear-gradient(135deg, #fef3c7 0%, #fffbeb 100%)',
          border: '1px solid #fde68a',
          borderRadius: 12,
          padding: '12px 16px',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ textAlign: 'left' }}>
          <span className="small" style={{ color: '#b45309', fontWeight: 800 }}>
            🎵 Traditional {currentChant.lang} Chant: {currentChant.title}
          </span>
          <p style={{ margin: '4px 0 0', fontStyle: 'italic', fontWeight: 600, color: '#78350f' }}>
            {currentChant.lyrics}
          </p>
        </div>
        <button
          className="btn small"
          onClick={() => setChantIndex((i) => (i + 1) % CHANTS.length)}
          title="Switch traditional chant"
        >
          🔄 Next Chant
        </button>
      </div>

      {/* Rhythm Beat Indicator Bar */}
      <div style={{ marginBottom: 16 }}>
        <div className="row between small muted" style={{ marginBottom: 4 }}>
          <span>Swing Arc</span>
          <span style={{ color: beatProgress >= 40 && beatProgress <= 60 ? '#16a34a' : 'inherit', fontWeight: 700 }}>
            {beatProgress >= 40 && beatProgress <= 60 ? '⚡ JUMP NOW! ⚡' : 'Swing…'}
          </span>
        </div>
        <div style={{ height: 16, background: '#e2e8f0', borderRadius: 8, position: 'relative', overflow: 'hidden' }}>
          {/* Target Sweet Spot (40% to 60%) */}
          <div
            style={{
              position: 'absolute',
              left: '40%',
              width: '20%',
              height: '100%',
              background: '#86efac',
              borderRadius: 4,
            }}
          />
          {/* Moving Indicator */}
          <div
            style={{
              position: 'absolute',
              left: `${beatProgress}%`,
              top: 0,
              bottom: 0,
              width: 8,
              background: 'var(--fb-primary)',
              borderRadius: 4,
              boxShadow: '0 0 8px var(--fb-primary)',
              transform: 'translateX(-50%)',
              transition: isPlaying ? 'none' : 'left 0.1s ease',
            }}
          />
        </div>
      </div>

      {/* Skipping Arena Visual */}
      <div
        style={{
          height: 180,
          background: 'radial-gradient(circle, #fef3c7 20%, #fed7aa 90%)',
          borderRadius: 16,
          border: '2px solid #fdba74',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-around',
          padding: '0 20px 20px',
          position: 'relative',
          overflow: 'hidden',
          marginBottom: 16,
        }}
      >
        {/* Left Swinger */}
        <div style={{ textAlign: 'center', width: 80 }}>
          <div style={{ fontSize: '2.5rem' }}>👧🏿</div>
          <b className="small" style={{ color: '#7c2d12' }}>Swinger</b>
        </div>

        {/* Center Jumper */}
        <div
          style={{
            textAlign: 'center',
            width: 100,
            transform:
              characterState === 'jumping'
                ? 'translateY(-50px)'
                : characterState === 'trick'
                ? 'translateY(-60px) rotate(20deg) scale(1.1)'
                : characterState === 'tangled'
                ? 'rotate(-20deg) scale(0.95)'
                : 'none',
            transition: 'transform 0.15s ease',
          }}
        >
          <div style={{ fontSize: '3rem' }}>
            {characterState === 'jumping' ? '🤸🏿‍♀️' : characterState === 'trick' ? '💃🏿' : characterState === 'tangled' ? '😵‍💫' : '🏃🏿‍♀️'}
          </div>
          <b className="small" style={{ color: '#7c2d12' }}>
            {characterState === 'jumping' ? 'JUMP!' : characterState === 'trick' ? 'TRICK!' : characterState === 'tangled' ? 'TANGLED!' : 'Jumper'}
          </b>
        </div>

        {/* Right Swinger */}
        <div style={{ textAlign: 'center', width: 80 }}>
          <div style={{ fontSize: '2.5rem' }}>👦🏿</div>
          <b className="small" style={{ color: '#7c2d12' }}>Swinger</b>
        </div>
      </div>

      {/* Live Feedback */}
      <div
        style={{
          background: characterState === 'tangled' ? '#fee2e2' : '#f0fdf4',
          color: characterState === 'tangled' ? '#991b1b' : '#166534',
          padding: '10px 16px',
          borderRadius: 8,
          fontWeight: 700,
          marginBottom: 16,
          fontSize: '0.94rem',
        }}
      >
        {feedback}
      </div>

      {/* Game Controls */}
      <div className="row center wrap gap">
        {!isPlaying ? (
          <button className="btn primary big" onClick={handleStart} style={{ maxWidth: 220 }}>
            ▶ Start Skipping
          </button>
        ) : (
          <>
            <button
              className="btn primary"
              onClick={() => handleJump('normal')}
              style={{ minWidth: 140, padding: '12px 20px', fontSize: '1.05rem' }}
            >
              👟 Standard Jump
            </button>
            <button
              className="btn"
              onClick={() => handleJump('spin')}
              style={{ minWidth: 120, background: '#fef3c7', borderColor: '#f59e0b', color: '#92400e' }}
            >
              🌪️ 360° Spin (3x)
            </button>
            <button
              className="btn"
              onClick={() => handleJump('touch')}
              style={{ minWidth: 130, background: '#ecfdf5', borderColor: '#10b981', color: '#065f46' }}
            >
              ✋ Touch Ground (4x)
            </button>
            <button className="btn ghost" onClick={handleStop}>
              ⏸ Pause
            </button>
          </>
        )}

        {onShare && (
          <button className="btn" onClick={() => onShare(score, maxCombo)}>
            🚀 Share Kgati Combo to Kraal
          </button>
        )}
      </div>

      <p className="small muted" style={{ margin: '10px 0 0', lineHeight: 1.4 }}>
        💡 <b>Rhythm & Etiquette:</b> Listen to the chant cadence. Timing jumps directly when the swinging rope reaches the bottom builds your combo multiplier. Add acrobatic tricks without tripping the swingers!
      </p>
    </div>
  );
}
