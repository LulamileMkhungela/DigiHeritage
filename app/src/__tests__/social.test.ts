import { describe, expect, it } from 'vitest';
import type { ArchiveItem, HeritageCollection, HeritageGroup, Progress, SocialPost } from '../types';
import { evaluateBadges, emptyProgress } from '../lib/progress';
import { SEED_COLLECTIONS, SEED_GROUPS, SEED_POSTS, SEED_STORIES } from '../content/social';

describe('Social Media & Item Grouping Domain', () => {
  it('loads seed cultural groups with authentic rules, elders, and grouped items', () => {
    expect(SEED_GROUPS.length).toBeGreaterThanOrEqual(6);
    const zuluGroup = SEED_GROUPS.find((g) => g.id === 'grp-zulu-lore')!;
    expect(zuluGroup).toBeDefined();
    expect(zuluGroup.elders).toContain('Gogo Nomsa Khumalo (Mntungwa)');
    expect(zuluGroup.rules.length).toBeGreaterThanOrEqual(2);
    expect(zuluGroup.itemIds.length).toBeGreaterThan(0);

    const kasiGames = SEED_GROUPS.find((g) => g.id === 'grp-kasi-games')!;
    expect(kasiGames.name).toMatch(/Township Indigenous Games/);
    expect(kasiGames.elders).toContain('Bra Sipho (Diepkloof, Soweto)');
  });

  it('loads seed curated collections with grouped cultural items', () => {
    expect(SEED_COLLECTIONS.length).toBeGreaterThanOrEqual(4);
    const feastCol = SEED_COLLECTIONS.find((c) => c.id === 'col-gogo-hearth')!;
    expect(feastCol).toBeDefined();
    expect(feastCol.title).toBe('Gogo Nomsa’s Sunday Feast');
    expect(feastCol.category).toBe('food');
    expect(feastCol.itemIds).toContain('seed-umngqusho');
    expect(feastCol.itemIds).toContain('seed-potjiekos');

    const gamesCol = SEED_COLLECTIONS.find((c) => c.id === 'col-kasi-street-games')!;
    expect(gamesCol.itemIds).toContain('seed-morabaraba');
    expect(gamesCol.itemIds).toContain('seed-diketo');
  });

  it('validates social posts with cultural reactions and praise comments', () => {
    expect(SEED_POSTS.length).toBeGreaterThanOrEqual(4);
    const post = SEED_POSTS[0];
    expect(post.author.clan).toBeDefined();
    expect(post.reactions.respect).toBeGreaterThan(0);
    expect(post.reactions.beads).toBeGreaterThan(0);
    expect(post.reactions.love).toBeGreaterThan(0);
    expect(post.reactions.fire).toBeGreaterThan(0);
    expect(post.attachedItemId).toBeDefined();
    expect(post.comments.length).toBeGreaterThan(0);
    expect(post.comments[0].text).toMatch(/Camagu|Halala|Siyabonga|Shukran/);
  });

  it('verifies 24h story moments with audio notes and author clans', () => {
    expect(SEED_STORIES.length).toBeGreaterThanOrEqual(4);
    const nomsaStory = SEED_STORIES.find((s) => s.id === 'story-nomsa-blessing')!;
    expect(nomsaStory).toBeDefined();
    expect(nomsaStory.author.clan).toBe('Mntungwa');
    expect(nomsaStory.caption).toMatch(/Sawubona/);
  });

  it('awards Heritage Curator badge when user groups 3 items into collections', () => {
    const base = emptyProgress();
    const item1: ArchiveItem = {
      id: 'it-1',
      kind: 'recipe',
      title: 'Umngqusho',
      lang: 'zu',
      description: 'Samp and beans',
      speaker: 'Nomsa',
      region: 'KZN',
      tags: ['food'],
      access: 'public',
      consent: { speakerConsented: true, recordedBy: 'Nomsa', date: '2026-10-01' },
      verification: 'community-endorsed',
      endorsements: 1,
      createdAt: '2026-10-01T10:00:00Z',
      updatedAt: '2026-10-01T10:00:00Z',
      provenance: [],
      origin: 'local',
      collectionIds: ['col-1'],
    };

    // Before grouping 3 items
    const evalBefore = evaluateBadges(base, [item1]);
    expect(evalBefore.earned).not.toContain('curator');

    // After grouping 3 items
    const withGrouped = {
      ...base,
      counters: { ...base.counters, itemsGrouped: 3 },
    };
    const evalAfter = evaluateBadges(withGrouped, [item1]);
    expect(evalAfter.earned).toContain('curator');
  });

  it('awards Kraal Voice badge when user publishes a post', () => {
    const base = emptyProgress();
    const withPost = {
      ...base,
      counters: { ...base.counters, postsCreated: 1 },
    };
    const evalResult = evaluateBadges(withPost, []);
    expect(evalResult.earned).toContain('community-voice');
  });

  it('awards Circle Keeper badge when user joins an indigenous cultural group', () => {
    const base = emptyProgress();
    const withGroup = {
      ...base,
      joinedGroups: ['grp-zulu-lore'],
    };
    const evalResult = evaluateBadges(withGroup, []);
    expect(evalResult.earned).toContain('clan-circle');
  });

  it('supports grouping items bidirectionally (collection itemIds and item collectionIds)', () => {
    const col: HeritageCollection = {
      id: 'col-test',
      title: 'My Sunday Kasi Games',
      description: 'Collection of games',
      emoji: '🎮',
      createdBy: { name: 'Sipho', handle: '@sipho', clan: 'Dlomo' },
      itemIds: ['item-morabaraba', 'item-diketo'],
      isPublic: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const item: ArchiveItem = {
      id: 'item-morabaraba',
      kind: 'game',
      title: 'Morabaraba',
      lang: 'zu',
      description: 'Cow board game',
      speaker: 'Bra Sipho',
      region: 'Gauteng',
      tags: ['game'],
      access: 'public',
      consent: { speakerConsented: true, recordedBy: 'Sipho', date: '2026-10-01' },
      verification: 'community-endorsed',
      endorsements: 1,
      createdAt: '2026-10-01T10:00:00Z',
      updatedAt: '2026-10-01T10:00:00Z',
      provenance: [],
      origin: 'local',
      collectionIds: ['col-test'],
      groupId: 'grp-kasi-games',
    };

    expect(col.itemIds).toContain(item.id);
    expect(item.collectionIds).toContain(col.id);
    expect(item.groupId).toBe('grp-kasi-games');
  });
});
