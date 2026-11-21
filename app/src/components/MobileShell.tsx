import type { ReactNode } from 'react';
import { BottomNavigation, BottomNavigationAction, IconButton, Badge } from '@mui/material';
import HomeRounded from '@mui/icons-material/HomeRounded';
import AutoStoriesOutlined from '@mui/icons-material/AutoStoriesOutlined';
import SearchRounded from '@mui/icons-material/SearchRounded';
import BookmarkBorderRounded from '@mui/icons-material/BookmarkBorderRounded';
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded';
import NotificationsNoneRounded from '@mui/icons-material/NotificationsNoneRounded';
import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { useEffect, useState } from 'react';
import FacebookChatDock, { type ChatDockTarget } from './FacebookChatDock';
import { back, go } from '../router';
import { useApp } from '../state/store';
import NotificationsModal from './NotificationsModal';

const nav = [
  { label: 'Home', path: '', icon: <HomeRounded /> },
  { label: 'Learn', path: 'learn', icon: <AutoStoriesOutlined /> },
  { label: 'Explore', path: 'discover', icon: <SearchRounded /> },
  { label: 'Archive', path: 'archive', icon: <BookmarkBorderRounded /> },
  { label: 'Profile', path: 'profile', icon: <PersonOutlineRounded /> },
];
const pageTitles: Record<string, string> = {
  learn: 'Language learning', lesson: 'Practice', phrasebook: 'Phrasebook', stories: 'Stories', story: 'Story',
  family: 'Family time', archive: 'Your archive', item: 'Archive item', contribute: 'Share a story', share: 'Share offline',
  profile: 'Your profile', user: 'Community profile', groups: 'Communities', collections: 'Collections',
  messages: 'Messages', chat: 'Messages', feed: 'Community feed', today: 'Today', play: 'Play & practice',
  requests: 'Community requests', roots: 'Family roots', circles: 'Learning circles', shop: 'Bead shop',
  calendar: 'Heritage calendar', wrapped: 'Weekly recap', kitchen: 'Heritage kitchen', games: 'Heritage games',
  explore: 'People & cultures', library: 'Library', ceremonies: 'Ceremonies', lobola: 'Ceremonies',
  weddings: 'Ceremonies', read: 'Reader', indaba: 'Indaba', write: 'Writers’ studio', ingqondo: 'Ask the archive',
  studio: 'Studio', consensus: 'Consensus', workbench: 'Verification workbench', forge: 'Screen forge', patterns: 'Pattern studio',
};
const wideSections = new Set(['ingqondo', 'studio', 'consensus', 'workbench', 'forge', 'patterns', 'messages', 'chat']);

function activeSection(section: string) {
  if (['learn', 'lesson', 'phrasebook'].includes(section)) return 'learn';
  if (['archive', 'item', 'contribute', 'share'].includes(section)) return 'archive';
  if (['profile', 'shop', 'wrapped'].includes(section)) return 'profile';
  if (section === '' || section === 'feed') return '';
  if (['messages', 'chat'].includes(section)) return false;
  return 'discover';
}
export default function MobileShell({ children, section, online }: { children: ReactNode; section: string; online: boolean }) {
  const { notifications, progress } = useApp();
  const [showNotifications, setShowNotifications] = useState(false);
  const [chatTarget, setChatTarget] = useState<ChatDockTarget | null>(null);
  useEffect(() => {
    const openChat = (event: Event) => setChatTarget((event as CustomEvent<ChatDockTarget>).detail);
    window.addEventListener('open-chat-dock', openChat);
    return () => window.removeEventListener('open-chat-dock', openChat);
  }, []);
  const active = activeSection(section);
  const unread = notifications.filter((n) => !n.read).length;
  return <div className="mobile-app">
    <header className="mobile-header">
      <div className="header-inner">
        <button className="wordmark" onClick={() => go('')} aria-label="DigiHeritage home"><span className="brand-mark">d<span>.</span></span><span>Digi<span>Heritage</span><small>KEEPING CULTURE CLOSE</small></span></button>
        <div className="header-actions">
          {!online && <span className="offline-label">Offline</span>}
          <span className="header-xp">{progress.xp} XP</span><button className="header-beads" onClick={() => go('shop')} aria-label={`${progress.beads} beads, open shop`}>📿 {progress.beads}</button>
          <IconButton aria-label="Search" onClick={() => go('discover')} className="header-icon search-button"><SearchRounded /></IconButton>
          <IconButton aria-label="Messages" onClick={() => go('messages')} className="header-icon message-button"><ChatBubbleOutlineRounded /></IconButton>
          <IconButton aria-label="Notifications" onClick={() => setShowNotifications(true)} className="header-icon"><Badge badgeContent={unread} color="primary" max={9}><NotificationsNoneRounded /></Badge></IconButton>
        </div>
      </div>
    </header>
    <div className="app-body">
      <aside className="desktop-nav" aria-label="Main navigation">
        <p>YOUR SPACE</p>
        {nav.map((item) => <button key={item.path} className={active === item.path ? 'selected' : ''} onClick={() => go(item.path)}>{item.icon}<span>{item.label}</span></button>)}
        <button className="nav-extra" onClick={() => go('messages')}><ChatBubbleOutlineRounded /><span>Messages</span></button><button className="nav-post" onClick={() => go('contribute')}>Share a story</button><div className="desktop-nav-note"><strong>Culture lives with us.</strong><span>Learn, remember and share, one story at a time.</span></div>
      </aside>
      <main className="app-main" id="main-content">
        {section && section !== 'discover' ? <div className={`interior-layout ${wideSections.has(section) ? 'interior-wide' : ''}`}>
          <div className="interior-column"><div className="interior-header"><IconButton aria-label="Go back" onClick={() => back('')}><ArrowBackRounded /></IconButton><div><strong>{pageTitles[section] ?? 'DigiHeritage'}</strong><span>DigiHeritage</span></div></div><div className="interior-content">{children}</div></div>
          {!wideSections.has(section) && <aside className="interior-sidebar" aria-label="Explore more"><button className="sidebar-search" onClick={() => go('discover')}><SearchRounded /> Search DigiHeritage</button><div className="interior-aside-card"><h2>Explore more</h2><p>Find a story, learn a language or discover something new.</p><button onClick={() => go('discover')}>Browse heritage <ArrowForwardRounded /></button></div><div className="interior-aside-note">Your heritage, in your hands.<br />Saved content is available on this device.</div></aside>}
        </div> : children}
      </main>
    </div>
    <BottomNavigation className="mobile-bottom-nav" value={active} onChange={(_, value: string) => go(value)} showLabels aria-label="Main navigation">
      {nav.map((item) => <BottomNavigationAction key={item.path} value={item.path} label={item.label} icon={item.icon} />)}
    </BottomNavigation>
    {chatTarget && <FacebookChatDock target={chatTarget} onClose={() => setChatTarget(null)} />}
    {showNotifications && <NotificationsModal isOpen onClose={() => setShowNotifications(false)} />}
  </div>;
}
