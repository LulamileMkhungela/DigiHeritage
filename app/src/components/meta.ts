import type { ItemKind, Verification } from '../types';

export const KIND_INFO: Record<ItemKind, { label: string; emoji: string; prompt: string }> = {
  'oral-history': { label: 'Oral history', emoji: '👵🏾', prompt: 'A life story or memory told by an elder or community member.' },
  recipe: { label: 'Recipe', emoji: '🍲', prompt: 'A traditional dish — with the story of who taught it.' },
  folklore: { label: 'Folktale', emoji: '🦁', prompt: 'A story, legend or fable as told in your family or community.' },
  story: { label: 'Story / Lore', emoji: '📝', prompt: 'A story, tradition or memory shared with the community.' },
  song: { label: 'Song / music', emoji: '🎶', prompt: 'A song, chant, praise poem (izibongo/maboko) or rhythm.' },
  proverb: { label: 'Proverb / saying', emoji: '💬', prompt: 'An idiom, proverb or riddle and what it means.' },
  pronunciation: { label: 'Pronunciation', emoji: '🔊', prompt: 'How a word or phrase is said by a first-language speaker.' },
  picture: { label: 'Picture word', emoji: '📷', prompt: 'Photograph an everyday object and name it in your language (Picture Dictionary).' },
  game: { label: 'Game', emoji: '🎯', prompt: 'A game played in the olden days or today — with the steps so others can play it.' },
  poem: { label: 'Poem', emoji: '📜', prompt: 'A poem or praise poem — your own, or one an elder recites (with permission).' },
  writing: { label: 'Writing', emoji: '✍️', prompt: 'A memoir, essay, short story or chapter about heritage and life.' },
};

export const VERIFICATION_INFO: Record<Verification, { label: string; emoji: string }> = {
  unverified: { label: 'Unverified', emoji: '⚪' },
  'community-endorsed': { label: 'Community endorsed', emoji: '🟡' },
  'custodian-verified': { label: 'Custodian verified', emoji: '🟢' },
};
