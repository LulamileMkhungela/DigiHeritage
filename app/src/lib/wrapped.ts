import type { ArchiveItem, LangCode, Progress } from '../types';
import { addDays, dayKey } from './ids';
import { LANG_BY_CODE } from '../content/languages';
import { BADGES, levelFor } from './progress';

export interface WrappedStats {
  period: 'week' | 'all';
  from: string;
  to: string;
  xp: number;
  activeDays: number;
  preserved: number;
  minutes: number;
  igamaWins: number;
  streak: number;
  bestDrum: number;
  topLanguage?: string;
  badges: string[];
  level: string;
}

export function wrappedStats(p: Progress, items: ArchiveItem[], period: 'week' | 'all', today = dayKey()): WrappedStats {
  const from = period === 'week' ? addDays(today, -6) : '0000-00-00';
  const inRange = (d: string) => d >= from && d <= today;
  const days = Object.entries(p.xpByDay).filter(([d, xp]) => inRange(d) && xp > 0);
  const mine = items.filter((i) => i.origin === 'local' && inRange(i.createdAt.slice(0, 10)));
  const langCount: Partial<Record<LangCode, number>> = {};
  Object.entries(p.completedUnits).forEach(([k, n]) => {
    const l = k.split(':')[0] as LangCode;
    langCount[l] = (langCount[l] ?? 0) + n;
  });
  mine.forEach((i) => (langCount[i.lang] = (langCount[i.lang] ?? 0) + 1));
  const top = (Object.entries(langCount) as [LangCode, number][]).sort((a, b) => b[1] - a[1])[0]?.[0];
  return {
    period,
    from: period === 'week' ? from : days.map(([d]) => d).sort()[0] ?? today,
    to: today,
    xp: days.reduce((s, [, x]) => s + x, 0),
    activeDays: days.length,
    preserved: mine.length,
    minutes: Math.round(mine.reduce((s, i) => s + (i.audio?.durationSec ?? 0), 0) / 60),
    igamaWins: Object.entries(p.puzzles ?? {}).filter(([k, v]) => v.won && inRange(k.slice(0, 10))).length,
    streak: p.streak,
    bestDrum: p.bestDrum ?? 0,
    topLanguage: top ? LANG_BY_CODE[top]?.name : undefined,
    badges: BADGES.filter((b) => p.badges[b.id] && inRange(p.badges[b.id].slice(0, 10))).map((b) => `${b.emoji} ${b.name}`),
    level: `${levelFor(p.xp).emoji} ${levelFor(p.xp).name}`,
  };
}

/** Render a shareable 1080×1350 recap card (Instagram/WhatsApp-status friendly). */
export async function renderWrapped(s: WrappedStats, name: string): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas not supported');
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#3b1d12');
  grad.addColorStop(1, '#a8431f');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // beadwork band
  const colors = ['#f5f1e8', '#1d1b1a', '#c0392b', '#2e6fbf', '#f1c232', '#2f8f4e'];
  for (const y of [40, H - 100]) {
    for (let i = 0; i < 18; i++) {
      g.fillStyle = colors[i % colors.length];
      g.beginPath();
      g.moveTo(i * 60, y + 60);
      g.lineTo(i * 60 + 30, y);
      g.lineTo(i * 60 + 60, y + 60);
      g.fill();
    }
  }
  g.fillStyle = '#fff8ee';
  g.textAlign = 'left';
  g.font = '600 40px system-ui, sans-serif';
  g.fillText(s.period === 'week' ? 'MY HERITAGE WEEK' : 'MY HERITAGE JOURNEY', 80, 190);
  g.font = '800 84px system-ui, sans-serif';
  g.fillText(name.slice(0, 18), 80, 290);
  g.font = '400 34px system-ui, sans-serif';
  g.fillStyle = '#ffd9b8';
  g.fillText(`${s.from} → ${s.to} · ${s.level}`, 80, 345);

  const tiles: [string, string][] = [
    [`${s.xp}`, 'XP earned'],
    [`${s.activeDays}`, s.period === 'week' ? 'days active (of 7)' : 'days active'],
    [`${s.preserved}`, 'heritage items preserved'],
    [`${s.minutes}`, 'minutes of voices archived'],
    [`🔥 ${s.streak}`, 'day streak'],
    [`${s.igamaWins}`, 'Igama puzzles solved'],
  ];
  tiles.forEach(([big, label], i) => {
    const x = 80 + (i % 2) * 470;
    const y = 420 + Math.floor(i / 2) * 230;
    g.fillStyle = 'rgba(255,255,255,0.1)';
    g.beginPath();
    if (typeof g.roundRect === 'function') g.roundRect(x, y, 440, 200, 28);
    else g.rect(x, y, 440, 200);
    g.fill();
    g.fillStyle = '#fff8ee';
    g.font = '800 88px system-ui, sans-serif';
    g.fillText(big, x + 32, y + 110);
    g.font = '400 32px system-ui, sans-serif';
    g.fillStyle = '#ffd9b8';
    g.fillText(label, x + 32, y + 165);
  });
  g.fillStyle = '#fff8ee';
  g.font = '600 38px system-ui, sans-serif';
  if (s.topLanguage) g.fillText(`Top language: ${s.topLanguage}`, 80, 1140);
  g.font = '400 30px system-ui, sans-serif';
  g.fillText('DigiHeritage · keep our languages alive 🇿🇦', 80, 1200);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Render failed'))), 'image/png'));
}
