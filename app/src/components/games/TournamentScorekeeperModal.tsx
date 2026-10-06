import { useState } from 'react';
import { playClick, playFanfare } from '../../lib/audio';
import { useApp } from '../../state/store';

export default function TournamentScorekeeperModal({
  gameName,
  isOpen,
  onClose,
}: {
  gameName: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { profile, savePost, toast } = useApp();

  const [teamA, setTeamA] = useState('Kraal Warriors');
  const [teamB, setTeamB] = useState('Valley Lions');
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [foulsA, setFoulsA] = useState(0);
  const [foulsB, setFoulsB] = useState(0);
  const [round, setRound] = useState(1);

  if (!isOpen) return null;

  const handlePostMatchCard = async () => {
    if (!profile) return;
    playFanfare();

    const winner = scoreA > scoreB ? teamA : scoreB > scoreA ? teamB : 'Draw';
    const postText = `🏆 [OFFICIAL TOURNAMENT MATCH CARD] - ${gameName}\n\n⚔️ ${teamA} (${scoreA} pts, ${foulsA} fouls) VS ${teamB} (${scoreB} pts, ${foulsB} fouls)\n🏁 Result: ${winner === 'Draw' ? 'Honorable Draw' : `Victory to ${winner}!`} after ${round} rounds.\n\nHonoring our indigenous sporting heritage and community camaraderie! 🇿🇦✨`;

    await savePost({
      id: `post-match-${Date.now()}`,
      author: {
        name: profile.name,
        handle: profile.handle || `@${profile.name.toLowerCase().replace(/\s+/g, '_')}`,
        clan: profile.clan,
        avatarEmoji: '🏆',
      },
      text: postText,
      createdAt: new Date().toISOString(),
      category: 'games',
      attachedItemTitle: `${gameName} Match Card: ${teamA} vs ${teamB}`,
      attachedItemKind: 'game',
      attachedItemExcerpt: `Final: ${teamA} ${scoreA} - ${scoreB} ${teamB} (${round} rounds played)`,
      reactions: { respect: 3, beads: 2, love: 1, fire: 4 },
      userReactions: ['fire', 'respect'],
      comments: [],
      shares: 0,
    });

    toast('Tournament Match Card published to Kraal feed!', '🏆');
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="modal-box fb-card"
        style={{
          width: '100%',
          maxWidth: 520,
          background: '#ffffff',
          borderRadius: 12,
          padding: 24,
          boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row between items-center" style={{ marginBottom: 16, borderBottom: '1px solid var(--fb-border)', paddingBottom: 10 }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>📋</span> Live Tournament Scorekeeper: {gameName}
          </h2>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>

        {/* Round tracker */}
        <div className="row between items-center" style={{ marginBottom: 16 }}>
          <span className="small muted">Match Progress:</span>
          <div className="row gap-xs items-center">
            <button className="btn small" onClick={() => setRound((r) => Math.max(1, r - 1))}>-</button>
            <b style={{ minWidth: 70, textAlign: 'center' }}>Round {round}</b>
            <button className="btn small" onClick={() => setRound((r) => r + 1)}>+</button>
          </div>
        </div>

        {/* 2-Team Scoreboard Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
          {/* Team A */}
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, padding: 14, textAlign: 'center' }}>
            <input
              className="input"
              value={teamA}
              onChange={(e) => setTeamA(e.target.value)}
              style={{ fontWeight: 700, textAlign: 'center', marginBottom: 8 }}
            />
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--fb-primary)' }}>
              {scoreA}
            </div>
            <div className="row center gap-xs" style={{ margin: '8px 0' }}>
              <button className="btn small" onClick={() => { playClick(); setScoreA((s) => Math.max(0, s - 1)); }}>-1</button>
              <button className="btn small primary" onClick={() => { playClick(); setScoreA((s) => s + 1); }}>+1</button>
              <button className="btn small" onClick={() => { playClick(); setScoreA((s) => s + 2); }}>+2</button>
            </div>
            <div className="row between items-center small muted" style={{ marginTop: 8 }}>
              <span>Fouls: {foulsA}</span>
              <button className="btn small" onClick={() => setFoulsA((f) => f + 1)}>+ Foul</button>
            </div>
          </div>

          {/* Team B */}
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, padding: 14, textAlign: 'center' }}>
            <input
              className="input"
              value={teamB}
              onChange={(e) => setTeamB(e.target.value)}
              style={{ fontWeight: 700, textAlign: 'center', marginBottom: 8 }}
            />
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--fb-primary)' }}>
              {scoreB}
            </div>
            <div className="row center gap-xs" style={{ margin: '8px 0' }}>
              <button className="btn small" onClick={() => { playClick(); setScoreB((s) => Math.max(0, s - 1)); }}>-1</button>
              <button className="btn small primary" onClick={() => { playClick(); setScoreB((s) => s + 1); }}>+1</button>
              <button className="btn small" onClick={() => { playClick(); setScoreB((s) => s + 2); }}>+2</button>
            </div>
            <div className="row between items-center small muted" style={{ marginTop: 8 }}>
              <span>Fouls: {foulsB}</span>
              <button className="btn small" onClick={() => setFoulsB((f) => f + 1)}>+ Foul</button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="row between items-center" style={{ borderTop: '1px solid var(--fb-border)', paddingTop: 14 }}>
          <button
            className="btn ghost"
            onClick={() => {
              setScoreA(0);
              setScoreB(0);
              setFoulsA(0);
              setFoulsB(0);
              setRound(1);
            }}
          >
            🔄 Reset
          </button>
          <div className="row gap-xs">
            <button className="btn" onClick={onClose}>Close</button>
            <button className="btn primary" onClick={handlePostMatchCard}>
              🚀 Export & Post to Kraal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
