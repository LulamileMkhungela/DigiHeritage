import type { LangCode, Phrase } from '../types';
import { phrasesFor, CONCEPT_BY_ID } from './phrases';
import { seededRandom, shuffle } from '../lib/ids';

/**
 * Conversations — short branching role-plays set in everyday South African
 * situations. They are written against concept ids, so every scenario works
 * in every language pack automatically, and the other character speaks with a
 * community recording whenever one exists.
 *
 * Turn types:
 *  - speak: you choose what to SAY (options in the target language)
 *  - understand: the character says something; you choose what it MEANS
 */

export interface Turn {
  type: 'speak' | 'understand';
  /** What the other character says first (concept id), if anything. */
  npc?: string;
  /** Stage direction shown to the learner (English). */
  situation: string;
  answer: string; // concept id
  distractors: string[]; // concept ids
  tip?: string; // shown after answering
}

export interface Scenario {
  id: string;
  title: string;
  emoji: string;
  setting: string;
  npc: { name: string; emoji: string };
  turns: Turn[];
  closing: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'visit-gogo',
    title: 'Visiting Gogo',
    emoji: '👵🏾',
    setting: 'You visit your grandmother in the village for the school holidays.',
    npc: { name: 'Gogo', emoji: '👵🏾' },
    turns: [
      { type: 'speak', npc: 'hello_one', situation: 'Gogo opens the door and greets you. Greet her back.', answer: 'hello_one', distractors: ['go_well', 'thanks'], tip: 'Greet first — with elders, greeting comes before anything else.' },
      { type: 'speak', npc: 'how_are_you', situation: 'She asks how you are. Tell her you are well.', answer: 'im_well', distractors: ['no', 'child'] },
      { type: 'understand', npc: 'food', situation: 'Gogo points to the pot on the stove. What is she offering?', answer: 'food', distractors: ['water', 'cat'] },
      { type: 'speak', situation: 'She hands you a full plate. What do you say?', answer: 'thanks', distractors: ['hello_many', 'no'], tip: 'Receiving with both hands (or your right hand supported by the left) shows respect in many South African homes.' },
      { type: 'understand', npc: 'water', situation: 'Later she asks if you want something to drink. What is she offering?', answer: 'water', distractors: ['food', 'cow'] },
      { type: 'speak', situation: 'It is evening and you are leaving to visit a cousin. What do YOU say as you leave?', answer: 'stay_well', distractors: ['go_well', 'hello_one'], tip: 'The person leaving says “stay well”; the person staying says “go well”.' },
    ],
    closing: 'go_well',
  },
  {
    id: 'new-classmate',
    title: 'A new classmate',
    emoji: '🎒',
    setting: 'A new learner joins your class and sits next to you.',
    npc: { name: 'Lerato', emoji: '🧒🏾' },
    turns: [
      { type: 'speak', npc: 'hello_one', situation: 'Your new classmate greets you. Greet them back.', answer: 'hello_one', distractors: ['hello_many', 'stay_well'], tip: 'Greeting one person and greeting a group are different words in most South African languages.' },
      { type: 'speak', npc: 'my_name', situation: 'They introduce themselves. Introduce yourself too.', answer: 'my_name', distractors: ['how_are_you', 'thanks'] },
      { type: 'speak', situation: 'Ask how they are.', answer: 'how_are_you', distractors: ['im_well', 'yes'] },
      { type: 'understand', npc: 'im_well', situation: 'What did they answer?', answer: 'im_well', distractors: ['thanks', 'no'] },
      { type: 'understand', npc: 'dog', situation: 'They show you a photo on their phone and say a word. What is in the photo?', answer: 'dog', distractors: ['cat', 'goat'] },
      { type: 'speak', situation: 'The bell rings and you leave first. What do you say?', answer: 'stay_well', distractors: ['go_well', 'yes'] },
    ],
    closing: 'go_well',
  },
  {
    id: 'family-gathering',
    title: 'Family gathering',
    emoji: '🏡',
    setting: 'The whole family has gathered at home for a celebration.',
    npc: { name: 'Malume (uncle)', emoji: '👨🏾' },
    turns: [
      { type: 'speak', situation: 'You walk in and greet everyone in the room at once.', answer: 'hello_many', distractors: ['hello_one', 'go_well'], tip: 'Using the plural greeting for a group is polite — it greets everyone.' },
      { type: 'understand', npc: 'grandmother', situation: 'Your uncle nods towards the oldest woman in the room. Who is she?', answer: 'grandmother', distractors: ['mother', 'child'] },
      { type: 'understand', npc: 'child', situation: 'He points at a baby asleep on a blanket. What does he say?', answer: 'child', distractors: ['father', 'dog'] },
      { type: 'speak', npc: 'food', situation: 'He says the food is ready. Thank him.', answer: 'thanks', distractors: ['no', 'hello_one'] },
      { type: 'speak', npc: 'how_are_you', situation: 'An aunt asks how you are.', answer: 'im_well', distractors: ['yes', 'water'], tip: 'Aunts are often called “mother” too — kinship terms extend respect.' },
    ],
    closing: 'go_well',
  },
  {
    id: 'farm',
    title: 'At the farm',
    emoji: '🐄',
    setting: 'Your grandfather shows you around the homestead and its animals.',
    npc: { name: 'Mkhulu', emoji: '👴🏾' },
    turns: [
      { type: 'understand', npc: 'cow', situation: 'He points proudly at the kraal. What animal is it?', answer: 'cow', distractors: ['goat', 'lion'], tip: 'Cattle are wealth, and the kraal is a place of respect in many homesteads.' },
      { type: 'understand', npc: 'goat', situation: 'Something is eating the washing! What is it?', answer: 'goat', distractors: ['chicken', 'cat'] },
      { type: 'understand', npc: 'chicken', situation: 'He hands you eggs from a nest. Which animal laid them?', answer: 'chicken', distractors: ['dog', 'elephant'] },
      { type: 'speak', npc: 'lion', situation: 'He jokes: “Is that a lion?” — it is only the cat. Say no.', answer: 'no', distractors: ['yes', 'thanks'] },
      { type: 'speak', situation: 'Thank your grandfather for the tour.', answer: 'thanks', distractors: ['hello_many', 'go_well'] },
    ],
    closing: 'go_well',
  },
];

export interface BuiltTurn extends Turn {
  npcPhrase?: Phrase;
  options: { conceptId: string; label: string; sub?: string; correct: boolean }[];
}

export function buildScenario(s: Scenario, lang: LangCode, seed = 'x'): { turns: BuiltTurn[]; closing?: Phrase } {
  const r = seededRandom(`${s.id}:${lang}:${seed}`);
  const all = phrasesFor(lang);
  const byConcept = (id: string) => all.find((p) => p.conceptId === id);
  const turns = s.turns.map((t) => {
    const ids = [t.answer, ...t.distractors];
    const options = shuffle(
      ids.map((id) => {
        const ph = byConcept(id);
        return t.type === 'speak'
          ? { conceptId: id, label: ph?.text ?? CONCEPT_BY_ID[id].english, sub: undefined, correct: id === t.answer }
          : { conceptId: id, label: `${CONCEPT_BY_ID[id].emoji} ${CONCEPT_BY_ID[id].english}`, sub: undefined, correct: id === t.answer };
      }),
      r,
    );
    return { ...t, npcPhrase: t.npc ? byConcept(t.npc) : undefined, options };
  });
  return { turns, closing: byConcept(s.closing) };
}
