import { useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, TextField } from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import AutoStoriesOutlined from '@mui/icons-material/AutoStoriesOutlined';
import BookmarkBorderRounded from '@mui/icons-material/BookmarkBorderRounded';
import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded';
import FavoriteBorderRounded from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRounded from '@mui/icons-material/FavoriteRounded';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import MicNoneRounded from '@mui/icons-material/MicNoneRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import IosShareRounded from '@mui/icons-material/IosShareRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import { useApp } from '../state/store';
import { LANG_BY_CODE } from '../content/languages';
import { CATEGORY_BY_ID } from '../content/categories';
import { UNITS } from '../content/phrases';
import { PROVERBS, STORIES } from '../content/stories';
import { RECIPES } from '../content/recipes';
import { GAMES } from '../content/games';
import { SEED_PROFILES } from '../content/social';
import { displayStreak } from '../lib/progress';
import { uid, dayKey, daysBetween } from '../lib/ids';
import { shareText } from '../lib/share';
import { go } from '../router';
import type { SocialPost } from '../types';
import BeadAvatar from '../components/BeadAvatar';
import StoryViewerModal from '../components/StoryViewerModal';
import GroupItemModal from '../components/GroupItemModal';

const filters = ['All', 'Stories', 'Food', 'Ceremonies', 'Games'] as const;
type Filter = typeof filters[number];
const categories: Record<Exclude<Filter, 'All'>, string> = { Stories: 'stories', Food: 'food', Ceremonies: 'ceremonies', Games: 'games' };

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export default function Dashboard() {
  const { profile, progress, posts, stories, savePost, reactToPost, addComment, toast } = useApp();
  const [filter, setFilter] = useState<Filter>('All');
  const [composeOpen, setComposeOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [storyIndex, setStoryIndex] = useState<number | null>(null);
  const [commentsOpen, setCommentsOpen] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [savedPost, setSavedPost] = useState<SocialPost | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  if (!profile) return null;
  const lang = LANG_BY_CODE[profile.learningLang];
  const completed = Object.keys(progress.completedUnits).filter(k => k.startsWith(`${lang.code}:`) && progress.completedUnits[k] > 0).length;
  const languageProverbs = PROVERBS.filter(p => p.lang === lang.code);
  const proverbs = languageProverbs.length ? languageProverbs : PROVERBS;
  const proverb = proverbs[Math.floor(Date.now() / 86_400_000) % proverbs.length];
  const dailyIndex = Math.max(0, daysBetween('2020-01-01', dayKey()));
  const dailyStory = STORIES[dailyIndex % STORIES.length];
  const dailyRecipe = RECIPES[dailyIndex % RECIPES.length];
  const dailyGame = GAMES[dailyIndex % GAMES.length];
  const visiblePosts = filter === 'All' ? posts : posts.filter(post => post.category === categories[filter]);
  const myHandle = profile.handle || `@${profile.name.toLowerCase().replace(/\s+/g, '_')}`;
  const authorRoute = (post: SocialPost) => post.author.handle === myHandle || post.author.handle === '@you' ? 'profile' : SEED_PROFILES.some(p => p.handle === post.author.handle) ? `user/${post.author.handle}` : null;

  const publish = async () => {
    if (!draft.trim() || saving) return;
    setSaving(true);
    try {
      await savePost({ id: uid('post'), author: { name: profile.name, handle: myHandle, avatarEmoji: '👤' }, text: draft.trim(), createdAt: new Date().toISOString(), reactions: { respect: 0, beads: 0, love: 0, fire: 0 }, userReactions: [], comments: [], shares: 0 });
      setDraft(''); setFilter('All'); setComposeOpen(false);
    } finally { setSaving(false); }
  };

  return <div className="social-home">
    <div className="social-title"><div><span className="social-eyebrow">YOUR COMMUNITY, YOUR STORIES</span><h1 aria-label="The Kraal">The Kraal<span>.</span></h1><p><span>{lang.greeting}, {profile.name}!</span> Welcome to your space.</p></div><button className="social-title-action" onClick={() => go('groups')}><GroupsOutlined /> <span>Find your community</span><ArrowForwardRounded /></button></div>
    <div className="social-layout"><div className="social-main">
      <button className="mobile-learning" onClick={() => go('learn')}><span><AutoStoriesOutlined /></span><div><small>YOUR LEARNING</small><strong>{lang.name} · {completed} of {UNITS.length} units</strong></div><span className="mobile-learning-action">Continue <ArrowForwardRounded /></span></button>
      <section className="daily-ideas" aria-labelledby="daily-ideas-title">
        <div className="daily-ideas-head"><div><h2 id="daily-ideas-title">A little heritage today</h2><p>Choose something to read, cook or play. Ideas change daily.</p></div></div>
        <div className="daily-ideas-list">
          <button onClick={() => go(`stories/${encodeURIComponent(dailyStory.id)}`)}><span className="daily-idea-icon"><AutoStoriesOutlined /></span><span><small>READ A STORY · {dailyStory.minutes} MIN</small><strong>{dailyStory.title}</strong></span><ArrowForwardRounded /></button>
          <button onClick={() => go(`kitchen/${encodeURIComponent(dailyRecipe.id)}`)}><span className="daily-idea-icon">{dailyRecipe.emoji}</span><span><small>TRY A RECIPE</small><strong>{dailyRecipe.localName || dailyRecipe.title}</strong></span><ArrowForwardRounded /></button>
          <button onClick={() => go(`games/${encodeURIComponent(dailyGame.id)}`)}><span className="daily-idea-icon">{dailyGame.emoji}</span><span><small>PLAY TOGETHER</small><strong>{dailyGame.name}</strong></span><ArrowForwardRounded /></button>
        </div>
        <p className="daily-ideas-note">Starter content, not personalised recommendations. Preview stories before sharing with children.</p>
      </section>
      <button className="family-home-link" onClick={() => go('family')}><span><AutoStoriesOutlined /></span><span><strong>Family time</strong><small>Read, play and talk together</small></span><ArrowForwardRounded /></button>
      <section className="moments-section" aria-labelledby="moments-title"><div className="social-section-head"><div><h2 id="moments-title">Stories</h2><p>Little moments, shared together</p></div><button onClick={() => go('stories')}>Explore stories <ArrowForwardRounded /></button></div>
        <div className="moments-track"><button className="moment-item" onClick={() => go('contribute?kind=story')}><span className="moment-ring your-moment"><span><AddRounded /></span></span><strong>Your story</strong></button>{stories.map((story, i) => <button key={story.id} className="moment-item" onClick={() => setStoryIndex(i)} aria-label={`View ${story.author.name}'s story`}><span className="moment-ring"><span>{story.author.avatarEmoji}</span></span><strong>{story.author.name.split(' ')[0]}</strong></button>)}</div>
      </section>
      <section className="social-composer"><div className="composer-top"><BeadAvatar grid={progress.avatar} size={42} /><button className="composer-prompt" onClick={() => setComposeOpen(true)}>What would you like to share, {profile.name}?</button></div><div className="composer-bottom"><span>Make space for a story.</span><div><button onClick={() => go('contribute?kind=oral-history')}><MicNoneRounded /> <span>Record</span></button><button className="composer-post" onClick={() => setComposeOpen(true)}><AddRounded /> <span>Create post</span></button></div></div></section>
      <div className="feed-heading"><div><span className="social-eyebrow">FROM THE KRAAL</span><h2>Community feed</h2></div><button onClick={() => go('feed')}>Open full feed <ArrowForwardRounded /></button></div>
      <div className="feed-filters" aria-label="Filter community posts">{filters.map(f => <button key={f} className={filter === f ? 'active' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}</div>
      <p className="demo-note">Sample community content · Posts and interactions are stored on this device.</p>
      <div className="social-posts">{visiblePosts.length === 0 ? <div className="feed-empty"><strong>Nothing here yet</strong><p>Try another topic or share a story of your own.</p><button onClick={() => setFilter('All')}>View all posts</button></div> : visiblePosts.map(post => {
        const isExpanded = expanded.includes(post.id);
        const long = post.text.length > 260;
        const loved = post.userReactions?.includes('respect');
        const authorPath = authorRoute(post);
        return <article key={post.id} className="social-post"><div className="social-post-header"><span className="social-avatar" aria-hidden="true">{post.author.avatarEmoji || '👤'}</span><div className="post-person">{authorPath ? <button onClick={() => go(authorPath)}>{post.author.name}</button> : <strong>{post.author.name}</strong>}<span>{dateLabel(post.createdAt)}{post.groupName ? ` · ${post.groupName}` : ''}</span></div>{post.category && <span className="post-category">{CATEGORY_BY_ID[post.category]?.label || post.category}</span>}</div>
          <div className="social-post-content"><p>{long && !isExpanded ? `${post.text.slice(0, 260).trimEnd()}…` : post.text} {long && <button className="read-more" onClick={() => setExpanded(isExpanded ? expanded.filter(id => id !== post.id) : [...expanded, post.id])}>{isExpanded ? 'Show less' : 'Read more'}</button>}</p>
          {post.media?.type === 'image' && (post.media.dataUrl || post.media.url) && <img className="social-post-image" src={post.media.dataUrl || post.media.url} alt={post.media.label || 'Post attachment'} />}
          {post.attachedItemTitle && <div className="social-attachment"><span><AutoStoriesOutlined /></span><div><small>SHARED HERITAGE</small><strong>{post.attachedItemTitle}</strong>{post.attachedItemExcerpt && <p>{post.attachedItemExcerpt}</p>}</div></div>}</div>
          <div className="social-post-actions"><button onClick={() => { setCommentsOpen(commentsOpen === post.id ? null : post.id); setComment(''); }} aria-expanded={commentsOpen === post.id} aria-label={`Comment on ${post.author.name}'s post`}><ChatBubbleOutlineRounded /><span>Comment</span><small>{post.comments.length}</small></button><button className={loved ? 'is-loved' : ''} onClick={() => reactToPost(post.id, 'respect')} aria-pressed={!!loved} aria-label={`${loved ? 'Remove respect from' : 'Show respect for'} ${post.author.name}'s post`}>{loved ? <FavoriteRounded /> : <FavoriteBorderRounded />}<span>Respect</span><small>{post.reactions.respect}</small></button><button className="save-post" onClick={() => setSavedPost(post)} aria-label={`Save ${post.author.name}'s post`}><BookmarkBorderRounded /><span>Save</span></button><button onClick={async () => { const result = await shareText(`${post.author.name}: ${post.text}`, 'DigiHeritage'); if (result === 'copied') toast('Post text copied'); else if (result === 'failed') toast('Unable to share on this device'); }} aria-label={`Share ${post.author.name}'s post`}><IosShareRounded /><span>Share</span></button></div>
          {commentsOpen === post.id && <div className="social-comments">{post.comments.map(c => <div className="social-comment" key={c.id}><span>{c.author.avatarEmoji || '👤'}</span><p><strong>{c.author.name}</strong><br />{c.text}</p></div>)}<form onSubmit={e => { e.preventDefault(); if (comment.trim()) { addComment(post.id, comment.trim()); setComment(''); } }}><input aria-label={`Comment on ${post.author.name}'s post`} placeholder="Write a thoughtful comment…" value={comment} onChange={e => setComment(e.target.value)} /><button type="submit" disabled={!comment.trim()}>Post</button></form></div>}
        </article>;
      })}</div>
    </div><aside className="social-sidebar"><button className="sidebar-search" onClick={() => go('discover')}><SearchRounded /> Search DigiHeritage</button><section className="side-learning"><span className="social-eyebrow">YOUR LEARNING</span><div className="side-learning-title"><span><AutoStoriesOutlined /></span><div><strong>{lang.name}</strong><small>Keep your words growing</small></div></div><div className="side-progress"><span>{completed} of {UNITS.length} units completed</span><span>{displayStreak(progress)} day streak</span></div><LinearProgress variant="determinate" value={Math.min(completed / UNITS.length * 100, 100)} aria-label={`${completed} units completed`} /><button onClick={() => go('learn')}>Continue learning <ArrowForwardRounded /></button></section>
      <section className="side-discover"><div className="side-image" role="img" aria-label="Illustration of hands working on beadwork" /><div><span className="social-eyebrow">A LIVING HERITAGE</span><h2>There’s more to the story.</h2><p>Discover the traditions, languages and memories that connect us.</p><button onClick={() => go('discover')}>Start exploring <ArrowForwardRounded /></button></div></section>
      <section className="side-proverb"><span className="social-eyebrow">Proverb of the day</span><blockquote>“{proverb.text}”</blockquote><p>{proverb.literal}</p></section>
      <button className="side-community" onClick={() => go('groups')}><span><GroupsOutlined /></span><div><strong>Find your community</strong><small>Explore groups and collections</small></div><ArrowForwardRounded /></button>
    </aside></div>
    <button className="mobile-compose-fab" onClick={() => setComposeOpen(true)} aria-label="New post"><AddRounded /></button>
    <Dialog open={composeOpen} onClose={() => !saving && setComposeOpen(false)} fullWidth maxWidth="sm" aria-labelledby="compose-title"><DialogTitle id="compose-title" className="compose-dialog-title">Create a post <IconButton aria-label="Close" onClick={() => setComposeOpen(false)} disabled={saving}><CloseRounded /></IconButton></DialogTitle><DialogContent><div className="compose-identity"><BeadAvatar grid={progress.avatar} size={42} /><div><strong>{profile.name}</strong><small>Saved on this device</small></div></div><TextField autoFocus multiline minRows={4} fullWidth label="Your story" placeholder="Share a memory, a thought, or something you learned…" value={draft} onChange={e => setDraft(e.target.value)} slotProps={{ htmlInput: { maxLength: 3000 } }} /><p className="compose-note">Please share with care and only include stories you have permission to share.</p></DialogContent><DialogActions><Button onClick={() => setComposeOpen(false)} disabled={saving}>Cancel</Button><Button variant="contained" disableElevation onClick={publish} disabled={!draft.trim() || saving}>Post</Button></DialogActions></Dialog>
    {storyIndex !== null && <StoryViewerModal stories={stories} initialIndex={storyIndex} isOpen onClose={() => setStoryIndex(null)} />}
    {savedPost && <GroupItemModal isOpen item={{ id: savedPost.attachedItemId || savedPost.id, title: savedPost.attachedItemTitle || savedPost.text.slice(0, 40), kind: savedPost.attachedItemKind }} onClose={() => setSavedPost(null)} />}
  </div>;
}
