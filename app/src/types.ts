// Core domain types for DigiHeritage.

export type LangCode =
  | 'zu' // isiZulu
  | 'xh' // isiXhosa
  | 'af' // Afrikaans
  | 'nso' // Sepedi (Sesotho sa Leboa)
  | 'tn' // Setswana
  | 'st' // Sesotho
  | 'ts' // Xitsonga
  | 'ss' // siSwati
  | 've' // Tshivenda
  | 'nr' // isiNdebele
  | 'en' // English
  | 'sasl'; // South African Sign Language

export interface Language {
  code: LangCode;
  name: string;
  nativeName: string;
  family: string;
  /** Home-language share, Census 2022 (Stats SA). */
  homePct: number;
  /** 'starter' = ships with lessons; 'wanted' = community pack needed. */
  pack: 'starter' | 'wanted';
  greeting: string;
  color: string;
}

/** A concept that is taught across languages (e.g. "thank you"). */
export interface Concept {
  id: string;
  english: string;
  emoji: string;
}

export interface Phrase {
  /** `${lang}:${conceptId}` */
  id: string;
  lang: LangCode;
  conceptId: string;
  text: string;
  english: string;
  note?: string;
}

export interface Unit {
  id: string;
  title: string;
  emoji: string;
  description: string;
  conceptIds: string[];
  cultureNote: string;
}

// ---------------------------------------------------------------- Lessons

export type Exercise =
  | {
      kind: 'meaning'; // see target phrase, pick English meaning
      phrase: Phrase;
      options: string[];
      answer: string;
    }
  | {
      kind: 'say'; // see English, pick target phrase
      phrase: Phrase;
      options: string[];
      answer: string;
    }
  | {
      kind: 'match'; // tap-to-match pairs
      pairs: Phrase[];
    }
  | {
      kind: 'listen'; // hear community recording, pick the phrase
      phrase: Phrase;
      options: string[];
      answer: string;
    };

// ---------------------------------------------------------------- Stories

export interface MediaScene {
  time?: number; // seconds
  title: string;
  visualDesc?: string;
  caption?: string;
  character?: string;
  bgGradient?: string;
  id?: string;
  narration?: string;
  characterName?: string;
  visualBackground?: string;
  animationType?: string;
  durationSec?: number;
}

export interface StoryQuestion {
  q: string;
  options: string[];
  answer: number;
}

export interface Story {
  id: string;
  title: string;
  nativeTitle?: string;
  category?: 'intsomi' | 'fairytale' | 'folktale' | 'myth' | 'legend';
  culture?: string;
  lang?: LangCode;
  origin: string;
  emoji: string;
  minutes: number;
  /** Paragraphs. Words wrapped in [[word|lang|meaning]] become vocab chips. */
  body: string[];
  moral: string;
  questions: StoryQuestion[];
  source: string;
  audioNarration?: {
    durationSec: number;
    speaker: string;
    ambientSound?: 'fire' | 'drums' | 'nature';
  };
  videoDemonstration?: {
    durationSec: number;
    title: string;
    scenes: MediaScene[];
  };
}

export interface Proverb {
  lang: LangCode;
  text: string;
  literal: string;
  meaning: string;
}

// ---------------------------------------------------------------- Archive

export type ItemKind =
  | 'oral-history'
  | 'recipe'
  | 'folklore'
  | 'story'
  | 'song'
  | 'proverb'
  | 'pronunciation'
  | 'picture'
  | 'game' // a game people play (olden days or today), with steps
  | 'poem' // a poem / praise poem written or recited
  | 'writing'; // an essay, memoir, short story or chapter

/** Heritage categories used to organise the archive (see content/categories.ts). */
export type CategoryId =
  | 'food'
  | 'stories'
  | 'music'
  | 'language'
  | 'games'
  | 'literature'
  | 'history'
  | 'ceremonies'
  | 'crafts'
  | 'land'
  | 'pictures';

/**
 * Access levels follow community cultural protocols (inspired by Mukurtu /
 * Local Contexts TK Labels).
 *  - public: may be shared peer-to-peer and synced to the community server
 *  - community: may be shared peer-to-peer, never uploaded to the server
 *  - family: stays on this device unless the owner explicitly exports it
 *  - restricted: sacred / initiation / sensitive — never leaves the device
 */
export type Access = 'public' | 'community' | 'family' | 'restricted';

export type Verification = 'unverified' | 'community-endorsed' | 'custodian-verified';

export interface Provenance {
  at: string; // ISO date
  event: 'created' | 'imported' | 'synced' | 'verified' | 'edited';
  by: string; // display name
  device: string; // device id
  note?: string;
}

export interface Recipe {
  ingredients: string[];
  steps: string[];
  servings?: number;
  /** Total minutes, hands-on + cooking. */
  minutes?: number;
  /** If this was cooked from a Kitchen recipe ("I cooked it"), its id. */
  fromRecipe?: string;
}

export type GameEra = 'olden' | 'today' | 'both';

export interface GameInfo {
  players: string;
  equipment: string[];
  steps: string[];
  era: GameEra;
}

export interface ArchiveItem {
  id: string;
  kind: ItemKind;
  title: string;
  lang: LangCode;
  description: string;
  /** Transcript / lyrics / story text in the original language. */
  transcript?: string;
  /** English (or other) translation. */
  translation?: string;
  recipe?: Recipe;
  /** For kind = pronunciation: the phrase id this recording belongs to. */
  phraseId?: string;
  speaker: string;
  region: string;
  tags: string[];
  access: Access;
  consent: {
    speakerConsented: boolean;
    recordedBy: string;
    date: string;
  };
  verification: Verification;
  endorsements: number;
  audio?: { mime: string; durationSec: number; blob: Blob };
  /** Photo (Picture Dictionary). Compressed JPEG on device. */
  image?: { mime: string; blob: Blob };
  /** Short video (e.g. a cooking demonstration or how a game is played). */
  video?: { mime: string; durationSec: number; blob: Blob };
  /** Attached document (PDF), e.g. a handwritten family recipe book scanned. */
  doc?: { mime: string; name: string; blob: Blob };
  /** For kind = game. */
  game?: GameInfo;
  category?: CategoryId;
  /** Culture profile id (content/cultures.ts), e.g. 'zulu', 'cape-malay'. */
  culture?: string;
  /** Interview chapters: seconds offset + the question asked. */
  chapters?: { t: number; label: string }[];
  /** If this item answers a community request. */
  requestId?: string;
  /** Roots: family-tree person this item is about. */
  personId?: string;
  /** Collections this item is grouped into. */
  collectionIds?: string[];
  /** Community group this item was contributed to. */
  groupId?: string;
  createdAt: string;
  updatedAt: string;
  provenance: Provenance[];
  origin: 'seed' | 'local' | 'peer' | 'server';
  syncedAt?: string;
  checksum?: string;
}

// ---------------------------------------------------------------- Progress

export interface PhraseStat {
  box: number; // Leitner box 0..5
  seen: number;
  correct: number;
  lastSeen: string;
}

export interface Profile {
  deviceId: string;
  name: string;
  homeLang: LangCode;
  learningLang: LangCode;
  dailyGoal: number; // XP per day
  custodian: boolean;
  createdAt: string;
  /** Social handle e.g. @thandi_dlamini */
  handle?: string;
  /** Clan name / praises (isiduko / isithakazelo / seboko) */
  clan?: string;
  /** Short cultural bio */
  bio?: string;
  /** Location / home township/city */
  location?: string;
  /** Role in community */
  role?: string;
  /** Chosen avatar emoji */
  avatarEmoji?: string;
}

export interface Progress {
  xp: number;
  xpByDay: Record<string, number>; // yyyy-mm-dd -> xp
  streak: number;
  bestStreak: number;
  lastActiveDay?: string;
  completedUnits: Record<string, number>; // `${lang}:${unitId}` -> times completed
  completedStories: string[];
  phraseStats: Record<string, PhraseStat>;
  badges: Record<string, string>; // badgeId -> earned ISO date
  /** Beads (ubuhlalu) — in-app currency earned by learning & preserving. */
  beads: number;
  /** Equipped streak freezes (max 3). */
  freezes: number;
  freezeLog: string[]; // days covered by a freeze
  /** Per-day activity counters, used by Daily Quests. Reset each day. */
  today: { day: string; counts: Record<string, number> };
  quests: { day: string; claimed: string[]; chest: boolean };
  streakMilestones: number[];
  /** Igama daily puzzle: key `${day}:${lang}`. */
  puzzles: Record<string, { guesses: string[]; done: boolean; won: boolean }>;
  /** Beadwork avatar: palette indices, 6 columns × 8 rows (mirrored to 12). */
  avatar: number[];
  unlockedColors: number[];
  giftsReceived: string[];
  bestDrum: number;
  bestEcho: Record<string, number>;
  counters: {
    recordings: number;
    recipes: number;
    sharedPacks: number;
    importedItems: number;
    verifications: number;
    synced: number;
    rootsPeople?: number;
    answers?: number;
    gamesPlayed?: number;
    conversations?: number;
    /** Kitchen recipes cooked through in Cook mode. */
    cooked?: number;
    /** Real-world heritage games logged as played (Games tab). */
    heritageGames?: number;
    /** Answers posted in the Indaba Q&A. */
    indabaAnswers?: number;
    /** Poems / writings published from the Write screen. */
    writings?: number;
    /** Cultural posts published to the Kraal feed. */
    postsCreated?: number;
    /** Cultural items grouped into collections or groups. */
    itemsGrouped?: number;
    /** Curated collections created. */
    collectionsCreated?: number;
    /** Cultural reactions (respect/beads/love/fire) given. */
    reactionsGiven?: number;
    /** Comments posted on community items or feed. */
    commentsPosted?: number;
  };
  /** Library reading state per work id. */
  reading?: Record<string, ReadingState>;
  /** Culture profiles opened (Explore). */
  culturesSeen?: string[];
  /** Best culture-quiz score out of 10. */
  bestCultureQuiz?: number;
  /** Morabaraba wins vs the computer, by level. */
  morabaraba?: { played: number; wins: Record<'easy' | 'medium' | 'hard', number> };
  /** Followed user handles / IDs. */
  following?: string[];
  /** Saved / bookmarked collection IDs. */
  savedCollections?: string[];
  /** Joined community group IDs. */
  joinedGroups?: string[];
}

export interface ReadingState {
  chapter: number;
  /** 0..1 scroll progress within the chapter. */
  pos: number;
  done: boolean;
  bookmarks: { chapter: number; pos: number; label: string; at: string }[];
  chaptersRead: number[];
  updatedAt: string;
}

export interface Badge {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

// ---------------------------------------------------------------- Community

export interface CommunityRequest {
  id: string;
  lang: LangCode;
  kind: 'word' | 'phrase' | 'story' | 'song';
  prompt: string; // e.g. "How do you say 'rainbow'?"
  context?: string;
  requestedBy: string;
  device: string;
  createdAt: string;
  bounty: number; // beads offered (paid by requester)
  origin: 'local' | 'peer' | 'server';
  syncedAt?: string;
}

export interface Person {
  id: string;
  name: string;
  isibongo?: string; // clan name / surname
  praises?: string; // clan praises (e.g. izithakazelo)
  born?: string;
  place?: string;
  notes?: string;
  parents: string[];
  itemIds: string[];
}

export interface Gift {
  id: string;
  kind: 'freeze';
  from: string; // name
  device: string;
  to?: string;
  createdAt: string;
}

export interface Circle {
  code: string;
  name: string;
}

// ---------------------------------------------------------------- Indaba (Q&A)

export interface Answer {
  id: string;
  questionId: string;
  body: string;
  by: string;
  device: string;
  createdAt: string;
  /** Device ids that up-voted (one vote per device, merged as a set). */
  votes: string[];
  origin: 'local' | 'peer' | 'server' | 'seed';
  syncedAt?: string;
}

export interface Question {
  id: string;
  title: string;
  body?: string;
  topic: CategoryId;
  culture?: string;
  lang?: LangCode;
  askedBy: string;
  device: string;
  createdAt: string;
  answers: Answer[];
  /** Answer id the asker marked as most helpful. */
  acceptedId?: string;
  origin: 'local' | 'peer' | 'server' | 'seed';
  syncedAt?: string;
}

// ---------------------------------------------------------------- Social & Grouping

export type SocialReactionType = 'respect' | 'beads' | 'love' | 'fire';

export interface SocialComment {
  id: string;
  postId: string;
  author: {
    name: string;
    handle: string;
    clan?: string;
    avatarEmoji?: string;
    avatarGrid?: number[];
  };
  text: string;
  createdAt: string;
  likes: number;
  liked?: boolean;
}

export interface SocialPost {
  id: string;
  author: {
    name: string;
    handle: string;
    clan?: string;
    culture?: string;
    avatarEmoji?: string;
    avatarGrid?: number[];
    badge?: string;
    device?: string;
  };
  text: string;
  createdAt: string;
  culture?: string;
  category?: CategoryId;
  groupId?: string;
  groupName?: string;
  attachedItemId?: string;
  attachedItemKind?: ItemKind;
  attachedItemTitle?: string;
  attachedItemExcerpt?: string;
  media?: {
    type: 'image' | 'audio' | 'video';
    url?: string;
    dataUrl?: string;
    label?: string;
    durationSec?: number;
  };
  reactions: Record<SocialReactionType, number>;
  userReactions: SocialReactionType[];
  comments: SocialComment[];
  shares: number;
  collectionIds?: string[];
}

export interface HeritageCollection {
  id: string;
  title: string;
  description: string;
  emoji: string;
  color?: string;
  culture?: string;
  category?: CategoryId | 'mixed';
  createdBy: {
    name: string;
    handle: string;
    clan?: string;
    device?: string;
  };
  itemIds: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  likes?: number;
}

export interface HeritageGroup {
  id: string;
  name: string;
  handle: string;
  description: string;
  emoji: string;
  culture?: string;
  category?: CategoryId;
  bannerGradient?: string;
  membersCount: number;
  isJoined?: boolean;
  elders: string[];
  itemIds: string[];
  rules: string[];
  createdAt: string;
}

export interface SocialStory {
  id: string;
  author: {
    name: string;
    handle: string;
    avatarEmoji: string;
    clan?: string;
  };
  mediaUrl?: string;
  backgroundGradient?: string;
  caption: string;
  audioNote?: { durationSec: number; url?: string };
  createdAt: string;
  views?: number;
  seen?: boolean;
}

export interface SocialNotification {
  id: string;
  type: 'reaction' | 'comment' | 'grouped' | 'follow' | 'answer' | 'beads';
  actor: { name: string; handle: string; avatarEmoji?: string };
  text: string;
  targetId?: string;
  targetType?: 'post' | 'item' | 'group' | 'collection';
  createdAt: string;
  read: boolean;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  fromUser: boolean;
  text: string;
  audioUrl?: string;
  audioDuration?: number;
  attachedItem?: { id: string; title: string; kind: ItemKind };
  createdAt: string;
}

export interface ChatThread {
  id: string;
  participant: {
    name: string;
    handle: string;
    avatarEmoji: string;
    clan?: string;
    role?: string;
    online?: boolean;
  };
  lastMessage: string;
  lastAt: string;
  unread: number;
}

