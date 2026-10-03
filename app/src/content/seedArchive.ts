import type { ArchiveItem } from '../types';

const NOW = '2026-01-01T00:00:00.000Z';

function seed(partial: Omit<ArchiveItem, 'createdAt' | 'updatedAt' | 'provenance' | 'origin' | 'endorsements' | 'verification' | 'consent' | 'tags'> & Partial<ArchiveItem>): ArchiveItem {
  return {
    tags: [],
    endorsements: 0,
    verification: 'unverified',
    consent: { speakerConsented: true, recordedBy: 'DigiHeritage team', date: NOW },
    createdAt: NOW,
    updatedAt: NOW,
    origin: 'seed',
    provenance: [{ at: NOW, event: 'created', by: 'DigiHeritage team', device: 'seed' }],
    ...partial,
  };
}

/** Example archive entries so a fresh install is not empty. */
export const SEED_ITEMS: ArchiveItem[] = [
  seed({
    id: 'seed-umngqusho',
    kind: 'recipe',
    title: 'Umngqusho (samp and beans)',
    lang: 'xh',
    description:
      'A much-loved Xhosa dish of samp (crushed dried maize) and sugar beans, slow-cooked until creamy. Often cooked for family gatherings.',
    recipe: {
      ingredients: ['2 cups samp', '1 cup sugar beans', 'Water', 'Salt', 'Optional: onion, butter or oil'],
      steps: [
        'Rinse the samp and beans and soak them together overnight.',
        'Drain, cover with fresh water and bring to the boil.',
        'Simmer slowly for 2–3 hours, stirring now and then and adding water as needed.',
        'When soft and creamy, season with salt (and fried onion or butter if you like).',
      ],
    },
    speaker: 'Example entry',
    region: 'Eastern Cape',
    tags: ['recipe', 'maize', 'family'],
    access: 'public',
  }),
  seed({
    id: 'seed-chakalaka',
    kind: 'recipe',
    title: 'Chakalaka',
    lang: 'zu',
    description:
      'A spicy vegetable relish said to have started in the townships and mining compounds around Johannesburg; served with pap, bread or at a braai.',
    recipe: {
      ingredients: ['1 onion', '2 carrots, grated', '1 green pepper', '2 tomatoes', '1 tin baked beans', 'Curry powder, chilli, salt'],
      steps: [
        'Fry the onion and pepper in oil until soft.',
        'Add curry powder and chilli and stir for a minute.',
        'Add carrots and tomatoes and cook for 10 minutes.',
        'Stir in the baked beans, season and simmer for 5 more minutes.',
      ],
    },
    speaker: 'Example entry',
    region: 'Gauteng',
    tags: ['recipe', 'township', 'braai'],
    access: 'public',
  }),
  seed({
    id: 'seed-ubuntu-proverb',
    kind: 'proverb',
    title: 'Umuntu ngumuntu ngabantu',
    lang: 'zu',
    description: 'The proverb at the heart of Ubuntu.',
    transcript: 'Umuntu ngumuntu ngabantu.',
    translation: 'A person is a person through other people.',
    speaker: 'Example entry',
    region: 'KwaZulu-Natal',
    tags: ['ubuntu', 'proverb'],
    access: 'public',
  }),
  seed({
    id: 'seed-oral-history-template',
    kind: 'oral-history',
    title: 'How to record an oral history (guide)',
    lang: 'en',
    description:
      'Ask permission first. Explain where the recording will go and who can hear it. Good starter questions: Where did you grow up? What games did you play as a child? What songs did your family sing? What do you want young people to remember?',
    speaker: 'DigiHeritage team',
    region: 'All provinces',
    tags: ['guide', 'interview'],
    access: 'public',
  }),
];
