import { addDays, dayKey, daysBetween, seededRandom } from './ids';

/**
 * Heritage Calendar — South African public holidays (Public Holidays Act 36 of
 * 1994) plus heritage observances, each paired with a cultural prompt that
 * turns the day into something to DO in the app (record, ask, cook, learn).
 *
 * Rule from the Act: when a public holiday falls on a Sunday, the Monday that
 * follows is also a public holiday.
 */

export interface HeritageDay {
  date: string; // yyyy-mm-dd
  name: string;
  emoji: string;
  publicHoliday: boolean;
  observed?: boolean; // Monday after a Sunday holiday
  about: string;
  prompt: string;
  action: { label: string; route: string };
}

/** Easter Sunday (Gregorian), anonymous algorithm (Meeus/Jones/Butcher). */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

type Def = Omit<HeritageDay, 'date' | 'observed'> & { md?: string; easterOffset?: number };

const DEFS: Def[] = [
  { md: '01-01', name: "New Year's Day", emoji: '🎆', publicHoliday: true, about: 'A new year begins.', prompt: 'Record an elder sharing a blessing or wish for the new year in your language.', action: { label: 'Record a blessing', route: 'contribute?kind=oral-history' } },
  { md: '02-21', name: 'International Mother Language Day', emoji: '🗣️', publicHoliday: false, about: "UNESCO's day for linguistic and cultural diversity and multilingualism.", prompt: 'Teach someone 3 words in your home language today, or record how your family says them.', action: { label: 'Record pronunciations', route: 'learn' } },
  { md: '03-21', name: 'Human Rights Day', emoji: '✊🏾', publicHoliday: true, about: 'Remembers Sharpeville, 21 March 1960. The right to use your language is in the Bill of Rights (s.30, s.31).', prompt: 'Interview someone about what freedom to speak their language means to them.', action: { label: 'Start an interview', route: 'contribute?kind=oral-history&interview=1' } },
  { easterOffset: -2, name: 'Good Friday', emoji: '✝️', publicHoliday: true, about: 'Christian holy day (date follows Easter).', prompt: 'Is there a family dish you only make over Easter? Preserve the recipe.', action: { label: 'Preserve a recipe', route: 'contribute?kind=recipe' } },
  { easterOffset: 1, name: 'Family Day', emoji: '👪', publicHoliday: true, about: 'The Monday after Easter Sunday.', prompt: 'Grow your family tree: add a grandparent and their clan name.', action: { label: 'Open Family Roots', route: 'roots' } },
  { md: '04-27', name: 'Freedom Day', emoji: '🗳️', publicHoliday: true, about: 'First democratic elections, 27 April 1994.', prompt: 'Ask an elder: where were you on 27 April 1994? Record their story.', action: { label: 'Record their story', route: 'contribute?kind=oral-history&interview=1' } },
  { md: '05-01', name: "Workers' Day", emoji: '🛠️', publicHoliday: true, about: 'Honours workers and the labour movement.', prompt: 'Record a work song or the story of a family member’s first job.', action: { label: 'Record a song', route: 'contribute?kind=song' } },
  { md: '05-25', name: 'Africa Day', emoji: '🌍', publicHoliday: false, about: 'Founding of the OAU (now African Union), 25 May 1963.', prompt: 'Learn a greeting in a language you don’t speak yet.', action: { label: 'Try a new language', route: 'learn' } },
  { md: '06-16', name: 'Youth Day', emoji: '📚', publicHoliday: true, about: 'Remembers the 1976 Soweto student uprising — sparked by a language policy (Afrikaans as medium of instruction).', prompt: 'Young people: record a question for an elder. Elders: tell the youth what 16 June means to you.', action: { label: 'Ask the community', route: 'requests' } },
  { md: '07-18', name: 'Mandela Day', emoji: '🕊️', publicHoliday: false, about: 'Nelson Mandela’s birthday — 67 minutes of service.', prompt: '"If you talk to a man in a language he understands, that goes to his head. If you talk to him in his language, that goes to his heart." Spend 67 minutes recording or teaching a language.', action: { label: 'Preserve something', route: 'contribute' } },
  { md: '08-09', name: "National Women's Day", emoji: '👩🏾', publicHoliday: true, about: 'The 1956 women’s march to the Union Buildings against pass laws.', prompt: 'Record a mother, grandmother or aunt telling a story only she knows.', action: { label: 'Record her story', route: 'contribute?kind=oral-history&interview=1' } },
  { md: '09-24', name: 'Heritage Day', emoji: '🔥', publicHoliday: true, about: 'Celebrates the diversity of South African cultures, languages and traditions.', prompt: 'Share a heritage pack with someone — a song, recipe or proverb from your family.', action: { label: 'Share a pack', route: 'share' } },
  { md: '12-16', name: 'Day of Reconciliation', emoji: '🤝🏾', publicHoliday: true, about: 'Promotes reconciliation and national unity.', prompt: 'Learn 3 phrases in a language from a community other than your own.', action: { label: 'Start learning', route: 'learn' } },
  { md: '12-25', name: 'Christmas Day', emoji: '🎄', publicHoliday: true, about: 'Families gather.', prompt: 'With the family together, play Family Game Night — elders vs. youth.', action: { label: 'Family Game Night', route: 'play/gamenight' } },
  { md: '12-26', name: 'Day of Goodwill', emoji: '🎁', publicHoliday: true, about: 'A day of goodwill and giving.', prompt: 'Gift a streak freeze to a friend.', action: { label: 'Send a gift', route: 'share' } },
];

/** All heritage days for a year (sorted), including observed Mondays. */
export function heritageDays(year: number): HeritageDay[] {
  const easter = easterSunday(year);
  const out: HeritageDay[] = [];
  for (const d of DEFS) {
    const date = d.md ? `${year}-${d.md}` : addDays(easter, d.easterOffset!);
    const { md: _md, easterOffset: _eo, ...rest } = d;
    out.push({ ...rest, date });
    const [y, m, dd] = date.split('-').map(Number);
    if (d.publicHoliday && new Date(y, m - 1, dd).getDay() === 0) {
      out.push({ ...rest, date: addDays(date, 1), observed: true, name: `${d.name} (observed)` });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

export function heritageDayOn(day = dayKey()): HeritageDay | undefined {
  return heritageDays(Number(day.slice(0, 4))).find((h) => h.date === day);
}

/** Next `n` heritage days on or after `day` (spans year end). */
export function upcoming(day = dayKey(), n = 5): (HeritageDay & { inDays: number })[] {
  const y = Number(day.slice(0, 4));
  return [...heritageDays(y), ...heritageDays(y + 1)]
    .filter((h) => h.date >= day)
    .slice(0, n)
    .map((h) => ({ ...h, inDays: daysBetween(day, h.date) }));
}

/** Themed months. */
export function monthTheme(day = dayKey()): { name: string; emoji: string } | undefined {
  const m = Number(day.slice(5, 7));
  return (
    {
      2: { name: 'Mother Language Month', emoji: '🗣️' },
      6: { name: 'Youth Month', emoji: '📚' },
      7: { name: 'Mandela Month', emoji: '🕊️' },
      8: { name: "Women's Month", emoji: '👩🏾' },
      9: { name: 'Heritage Month', emoji: '🔥' },
    } as Record<number, { name: string; emoji: string }>
  )[m];
}

// Everyday prompts for days without an observance — small, doable, social.
const DAILY_PROMPTS: { text: string; action: { label: string; route: string } }[] = [
  { text: 'Ask an elder what games they played as a child. Record the rules before they’re forgotten.', action: { label: 'Record', route: 'contribute?kind=oral-history' } },
  { text: 'What does your family call the evening meal? Ask the community how others say it.', action: { label: 'Ask', route: 'requests' } },
  { text: 'Photograph something in your home and label it in your language for the Picture Dictionary.', action: { label: 'Add a picture word', route: 'contribute?kind=picture' } },
  { text: 'Learn your clan praises (e.g. izithakazelo in isiZulu) and add them to your family tree.', action: { label: 'Family Roots', route: 'roots' } },
  { text: 'Every proverb is a lesson. Record one your family uses and explain when it is said.', action: { label: 'Record a proverb', route: 'contribute?kind=proverb' } },
  { text: 'Hum a lullaby you heard as a child. Your recording might be the only copy.', action: { label: 'Record a song', route: 'contribute?kind=song' } },
  { text: 'Cook something your grandmother made, and write down every step as she would say it.', action: { label: 'Preserve a recipe', route: 'contribute?kind=recipe' } },
  { text: 'Practise greeting an elder respectfully — try the “Visiting Gogo” conversation.', action: { label: 'Talk', route: 'play/talk' } },
  { text: 'Keep the rhythm alive: clear a few patterns in the Drum Circle.', action: { label: 'Drum', route: 'play/drum' } },
  { text: 'Tonight, gather the family for a Game Night round — winner chooses the next story.', action: { label: 'Game Night', route: 'play/gamenight' } },
];

export function dailyPrompt(day = dayKey()) {
  const h = heritageDayOn(day);
  if (h) return { text: h.prompt, action: h.action, day: h };
  const r = seededRandom(`prompt:${day}`);
  const p = DAILY_PROMPTS[Math.floor(r() * DAILY_PROMPTS.length)];
  return { text: p.text, action: p.action, day: undefined };
}
