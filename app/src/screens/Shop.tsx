import { useState } from 'react';
import { useApp } from '../state/store';
import { back } from '../router';
import { AVATAR_COLS, AVATAR_ROWS, BEAD_COLORS, EMPTY, defaultAvatar } from '../content/beadwork';
import { SHOP, STREAK_MILESTONES, buyFreeze, canBuyFreeze, reminderIcs, repairInfo, repairStreak } from '../lib/engage';
import { displayStreak } from '../lib/progress';
import { shareFile } from '../lib/share';
import BeadAvatar from '../components/BeadAvatar';

export default function Shop() {
  const { progress, update, toast } = useApp();
  const [grid, setGrid] = useState<number[]>(progress.avatar?.length === AVATAR_COLS * AVATAR_ROWS ? progress.avatar : defaultAvatar());
  const [brush, setBrush] = useState<number>(2);
  const [time, setTime] = useState('18:00');
  const unlocked = progress.unlockedColors ?? [0, 1, 2];
  const repair = repairInfo(progress);
  const streak = displayStreak(progress);
  const dirty = JSON.stringify(grid) !== JSON.stringify(progress.avatar?.length ? progress.avatar : defaultAvatar());

  const paint = (i: number) => setGrid((g) => g.map((v, j) => (j === i ? (v === brush ? EMPTY : brush) : v)));

  const unlock = (id: number) => {
    if (progress.beads < SHOP.color) return toast(`You need ${SHOP.color} beads`, '📿');
    update((p) => ({ ...p, beads: p.beads - SHOP.color, unlockedColors: [...(p.unlockedColors ?? [0, 1, 2]), id] }));
    setBrush(id);
    toast(`${BEAD_COLORS[id].name} beads unlocked`, '🎨');
  };

  const reminder = async () => {
    const ics = reminderIcs(time, window.location.origin + window.location.pathname);
    const res = await shareFile(new Blob([ics], { type: 'text/calendar' }), 'digiheritage-daily-reminder.ics', 'Daily reminder');
    if (res !== 'cancelled') toast('Open the file to add a daily reminder to your calendar', '⏰');
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('profile')}>‹ Back</button>
      <section className="card">
        <div className="row between">
          <div>
            <h1>📿 Beads & streak</h1>
            <p className="small muted">Beads are earned by learning and by preserving heritage — never bought with money.</p>
          </div>
          <div className="mastery"><b>{progress.beads}</b><span className="small muted">beads</span></div>
        </div>
      </section>

      <section className="card">
        <h3>🔥 Protect your streak</h3>
        <p>Current streak: <b>{streak} days</b> · best {progress.bestStreak}</p>
        <p className="small">🧊 Streak freezes equipped: <b>{progress.freezes}/{SHOP.maxFreezes}</b>. A freeze is used automatically to cover a day you miss.</p>
        <div className="row gap wrap">
          <button className="btn primary" disabled={!canBuyFreeze(progress)} onClick={() => { update(buyFreeze); toast('Streak freeze equipped', '🧊'); }}>
            🧊 Buy a freeze · {SHOP.freeze} beads
          </button>
        </div>
        {progress.freezes >= SHOP.maxFreezes && <p className="small muted">You have the maximum number of freezes equipped.</p>}
        {repair.possible && (
          <div className="note">
            <p>Your {progress.streak}-day streak broke {repair.missed} day(s) ago. Repair it?</p>
            <button className="btn" disabled={progress.beads < repair.cost} onClick={() => { update((p) => repairStreak(p)); toast('Streak repaired! Do something today to keep it.', '🔥'); }}>
              🔧 Repair streak · {repair.cost} beads
            </button>
          </div>
        )}
        {progress.freezeLog?.length > 0 && <p className="small muted">Days saved by freezes or repairs: {progress.freezeLog.slice(-5).join(', ')}</p>}
        <h4>Streak milestones</h4>
        <div className="milestones">
          {STREAK_MILESTONES.map((m) => (
            <div key={m.days} className={`milestone ${progress.streakMilestones?.includes(m.days) ? 'got' : ''}`}>
              <b>{m.days}</b>
              <span className="small">{m.title}</span>
              <span className="small muted">+{m.beads} 📿 & 🧊</span>
            </div>
          ))}
        </div>
        <p className="small muted">Friends can also gift you a freeze through a heritage pack (Share tab).</p>
      </section>

      <section className="card">
        <h3>⏰ Daily reminder</h3>
        <p className="small muted">Adds a repeating event to your phone’s calendar — no notifications server, no account, no data needed.</p>
        <div className="row gap">
          <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Reminder time" />
          <button className="btn" onClick={reminder}>Add to calendar</button>
        </div>
      </section>

      <section className="card">
        <h3>🎨 Beadwork avatar</h3>
        <p className="small muted">Design your avatar like a beaded panel — tap beads to place them; the pattern mirrors itself. Tap a placed bead again to remove it.</p>
        <div className="avatar-editor">
          <div className="bead-grid" style={{ gridTemplateColumns: `repeat(${AVATAR_COLS}, 1fr)` }}>
            {grid.map((c, i) => (
              <button key={i} className="bead-cell" onClick={() => paint(i)} style={{ background: c === EMPTY ? 'transparent' : BEAD_COLORS[c].hex }} aria-label={`Bead ${i + 1}: ${c === EMPTY ? 'empty' : BEAD_COLORS[c].name}`} />
            ))}
          </div>
          <div className="center">
            <BeadAvatar grid={grid} size={140} />
            <p className="small muted">Preview</p>
          </div>
        </div>
        <div className="row gap wrap">
          <button className="btn primary" disabled={!dirty} onClick={() => { update((p) => ({ ...p, avatar: grid })); toast('Avatar saved', '🎨'); }}>Save avatar</button>
          <button className="btn ghost" onClick={() => setGrid(defaultAvatar())}>Reset</button>
          <button className="btn ghost" onClick={() => setGrid(grid.map(() => EMPTY))}>Clear</button>
        </div>
        <h4>Bead colours</h4>
        <div className="palette">
          {BEAD_COLORS.map((c) => {
            const has = unlocked.includes(c.id);
            return (
              <div key={c.id} className={`swatch ${brush === c.id ? 'on' : ''}`}>
                <button className="swatch-dot" style={{ background: c.hex }} onClick={() => (has ? setBrush(c.id) : unlock(c.id))} aria-label={has ? `Use ${c.name}` : `Unlock ${c.name} for ${SHOP.color} beads`}>
                  {!has && '🔒'}
                </button>
                <div className="grow">
                  <b>{c.name}</b> <span className="small muted">({c.zulu})</span>
                  <span className="small block">＋ {c.positive}</span>
                  {c.negative && <span className="small block muted">－ {c.negative}</span>}
                  {!has && <button className="link small" onClick={() => unlock(c.id)}>Unlock · {SHOP.color} beads</button>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="small muted">In Zulu beadwork (e.g. the “ucu” love letters), most colours carry a positive and a negative meaning depending on combination, region and era — white is the exception. Ask an elder what the colours mean where you live.</p>
      </section>
    </div>
  );
}
