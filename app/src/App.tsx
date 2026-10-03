import { useApp } from './state/store';
import { useRoute, go } from './router';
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

import { levelFor, displayStreak } from './lib/progress';

const TABS = [
  { id: '', label: 'Home', icon: '🏠' },
  { id: 'learn', label: 'Learn', icon: '📚' },
  { id: 'play', label: 'Play', icon: '🎮' },
  { id: 'archive', label: 'Archive', icon: '🎙️' },
  { id: 'share', label: 'Share', icon: '🔄' },
];

export default function App() {
  const { ready, profile, progress, toasts, online } = useApp();
  const route = useRoute();

  if (!ready) return <div className="splash">DigiHeritage</div>;
  if (!profile) return <Onboarding />;

  const [section, ...rest] = route.path;
  const TAB_OF: Record<string, string> = {
    lesson: 'learn', phrasebook: 'learn', stories: 'learn', library: 'learn', read: 'learn',
    item: 'archive', contribute: 'archive', requests: 'archive', roots: 'archive',
    kitchen: 'archive', indaba: 'archive', write: 'archive',
    games: 'play', circles: 'play', calendar: '', wrapped: '', explore: '',
  };
  const tab = section in TAB_OF ? TAB_OF[section] : section ?? '';
  const lvl = levelFor(progress.xp);

  let screen;
  switch (section) {
    case undefined:
    case '':
      screen = <Home />;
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
    case 'profile':
      screen = <Profile />;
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
    case 'read':
      screen = <Reader workId={rest[0]} chapterId={rest[1]} />;
      break;
    case 'indaba':
      screen = <Indaba questionId={rest[0]} />;
      break;
    case 'write':
      screen = <WriteStudio />;
      break;

    default:
      screen = <Home />;
  }

  return (
    <div className="shell">
      <header className="topbar">
        <button className="brand" onClick={() => go('')} aria-label="Home">
          <img src="/icon.svg" alt="" width={28} height={28} />
          <span>DigiHeritage</span>
        </button>
        <div className="topbar-right">
          {!online && <span className="pill pill-offline" title="You are offline — everything still works">Offline</span>}
          <button className="pill pill-btn" onClick={() => go('shop')} title={`Day streak${progress.freezes ? ` · ${progress.freezes} freeze(s) equipped` : ''}`}>
            🔥 {displayStreak(progress)}{progress.freezes > 0 && <span className="freeze-dot">🧊</span>}
          </button>
          <button className="pill pill-btn" onClick={() => go('shop')} title="Beads">📿 {progress.beads}</button>
          <button className="pill pill-btn avatar-pill" onClick={() => go('profile')} title={`${lvl.name} · ${progress.xp} XP`} aria-label="Your profile">
            <BeadAvatar grid={progress.avatar} size={30} /> <span className="hide-xs">{progress.xp} XP</span>
          </button>
        </div>
      </header>
      <main className="content">{screen}</main>
      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)}>
            <span className="tab-icon" aria-hidden>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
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
