/**
 * Interview Mode question decks — inspired by StoryCorps' question lists, but
 * written for South African families and communities. During a recording,
 * tapping "Next question" drops a chapter marker so listeners can later jump
 * straight to each answer.
 */
export interface Deck {
  id: string;
  title: string;
  emoji: string;
  questions: string[];
}

export const DECKS: Deck[] = [
  {
    id: 'childhood',
    title: 'Childhood & home',
    emoji: '🏠',
    questions: [
      'Where were you born, and what was the place like?',
      'Describe the home you grew up in. Who lived there?',
      'What games did you play as a child? How did they go?',
      'What chores did children do, and what happened if you didn’t?',
      'What is your happiest memory from childhood?',
    ],
  },
  {
    id: 'language',
    title: 'Language & names',
    emoji: '🗣️',
    questions: [
      'What does your name mean, and who gave it to you?',
      'Which languages did you grow up speaking, and where did you speak each one?',
      'Are there words your parents used that young people no longer know?',
      'Was there a time you were not allowed to speak your language?',
      'What do you want your grandchildren to know about our language?',
    ],
  },
  {
    id: 'clan',
    title: 'Clan & ancestors',
    emoji: '🌳',
    questions: [
      'What is our clan name, and can you recite our clan praises?',
      'Where did our family come from before we lived here?',
      'Who are the ancestors we remember, and what are their stories?',
      'Is there a family totem or a custom only our family keeps?',
      'What would you like to tell the family members who are not yet born?',
    ],
  },
  {
    id: 'food',
    title: 'Food & celebrations',
    emoji: '🍲',
    questions: [
      'What dish reminds you most of home? Who made it?',
      'How was food prepared when you were young — what tools and fire?',
      'Which celebrations were most important in your family, and how were they done?',
      'What songs were sung at weddings, funerals or harvest time?',
    ],
  },
  {
    id: 'change',
    title: 'Struggle & change',
    emoji: '✊🏾',
    questions: [
      'How did life in this community change during your lifetime?',
      'Where were you on 27 April 1994? What did you feel?',
      'What was the hardest time in your life, and what got you through it?',
      'Who were the people in the community everyone respected, and why?',
    ],
  },
  {
    id: 'wisdom',
    title: 'Wisdom for the youth',
    emoji: '🕯️',
    questions: [
      'What is the most important lesson life has taught you?',
      'Is there a proverb you live by? When do you say it?',
      'What do you wish someone had told you when you were young?',
      'How should young people show respect today?',
      'How would you like to be remembered?',
    ],
  },
];

export const DECK_BY_ID: Record<string, Deck> = Object.fromEntries(DECKS.map((d) => [d.id, d]));
