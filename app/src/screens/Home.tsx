import { useState, useEffect } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import type { CategoryId, ItemKind, SocialPost } from '../types';
import { LANG_BY_CODE } from '../content/languages';
import StoryViewerModal from '../components/StoryViewerModal';
import MakeItemModal from '../components/MakeItemModal';
import GroupItemModal from '../components/GroupItemModal';
import NotificationsModal from '../components/NotificationsModal';
import BeadAvatar from '../components/BeadAvatar';
import FacebookCreatePostModal from '../components/FacebookCreatePostModal';
import MediaModalViewer, { type MediaViewerItem } from '../components/MediaModalViewer';
import { STORY_BY_ID } from '../content/stories';
import { ALL_LIBRARY_WORKS } from '../content/library';
import { GAMES } from '../content/games';

export default function Home() {
  const {
    profile,
    progress,
    posts,
    stories,
    reactToPost,
    addComment,
    toast,
  } = useApp();

  if (!profile) return null;

  // Feed state
  const [feedFilter, setFeedFilter] = useState<'all' | 'ceremonies' | 'stories' | 'literature' | 'food' | 'games' | 'groups' | 'following' | 'trending'>('all');
  const [activeStoryIdx, setActiveStoryIdx] = useState<number | null>(null);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [activeReactionPostId, setActiveReactionPostId] = useState<string | null>(null);
  const [activeMediaItem, setActiveMediaItem] = useState<{ item: MediaViewerItem; mode: 'read' | 'listen' | 'video' } | null>(null);

  // Modals
  const [showMakeModal, setShowMakeModal] = useState(false);
  const [makeModalKind, setMakeModalKind] = useState<ItemKind>('story');
  const [makeModalCategory, setMakeModalCategory] = useState<CategoryId | undefined>(undefined);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [createPostCategory, setCreatePostCategory] = useState<CategoryId | undefined>(undefined);
  const [showNotifications, setShowNotifications] = useState(false);
  const [groupingItem, setGroupingItem] = useState<{ id: string; title: string; kind?: ItemKind } | null>(null);

  // Daily learning & stats
  const lang = LANG_BY_CODE[profile.learningLang];

  useEffect(() => {
    const handleOpenMake = () => {
      setMakeModalKind('story');
      setMakeModalCategory(undefined);
      setShowMakeModal(true);
    };
    window.addEventListener('open-make-modal', handleOpenMake);
    return () => window.removeEventListener('open-make-modal', handleOpenMake);
  }, []);

  // Filter posts
  let displayPosts: SocialPost[] = posts;
  if (feedFilter === 'ceremonies') {
    displayPosts = posts.filter(
      (p) =>
        p.category === 'ceremonies' ||
        p.attachedItemId?.includes('lobola') ||
        p.attachedItemId?.includes('wedding') ||
        p.groupId === 'grp-lobola-weddings'
    );
  } else if (feedFilter === 'stories') {
    displayPosts = posts.filter(
      (p) =>
        p.category === 'stories' ||
        p.attachedItemKind === 'story' ||
        p.category === 'literature' ||
        p.text.toLowerCase().includes('intsomi') ||
        p.text.toLowerCase().includes('folktale') ||
        p.text.toLowerCase().includes('fairytale') ||
        p.attachedItemId?.includes('story')
    );
  } else if (feedFilter === 'literature') {
    displayPosts = posts.filter(
      (p) =>
        p.category === 'literature' ||
        p.attachedItemKind === 'poem' ||
        p.attachedItemKind === 'writing' ||
        p.groupId === 'grp-african-literature'
    );
  } else if (feedFilter === 'food') {
    displayPosts = posts.filter((p) => p.category === 'food' || p.attachedItemKind === 'recipe');
  } else if (feedFilter === 'games') {
    displayPosts = posts.filter((p) => p.category === 'games' || p.attachedItemKind === 'game');
  } else if (feedFilter === 'groups') {
    displayPosts = posts.filter((p) => Boolean(p.groupId));
  } else if (feedFilter === 'following') {
    displayPosts = posts.filter((p) => (progress.following || []).includes(p.author.handle));
  } else if (feedFilter === 'trending') {
    displayPosts = [...posts].sort(
      (a, b) =>
        b.reactions.respect + b.reactions.beads * 2 + b.reactions.love + b.reactions.fire -
        (a.reactions.respect + a.reactions.beads * 2 + a.reactions.love + a.reactions.fire),
    );
  }

  const handleOpenMake = (k: ItemKind, cat?: CategoryId) => {
    setMakeModalKind(k);
    setMakeModalCategory(cat);
    setShowMakeModal(true);
  };

  const toggleComments = (postId: string) => {
    setExpandedComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handlePostComment = (postId: string, text: string) => {
    if (!text.trim()) return;
    addComment(postId, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  const praiseChips = ['Camagu! 🙌', 'Halala! 👏', 'Siyabonga! 🙏', 'Shukran! ❤️', 'Ahe! ☀️', 'Pula! 🌧️'];

  return (
    <>
      <div className="fb-feed-wrapper">
        {/* Facebook Subtle Header Context */}
        <div className="fb-feed-header-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px 10px', fontSize: '0.9rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '1.2rem' }}>🌍</span>
              <span style={{ fontWeight: 800, color: 'var(--fb-text)', fontSize: '1.05rem' }}>
                The Kraal (Lekgotla)
              </span>
              <span style={{ color: 'var(--fb-muted)' }}>·</span>
              <h1 className="fb-greeting-heading" style={{ color: 'var(--fb-muted)', fontWeight: 600, fontSize: '0.9rem', margin: 0 }}>
                {lang.greeting}, {profile.name}!
              </h1>
            </div>
            <span className="small muted block" style={{ fontSize: '0.82rem' }}>
              Our living South African cultural feed
            </span>
          </div>
          <span className="chip small" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700, fontSize: '0.78rem', padding: '3px 10px' }}>
            {lang.name} Focus
          </span>
        </div>

        {/* Facebook Stories Reel */}
        <section className="fb-card fb-stories-container">
          <div className="stories-scroll-track fb-stories-reel">
            {/* Create Story Card (Card 1) */}
            <div
              className="fb-story-card create-story-card"
              onClick={() => handleOpenMake('story')}
              role="button"
              title="Add Your Story"
            >
              <div className="fb-create-story-top">
                <BeadAvatar grid={progress.avatar} size={48} />
              </div>
              <div className="fb-create-story-btn">＋</div>
              <div className="fb-create-story-bottom">
                <b>Your Story</b>
              </div>
            </div>

            {/* Seeded Community Stories */}
            {stories.map((st, idx) => (
              <div
                key={st.id}
                className="fb-story-card community-story-card"
                onClick={() => setActiveStoryIdx(idx)}
                role="button"
                style={{
                  background:
                    idx % 2 === 0
                      ? 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(122,46,14,0.9) 100%), #7a2e0e'
                      : 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(196,81,31,0.9) 100%), #c4511f',
                }}
              >
                <div className="fb-story-author-badge">
                  <span className="fb-story-avatar-emoji">{st.author.avatarEmoji}</span>
                </div>
                <div className="fb-story-name-label">
                  <span>{st.author.name.split(' ')[0]}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Facebook "What's on your mind?" Composer Box */}
        <section className="fb-card fb-composer-card">
          <div
            className="fb-composer-top"
            onClick={() => {
              setCreatePostCategory(undefined);
              setShowCreatePostModal(true);
            }}
            role="button"
          >
            <BeadAvatar grid={progress.avatar} size={42} />
            <div className="fb-composer-fake-input">
              <span>What's on your mind, {profile.name}? Share a story, recipe, game, or clan praise…</span>
            </div>
          </div>
          <div className="fb-divider" style={{ margin: '8px 0' }} />
          <div className="fb-composer-actions">
            <button
              className="fb-action-btn"
              onClick={() => handleOpenMake('story', 'ceremonies')}
            >
              <span className="fb-btn-icon" style={{ color: '#b91c1c' }}>💍</span>
              <span>Lobola & Wedding</span>
            </button>
            <button
              className="fb-action-btn"
              onClick={() => handleOpenMake('writing', 'literature')}
            >
              <span className="fb-btn-icon" style={{ color: '#1d4ed8' }}>📚</span>
              <span>Book / Novel</span>
            </button>
            <button
              className="fb-action-btn"
              onClick={() => handleOpenMake('recipe', 'food')}
            >
              <span className="fb-btn-icon" style={{ color: '#d97706' }}>🍲</span>
              <span>Food & Recipe</span>
            </button>
            <button
              className="fb-action-btn"
              onClick={() => handleOpenMake('game', 'games')}
            >
              <span className="fb-btn-icon" style={{ color: '#7c3aed' }}>🎮</span>
              <span>Play</span>
            </button>
            <button
              className="fb-action-btn"
              onClick={() => handleOpenMake('poem', 'literature')}
            >
              <span className="fb-btn-icon" style={{ color: '#9333ea' }}>📜</span>
              <span>Praise Poem</span>
            </button>
            <button
              className="fb-action-btn"
              onClick={() => handleOpenMake('picture', 'crafts')}
            >
              <span className="fb-btn-icon" style={{ color: '#059669' }}>📸</span>
              <span>Photo / Media</span>
            </button>
            <button className="fb-action-btn primary-action" onClick={() => handleOpenMake('story')}>
              <span className="fb-btn-icon" style={{ color: '#f57c00' }}>＋</span>
              <span>＋ Make Item</span>
            </button>
          </div>
        </section>

        {/* Feed Filter Tabs */}
        <div className="fb-feed-filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            className={`fb-filter-tab ${feedFilter === 'all' ? 'active' : ''}`}
            onClick={() => setFeedFilter('all')}
          >
            🌟 All Posts
          </button>
          <button
            className={`fb-filter-tab ${feedFilter === 'stories' ? 'active' : ''}`}
            onClick={() => setFeedFilter('stories')}
          >
            📖 Folktales & Intsomi
          </button>
          <button
            className={`fb-filter-tab ${feedFilter === 'ceremonies' ? 'active' : ''}`}
            onClick={() => setFeedFilter('ceremonies')}
          >
            💍 Lobola & Weddings
          </button>
          <button
            className={`fb-filter-tab ${feedFilter === 'literature' ? 'active' : ''}`}
            onClick={() => setFeedFilter('literature')}
          >
            📚 Books & Poetry
          </button>
          <button
            className={`fb-filter-tab ${feedFilter === 'food' ? 'active' : ''}`}
            onClick={() => setFeedFilter('food')}
          >
            🍲 Food & Recipes
          </button>
          <button
            className={`fb-filter-tab ${feedFilter === 'games' ? 'active' : ''}`}
            onClick={() => setFeedFilter('games')}
          >
            🎮 Games & Play
          </button>
          <button
            className={`fb-filter-tab ${feedFilter === 'groups' ? 'active' : ''}`}
            onClick={() => setFeedFilter('groups')}
          >
            👥 Communities
          </button>
          <button
            className={`fb-filter-tab ${feedFilter === 'following' ? 'active' : ''}`}
            onClick={() => setFeedFilter('following')}
          >
            ⭐ Following
          </button>
          <button
            className={`fb-filter-tab ${feedFilter === 'trending' ? 'active' : ''}`}
            onClick={() => setFeedFilter('trending')}
          >
            🔥 Trending
          </button>
        </div>

        {/* ========================================================= MULTI-MODAL QUICK DISCOVER STRIP */}
        <div className="fb-card" style={{ padding: '14px 16px', background: '#fff' }}>
          <div className="row between items-center wrap-sm" style={{ marginBottom: 10 }}>
            <div>
              <b style={{ fontSize: '0.96rem', color: 'var(--fb-primary)' }}>
                📖 Fireside Stories, Classic/Modern Books & Indigenous Games
              </b>
              <span className="small muted" style={{ display: 'block' }}>
                Read or listen using your device voice. Video is available only where a recording has been supplied.
              </span>
            </div>
            <div className="row gap-xs">
              <button className="btn small" onClick={() => go('stories')}>
                All Stories ›
              </button>
              <button className="btn small" onClick={() => go('library')}>
                All Books ›
              </button>
              <button className="btn small" onClick={() => go('games')}>
                All Games ›
              </button>
            </div>
          </div>

          <div
            className="chip-row"
            style={{
              gap: 12,
              overflowX: 'auto',
              paddingBottom: 6,
            }}
          >
            {/* 1. uHlakanyana (Intsomi) */}
            <div
              style={{
                minWidth: 200,
                flexShrink: 0,
                border: '1px solid var(--fb-border)',
                borderRadius: 8,
                padding: '10px 12px',
                background: '#fafafa',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div className="row between items-center">
                <span style={{ fontSize: '1.4rem' }}>🔥</span>
                <span className="tag small" style={{ background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
                  Intsomi
                </span>
              </div>
              <b style={{ fontSize: '0.9rem', lineHeight: 1.2 }}>uHlakanyana the Clever</b>
              <span className="tiny muted">isiXhosa / isiZulu Epic</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4, marginTop: 4 }}>
                <button
                  className="btn small"
                  onClick={() => go('stories/hlakanyana')}
                  style={{ padding: '4px 2px', fontSize: '0.75rem' }}
                >
                  📖 Read
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const s = STORY_BY_ID['hlakanyana'];
                    if (s) {
                      setActiveMediaItem({
                        item: {
                          id: s.id,
                          title: s.title,
                          category: 'intsomi',
                          origin: s.origin,
                          emoji: s.emoji,
                          coverColor: '#b91c1c',
                          paragraphs: s.body,
                          moral: s.moral,
                          audioNarration: s.audioNarration,
                          videoDemonstration: s.videoDemonstration,
                          questions: s.questions,
                        },
                        mode: 'listen',
                      });
                    }
                  }}
                  style={{ padding: '4px 2px', fontSize: '0.75rem', background: '#fef3c7', color: '#92400e' }}
                >
                  🎧 Listen
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const s = STORY_BY_ID['hlakanyana'];
                    if (s) {
                      setActiveMediaItem({
                        item: {
                          id: s.id,
                          title: s.title,
                          category: 'intsomi',
                          origin: s.origin,
                          emoji: s.emoji,
                          coverColor: '#b91c1c',
                          paragraphs: s.body,
                          moral: s.moral,
                          audioNarration: s.audioNarration,
                          videoDemonstration: s.videoDemonstration,
                          questions: s.questions,
                        },
                        mode: 'video',
                      });
                    }
                  }}
                  style={{ padding: '4px 2px', fontSize: '0.75rem', background: '#fee2e2', color: '#991b1b' }}
                >
                  📹 Video
                </button>
              </div>
            </div>

            {/* 2. Tselane and Dimo (Fairytale) */}
            <div
              style={{
                minWidth: 200,
                flexShrink: 0,
                border: '1px solid var(--fb-border)',
                borderRadius: 8,
                padding: '10px 12px',
                background: '#fafafa',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div className="row between items-center">
                <span style={{ fontSize: '1.4rem' }}>🧚</span>
                <span className="tag small" style={{ background: '#fce7f3', color: '#9d174d', fontWeight: 700 }}>
                  Fairytale
                </span>
              </div>
              <b style={{ fontSize: '0.9rem', lineHeight: 1.2 }}>Tselane le Dimo</b>
              <span className="tiny muted">Basotho / Batswana Tsomo</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4, marginTop: 4 }}>
                <button
                  className="btn small"
                  onClick={() => go('stories/tselane-and-dimo')}
                  style={{ padding: '4px 2px', fontSize: '0.75rem' }}
                >
                  📖 Read
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const s = STORY_BY_ID['tselane-and-dimo'];
                    if (s) {
                      setActiveMediaItem({
                        item: {
                          id: s.id,
                          title: s.title,
                          category: 'fairytale',
                          origin: s.origin,
                          emoji: s.emoji,
                          coverColor: '#c2410c',
                          paragraphs: s.body,
                          moral: s.moral,
                          audioNarration: s.audioNarration,
                          videoDemonstration: s.videoDemonstration,
                          questions: s.questions,
                        },
                        mode: 'listen',
                      });
                    }
                  }}
                  style={{ padding: '4px 2px', fontSize: '0.75rem', background: '#fef3c7', color: '#92400e' }}
                >
                  🎧 Listen
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const s = STORY_BY_ID['tselane-and-dimo'];
                    if (s) {
                      setActiveMediaItem({
                        item: {
                          id: s.id,
                          title: s.title,
                          category: 'fairytale',
                          origin: s.origin,
                          emoji: s.emoji,
                          coverColor: '#c2410c',
                          paragraphs: s.body,
                          moral: s.moral,
                          audioNarration: s.audioNarration,
                          videoDemonstration: s.videoDemonstration,
                          questions: s.questions,
                        },
                        mode: 'video',
                      });
                    }
                  }}
                  style={{ padding: '4px 2px', fontSize: '0.75rem', background: '#fee2e2', color: '#991b1b' }}
                >
                  📹 Video
                </button>
              </div>
            </div>

            {/* 3. Steve Biko - I Write What I Like (Modern Book) */}
            <div
              style={{
                minWidth: 200,
                flexShrink: 0,
                border: '1px solid var(--fb-border)',
                borderRadius: 8,
                padding: '10px 12px',
                background: '#fafafa',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div className="row between items-center">
                <span style={{ fontSize: '1.4rem' }}>✊🏿</span>
                <span className="tag small" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
                  Modern Book
                </span>
              </div>
              <b style={{ fontSize: '0.9rem', lineHeight: 1.2 }}>I Write What I Like</b>
              <span className="tiny muted">Steve Biko (1978)</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4, marginTop: 4 }}>
                <button
                  className="btn small"
                  onClick={() => go('read/biko-i-write/c1')}
                  style={{ padding: '4px 2px', fontSize: '0.75rem' }}
                >
                  📖 Read
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const w = ALL_LIBRARY_WORKS.find((x) => x.id === 'biko-i-write');
                    if (w) {
                      setActiveMediaItem({
                        item: {
                          id: w.id,
                          title: w.title,
                          author: w.author,
                          category: 'book',
                          year: w.year,
                          emoji: w.emoji,
                          coverColor: w.coverColor,
                          lang: w.lang,
                          paragraphs: w.chapters[0]?.paragraphs ?? [w.blurb],
                          chapters: w.chapters.map((c) => ({
                            id: c.id,
                            title: c.title,
                            paragraphs: c.paragraphs,
                          })),
                          audioNarration: w.audioNarration,
                          videoDemonstration: w.videoDemonstration,
                        },
                        mode: 'listen',
                      });
                    }
                  }}
                  style={{ padding: '4px 2px', fontSize: '0.75rem', background: '#fef3c7', color: '#92400e' }}
                >
                  🎧 Listen
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const w = ALL_LIBRARY_WORKS.find((x) => x.id === 'biko-i-write');
                    if (w) {
                      setActiveMediaItem({
                        item: {
                          id: w.id,
                          title: w.title,
                          author: w.author,
                          category: 'book',
                          year: w.year,
                          emoji: w.emoji,
                          coverColor: w.coverColor,
                          lang: w.lang,
                          paragraphs: w.chapters[0]?.paragraphs ?? [w.blurb],
                          chapters: w.chapters.map((c) => ({
                            id: c.id,
                            title: c.title,
                            paragraphs: c.paragraphs,
                          })),
                          audioNarration: w.audioNarration,
                          videoDemonstration: w.videoDemonstration,
                        },
                        mode: 'video',
                      });
                    }
                  }}
                  style={{ padding: '4px 2px', fontSize: '0.75rem', background: '#fee2e2', color: '#991b1b' }}
                >
                  📹 Video
                </button>
              </div>
            </div>

            {/* 4. Morabaraba (Indigenous Game) */}
            <div
              style={{
                minWidth: 200,
                flexShrink: 0,
                border: '1px solid var(--fb-border)',
                borderRadius: 8,
                padding: '10px 12px',
                background: '#fafafa',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div className="row between items-center">
                <span style={{ fontSize: '1.4rem' }}>🐄</span>
                <span className="tag small" style={{ background: '#e0e7ff', color: '#1e40af', fontWeight: 700 }}>
                  DSAC Game
                </span>
              </div>
              <b style={{ fontSize: '0.9rem', lineHeight: 1.2 }}>Morabaraba (Umlabalaba)</b>
              <span className="tiny muted">12-Cow Board Strategy</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4, marginTop: 4 }}>
                <button
                  className="btn small"
                  onClick={() => go('games/morabaraba')}
                  style={{ padding: '4px 2px', fontSize: '0.75rem' }}
                >
                  📖 Rules
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const g = GAMES.find((x) => x.id === 'morabaraba');
                    if (g) {
                      setActiveMediaItem({
                        item: {
                          id: g.id,
                          title: g.name,
                          nativeTitle: g.names[0],
                          subtitle: g.names.join(' · '),
                          category: 'game',
                          origin: g.origin,
                          emoji: g.emoji,
                          coverColor: '#9e3d1b',
                          paragraphs: [
                            `Origin: ${g.origin}`,
                            `Goal: ${g.goal}`,
                            `Equipment: ${g.equipment.join(', ')}`,
                            `Rules:\n${g.steps.join('\n')}`,
                            `Winning: ${g.winning}`,
                          ],
                          rules: {
                            players: g.players,
                            where: g.where,
                            goal: g.goal,
                            setup: g.setup,
                            steps: g.steps,
                            winning: g.winning,
                          },
                          digitalGameId: g.digital,
                          audioNarration: { durationSec: 105, speaker: 'Morabaraba Master', ambientSound: 'drums' },
                          videoDemonstration: {
                            durationSec: 120,
                            title: 'Morabaraba Traditional Demonstration',
                            scenes: [
                              { id: 's1', title: 'Setting the Board', narration: 'Herdboy origins and the 24 sacred intersections.', characterName: 'Elder', visualBackground: 'kraal', animationType: 'pulse', durationSec: 40 },
                              { id: 's2', title: 'Placing & Mills', narration: 'Forming rows of three to shoot opposing cows.', characterName: 'Champion', visualBackground: 'village', animationType: 'bounce', durationSec: 40 },
                            ],
                          },
                        },
                        mode: 'listen',
                      });
                    }
                  }}
                  style={{ padding: '4px 2px', fontSize: '0.75rem', background: '#fef3c7', color: '#92400e' }}
                >
                  🎧 Listen
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    const g = GAMES.find((x) => x.id === 'morabaraba');
                    if (g) {
                      setActiveMediaItem({
                        item: {
                          id: g.id,
                          title: g.name,
                          nativeTitle: g.names[0],
                          subtitle: g.names.join(' · '),
                          category: 'game',
                          origin: g.origin,
                          emoji: g.emoji,
                          coverColor: '#9e3d1b',
                          paragraphs: [
                            `Origin: ${g.origin}`,
                            `Goal: ${g.goal}`,
                            `Equipment: ${g.equipment.join(', ')}`,
                            `Rules:\n${g.steps.join('\n')}`,
                            `Winning: ${g.winning}`,
                          ],
                          rules: {
                            players: g.players,
                            where: g.where,
                            goal: g.goal,
                            setup: g.setup,
                            steps: g.steps,
                            winning: g.winning,
                          },
                          digitalGameId: g.digital,
                          audioNarration: { durationSec: 105, speaker: 'Morabaraba Master', ambientSound: 'drums' },
                          videoDemonstration: {
                            durationSec: 120,
                            title: 'Morabaraba Traditional Demonstration',
                            scenes: [
                              { id: 's1', title: 'Setting the Board', narration: 'Herdboy origins and the 24 sacred intersections.', characterName: 'Elder', visualBackground: 'kraal', animationType: 'pulse', durationSec: 40 },
                              { id: 's2', title: 'Placing & Mills', narration: 'Forming rows of three to shoot opposing cows.', characterName: 'Champion', visualBackground: 'village', animationType: 'bounce', durationSec: 40 },
                            ],
                          },
                        },
                        mode: 'video',
                      });
                    }
                  }}
                  style={{ padding: '4px 2px', fontSize: '0.75rem', background: '#fee2e2', color: '#991b1b' }}
                >
                  📹 Video
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Social Feed Posts Stream */}
        <div className="fb-posts-stream">
          {displayPosts.map((post) => {
            const showComments = expandedComments[post.id];
            const currentInput = commentInputs[post.id] || '';
            const totalReactions =
              post.reactions.respect + post.reactions.beads + post.reactions.love + post.reactions.fire;

            return (
              <article key={post.id} className="fb-card fb-post-card">
                {/* Post Header */}
                <header className="fb-post-header">
                  <div
                    className="fb-post-author-link"
                    onClick={() => go(`user/${post.author.handle}`)}
                    role="button"
                  >
                    <div className="fb-author-avatar-circle">
                      <span>{post.author.avatarEmoji}</span>
                    </div>
                    <div className="fb-post-author-meta">
                      <div className="row gap-xs items-center">
                        <b className="fb-author-name">{post.author.name}</b>
                        {post.author.clan && <span className="isiduko-badge">{post.author.clan}</span>}
                      </div>
                      <span className="fb-post-subtime">
                        {post.groupName ? `👥 in ${post.groupName} · ` : ''}
                        {new Date(post.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                        {' · 🌐 Public'}
                      </span>
                    </div>
                  </div>
                  <div className="fb-post-options">
                    <button
                      className="icon-btn fb-dots-btn"
                      onClick={() =>
                        setGroupingItem({
                          id: post.attachedItemId || post.id,
                          title: post.attachedItemTitle || post.text.slice(0, 30),
                          kind: post.attachedItemKind,
                        })
                      }
                      title="Save or group item"
                    >
                      •••
                    </button>
                  </div>
                </header>

                {/* Post Content */}
                <div className="fb-post-body">
                  <p className="fb-post-text">{post.text}</p>

                  {/* Attached Media Cards */}
                  {post.media?.url && post.media.type === 'image' && (
                    <div className="fb-media-container">
                      <img
                        src={post.media.url}
                        alt="Heritage artifact"
                        className="fb-media-image"
                        loading="lazy"
                      />
                    </div>
                  )}

                  {(post.category === 'ceremonies' || post.attachedItemId?.includes('lobola') || post.attachedItemId?.includes('wedding')) && (
                    <div
                      className="fb-attached-item-card ceremony-theme"
                      onClick={() => go(post.attachedItemId ? `ceremonies` : 'ceremonies')}
                      role="button"
                      style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}
                    >
                      <span className="fb-attached-emoji" style={{ fontSize: '1.6rem' }}>💍</span>
                      <div className="grow">
                        <b style={{ color: '#9f1239' }}>{post.attachedItemTitle || 'Lobola & Marriage Protocol'}</b>
                        <p className="small muted" style={{ margin: '2px 0 0' }}>
                          {post.attachedItemExcerpt || 'Customary steps, respect rules, and attire guide · Click to view'}
                        </p>
                      </div>
                      <span className="chip small" style={{ background: '#b3261e', color: '#fff', fontWeight: 600 }}>
                        View Protocol →
                      </span>
                    </div>
                  )}

                  {(post.category === 'literature' || post.attachedItemKind === 'writing' || post.attachedItemKind === 'poem') && (
                    <div
                      className="fb-attached-item-card literature-theme"
                      onClick={() => go(post.attachedItemId ? `read/${post.attachedItemId}` : 'library')}
                      role="button"
                      style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}
                    >
                      <span className="fb-attached-emoji" style={{ fontSize: '1.6rem' }}>{post.attachedItemKind === 'poem' ? '📜' : '📚'}</span>
                      <div className="grow">
                        <b style={{ color: '#1e40af' }}>{post.attachedItemTitle || 'Classic African Literature / Poem'}</b>
                        <p className="small muted" style={{ margin: '2px 0 0' }}>
                          {post.attachedItemExcerpt || 'Read chapters, praise poems and oral verses in the Heritage Reader'}
                        </p>
                      </div>
                      <span className="chip small" style={{ background: '#1d4ed8', color: '#fff', fontWeight: 600 }}>
                        Read Work →
                      </span>
                    </div>
                  )}

                  {post.attachedItemKind === 'recipe' && (
                    <div
                      className="fb-attached-item-card recipe-theme"
                      onClick={() => go(post.attachedItemId ? `item/${post.attachedItemId}` : 'kitchen')}
                      role="button"
                    >
                      <span className="fb-attached-emoji">🍲</span>
                      <div className="grow">
                        <b>{post.attachedItemTitle || 'Traditional Dish'}</b>
                        <p className="small muted">Authentic South African recipe · Click to view Cook Mode</p>
                      </div>
                      <span className="chip small">View Recipe →</span>
                    </div>
                  )}

                  {(post.attachedItemKind === 'game' || post.category === 'games') && (
                    <div
                      className="fb-attached-item-card game-theme"
                      onClick={() => go(post.attachedItemId ? `games/${post.attachedItemId}` : 'games')}
                      role="button"
                      style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}
                    >
                      <span className="fb-attached-emoji" style={{ fontSize: '1.6rem' }}>🎮</span>
                      <div className="grow">
                        <b style={{ color: '#6d28d9' }}>{post.attachedItemTitle || 'Indigenous Game / Simulator'}</b>
                        <p className="small muted" style={{ margin: '2px 0 0' }}>{post.attachedItemExcerpt || 'Rules, steps, and interactive simulator · Click to play'}</p>
                      </div>
                      <span className="chip small" style={{ background: '#7c3aed', color: '#fff', fontWeight: 600 }}>Play Game →</span>
                    </div>
                  )}

                  {post.media?.type === 'audio' && (
                    <div className="fb-attached-audio-card">
                      <div className="row between items-center">
                        <div className="row gap-xs items-center">
                          <span className="audio-icon">🎙️</span>
                          <div>
                            <b>Audio attachment</b>
                            <span className="small muted block">{post.media.url || post.media.dataUrl ? 'Recorded audio' : 'No recording available'}</span>
                          </div>
                        </div>
                        {post.media.durationSec != null && <span className="badge small">{post.media.durationSec}s</span>}
                      </div>
                      {(post.media.url || post.media.dataUrl) && <audio controls preload="metadata" src={post.media.dataUrl || post.media.url} style={{ width: '100%', marginTop: 8 }} />}
                    </div>
                  )}
                </div>

                {/* Engagement Stats Row */}
                <div className="fb-engagement-stats">
                  <div className="fb-reactions-stack">
                    <span className="fb-emoji-bubble">👏</span>
                    <span className="fb-emoji-bubble">💎</span>
                    <span className="fb-emoji-bubble">❤️</span>
                    <span className="fb-reactions-count">{totalReactions}</span>
                  </div>
                  <div className="fb-comments-shares-count">
                    <span onClick={() => toggleComments(post.id)} role="button">
                      {post.comments?.length || 0} comments
                    </span>
                    <span> · </span>
                    <span>{post.shares || 0} shares</span>
                  </div>
                </div>

                <div className="fb-divider" />

                {/* Facebook Action Bar */}
                <div className="fb-action-bar" style={{ position: 'relative' }}>
                  <div
                    style={{ position: 'relative', flex: 1, display: 'flex' }}
                    onMouseEnter={() => setActiveReactionPostId(post.id)}
                    onMouseLeave={() => setActiveReactionPostId(null)}
                  >
                    {activeReactionPostId === post.id && (
                      <div
                        className="fb-reactions-hover-popover"
                        style={{
                          position: 'absolute',
                          top: -46,
                          left: 4,
                          backgroundColor: '#ffffff',
                          borderRadius: 24,
                          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)',
                          padding: '4px 8px',
                          display: 'flex',
                          gap: 6,
                          zIndex: 20,
                          border: '1px solid #ced0d4',
                        }}
                      >
                        {[
                          { type: 'respect', emoji: '👏', label: 'Respect' },
                          { type: 'beads', emoji: '💎', label: 'Beads' },
                          { type: 'love', emoji: '❤️', label: 'Love' },
                          { type: 'fire', emoji: '🔥', label: 'Fire' },
                        ].map((r) => (
                          <button
                            key={r.type}
                            onClick={(e) => {
                              e.stopPropagation();
                              reactToPost(post.id, r.type as never);
                              setActiveReactionPostId(null);
                            }}
                            title={r.label}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              fontSize: '1.3rem',
                              cursor: 'pointer',
                              padding: '2px 4px',
                              transition: 'transform 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.35)')}
                            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                          >
                            {r.emoji}
                          </button>
                        ))}
                      </div>
                    )}
                    <button
                      className={`fb-action-bar-btn ${post.userReactions?.includes('respect') ? 'active-respect' : ''}`}
                      onClick={() => reactToPost(post.id, 'respect')}
                      title="Ukuhlonipha (Respect)"
                      style={{ width: '100%' }}
                    >
                      <span>👏</span>
                      <span>Respect</span>
                    </button>
                  </div>

                  <button
                    className={`fb-action-bar-btn ${post.userReactions?.includes('beads') ? 'active-bead' : ''}`}
                    onClick={() => reactToPost(post.id, 'beads')}
                    title="Gift Ubuhlalu (Heritage Beads)"
                  >
                    <span>💎</span>
                    <span>Beads</span>
                  </button>

                  <button
                    className="fb-action-bar-btn"
                    onClick={() => toggleComments(post.id)}
                  >
                    <span>💬</span>
                    <span>💬 {post.comments?.length || 0}</span>
                  </button>

                  <button
                    className="fb-action-bar-btn"
                    onClick={() =>
                      setGroupingItem({
                        id: post.attachedItemId || post.id,
                        title: post.attachedItemTitle || post.text.slice(0, 30),
                        kind: post.attachedItemKind,
                      })
                    }
                    title="Save to Collection"
                  >
                    <span>📁</span>
                    <span>Save</span>
                  </button>

                  <button
                    className="fb-action-bar-btn"
                    onClick={() => toast('Post shared to your circle!', '↗️')}
                    title="Share / Repost"
                  >
                    <span>↗️</span>
                    <span>Share</span>
                  </button>
                </div>

                {/* Comments Section */}
                {showComments && (
                  <div className="fb-comments-section">
                    <div className="fb-divider" />
                    {/* Cultural Praise Chips */}
                    <div className="fb-praise-chips-strip">
                      {praiseChips.map((chip) => (
                        <button
                          key={chip}
                          className="chip small fb-praise-chip"
                          onClick={() => handlePostComment(post.id, chip)}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    {/* Comments List */}
                    <div className="fb-comments-list">
                      {post.comments?.map((c) => (
                        <div key={c.id} className="fb-comment-row">
                          <span className="fb-comment-avatar">{c.author.avatarEmoji || '👤'}</span>
                          <div className="fb-comment-bubble">
                            <div className="fb-comment-header">
                              <b className="fb-comment-author">{c.author.name}</b>
                              {c.author.clan && <span className="small muted"> · {c.author.clan}</span>}
                            </div>
                            <p className="fb-comment-text">{c.text}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Comment Input Box */}
                    <form
                      className="fb-comment-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        handlePostComment(post.id, currentInput);
                      }}
                    >
                      <BeadAvatar grid={progress.avatar} size={32} />
                      <div className="fb-comment-input-wrapper">
                        <input
                          type="text"
                          placeholder="Write a comment with respect or praise…"
                          value={currentInput}
                          onChange={(e) =>
                            setCommentInputs({ ...commentInputs, [post.id]: e.target.value })
                          }
                          className="fb-comment-input"
                        />
                        <button type="submit" className="fb-comment-send-btn" disabled={!currentInput.trim()}>
                          Send
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      {showCreatePostModal && (
        <FacebookCreatePostModal
          isOpen={true}
          onClose={() => setShowCreatePostModal(false)}
          defaultCategory={createPostCategory}
        />
      )}

      {showMakeModal && (
        <MakeItemModal
          isOpen={true}
          onClose={() => setShowMakeModal(false)}
          defaultKind={makeModalKind}
          defaultCategory={makeModalCategory}
        />
      )}

      {activeStoryIdx !== null && (
        <StoryViewerModal
          stories={stories}
          initialIndex={activeStoryIdx}
          isOpen={true}
          onClose={() => setActiveStoryIdx(null)}
        />
      )}

      {groupingItem && (
        <GroupItemModal
          item={{ id: groupingItem.id, title: groupingItem.title, kind: groupingItem.kind }}
          isOpen={true}
          onClose={() => setGroupingItem(null)}
        />
      )}

      {showNotifications && (
        <NotificationsModal isOpen={true} onClose={() => setShowNotifications(false)} />
      )}

      {activeMediaItem && (
        <MediaModalViewer
          isOpen={true}
          onClose={() => setActiveMediaItem(null)}
          item={activeMediaItem.item}
          initialMode={activeMediaItem.mode}
        />
      )}
    </>
  );
}
