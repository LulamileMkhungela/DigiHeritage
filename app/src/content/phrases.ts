import type { Concept, LangCode, Phrase, Unit } from '../types';

/**
 * Starter phrasebook.
 *
 * IMPORTANT: this is seed content written for the prototype. Every phrase must
 * be reviewed by first-language speakers / language custodians (and ideally
 * PanSALB lexicography units) before a public release. Regional variants are
 * welcome as community contributions — the app treats these as a starting
 * point, not the authority.
 */
export const CONCEPTS: Concept[] = [
  { id: 'hello_one', english: 'Hello (to one person)', emoji: '👋' },
  { id: 'hello_many', english: 'Hello (to many people)', emoji: '🙌' },
  { id: 'how_are_you', english: 'How are you?', emoji: '🙂' },
  { id: 'im_well', english: 'I am well', emoji: '💪' },
  { id: 'thanks', english: 'Thank you', emoji: '🙏' },
  { id: 'yes', english: 'Yes', emoji: '✅' },
  { id: 'no', english: 'No', emoji: '❌' },
  { id: 'go_well', english: 'Go well (to someone leaving)', emoji: '🚶' },
  { id: 'stay_well', english: 'Stay well (when you leave)', emoji: '🏠' },
  { id: 'my_name', english: 'My name is …', emoji: '🪪' },
  { id: 'mother', english: 'Mother', emoji: '👩🏾' },
  { id: 'father', english: 'Father', emoji: '👨🏾' },
  { id: 'grandmother', english: 'Grandmother', emoji: '👵🏾' },
  { id: 'child', english: 'Child', emoji: '🧒🏾' },
  { id: 'water', english: 'Water', emoji: '💧' },
  { id: 'food', english: 'Food', emoji: '🍲' },
  { id: 'dog', english: 'Dog', emoji: '🐕' },
  { id: 'cat', english: 'Cat', emoji: '🐈' },
  { id: 'cow', english: 'Cow', emoji: '🐄' },
  { id: 'goat', english: 'Goat', emoji: '🐐' },
  { id: 'chicken', english: 'Chicken', emoji: '🐔' },
  { id: 'lion', english: 'Lion', emoji: '🦁' },
  { id: 'elephant', english: 'Elephant', emoji: '🐘' },
];

export const CONCEPT_BY_ID: Record<string, Concept> = Object.fromEntries(
  CONCEPTS.map((c) => [c.id, c]),
);

type Table = Partial<Record<string, string | [string, string]>>;

// [text, note] tuples carry a usage note.
const TABLE: Partial<Record<LangCode, Table>> = {
  zu: {
    hello_one: ['Sawubona', 'Literally "I see you" — acknowledging the person.'],
    hello_many: 'Sanibonani',
    how_are_you: 'Unjani?',
    im_well: 'Ngiyaphila',
    thanks: 'Ngiyabonga',
    yes: 'Yebo',
    no: 'Cha',
    go_well: 'Hamba kahle',
    stay_well: 'Sala kahle',
    my_name: 'Igama lami ngu…',
    mother: 'umama',
    father: 'ubaba',
    grandmother: 'ugogo',
    child: 'ingane',
    water: 'amanzi',
    food: 'ukudla',
    dog: 'inja',
    cat: 'ikati',
    cow: ['inkomo', 'Cattle are central to many Nguni traditions, including ilobolo.'],
    goat: 'imbuzi',
    chicken: 'inkukhu',
    lion: 'ibhubesi',
    elephant: 'indlovu',
  },
  xh: {
    hello_one: 'Molo',
    hello_many: 'Molweni',
    how_are_you: 'Unjani?',
    im_well: 'Ndiphilile',
    thanks: 'Enkosi',
    yes: 'Ewe',
    no: 'Hayi',
    go_well: 'Hamba kakuhle',
    stay_well: 'Sala kakuhle',
    my_name: 'Igama lam ngu…',
    mother: 'umama',
    father: 'utata',
    grandmother: 'umakhulu',
    child: 'umntwana',
    water: 'amanzi',
    food: 'ukutya',
    dog: 'inja',
    cat: 'ikati',
    cow: 'inkomo',
    goat: 'ibhokhwe',
    chicken: 'inkukhu',
    lion: 'ingonyama',
    elephant: 'indlovu',
  },
  af: {
    hello_one: 'Hallo',
    hello_many: 'Hallo almal',
    how_are_you: 'Hoe gaan dit?',
    im_well: 'Goed, dankie',
    thanks: 'Dankie',
    yes: 'Ja',
    no: 'Nee',
    go_well: 'Mooi loop',
    stay_well: 'Mooi bly',
    my_name: 'My naam is …',
    mother: 'ma',
    father: 'pa',
    grandmother: 'ouma',
    child: 'kind',
    water: 'water',
    food: 'kos',
    dog: 'hond',
    cat: 'kat',
    cow: 'koei',
    goat: 'bok',
    chicken: 'hoender',
    lion: 'leeu',
    elephant: 'olifant',
  },
  nso: {
    hello_one: ['Thobela', 'A respectful greeting, especially to elders. "Dumela" is also common.'],
    hello_many: 'Dumelang',
    how_are_you: 'O kae?',
    im_well: 'Ke gona',
    thanks: 'Ke a leboga',
    yes: 'Ee',
    no: 'Aowa',
    go_well: 'Sepela gabotse',
    stay_well: 'Šala gabotse',
    my_name: 'Leina la ka ke …',
    mother: 'mma',
    father: 'tate',
    grandmother: 'koko',
    child: 'ngwana',
    water: 'meetse',
    food: 'dijo',
    dog: 'mpša',
    cat: 'katse',
    cow: 'kgomo',
    goat: 'pudi',
    chicken: 'kgogo',
    lion: 'tau',
    elephant: 'tlou',
  },
  tn: {
    hello_one: 'Dumela',
    hello_many: 'Dumelang',
    how_are_you: ['O tsogile jang?', 'Literally "How did you wake up?" — a morning greeting.'],
    im_well: 'Ke tsogile sentle',
    thanks: 'Ke a leboga',
    yes: 'Ee',
    no: 'Nnyaa',
    go_well: 'Tsamaya sentle',
    stay_well: 'Sala sentle',
    my_name: 'Leina la me ke …',
    mother: 'mme',
    father: 'rre',
    grandmother: 'nkoko',
    child: 'ngwana',
    water: 'metsi',
    food: 'dijo',
    dog: 'ntša',
    cat: 'katse',
    cow: 'kgomo',
    goat: 'podi',
    chicken: 'koko',
    lion: 'tau',
    elephant: 'tlou',
  },
  st: {
    hello_one: 'Dumela',
    hello_many: 'Dumelang',
    how_are_you: 'O phela joang?',
    im_well: 'Ke phela hantle',
    thanks: 'Ke a leboha',
    yes: 'E',
    no: ['Tjhe', 'Spelled "Che" in Lesotho orthography.'],
    go_well: 'Tsamaya hantle',
    stay_well: 'Sala hantle',
    my_name: 'Lebitso la ka ke …',
    mother: 'mme',
    father: 'ntate',
    grandmother: 'nkgono',
    child: 'ngwana',
    water: 'metsi',
    food: 'dijo',
    dog: 'ntja',
    cat: 'katse',
    cow: 'kgomo',
    goat: 'podi',
    chicken: 'kgoho',
    lion: 'tau',
    elephant: 'tlou',
  },
};

export const PHRASES: Phrase[] = Object.entries(TABLE).flatMap(([lang, table]) =>
  Object.entries(table ?? {}).map(([conceptId, value]) => {
    const [text, note] = Array.isArray(value) ? value : [value as string, undefined];
    return {
      id: `${lang}:${conceptId}`,
      lang: lang as LangCode,
      conceptId,
      text,
      english: CONCEPT_BY_ID[conceptId].english,
      note,
    } satisfies Phrase;
  }),
);

export const PHRASE_BY_ID: Record<string, Phrase> = Object.fromEntries(
  PHRASES.map((p) => [p.id, p]),
);

export function phrasesFor(lang: LangCode, conceptIds?: string[]): Phrase[] {
  const all = PHRASES.filter((p) => p.lang === lang);
  if (!conceptIds) return all;
  return conceptIds.map((id) => all.find((p) => p.conceptId === id)).filter(Boolean) as Phrase[];
}

export const UNITS: Unit[] = [
  {
    id: 'greetings',
    title: 'Greetings',
    emoji: '👋',
    description: 'Greet one person, a group, and ask how they are.',
    conceptIds: ['hello_one', 'hello_many', 'how_are_you', 'im_well', 'thanks'],
    cultureNote:
      'Across South Africa, greeting properly is a sign of respect. Skipping the greeting and going straight to business can be seen as rude — especially with elders.',
  },
  {
    id: 'everyday',
    title: 'Everyday words',
    emoji: '💬',
    description: 'Yes, no, introductions and saying goodbye.',
    conceptIds: ['yes', 'no', 'my_name', 'go_well', 'stay_well'],
    cultureNote:
      'Many South African languages have two goodbyes: one said by the person leaving ("stay well") and one said by the person staying ("go well").',
  },
  {
    id: 'family',
    title: 'Family & home',
    emoji: '🏡',
    description: 'Family members, water and food.',
    conceptIds: ['mother', 'father', 'grandmother', 'child', 'water', 'food'],
    cultureNote:
      'Kinship terms are often extended: an aunt may be called "mother" and any elder woman "grandmother" as a mark of respect — Ubuntu in everyday speech.',
  },
  {
    id: 'animals',
    title: 'Animals',
    emoji: '🐄',
    description: 'Animals of the home and the veld.',
    conceptIds: ['dog', 'cat', 'cow', 'goat', 'chicken', 'lion', 'elephant'],
    cultureNote:
      'Animals carry deep meaning: cattle signify wealth and bind families together, and many clans have an animal totem that members honour and traditionally do not eat. Ask an elder about your family\'s totem.',
  },
];

export const UNIT_BY_ID: Record<string, Unit> = Object.fromEntries(UNITS.map((u) => [u.id, u]));
