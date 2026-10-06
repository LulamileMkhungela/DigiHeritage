import { useState } from 'react';
import { playClick, playFanfare } from '../../lib/audio';
import { useApp } from '../../state/store';

type AttackType = 'high' | 'mid' | 'feint';
type GuardType = 'high' | 'mid' | 'evade';

export default function IntongaSimulator({ onShare }: { onShare?: (points: number, honor: number) => void }) {
  const { award, toast } = useApp();

  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [playerHonor, setPlayerHonor] = useState(100);
  const [round, setRound] = useState(1);
  const [log, setLog] = useState<string>('Bout began! Choose your strike and defensive guard.');
  const [boutOver, setBoutOver] = useState(false);

  const handleExchange = (attack: AttackType, guard: GuardType) => {
    if (boutOver) return;
    playClick();

    // Opponent random choice
    const attacks: AttackType[] = ['high', 'mid', 'feint'];
    const guards: GuardType[] = ['high', 'mid', 'evade'];
    const oppAttack = attacks[Math.floor(Math.random() * attacks.length)];
    const oppGuard = guards[Math.floor(Math.random() * guards.length)];

    let pHit = false;
    let oppHit = false;
    let roundLog = '';

    // Check player attack vs opp guard
    if (attack === 'high') {
      if (oppGuard === 'high') {
        roundLog += 'Opponent deflected your high strike with their ingqathu (guard stick). ';
      } else {
        pHit = true;
        roundLog += '✓ Your high strike connected cleanly! (+2 pts) ';
      }
    } else if (attack === 'mid') {
      if (oppGuard === 'mid') {
        roundLog += 'Opponent blocked your body strike. ';
      } else {
        pHit = true;
        roundLog += '✓ Your body sweep connected with precision! (+2 pts) ';
      }
    } else if (attack === 'feint') {
      if (oppGuard === 'evade') {
        roundLog += 'Opponent anticipated your feint and stepped back. ';
      } else {
        pHit = true;
        roundLog += '✓ Your deceptive feint bypassed the guard! (+3 pts) ';
      }
    }

    // Check opp attack vs player guard
    if (oppAttack === 'high') {
      if (guard === 'high') {
        roundLog += 'You successfully parried the opponent’s high strike!';
      } else {
        oppHit = true;
        roundLog += 'Opponent landed a high strike on your shoulder. (+2 opp)';
      }
    } else if (oppAttack === 'mid') {
      if (guard === 'mid') {
        roundLog += 'Your cross guard absorbed the body strike!';
      } else {
        oppHit = true;
        roundLog += 'Opponent’s body sweep grazed past your guard. (+2 opp)';
      }
    } else if (oppAttack === 'feint') {
      if (guard === 'evade') {
        roundLog += 'You gracefully stepped back, evading the feint!';
      } else {
        oppHit = true;
        roundLog += 'Opponent’s feint caught you off balance. (+3 opp)';
      }
    }

    const nextPScore = playerScore + (pHit ? (attack === 'feint' ? 3 : 2) : 0);
    const nextOppScore = opponentScore + (oppHit ? (oppAttack === 'feint' ? 3 : 2) : 0);
    setPlayerScore(nextPScore);
    setOpponentScore(nextOppScore);
    setLog(roundLog);

    if (round >= 5) {
      setBoutOver(true);
      if (nextPScore > nextOppScore) {
        playFanfare();
        setLog(`🏆 Victory by customary points! (${nextPScore} - ${nextOppScore}). You preserved clan honor!`);
        award(40, 'Won Iintonga bout', (p) => ({ ...p, beads: p.beads + 4 }));
        toast('Iintonga Champion! Inkunzi! +40 XP +4 Beads', '⚔️');
      } else if (nextPScore < nextOppScore) {
        setLog(`Bout concluded. Opponent scored higher (${nextOppScore} - ${nextPScore}). Respectful salute.`);
        award(15, 'Completed Iintonga duel', (p) => p);
      } else {
        setLog(`An honorable draw (${nextPScore} - ${nextPScore})! Both warriors exhibited exceptional discipline.`);
        award(25, 'Draw in Iintonga', (p) => ({ ...p, beads: p.beads + 2 }));
      }
    } else {
      setRound((r) => r + 1);
    }
  };

  const handleReset = () => {
    setPlayerScore(0);
    setOpponentScore(0);
    setPlayerHonor(100);
    setRound(1);
    setLog('New bout commenced! Select your strike and guard.');
    setBoutOver(false);
  };

  return (
    <div className="fb-card intonga-simulator" style={{ padding: 20, textAlign: 'center' }}>
      <div className="row between items-center wrap-sm" style={{ marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--fb-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>⚔️</span> Iintonga / Melamu Martial Arts Arena
          </h2>
          <span className="small muted">Traditional Dual-Stick Combat & Code of Respect</span>
        </div>
        <div className="row gap-xs items-center">
          <span className="tag" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
            Round {round} / 5
          </span>
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            You: {playerScore} pts
          </span>
          <span className="tag" style={{ background: '#fee2e2', color: '#991b1b', fontWeight: 700 }}>
            Opponent: {opponentScore} pts
          </span>
        </div>
      </div>

      {/* Sparring Ring Graphic */}
      <div
        style={{
          height: 180,
          background: 'radial-gradient(circle, #78350f 10%, #291205 90%)',
          borderRadius: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          color: '#ffffff',
          position: 'relative',
          marginBottom: 16,
          boxShadow: 'inset 0 4px 14px rgba(0, 0, 0, 0.6)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3.2rem' }}>🤺</div>
          <b style={{ color: '#fed7aa', display: 'block' }}>You (Umkhwetha)</b>
          <span className="small" style={{ opacity: 0.85 }}>Umphini & Ingqathu</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ fontSize: '1.8rem' }}>⚔️</span>
          <span className="small" style={{ color: '#cbd5e1', fontWeight: 700 }}>VS</span>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3.2rem', transform: 'scaleX(-1)' }}>🤺</div>
          <b style={{ color: '#fed7aa', display: 'block' }}>Opponent</b>
          <span className="small" style={{ opacity: 0.85 }}>Clan Sparring Partner</span>
        </div>
      </div>

      {/* Bout Commentary */}
      <div
        style={{
          background: boutOver ? '#ecfdf5' : '#f8fafc',
          color: boutOver ? '#065f46' : 'var(--fb-text)',
          padding: '10px 16px',
          borderRadius: 8,
          fontWeight: 700,
          marginBottom: 16,
          fontSize: '0.92rem',
        }}
      >
        {log}
      </div>

      {/* Interactive Tactics Controls */}
      {!boutOver ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>
            Choose Strike Stance + Defensive Guard for Round {round}:
          </span>
          <div className="row center wrap gap">
            <button
              className="btn"
              onClick={() => handleExchange('high', 'high')}
              style={{ background: '#fef3c7', borderColor: '#d97706', color: '#92400e' }}
            >
              🗡️ High Strike + High Guard
            </button>
            <button
              className="btn"
              onClick={() => handleExchange('mid', 'mid')}
              style={{ background: '#ecfdf5', borderColor: '#059669', color: '#065f46' }}
            >
              🛡️ Body Sweep + Cross Guard
            </button>
            <button
              className="btn"
              onClick={() => handleExchange('feint', 'evade')}
              style={{ background: '#eff6ff', borderColor: '#2563eb', color: '#1e40af' }}
            >
              ⚡ Feint Strike + Step-back Evade
            </button>
          </div>
        </div>
      ) : (
        <div className="row center wrap gap">
          <button className="btn primary" onClick={handleReset}>
            🔄 Spar Another Bout
          </button>
          {onShare && (
            <button className="btn ghost" onClick={() => onShare(playerScore, playerHonor)}>
              🚀 Share Bout Result to Kraal
            </button>
          )}
        </div>
      )}

      <p className="small muted" style={{ margin: '12px 0 0', lineHeight: 1.4 }}>
        💡 <b>Customary Rules of Iintonga:</b> Strict discipline (*inhlonipho*). Striking a fallen opponent is forbidden. If a stick drops to the ground, combat halts immediately.
      </p>
    </div>
  );
}
