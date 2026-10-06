import { useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import type { ItemKind, SocialPost } from '../types';
import { LANG_BY_CODE } from '../content/languages';
import { PROVERBS } from '../content/stories';
import { UNITS, phrasesFor } from '../content/phrases';
import { dayKey } from '../lib/ids';
import { displayStreak, duePhrases, levelFor } from '../lib/progress';
import ProgressRing from '../components/ProgressRing';
import { QUEST_BEADS, canOpenChest, claimQuest, openChest, questStatus, repairInfo } from '../lib/engage';
import { dailyPrompt, monthTheme, upcoming } from '../lib/calendar';
import { puzzleKey } from '../lib/puzzle';
import StoryViewerModal from '../components/StoryViewerModal';
import MakeItemModal from '../components/MakeItemModal';
import GroupItemModal from '../components/GroupItemModal';
import NotificationsModal from '../components/NotificationsModal';

export default function Feed() {
  const {
    profile,
    progress,
    posts,
    stories,
    notifications,
    chatThreads,
    reactToPost,
    addComment,
    toggleFollow,
    update,
    toast,
  } = useApp();

  if (!profile) return null;

  // Active Feed tab
  const [feedTab, setFeedTab] = useState<'foryou' | 'groups' | 'following' | 'trending' | 'path'>('foryou');
  const [activeStoryIdx, setActiveStoryIdx] = useState<number | null>(null);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Modals
  const [showMakeModal, setShowMakeModal] = useState(false);
  const [makeModalKind, setMakeModalKind] = useState<ItemKind>('story');
  const [showNotifications, setShowNotifications] = useState(false);
  const [groupingItem, setGroupingItem] = useState<{ id: string; title: string; kind?: ItemKind } | null>(null);

  // Daily Path / Quest data
  const lang = LANG_BY_CODE[profile.learningLang];
  const todayXp = progress.xpByDay[dayKey()] ?? 0;
  const lvl = levelFor(progress.xp);
  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const proverb = PROVERBS[dayIndex % PROVERBS.length];
  const nextUnit = UNITS.find((u) => !progress.completedUnits[`${lang.code}:${u.id}`]) ?? UNITS[0];
  const due = duePhrases(progress, phrasesFor(lang.code));
  const quests = questStatus(progress);
  const chestReady = canOpenChest(progress);
  const chestOpened = progress.quests?.day === dayKey() && progress.quests.chest;
  const prompt = dailyPrompt();
  const theme = monthTheme();
  const nextDay = upcoming(dayKey(), 1)[0];
  const igama = progress.puzzles?.[puzzleKey(dayKey(), lang.code)];
  const streakNow = displayStreak(progress);
  const atRisk = streakNow > 0 && todayXp === 0;
  const repair = repairInfo(progress);

  const claim = (id: string) => {
    update((p) => claimQuest(p, id));
    toast(`+${QUEST_BEADS} beads`, '📿');
  };

  const chest = () => {
    let reward = { beads: 0, freeze: false };
    update((p) => {
      const r = openChest(p);
      reward = r.reward;
      return r.progress;
    });
    toast(`Chest opened: +${reward.beads} beads${reward.freeze ? ' and a streak freeze!' : ''}`, '🎁');
  };

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadChats = chatThreads.reduce((s, c) => s + c.unread, 0);

  // Filter posts based on active tab
  let filteredPosts: SocialPost[] = posts;
  if (feedTab === 'groups') {
    filteredPosts = posts.filter((p) => Boolean(p.groupId));
  } else if (feedTab === 'following') {
    filteredPosts = posts.filter((p) => (progress.following || []).includes(p.author.handle));
  } else if (feedTab === 'trending') {
    filteredPosts = [...posts].sort(
      (a, b) =>
        (b.reactions.respect + b.reactions.beads * 2 + b.reactions.love + b.reactions.fire) -
        (a.reactions.respect + a.reactions.beads * 2 + a.reactions.love + a.reactions.fire),
    );
  }

  const handleOpenMake = (k: ItemKind) => {
    setMakeModalKind(k);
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

  const handleSharePost = (_post: SocialPost) => {
    toast('Post link copied! Shared to your community circle.', '🔁');
  };

  const praiseChips = ['Camagu! 🙌', 'Halala! 👏', 'Siyabonga! 🙏', 'Shukran! ❤️', 'Ahe! ☀️', 'Pula! 🌧️'];

  return (
    <div className="stack feed-screen">
      {/* Feed Topbar Actions */}
      <div className="row between items-center feed-top-actions">
        <div>
          <h2 className="kraal-title">🌍 The Kraal (Lekgotla)</h2>
          <p className="muted small">Our living South African cultural feed</p>
        </div>
        <div className="row gap-xs items-center">
          <button
            className="icon-btn notif-bell-btn"
            onClick={() => setShowNotifications(true)}
            title="Notifications"
            aria-label="Notifications"
          >
            🔔
            {unreadNotifs > 0 && <span className="badge-dot notif-counter">{unreadNotifs}</span>}
          </button>
          <button
            className="icon-btn chat-icon-btn"
            onClick={() => go('messages')}
            title="Fireplace Chit-Chat"
            aria-label="Messages"
          >
            💬
            {unreadChats > 0 && <span className="badge-dot notif-counter">{unreadChats}</span>}
          </button>
          <button className="btn primary small" onClick={() => handleOpenMake('story')}>
            ＋ Make Item
          </button>
        </div>
      </div>

      {/* Stories Carousel */}
      <section className="stories-carousel-strip">
        <div className="stories-scroll-track">
          {/* Add Story Button */}
          <div className="story-bubble-wrap" onClick={() => handleOpenMake('story')} role="button">
            <div className="story-ring add-ring">
              <span className="story-avatar-char">＋</span>
            </div>
            <span className="story-user-label">Your Story</span>
          </div>

          {/* Seeded Community Stories */}
          {stories.map((st, idx) => (
            <div
              key={st.id}
              className="story-bubble-wrap"
              onClick={() => setActiveStoryIdx(idx)}
              role="button"
            >
              <div className="story-ring active-ring">
                <span className="story-avatar-char">{st.author.avatarEmoji}</span>
              </div>
              <span className="story-user-label">{st.author.name.split(' ')[0]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Post Composer Card */}
      <section className="card post-composer-card">
        <div className="row gap-sm items-center" onClick={() => handleOpenMake('story')} role="button">
          <span className="big-emoji">{profile.avatarEmoji || '👤'}</span>
          <div className="composer-fake-input grow">
            <span>Share a story, recipe, game, poem or recording, {profile.name}…</span>
          </div>
        </div>
        <div className="composer-shortcuts row between">
          <button className="btn text-btn small" onClick={() => handleOpenMake('story')}>
            <span>📝</span> Story
          </button>
          <button className="btn text-btn small" onClick={() => handleOpenMake('recipe')}>
            <span>🍲</span> Recipe
          </button>
          <button className="btn text-btn small" onClick={() => handleOpenMake('game')}>
            <span>🎮</span> Game
          </button>
          <button className="btn text-btn small" onClick={() => handleOpenMake('poem')}>
            <span>📜</span> Poem
          </button>
          <button className="btn text-btn small" onClick={() => handleOpenMake('picture')}>
            <span>📸</span> Photo
          </button>
        </div>
      </section>

      {/* Feed Filter Segment */}
      <div className="tab-pills feed-filter-tabs">
        <button className={feedTab === 'foryou' ? 'active' : ''} onClick={() => setFeedTab('foryou')}>
          🌍 For You
        </button>
        <button className={feedTab === 'groups' ? 'active' : ''} onClick={() => setFeedTab('groups')}>
          👥 Groups
        </button>
        <button className={feedTab === 'following' ? 'active' : ''} onClick={() => setFeedTab('following')}>
          🌟 Following
        </button>
        <button className={feedTab === 'trending' ? 'active' : ''} onClick={() => setFeedTab('trending')}>
          🔥 Trending
        </button>
        <button className={feedTab === 'path' ? 'active' : ''} onClick={() => setFeedTab('path')}>
          🎯 Daily Path
        </button>
      </div>

      {/* TAB: DAILY PATH (Quests, Streak, Proverb, Igama) */}
      {feedTab === 'path' && (
        <section className="stack">
          <div className="card greet" style={{ ['--lc' as string]: lang.color }}>
            <div>
              <p className="muted small">{lang.name}</p>
              <h1>{lang.greeting}, {profile.name}!</h1>
              <p className="muted">
                {lvl.emoji} {lvl.name} · 🔥 {displayStreak(progress)}-day streak
              </p>
            </div>
            <ProgressRing value={todayXp / profile.dailyGoal} label={`${todayXp}/${profile.dailyGoal}`} sub="XP today" />
          </div>

          {repair.possible && (
            <div className="card banner warn-banner" onClick={() => go('shop')} role="button">
              💔 Your {progress.streak}-day streak broke. <b>Repair it with beads →</b>
            </div>
          )}
          {atRisk && !repair.possible && (
            <div className="card banner" onClick={() => go(igama?.done ? `lesson/${lang.code}/${nextUnit.id}` : 'play/igama')} role="button">
              🔥 Keep your {streakNow}-day streak alive — {igama?.done ? 'a 3-minute lesson' : 'today’s Igama puzzle'} will do it.
            </div>
          )}

          <div className="card quests">
            <div className="row between">
              <h3>🎯 Daily quests</h3>
              <span className="small muted">resets at midnight</span>
            </div>
            {quests.map((q) => (
              <div key={q.id} className={`quest ${q.claimed ? 'claimed' : ''}`}>
                <span className="quest-emoji">{q.emoji}</span>
                <div className="grow">
                  <button className="link quest-title" onClick={() => go(q.route)}>{q.title}</button>
                  <div className="bar thin"><span style={{ width: `${(q.value / q.target) * 100}%` }} /></div>
                  <span className="small muted">{q.value}/{q.target}</span>
                </div>
                {q.claimed ? <span className="small">✓</span> : <button className="btn small" disabled={!q.done} onClick={() => claim(q.id)}>📿 {QUEST_BEADS}</button>}
              </div>
            ))}
            <button className={`btn chest ${chestReady ? 'primary' : ''}`} disabled={!chestReady} onClick={chest}>
              {chestOpened ? '🎁 Chest opened — come back tomorrow' : chestReady ? '🎁 Open your reward chest!' : '🎁 Complete all 3 quests to open the chest'}
            </button>
          </div>

          <div className="card heritage-day" onClick={() => go('calendar')} role="button">
            <p className="eyebrow">{prompt.day ? `${prompt.day.emoji} Today: ${prompt.day.name}` : theme ? `${theme.emoji} ${theme.name}` : '🗓️ Today’s heritage prompt'}</p>
            <p>{prompt.text}</p>
            <div className="row between">
              <button className="btn small primary" onClick={(e) => { e.stopPropagation(); go(prompt.action.route); }}>{prompt.action.label}</button>
              {nextDay && !prompt.day && <span className="small muted">Next: {nextDay.emoji} {nextDay.name} {nextDay.inDays === 0 ? 'today' : `in ${nextDay.inDays}d`}</span>}
            </div>
          </div>

          {due.length > 0 && (
            <div className="card action-card" onClick={() => go(`lesson/${lang.code}/review`)} role="button">
              <span className="big-emoji">🔁</span>
              <div className="grow">
                <h3>Review {due.length} words</h3>
                <p className="muted small">Spaced practice keeps words from slipping away.</p>
              </div>
              <span className="chev">›</span>
            </div>
          )}

          <div className="card proverb">
            <p className="eyebrow">Proverb of the day · {LANG_BY_CODE[proverb.lang].name}</p>
            <blockquote>{proverb.text}</blockquote>
            <p className="small"><i>“{proverb.literal}”</i></p>
            <p className="small muted">{proverb.meaning}</p>
          </div>
        </section>
      )}

      {/* RENDER SOCIAL POSTS */}
      {feedTab !== 'path' && (
        <section className="stack-sm feed-posts-list">
          {filteredPosts.length === 0 ? (
            <div className="card text-center" style={{ padding: '40px 20px' }}>
              <p className="big-emoji">🌾</p>
              <b>No posts in this stream yet.</b>
              <p className="muted small">Be the first to share an oral history, family recipe, or township game!</p>
              <button className="btn primary small" style={{ marginTop: '12px' }} onClick={() => handleOpenMake('story')}>
                ＋ Share to the Kraal
              </button>
            </div>
          ) : (
            filteredPosts.map((post) => {
              const isFollowingAuthor = (progress.following || []).includes(post.author.handle);
              const showComments = expandedComments[post.id] || false;
              const currentInput = commentInputs[post.id] || '';

              return (
                <article key={post.id} className="card social-post-card">
                  {/* Post Header */}
                  <div className="post-header-row row between items-start">
                    <div
                      className="row gap-sm items-center"
                      onClick={() => go(`user/${post.author.handle}`)}
                      role="button"
                    >
                      <span className="big-emoji" style={{ fontSize: '2rem' }}>{post.author.avatarEmoji || '👤'}</span>
                      <div>
                        <div className="row gap-xs items-center">
                          <b className="post-author-name">{post.author.name}</b>
                          {post.author.badge && <span className="elder-badge">🛡️ {post.author.badge}</span>}
                        </div>
                        <p className="small muted">
                          {post.author.handle}
                          {post.author.clan && ` · ${post.author.clan}`}
                          {post.groupName && (
                            <span className="post-group-link" onClick={(e) => { e.stopPropagation(); if (post.groupId) go(`groups/${post.groupId}`); }}>
                              {' '}in {post.groupName}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      className={`btn small follow-btn ${isFollowingAuthor ? 'following' : ''}`}
                      onClick={() => toggleFollow(post.author.handle)}
                    >
                      {isFollowingAuthor ? 'Following ✓' : '＋ Follow'}
                    </button>
                  </div>

                  {/* Post Text */}
                  <p className="post-body-text">{post.text}</p>

                  {/* Attached Cultural Item Card */}
                  {post.attachedItemId && post.attachedItemTitle && (
                    <div
                      className="post-attached-item-card card sub-card"
                      onClick={() => go(`item/${post.attachedItemId}`)}
                      role="button"
                    >
                      <div className="row between items-center">
                        <span className="tag-pill">{post.attachedItemKind || 'heritage'}</span>
                        <span className="small link">View Full Treasure →</span>
                      </div>
                      <h4>{post.attachedItemTitle}</h4>
                      {post.attachedItemExcerpt && (
                        <p className="small muted clamp2">{post.attachedItemExcerpt}</p>
                      )}
                    </div>
                  )}

                  {/* Reactions & Appreciation Bar */}
                  <div className="post-reactions-bar row between items-center">
                    <div className="reactions-group row gap-xs">
                      <button
                        className={`reaction-pill-btn ${post.userReactions?.includes('respect') ? 'active' : ''}`}
                        onClick={() => reactToPost(post.id, 'respect')}
                        title="Ukuhlonipha (Respect)"
                      >
                        👏 <span className="small">{post.reactions.respect}</span>
                      </button>
                      <button
                        className={`reaction-pill-btn ${post.userReactions?.includes('beads') ? 'active' : ''}`}
                        onClick={() => reactToPost(post.id, 'beads')}
                        title="Gift Ubuhlalu (Heritage Beads)"
                      >
                        💎 <span className="small">{post.reactions.beads}</span>
                      </button>
                      <button
                        className={`reaction-pill-btn ${post.userReactions?.includes('love') ? 'active' : ''}`}
                        onClick={() => reactToPost(post.id, 'love')}
                        title="Uthando (Love)"
                      >
                        ❤️ <span className="small">{post.reactions.love}</span>
                      </button>
                      <button
                        className={`reaction-pill-btn ${post.userReactions?.includes('fire') ? 'active' : ''}`}
                        onClick={() => reactToPost(post.id, 'fire')}
                        title="Amandla (Strength / Proud)"
                      >
                        🔥 <span className="small">{post.reactions.fire}</span>
                      </button>
                    </div>

                    <div className="row gap-xs items-center">
                      <button
                        className="btn small text-btn"
                        onClick={() => toggleComments(post.id)}
                      >
                        💬 {post.comments?.length || 0}
                      </button>
                      <button
                        className="btn small text-btn"
                        onClick={() => handleSharePost(post)}
                        title="Share / Echo"
                      >
                        🔁 {post.shares || 0}
                      </button>
                      <button
                        className="btn small text-btn"
                        onClick={() =>
                          setGroupingItem({
                            id: post.attachedItemId || post.id,
                            title: post.attachedItemTitle || post.text.slice(0, 30),
                            kind: post.attachedItemKind,
                          })
                        }
                        title="Save to Collection"
                      >
                        📁 Group
                      </button>
                    </div>
                  </div>

                  {/* Expanded Comments Section */}
                  {showComments && (
                    <div className="post-comments-section stack-xs">
                      <div className="comments-list stack-xs">
                        {post.comments?.map((c) => (
                          <div key={c.id} className="comment-bubble">
                            <div className="row between items-center">
                              <b className="small">{c.author.name}</b>
                              {c.author.clan && <span className="small muted">{c.author.clan}</span>}
                            </div>
                            <p className="small">{c.text}</p>
                          </div>
                        ))}
                      </div>

                      {/* Praise Chips for quick commenting */}
                      <div className="chip-row comment-praise-strip">
                        {praiseChips.map((chip) => (
                          <button
                            key={chip}
                            className="chip small"
                            onClick={() => handlePostComment(post.id, chip)}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      {/* Comment Input */}
                      <form
                        className="comment-input-row row gap-xs"
                        onSubmit={(e) => {
                          e.preventDefault();
                          handlePostComment(post.id, currentInput);
                        }}
                      >
                        <input
                          type="text"
                          placeholder="Write a comment of respect or praise…"
                          value={currentInput}
                          onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                        />
                        <button type="submit" className="btn primary small">
                          Post
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {/* MODALS */}
      {activeStoryIdx !== null && (
        <StoryViewerModal
          stories={stories}
          initialIndex={activeStoryIdx}
          isOpen={true}
          onClose={() => setActiveStoryIdx(null)}
        />
      )}

      {showMakeModal && (
        <MakeItemModal
          isOpen={true}
          onClose={() => setShowMakeModal(false)}
          defaultKind={makeModalKind}
        />
      )}

      {groupingItem && (
        <GroupItemModal
          item={groupingItem}
          isOpen={true}
          onClose={() => setGroupingItem(null)}
        />
      )}

      {showNotifications && (
        <NotificationsModal
          isOpen={true}
          onClose={() => setShowNotifications(false)}
        />
      )}
    </div>
  );
}
