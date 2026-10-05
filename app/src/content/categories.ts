import type { ArchiveItem, CategoryId, ItemKind } from '../types';

/**
 * Heritage categories organise the archive, the Indaba Q&A and the Explore
 * hub. Categories are about *what the knowledge is*; item kinds are about
 * *what shape it takes* (a recording, a recipe card, a poem…).
 */
export interface Category {
  id: CategoryId;
  label: string;
  emoji: string;
  blurb: string;
  color: string;
}

export const CATEGORIES: Category[] = [
  { id: 'food', label: 'Food & recipes', emoji: '🍲', blurb: 'Dishes, how to cook them, and who taught them', color: '#c4511f' },
  { id: 'stories', label: 'Stories & folklore', emoji: '🦁', blurb: 'Folktales, legends, intsomi, dikgang', color: '#7a2e0e' },
  { id: 'music', label: 'Music & dance', emoji: '🥁', blurb: 'Songs, praise singing, instruments, dances', color: '#8c2f5c' },
  { id: 'language', label: 'Language & words', emoji: '🗣️', blurb: 'Words, idioms, proverbs, pronunciation', color: '#2c6aa0' },
  { id: 'games', label: 'Games & play', emoji: '🎯', blurb: 'Games from the olden days and today', color: '#2f7d4f' },
  { id: 'literature', label: 'Poems & writing', emoji: '📜', blurb: 'Poetry, praise poems, memoirs, essays', color: '#5b4a9e' },
  { id: 'history', label: 'History & memory', emoji: '🕰️', blurb: 'Oral histories, family memories, places', color: '#7a6a1c' },
  { id: 'ceremonies', label: 'Ceremonies & customs', emoji: '🎉', blurb: 'Weddings, lobola, harvest, heritage days', color: '#b3261e' },
  { id: 'crafts', label: 'Crafts & dress', emoji: '🧵', blurb: 'Beadwork, weaving, pottery, traditional attire', color: '#1f5e8c' },
  { id: 'land', label: 'Land, plants & animals', emoji: '🌿', blurb: 'Seasons, farming, veld food, nature names', color: '#3f7f2f' },
  { id: 'pictures', label: 'Pictures', emoji: '📷', blurb: 'Picture Dictionary photos', color: '#555555' },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>;

/** Default category for an item kind (used when an item has no explicit category). */
export const KIND_CATEGORY: Record<ItemKind, CategoryId> = {
  'oral-history': 'history',
  recipe: 'food',
  folklore: 'stories',
  story: 'stories',
  song: 'music',
  proverb: 'language',
  pronunciation: 'language',
  picture: 'pictures',
  game: 'games',
  poem: 'literature',
  writing: 'literature',
};

export function categoryOf(item: Pick<ArchiveItem, 'kind' | 'category'>): CategoryId {
  return item.category ?? KIND_CATEGORY[item.kind];
}
