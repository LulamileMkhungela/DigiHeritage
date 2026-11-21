import { useApp } from './state/store';
import { useRoute } from './router';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import Feed from './screens/Feed';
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
import MobileShell from './components/MobileShell';
import Dashboard from './screens/Dashboard';
import Discover from './screens/Discover';
import FamilyTime from './screens/FamilyTime';

export default function App() {
  const { ready, profile, toasts, online } = useApp();
  const route = useRoute();
  if (!ready) return <div className="splash">DigiHeritage</div>;
  if (!profile) return <Onboarding />;
  const [section, ...rest] = route.path;
  let screen;
  switch (section) {
    case undefined:
    case '':
      screen = <Dashboard />;
      break;
    case 'today':
      screen = <Feed />;
      break;
    case 'feed':
      screen = <Home />;
      break;
    case 'family':
      screen = <FamilyTime key={rest[0] ?? 'home'} storyId={rest[0]} />;
      break;
    case 'discover':
      screen = <Discover />;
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
      screen = <CeremoniesHub key={rest[0] ?? 'all'} ceremonyId={rest[0]} />;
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
      screen = <Dashboard />;
  }

  return (
    <MobileShell section={section ?? ''} online={online}>
      {screen}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className="toast">{t.emoji && <span>{t.emoji}</span>} {t.text}</div>)}
      </div>
    </MobileShell>
  );
}
