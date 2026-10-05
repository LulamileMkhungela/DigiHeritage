import { describe, expect, it } from 'vitest';
import {
  POINTS,
  MILLS,
  ADJACENT,
  initialGameState,
  placeCow,
  moveCow,
  shootCow,
  isPointInMill,
  shootablePoints,
  computeAiMove,
  type MorabarabaState,
} from '../lib/morabaraba';
import { CATEGORIES, KIND_CATEGORY, categoryOf } from '../content/categories';
import { CULTURES, CULTURE_BY_ID } from '../content/cultures';
import { RECIPES, RECIPE_BY_ID } from '../content/recipes';
import { GAMES, GAME_BY_ID } from '../content/games';
import { LIBRARY_WORKS, ALL_LIBRARY_WORKS, MODERN_WORKS, WORK_BY_ID } from '../content/library';
import { STORIES, STORY_BY_ID } from '../content/stories';
import { createPack, mergePack, mergeQuestions, parsePack, type PackFile } from '../lib/pack';
import type { ArchiveItem, Question } from '../types';

describe('Morabaraba Engine', () => {
  it('initializes a correct 24-point board and 12 cows each', () => {
    const s = initialGameState();
    expect(s.board.length).toBe(24);
    expect(s.board.every((p) => p === 0)).toBe(true);
    expect(s.turn).toBe(1); // Dark begins
    expect(s.phase).toBe('placing');
    expect(s.unplaced[1]).toBe(12);
    expect(s.unplaced[2]).toBe(12);
    expect(POINTS.length).toBe(24);
    expect(MILLS.length).toBe(20); // 12 square edges + 4 crosses + 4 corner diagonals
    expect(ADJACENT.length).toBe(24);
  });

  it('detects mills correctly on square sides, crosses, and corner diagonals', () => {
    // 1. Square side mill: [E1, E2, E3] = [0, 1, 2]
    const b1 = new Array(24).fill(0);
    b1[0] = 1;
    b1[1] = 1;
    b1[2] = 1;
    expect(isPointInMill(b1, 0, 1)).toBe(true);
    expect(isPointInMill(b1, 1, 1)).toBe(true);

    // 2. Cross midpoint mill: [E2, A2, R2] = [1, 9, 17]
    const b2 = new Array(24).fill(0);
    b2[1] = 2;
    b2[9] = 2;
    b2[17] = 2;
    expect(isPointInMill(b2, 9, 2)).toBe(true);

    // 3. Corner diagonal mill: [E1, A1, R1] = [0, 8, 16] (distinct to Morabaraba)
    const b3 = new Array(24).fill(0);
    b3[0] = 1;
    b3[8] = 1;
    b3[16] = 1;
    expect(isPointInMill(b3, 16, 1)).toBe(true);
    expect(isPointInMill(b3, 5, 1)).toBe(false);
  });

  it('placing triggers shoot mode when a mill is formed', () => {
    let s = initialGameState();
    // Dark places at 0
    s = placeCow(s, 0);
    expect(s.board[0]).toBe(1);
    expect(s.turn).toBe(2);
    // Light places at 5
    s = placeCow(s, 5);
    // Dark places at 1
    s = placeCow(s, 1);
    // Light places at 6
    s = placeCow(s, 6);
    // Dark places at 2 -> forms mill [0, 1, 2]!
    s = placeCow(s, 2);
    expect(s.shooting).toBe(true);
    expect(s.turn).toBe(1);

    // Shootable points should be opponent pieces [5, 6]
    const targets = shootablePoints(s.board, 2);
    expect(targets).toContain(5);
    expect(targets).toContain(6);

    // Dark shoots piece at 5
    s = shootCow(s, 5);
    expect(s.board[5]).toBe(0);
    expect(s.cowsOnBoard[2]).toBe(1);
    expect(s.shooting).toBe(false);
    expect(s.turn).toBe(2); // Light's turn now
  });

  it('moving phase moves adjacent pieces, and flying allows jumping with 3 cows', () => {
    let s: MorabarabaState = {
      board: new Array(24).fill(0),
      turn: 1,
      phase: 'moving',
      unplaced: { 1: 0, 2: 0 },
      cowsOnBoard: { 1: 4, 2: 4 },
      shooting: false,
      message: 'Dark to move',
      history: [],
    };
    s.board[0] = 1; // E1
    s.board[5] = 2;

    // Normal move: E1 is adjacent to 1 (E2), 7 (E8), 8 (A1)
    expect(ADJACENT[0]).toContain(1);
    s = moveCow(s, 0, 1);
    expect(s.board[0]).toBe(0);
    expect(s.board[1]).toBe(1);
    expect(s.turn).toBe(2);

    // Flying test: reduce cows to 3
    s.cowsOnBoard[1] = 3;
    s.board[1] = 1;
    s.turn = 1;
    // Cow 1 at 1 flies across the board to non-adjacent 20 (R5)
    expect(ADJACENT[1]).not.toContain(20);
    s = moveCow(s, 1, 20);
    expect(s.board[20]).toBe(1);
    expect(s.board[1]).toBe(0);
  });

  it('AI generates legal moves on all difficulties', () => {
    let s = initialGameState();
    s = placeCow(s, 0); // Dark places
    expect(s.turn).toBe(2);

    // AI places
    const s2 = computeAiMove(s, 'easy');
    expect(s2.turn).toBe(1);
    expect(s2.cowsOnBoard[2]).toBe(1);

    const s3 = computeAiMove(s, 'medium');
    expect(s3.cowsOnBoard[2]).toBe(1);

    const s4 = computeAiMove(s, 'hard');
    expect(s4.cowsOnBoard[2]).toBe(1);
  });
});

describe('Heritage Categories & Content', () => {
  it('covers all standard categories and defaults', () => {
    expect(CATEGORIES.length).toBe(11);
    expect(KIND_CATEGORY['recipe']).toBe('food');
    expect(KIND_CATEGORY['game']).toBe('games');
    expect(KIND_CATEGORY['poem']).toBe('literature');
    expect(KIND_CATEGORY['oral-history']).toBe('history');

    expect(categoryOf({ kind: 'recipe' })).toBe('food');
    expect(categoryOf({ kind: 'recipe', category: 'ceremonies' })).toBe('ceremonies');
  });

  it('validates cultural profiles and quizzes', () => {
    expect(CULTURES.length).toBe(15);
    for (const c of CULTURES) {
      expect(c.id).toBeTruthy();
      expect(c.name).toBeTruthy();
      expect(c.greeting.text).toBeTruthy();
      expect(c.summary.length).toBeGreaterThan(30);
      expect(c.sources.length).toBeGreaterThan(0);
      expect(c.quiz.length).toBeGreaterThanOrEqual(3);
      for (const q of c.quiz) {
        expect(q.options.length).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(4);
      }
    }
  });

  it('validates traditional kitchen recipes', () => {
    expect(RECIPES.length).toBe(21);
    for (const r of RECIPES) {
      expect(r.title).toBeTruthy();
      expect(r.ingredients.length).toBeGreaterThan(2);
      expect(r.steps.length).toBeGreaterThan(2);
      expect(r.servings).toBeGreaterThan(0);
      expect(r.cookMin + r.prepMin).toBeGreaterThan(0);
      expect(r.cultures.length).toBeGreaterThan(0);
    }
  });

  it('validates heritage games list', () => {
    expect(GAMES.length).toBe(16);
    for (const g of GAMES) {
      expect(g.name).toBeTruthy();
      expect(g.equipment).toBeDefined();
      expect(g.steps.length).toBeGreaterThan(2);
      expect(g.winning).toBeTruthy();
      expect(['olden', 'today', 'both']).toContain(g.era);
    }
    expect(GAME_BY_ID['morabaraba'].officialCode).toBe(true);
    expect(GAME_BY_ID['morabaraba'].digital).toBe('morabaraba');
  });

  it('validates public domain library works', () => {
    expect(LIBRARY_WORKS.length).toBe(8);
    for (const w of LIBRARY_WORKS) {
      expect(w.title).toBeTruthy();
      expect(w.author).toBeTruthy();
      expect(w.year).toBeGreaterThan(1800);
      expect(w.chapters.length).toBeGreaterThan(0);
      expect(w.chapters[0].paragraphs.length).toBeGreaterThan(0);
      expect(w.source.rights).toBeTruthy();
    }
    expect(WORK_BY_ID['native-life'].author).toContain('Sol T. Plaatje');
    expect(WORK_BY_ID['african-farm'].author).toContain('Olive Schreiner');
  });

  it('validates authentic South African folktales, fairytales and intsomi with multi-modal media', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(10);
    // Spot check key indigenous folktales
    expect(STORY_BY_ID['hlakanyana']).toBeDefined();
    expect(STORY_BY_ID['tselane-and-dimo']).toBeDefined();
    expect(STORY_BY_ID['sankatana']).toBeDefined();
    expect(STORY_BY_ID['mugwena-fundudzi']).toBeDefined();
    expect(STORY_BY_ID['sikhuluma']).toBeDefined();

    for (const story of STORIES) {
      expect(story.title).toBeTruthy();
      expect(story.origin).toBeTruthy();
      expect(story.body.length).toBeGreaterThan(0);
      expect(story.moral).toBeTruthy();
      expect(story.questions.length).toBeGreaterThanOrEqual(1);

      // Verify multi-modal audio narration metadata
      expect(story.audioNarration).toBeDefined();
      expect(story.audioNarration?.durationSec).toBeGreaterThan(0);

      // Verify multi-modal video demonstration scenes
      expect(story.videoDemonstration).toBeDefined();
      expect(story.videoDemonstration?.scenes.length).toBeGreaterThanOrEqual(2);
      for (const scene of story.videoDemonstration!.scenes) {
        expect(scene.title).toBeTruthy();
        expect(scene.caption || scene.narration).toBeTruthy();
      }
    }
  });

  it('validates modern literature and combined multi-modal library collection', () => {
    expect(MODERN_WORKS.length).toBeGreaterThanOrEqual(3);
    expect(ALL_LIBRARY_WORKS.length).toBe(LIBRARY_WORKS.length + MODERN_WORKS.length);

    // Verify Steve Biko
    const biko = WORK_BY_ID['biko-i-write'];
    expect(biko).toBeDefined();
    expect(biko.author).toContain('Steve');
    expect(biko.era).toBe('contemporary');
    expect(biko.chapters.length).toBeGreaterThan(0);

    // Verify Don Mattera
    const mattera = WORK_BY_ID['mattera-memory'];
    expect(mattera).toBeDefined();
    expect(mattera.author).toContain('Don Mattera');

    // Verify multi-modal scenes on modern works
    for (const mw of MODERN_WORKS) {
      expect(mw.audioNarration).toBeDefined();
      expect(mw.videoDemonstration).toBeDefined();
      expect(mw.videoDemonstration?.scenes.length).toBeGreaterThan(0);
    }
  });
});

describe('Pack extensions for Video, Doc and Indaba Questions', () => {
  it('creates a pack with video, doc and questions and restores them in merge', async () => {
    const videoBlob = new Blob([new Uint8Array([0, 1, 2, 3, 4, 5])], { type: 'video/webm' });
    const docBlob = new Blob(['Family recipe book PDF'], { type: 'application/pdf' });

    const item: ArchiveItem = {
      id: 'test-item-p3',
      kind: 'recipe',
      title: 'Family Umngqusho',
      lang: 'xh',
      description: 'Slow-cooked samp and beans',
      speaker: 'Gogo',
      region: 'Eastern Cape',
      tags: ['food', 'traditional'],
      access: 'public',
      consent: { speakerConsented: true, recordedBy: 'Me', date: '2026-10-01' },
      verification: 'unverified',
      endorsements: 0,
      video: { mime: 'video/webm', durationSec: 15, blob: videoBlob },
      doc: { mime: 'application/pdf', name: 'gogo-recipes.pdf', blob: docBlob },
      createdAt: '2026-10-01T10:00:00Z',
      updatedAt: '2026-10-01T10:00:00Z',
      provenance: [],
      origin: 'local',
    };

    const question: Question = {
      id: 'q-test-1',
      title: 'How to make samp soft?',
      topic: 'food',
      askedBy: 'Ayanda',
      device: 'dev-1',
      createdAt: '2026-10-01T10:00:00Z',
      origin: 'local',
      answers: [
        {
          id: 'ans-1',
          questionId: 'q-test-1',
          body: 'Soak overnight!',
          by: 'Gogo',
          device: 'dev-2',
          createdAt: '2026-10-01T11:00:00Z',
          votes: ['dev-3'],
          origin: 'local',
        },
      ],
    };

    const { pack } = await createPack([item], { name: 'Thabo', deviceId: 'dev-1' }, { questions: [question] });
    expect(pack.items.length).toBe(1);
    expect(pack.items[0].video?.base64).toBeTruthy();
    expect(pack.items[0].doc?.base64).toBeTruthy();
    expect(pack.items[0].doc?.name).toBe('gogo-recipes.pdf');
    expect(pack.questions?.length).toBe(1);

    // Serialize and parse
    const raw = JSON.stringify(pack);
    const parsed = parsePack(raw);
    expect(parsed.items.length).toBe(1);
    expect(parsed.questions?.length).toBe(1);

    // Merge into receiver
    const receiver = { name: 'Lerato', deviceId: 'dev-99' };
    const merge = await mergePack(parsed, new Map(), receiver);
    expect(merge.added.length).toBe(1);
    const restored = merge.added[0];
    expect(restored.video).toBeDefined();
    expect(restored.video?.mime).toBe('video/webm');
    expect(restored.video?.durationSec).toBe(15);
    expect(restored.doc).toBeDefined();
    expect(restored.doc?.name).toBe('gogo-recipes.pdf');

    // Test mergeQuestions helper
    const localQuestions: Question[] = [];
    const mergedQ = mergeQuestions(localQuestions, parsed.questions);
    expect(mergedQ.added).toBe(1);
    expect(mergedQ.list[0].answers.length).toBe(1);
    expect(mergedQ.list[0].answers[0].body).toBe('Soak overnight!');
  });
});
