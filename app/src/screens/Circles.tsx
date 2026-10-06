import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../state/store';
import { back } from '../router';
import { db } from '../lib/db';
import { weekStart, weekXp } from '../lib/engage';
import { createCircle, pushCircleProgress, type CircleView } from '../lib/sync';
import { shareText } from '../lib/share';

const WEEKLY_GOAL_PER_MEMBER = 300;

export default function Circles() {
  const { profile, progress, items, circles, saveCircles, toast, online } = useApp();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [views, setViews] = useState<Record<string, CircleView & { at?: string }>>({});
  const [openCode, setOpenCode] = useState<string | undefined>(circles[0]?.code);
  const week = weekStart();
  const myXp = weekXp(progress);
  const myItems = items.filter((i) => i.origin === 'local').length;

  const refresh = useCallback(
    async (c: string) => {
      if (!profile) return;
      try {
        const v = await pushCircleProgress(c, profile, week, myXp, myItems);
        const at = new Date().toISOString();
        setViews((vs) => ({ ...vs, [c]: { ...v, at } }));
        await db.set(`circle:${c}`, { ...v, at });
        setError(undefined);
      } catch (e) {
        const cached = await db.get<CircleView & { at?: string }>(`circle:${c}`);
        if (cached) setViews((vs) => ({ ...vs, [c]: cached }));
        setError(`Couldn’t reach the circle server (${e instanceof Error ? e.message : e}). Showing the last saved standings.`);
      }
    },
    [profile, week, myXp, myItems],
  );

  useEffect(() => {
    if (openCode) void refresh(openCode);
  }, [openCode, refresh]);

  if (!profile) return null;

  const create = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const c = await createCircle(name.trim(), profile);
      await saveCircles([...circles, { code: c.code, name: c.name }]);
      setName('');
      setOpenCode(c.code);
      toast(`Circle created — code ${c.code}`, '⭕');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const join = async () => {
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(c)) return setError('Circle codes have 6 letters/numbers.');
    if (circles.some((x) => x.code === c)) return setOpenCode(c);
    setBusy(true);
    setError(undefined);
    try {
      const v = await pushCircleProgress(c, profile, week, myXp, myItems);
      await saveCircles([...circles, { code: c, name: v.name }]);
      setViews((vs) => ({ ...vs, [c]: v }));
      setCode('');
      setOpenCode(c);
      toast(`Joined ${v.name}`, '⭕');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const leave = async (c: string) => {
    if (!confirm('Leave this circle on this phone?')) return;
    await saveCircles(circles.filter((x) => x.code !== c));
    if (openCode === c) setOpenCode(undefined);
  };

  const invite = async (c: string, n: string) => {
    const r = await shareText(`Join my DigiHeritage circle “${n}”! Open the app → Share → Circles and enter code ${c}`, 'DigiHeritage circle');
    if (r === 'copied') toast('Invite copied', '📋');
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('share')}>‹ Back</button>
      <section className="card">
        <h1>⭕ Circles</h1>
        <p className="small muted">Friendly weekly leaderboards for a class, family or youth group — plus a <b>shared goal</b>, because preserving heritage is a team effort. Circles need a connection to a community server or school hub; your progress is kept and sent next time you’re connected. Only your name, weekly XP and number of items preserved are shared — never your recordings.</p>
        <p className="small">This week: <b>{myXp} XP</b> · {myItems} items preserved</p>
        {!online && <p className="small warn">You’re offline — showing saved standings.</p>}
        {error && <p className="small warn">{error}</p>}
      </section>

      <section className="card form">
        <div className="grid2">
          <label>Create a circle<input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grade 7B isiZulu" maxLength={60} /></label>
          <label>…or join with a code<input className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC234" maxLength={6} /></label>
        </div>
        <div className="row gap">
          <button className="btn primary" disabled={!name.trim() || busy || !online} onClick={create}>Create</button>
          <button className="btn" disabled={code.trim().length !== 6 || busy || !online} onClick={join}>Join</button>
        </div>
      </section>

      {circles.length > 0 && (
        <div className="chip-row">
          {circles.map((c) => <button key={c.code} className={`chip ${openCode === c.code ? 'on' : ''}`} onClick={() => setOpenCode(c.code)}>{c.name}</button>)}
        </div>
      )}

      {openCode && views[openCode] && (() => {
        const v = views[openCode];
        const goal = Math.max(1, v.members.length) * WEEKLY_GOAL_PER_MEMBER;
        return (
          <section className="card">
            <div className="row between">
              <h2>{v.name}</h2>
              <span className="tag mono">{v.code}</span>
            </div>
            <p className="small muted">Week of {v.week}{v.at ? ` · updated ${new Date(v.at).toLocaleTimeString()}` : ''}</p>
            <h4>Together this week</h4>
            <div className="bar"><span style={{ width: `${Math.min(100, (v.totalXp / goal) * 100)}%` }} /></div>
            <p className="small">{v.totalXp} / {goal} XP shared goal · {v.totalItems} heritage items preserved by the circle</p>
            <ol className="leaderboard">
              {v.members.map((m, i) => (
                <li key={i} className={m.you ? 'you' : ''}>
                  <span className="rank">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
                  <span className="grow">{m.name}{m.you ? ' (you)' : ''}</span>
                  <span className="small muted">🎙️ {m.items}</span>
                  <b>{m.xp} XP</b>
                </li>
              ))}
            </ol>
            <div className="row gap wrap">
              <button className="btn" onClick={() => refresh(v.code)}>🔄 Refresh</button>
              <button className="btn" onClick={() => invite(v.code, v.name)}>📤 Invite</button>
              <button className="btn ghost danger" onClick={() => leave(v.code)}>Leave</button>
            </div>
          </section>
        );
      })()}
    </div>
  );
}
