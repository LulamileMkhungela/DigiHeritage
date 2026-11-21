import { useState } from 'react';
import { useApp } from '../state/store';
import { LANGUAGES, LANG_BY_CODE } from '../content/languages';
import { BADGES, LEVELS, displayStreak, levelFor } from '../lib/progress';
import { createPack } from '../lib/pack';
import { shareOrDownload } from '../lib/share';
import type { LangCode } from '../types';
import { go } from '../router';
import BeadAvatar from '../components/BeadAvatar';

export default function Profile() {
  const { profile, progress, items, saveProfile, resetAll, toast, roots, requests } = useApp();
  const [name, setName] = useState(profile?.name ?? '');
  if (!profile) return null;
  const lvl = levelFor(progress.xp);
  const mine = items.filter((i) => i.origin === 'local');
  const minutes = Math.round(mine.reduce((s, i) => s + (i.audio?.durationSec ?? 0), 0) / 60);
  const langsTouched = new Set(Object.keys(progress.completedUnits).map((k) => k.split(':')[0]));

  // Last 7 days of XP
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), xp: progress.xpByDay[key] ?? 0 };
  });
  const maxXp = Math.max(profile.dailyGoal, ...days.map((d) => d.xp));

  const backup = async () => {
    const { pack, excluded } = await createPack(items.filter((i) => i.origin !== 'seed'), profile, { allowFamily: true, note: 'Personal backup', roots, requests });
    await shareOrDownload(pack);
    if (excluded.length) toast(`${excluded.length} restricted item(s) are never exported.`, '🔒');
  };

  return (
    <div className="stack profile-screen">
      <section className="card profile-head">
        <button className="avatar bead" onClick={() => go('shop')} title="Edit your beadwork avatar"><BeadAvatar grid={progress.avatar} size={64} /></button>
        <div className="grow">
          <input className="input name-input" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && saveProfile({ ...profile, name: name.trim() })} aria-label="Your name" />
          <p className="muted small">{lvl.name} · {progress.xp} XP · 🔥 {displayStreak(progress)} (best {progress.bestStreak})</p>
          <div className="bar"><span style={{ width: `${lvl.progress * 100}%` }} /></div>
          {lvl.next && <p className="small muted">{lvl.next.min - progress.xp} XP to {lvl.next.emoji} {lvl.next.name}</p>}
        </div>
      </section>

      <div className="quick-grid">
        <button className="quick" onClick={() => go('shop')}><span>📿</span>{progress.beads} beads · shop</button>
        <button className="quick" onClick={() => go('wrapped')}><span>🎞️</span>Weekly recap</button>
        <button className="quick" onClick={() => go('calendar')}><span>🗓️</span>Heritage calendar</button>
        <button className="quick" onClick={() => go('roots')}><span>🌳</span>Family Roots</button>
      </div>

      <section className="card">
        <h3>This week</h3>
        <div className="week">
          {days.map((d, i) => (
            <div key={i} className="week-col">
              <div className="week-bar"><span style={{ height: `${(d.xp / maxXp) * 100}%` }} className={d.xp >= profile.dailyGoal ? 'met' : ''} /></div>
              <span className="small muted">{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3>Badges ({Object.keys(progress.badges).length}/{BADGES.length})</h3>
        <div className="badges">
          {BADGES.map((b) => (
            <div key={b.id} className={`badge ${progress.badges[b.id] ? 'earned' : ''}`} title={b.description}>
              <span className="badge-emoji">{b.emoji}</span>
              <b>{b.name}</b>
              <span className="small muted">{b.description}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card impact">
        <h3>Your heritage impact</h3>
        <div className="stats">
          <div><b>{mine.length}</b><span>items preserved</span></div>
          <div><b>{minutes}</b><span>minutes recorded</span></div>
          <div><b>{progress.counters.sharedPacks}</b><span>packs shared</span></div>
          <div><b>{progress.counters.importedItems}</b><span>items received</span></div>
          <div><b>{langsTouched.size}</b><span>languages studied</span></div>
          <div><b>{progress.completedStories.length}</b><span>stories read</span></div>
        </div>
      </section>

      <section className="card form">
        <h3>Settings</h3>
        <div className="grid2">
          <label>Home language
            <select className="input" value={profile.homeLang} onChange={(e) => saveProfile({ ...profile, homeLang: e.target.value as LangCode })}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </label>
          <label>Daily goal
            <select className="input" value={profile.dailyGoal} onChange={(e) => saveProfile({ ...profile, dailyGoal: Number(e.target.value) })}>
              <option value={30}>30 XP · casual</option>
              <option value={50}>50 XP · regular</option>
              <option value={100}>100 XP · serious</option>
            </select>
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={profile.custodian} onChange={(e) => saveProfile({ ...profile, custodian: e.target.checked })} />
          <span>
            <b>Custodian mode</b> — I am an elder, teacher or language practitioner who reviews community contributions.
            <span className="small muted block">In the full product this role is granted by the community’s custodian council, not self-selected.</span>
          </span>
        </label>
        <p className="small muted">Learning: {LANG_BY_CODE[profile.learningLang].name} · Device ID <span className="mono">{profile.deviceId.slice(0, 12)}…</span></p>
      </section>

      <section className="card">
        <h3>Your data</h3>
        <p className="small muted">
          Everything is stored on this phone. Nothing is uploaded unless you choose to sync <b>Public</b> items with recorded consent.
        </p>
        <div className="row gap wrap">
          <button className="btn" onClick={backup}>💾 Back up my archive</button>
          <button className="btn danger ghost" onClick={() => confirm('Erase ALL data on this phone, including recordings? This cannot be undone.') && resetAll()}>Erase everything</button>
        </div>
      </section>

      <section className="card">
        <h3>Levels</h3>
        <div className="levels">
          {LEVELS.map((l) => (
            <span key={l.name} className={`level ${progress.xp >= l.min ? 'on' : ''}`}>{l.emoji} {l.name} <small>{l.min}</small></span>
          ))}
        </div>
      </section>
    </div>
  );
}
