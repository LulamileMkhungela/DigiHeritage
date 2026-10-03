import { useState } from 'react';
import { back, go } from '../router';
import { dayKey } from '../lib/ids';
import { dailyPrompt, heritageDays, monthTheme, upcoming } from '../lib/calendar';

export default function Calendar() {
  const today = dayKey();
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [showYear, setShowYear] = useState(false);
  const prompt = dailyPrompt(today);
  const theme = monthTheme(today);
  const next = upcoming(today, 6);
  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('')}>‹ Back</button>
      <section className="card">
        <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}{theme ? ` · ${theme.emoji} ${theme.name}` : ''}</p>
        <h1>{prompt.day ? `${prompt.day.emoji} ${prompt.day.name}` : '🗓️ Today’s heritage prompt'}</h1>
        {prompt.day && <p className="small muted">{prompt.day.about}</p>}
        <p>{prompt.text}</p>
        <button className="btn primary" onClick={() => go(prompt.action.route)}>{prompt.action.label}</button>
      </section>

      <section className="card">
        <h3>Coming up</h3>
        <ul className="cal-list">
          {next.map((h) => (
            <li key={h.date + h.name}>
              <span className="cal-date"><b>{new Date(h.date + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</b><span className="small muted">{h.inDays === 0 ? 'today' : h.inDays === 1 ? 'tomorrow' : `in ${h.inDays} days`}</span></span>
              <span className="grow">
                <b>{h.emoji} {h.name}</b>{h.publicHoliday && <span className="tag">Public holiday</span>}
                <span className="small muted block">{h.about}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <div className="row between">
          <h3>Full calendar</h3>
          <button className="btn ghost" onClick={() => setShowYear((s) => !s)}>{showYear ? 'Hide' : 'Show'}</button>
        </div>
        {showYear && (
          <>
            <div className="row gap">
              <button className="btn ghost" onClick={() => setYear(year - 1)} aria-label="Previous year">‹</button>
              <b>{year}</b>
              <button className="btn ghost" onClick={() => setYear(year + 1)} aria-label="Next year">›</button>
            </div>
            <ul className="cal-list">
              {heritageDays(year).map((h) => (
                <li key={h.date + h.name} className={h.date < today ? 'past' : ''}>
                  <span className="cal-date"><b>{new Date(h.date + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</b></span>
                  <span className="grow">{h.emoji} {h.name} {h.publicHoliday && <span className="tag">Public holiday</span>}
                    <span className="small muted block">Prompt: {h.prompt}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="small muted">Public holidays per the Public Holidays Act (36 of 1994); when one falls on a Sunday, the Monday is also a holiday. Good Friday and Family Day follow Easter.</p>
          </>
        )}
      </section>
    </div>
  );
}
