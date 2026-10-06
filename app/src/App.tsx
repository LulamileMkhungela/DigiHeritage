import { useState, useEffect } from 'react';
import { useApp } from './state/store';
import { useRoute, go } from './router';
import type { CategoryId } from './types';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import Learn from './screens/Learn';
import Lesson from './screens/Lesson';
import Phrasebook from './screens/Phrasebook';
import Stories from './screens/Stories';
import StoryReader from './screens/StoryReader';
import Archive from './screens/Archive';
import Contribute from './screens/Contribute';
import ItemDetail from './screens/ItemDetail';
import Share from './screens/Share';
import Profile from './screens/Profile';
import Play from './screens/Play';
import Puzzle from './screens/Puzzle';
import Conversation, { ConversationList } from './screens/Conversation';
import Echo from './screens/Echo';
import Drum from './screens/Drum';
import Pictures from './screens/Pictures';
import GameNight from './screens/GameNight';
import Requests from './screens/Requests';
import Roots from './screens/Roots';
import Circles from './screens/Circles';
import Shop from './screens/Shop';
import Calendar from './screens/Calendar';
import Wrapped from './screens/Wrapped';
import BeadAvatar from './components/BeadAvatar';
import Kitchen from './screens/Kitchen';
import GamesHub from './screens/GamesHub';
import MorabarabaScreen from './screens/MorabarabaScreen';
import Explore from './screens/Explore';
import Library from './screens/Library';
import Reader from './screens/Reader';
import Indaba from './screens/Indaba';
import WriteStudio from './screens/WriteStudio';
import GroupsHub from './screens/GroupsHub';
import SocialProfile from './screens/SocialProfile';
import Messages from './screens/Messages';
import CeremoniesHub from './screens/CeremoniesHub';
// Ingqondo — the heritage-intelligence layer (Phase 5).
import Ingqondo from './screens/Ingqondo';
import Studio from './screens/Studio';
import ConsensusBoard from './screens/ConsensusBoard';
import Workbench from './screens/Workbench';
import Forge from './screens/Forge';
import PatternStudio from './screens/PatternStudio';
import NotificationsModal from './components/NotificationsModal';
import FacebookLeftSidebar from './components/FacebookLeftSidebar';
import FacebookRightSidebar from './components/FacebookRightSidebar';
import FacebookChatDock, { type ChatDockTarget } from './components/FacebookChatDock';
import {
  FacebookCreateDropdown,
  FacebookNotifsDropdown,
  FacebookProfileDropdown,
  FacebookSearchDropdown,
} from './components/FacebookTopbarDropdowns';
import FacebookCreatePostModal from './components/FacebookCreatePostModal';

import { levelFor, displayStreak } from './lib/progress';

export default function App() {
  const { ready, profile, progress, toasts, online, notifications, chatThreads } = useApp();
  const route = useRoute();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showCreateDropdown, setShowCreateDropdown] = useState(false);
  const [showNotifsDropdown, setShowNotifsDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [activeChatTarget, setActiveChatTarget] = useState<ChatDockTarget | null>(null);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [createPostCategory, setCreatePostCategory] = useState<CategoryId | undefined>(undefined);

  useEffect(() => {
    const handleOpenChat = (e: Event) => {
      const custom = e as CustomEvent<ChatDockTarget>;
      if (custom.detail) setActiveChatTarget(custom.detail);
    };
    window.addEventListener('open-chat-dock', handleOpenChat);
    return () => window.removeEventListener('open-chat-dock', handleOpenChat);
  }, []);

  useEffect(() => {
    const handleClickOutside = () => {
      setShowCreateDropdown(false);
      setShowNotifsDropdown(false);
      setShowProfileDropdown(false);
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  if (!ready) return <div className="splash">DigiHeritage</div>;
  if (!profile) {
    return (
      <div className="shell fb-app-shell">
        <header className="topbar fb-topbar">
          <div className="fb-topbar-left">
            <button className="brand fb-brand" onClick={() => go('')} aria-label="Home">
              <span className="fb-brand-circle">d</span>
              <span className="brand-text">DigiHeritage</span>
            </button>
          </div>
        </header>
        <main className="content fb-main-content">
          <Onboarding />
        </main>
      </div>
    );
  }

  const [section, ...rest] = route.path;
  const isFeed = section === undefined || section === '' || section === 'feed';
  const hasRightSidebar =
    isFeed ||
    section === 'ceremonies' ||
    section === 'lobola' ||
    section === 'weddings' ||
    section === 'library' ||
    section === 'kitchen' ||
    section === 'games' ||
    section === 'groups' ||
    section === 'collections' ||
    section === 'explore';

  const TAB_OF: Record<string, string> = {
    feed: '',
    ceremonies: 'ceremonies', lobola: 'ceremonies', weddings: 'ceremonies',
    groups: 'groups',
    collections: 'groups',
    messages: '',
    chat: '',
    user: '',
    lesson: 'learn', phrasebook: 'learn', stories: 'learn', story: 'learn', library: 'learn', read: 'learn',
    item: 'archive', contribute: 'archive', requests: 'archive', roots: 'archive',
    kitchen: 'archive', indaba: 'archive', write: 'archive',
    games: 'play', circles: 'play', calendar: '', wrapped: '', explore: '',
    ingqondo: 'ingqondo', studio: 'ingqondo', consensus: 'ingqondo',
    workbench: 'ingqondo', forge: 'ingqondo', patterns: 'ingqondo',
  };
  const tab = section in TAB_OF ? TAB_OF[section] : section ?? '';
  const lvl = levelFor(progress.xp);

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadChats = chatThreads.reduce((s, c) => s + c.unread, 0);

  let screen;
  switch (section) {
    case undefined:
    case '':
    case 'feed':
      screen = <Home />;
      break;
    case 'groups':
      screen = <GroupsHub key={route.path.join('/')} initialGroupId={rest[0]} />;
      break;
    case 'collections':
      screen = <GroupsHub key={route.path.join('/')} initialColId={rest[0]} />;
      break;
    case 'messages':
    case 'chat':
      screen = <Messages />;
      break;
    case 'user':
      screen = <SocialProfile handle={rest[0]} />;
      break;
    case 'profile':
      // If profile has subpath handle, use SocialProfile
      screen = rest[0] ? <SocialProfile handle={rest[0]} /> : <Profile />;
      break;
    case 'learn':
      screen = <Learn />;
      break;
    case 'lesson':
      screen = <Lesson key={route.path.join('/')} lang={rest[0] as never} unitId={rest[1]} />;
      break;
    case 'phrasebook':
      screen = <Phrasebook lang={rest[0] as never} />;
      break;
    case 'stories':
    case 'story':
      screen = rest[0] ? <StoryReader key={rest[0]} id={rest[0]} /> : <Stories />;
      break;
    case 'archive':
      screen = <Archive />;
      break;
    case 'contribute':
      screen = (
        <Contribute
          key={route.query.toString()}
          kind={(route.query.get('kind') as never) ?? undefined}
          phraseId={route.query.get('phrase') ?? undefined}
          requestId={route.query.get('request') ?? undefined}
          personId={route.query.get('person') ?? undefined}
          interview={route.query.get('interview') === '1'}
        />
      );
      break;
    case 'item':
      screen = <ItemDetail key={rest[0]} id={rest[0]} />;
      break;
    case 'share':
      screen = <Share />;
      break;
    case 'play':
      switch (rest[0]) {
        case 'igama':
          screen = <Puzzle />;
          break;
        case 'talk':
          screen = rest[1] ? <Conversation key={rest[1]} id={rest[1]} /> : <ConversationList />;
          break;
        case 'echo':
          screen = <Echo key={route.query.toString()} itemId={route.query.get('item') ?? undefined} phraseId={route.query.get('phrase') ?? undefined} />;
          break;
        case 'drum':
          screen = <Drum />;
          break;
        case 'pictures':
          screen = <Pictures />;
          break;
        case 'gamenight':
          screen = <GameNight />;
          break;
        case 'morabaraba':
          screen = <MorabarabaScreen />;
          break;
        case 'games':
          screen = <GamesHub gameId={rest[1]} />;
          break;
        default:
          screen = <Play />;
      }
      break;
    case 'requests':
      screen = <Requests />;
      break;
    case 'roots':
      screen = <Roots key={rest[0] ?? 'tree'} id={rest[0]} />;
      break;
    case 'circles':
      screen = <Circles />;
      break;
    case 'shop':
      screen = <Shop />;
      break;
    case 'calendar':
      screen = <Calendar />;
      break;
    case 'wrapped':
      screen = <Wrapped />;
      break;
    case 'kitchen':
      screen = <Kitchen recipeId={rest[0]} />;
      break;
    case 'games':
      screen = rest[0] === 'morabaraba' ? <MorabarabaScreen /> : <GamesHub gameId={rest[0]} />;
      break;
    case 'explore':
      screen = <Explore cultureId={rest[0]} />;
      break;
    case 'library':
      screen = <Library />;
      break;
    case 'ceremonies':
    case 'lobola':
    case 'weddings':
      screen = <CeremoniesHub ceremonyId={rest[0]} />;
      break;
    case 'read':
      screen = <Reader workId={rest[0]} chapterId={rest[1]} />;
      break;
    case 'indaba':
      screen = <Indaba questionId={rest[0]} />;
      break;
    case 'write':
      screen = <WriteStudio />;
      break;

    // ------------------------------------------------------------ Ingqondo
    case 'ingqondo':
      screen = <Ingqondo />;
      break;
    case 'studio':
      screen = <Studio />;
      break;
    case 'consensus':
      screen = <ConsensusBoard />;
      break;
    case 'workbench':
      screen = <Workbench />;
      break;
    case 'forge':
      screen = <Forge />;
      break;
    case 'patterns':
      screen = <PatternStudio />;
      break;

    default:
      screen = <Home />;
  }

  return (
    <div className="shell fb-app-shell">
      <header className="topbar fb-topbar">
        <div className="fb-topbar-left">
          <button className="brand fb-brand" onClick={() => go('')} aria-label="Home">
            <span className="fb-brand-circle">d</span>
            <span className="brand-text">DigiHeritage</span>
          </button>
          <div className="fb-search-pill hide-xs" style={{ position: 'relative' }}>
            <span className="fb-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search DigiHeritage, clans, recipes…"
              className="fb-search-field"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchDropdown(Boolean(e.target.value.trim()));
              }}
              onFocus={() => {
                if (searchQuery.trim()) setShowSearchDropdown(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setShowSearchDropdown(false);
                  go('archive');
                }
              }}
            />
            <FacebookSearchDropdown
              query={searchQuery}
              isOpen={showSearchDropdown}
              onClose={() => {
                setShowSearchDropdown(false);
                setSearchQuery('');
              }}
            />
          </div>
        </div>

        <nav className="fb-center-nav" aria-label="Desktop Nav">
          <button
            className={`fb-nav-tab ${tab === '' || tab === 'feed' ? 'active' : ''}`}
            onClick={() => go('')}
            title="Home Feed"
            aria-label="Home Feed"
          >
            <span className="fb-tab-emoji">🏠</span>
            <span className="fb-tab-indicator" />
          </button>
          <button
            className={`fb-nav-tab ${tab === 'ceremonies' ? 'active' : ''}`}
            onClick={() => go('ceremonies')}
            title="Lobola & Wedding Ceremonies"
            aria-label="Ceremonies"
          >
            <span className="fb-tab-emoji">💍</span>
            <span className="fb-tab-indicator" />
          </button>
          <button
            className={`fb-nav-tab ${tab === 'groups' ? 'active' : ''}`}
            onClick={() => go('groups')}
            title="Cultural Communities"
            aria-label="Communities"
          >
            <span className="fb-tab-emoji">👥</span>
            <span className="fb-tab-indicator" />
          </button>
          <button
            className={`fb-nav-tab ${tab === 'learn' ? 'active' : ''}`}
            onClick={() => go('library')}
            title="Language & Library"
            aria-label="Learn"
          >
            <span className="fb-tab-emoji">📚</span>
            <span className="fb-tab-indicator" />
          </button>
          <button
            className={`fb-nav-tab ${tab === 'play' ? 'active' : ''}`}
            onClick={() => go('games')}
            title="Indigenous Games & Morabaraba"
            aria-label="Games"
          >
            <span className="fb-tab-emoji">🎮</span>
            <span className="fb-tab-indicator" />
          </button>
        </nav>

        <div className="topbar-right fb-topbar-right">
          {!online && <span className="pill pill-offline" title="You are offline — everything still works">Offline</span>}
          
          <div style={{ position: 'relative' }}>
            <button
              className="pill pill-btn fb-circle-btn"
              onClick={(e) => {
                e.stopPropagation();
                setShowCreateDropdown(!showCreateDropdown);
                setShowNotifsDropdown(false);
                setShowProfileDropdown(false);
              }}
              title="Make Item (Ukudala)"
              aria-label="Create"
            >
              ＋
            </button>
            <FacebookCreateDropdown
              isOpen={showCreateDropdown}
              onClose={() => setShowCreateDropdown(false)}
              onSelectOption={(_kind, cat) => {
                setCreatePostCategory(cat as CategoryId);
                setShowCreatePostModal(true);
              }}
            />
          </div>

          <button
            className="pill pill-btn fb-circle-btn"
            onClick={() =>
              setActiveChatTarget({
                name: 'Gogo Nomsa Khumalo',
                avatar: '👵🏿',
                handle: '@gogo_nomsa',
                clan: 'Mntungwa',
              })
            }
            title="Fireplace Chit-Chat"
            aria-label="Messages"
          >
            💬{unreadChats > 0 && <span className="freeze-dot">🔴</span>}
          </button>

          <div style={{ position: 'relative' }}>
            <button
              className="pill pill-btn fb-circle-btn"
              onClick={(e) => {
                e.stopPropagation();
                setShowNotifsDropdown(!showNotifsDropdown);
                setShowCreateDropdown(false);
                setShowProfileDropdown(false);
              }}
              title="Notifications"
              aria-label="Notifications"
            >
              🔔{unreadNotifs > 0 && <span className="freeze-dot">🔴</span>}
            </button>
            <FacebookNotifsDropdown
              isOpen={showNotifsDropdown}
              onClose={() => setShowNotifsDropdown(false)}
            />
          </div>

          <button className="pill pill-btn" onClick={() => go('shop')} title={`Day streak${progress.freezes ? ` · ${progress.freezes} freeze(s) equipped` : ''}`}>
            🔥 {displayStreak(progress)}{progress.freezes > 0 && <span className="freeze-dot">🧊</span>}
          </button>
          <button className="pill pill-btn" onClick={() => go('shop')} title="Beads">📿 {progress.beads}</button>

          <div style={{ position: 'relative' }}>
            <button
              className="pill pill-btn avatar-pill"
              onClick={(e) => {
                e.stopPropagation();
                setShowProfileDropdown(!showProfileDropdown);
                setShowCreateDropdown(false);
                setShowNotifsDropdown(false);
              }}
              title={`${lvl.name} · ${progress.xp} XP`}
              aria-label="Your profile"
            >
              <BeadAvatar grid={progress.avatar} size={30} /> <span className="hide-xs">{progress.xp} XP</span>
            </button>
            <FacebookProfileDropdown
              isOpen={showProfileDropdown}
              onClose={() => setShowProfileDropdown(false)}
            />
          </div>
        </div>
      </header>
      <main className="content fb-main-content">
        <div className="fb-layout">
          <FacebookLeftSidebar />
          <div className={`fb-main-canvas ${hasRightSidebar ? 'has-right-sidebar' : ''}`}>
            <div className="fb-content-column">
              {screen}
            </div>
          </div>
          {hasRightSidebar && <FacebookRightSidebar />}
        </div>
      </main>
      {showNotifs && <NotificationsModal isOpen={true} onClose={() => setShowNotifs(false)} />}
      {activeChatTarget && (
        <FacebookChatDock target={activeChatTarget} onClose={() => setActiveChatTarget(null)} />
      )}
      {showCreatePostModal && (
        <FacebookCreatePostModal
          isOpen={true}
          onClose={() => setShowCreatePostModal(false)}
          defaultCategory={createPostCategory}
        />
      )}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.emoji && <span>{t.emoji}</span>} {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
