import { useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import { renderWrapped, wrappedStats } from '../lib/wrapped';
import { last7 } from '../lib/engage';
import { shareFile } from '../lib/share';

export default function Wrapped() {
  const { profile, progress, items, toast } = useApp();
  const [period, setPeriod] = useState<'week' | 'all'>('week');
  const [busy, setBusy] = useState(false);
  if (!profile) return null;
  const s = wrappedStats(progress, items, period);
  const week = last7(progress);
  const max = Math.max(1, ...week.map((d) => d.xp));

  const share = async () => {
    setBusy(true);
    try {
      const blob = await renderWrapped(s, profile.name);
      const res = await shareFile(blob, `heritage-${period}-${s.to}.png`, 'My Heritage recap');
      if (res === 'downloaded') toast('Image saved — post it to your status!', '🖼️');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not create the image', '⚠️');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('')}>‹ Back</button>
      <div className="chip-row">
        <button className={`chip ${period === 'week' ? 'on' : ''}`} onClick={() => setPeriod('week')}>This week</button>
        <button className={`chip ${period === 'all' ? 'on' : ''}`} onClick={() => setPeriod('all')}>All time</button>
      </div>
      <section className="card wrapped">
        <p className="eyebrow">{period === 'week' ? 'My heritage week' : 'My heritage journey'} · {s.from} → {s.to}</p>
        <h1>{profile.name}</h1>
        <p className="small">{s.level}{s.topLanguage ? ` · top language: ${s.topLanguage}` : ''}</p>
        <div className="wrapped-grid">
          <div><b>{s.xp}</b><span>XP earned</span></div>
          <div><b>{s.activeDays}</b><span>days active</span></div>
          <div><b>{s.preserved}</b><span>items preserved</span></div>
          <div><b>{s.minutes}</b><span>minutes of voices</span></div>
          <div><b>🔥 {s.streak}</b><span>day streak</span></div>
          <div><b>{s.igamaWins}</b><span>Igama solved</span></div>
        </div>
        {s.badges.length > 0 && <p className="small">Badges: {s.badges.join(' · ')}</p>}
        {period === 'week' && (
          <div className="week">
            {week.map((d) => (
              <div key={d.day} className="week-col">
                <div className="week-bar" title={`${d.xp} XP`}><span style={{ height: `${(d.xp / max) * 100}%` }} /></div>
                <span className="small muted">{new Date(d.day + 'T12:00').toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
              </div>
            ))}
          </div>
        )}
      </section>
      <button className="btn primary big" onClick={share} disabled={busy}>{busy ? 'Creating image…' : '📤 Share as image'}</button>
      {s.preserved === 0 && <p className="small muted center">Tip: preserve one story or recipe this week and it will show up here. <button className="link" onClick={() => go('contribute')}>Preserve something</button></p>}
    </div>
  );
}
