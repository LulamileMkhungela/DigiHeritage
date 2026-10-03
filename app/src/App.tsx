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
import { levelFor, displayStreak } from './lib/progress';

const TABS = [
  { id: '', label: 'Home', icon: '🏠' },
  { id: 'learn', label: 'Learn', icon: '📚' },
  { id: 'stories', label: 'Stories', icon: '📖' },
  { id: 'archive', label: 'Archive', icon: '🎙️' },
  { id: 'share', label: 'Share', icon: '🔄' },
];

export default function App() {
  const { ready, profile, progress, toasts, online } = useApp();
  const route = useRoute();

  if (!ready) return <div className="splash">DigiHeritage</div>;
  if (!profile) return <Onboarding />;

  const [section, ...rest] = route.path;
  const tab = ['lesson', 'phrasebook'].includes(section) ? 'learn' : section === 'item' || section === 'contribute' ? 'archive' : section ?? '';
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
      screen = <Contribute key={route.query.toString()} kind={(route.query.get('kind') as never) ?? undefined} phraseId={route.query.get('phrase') ?? undefined} />;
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
          <span className="pill" title="Day streak">🔥 {displayStreak(progress)}</span>
          <button className="pill pill-btn" onClick={() => go('profile')} title="Your profile">
            {lvl.emoji} {progress.xp} XP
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
