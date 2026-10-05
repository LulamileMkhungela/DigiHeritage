import { useApp } from '../state/store';
import { useRoute, go } from '../router';
import BeadAvatar from './BeadAvatar';
import { displayStreak, levelFor } from '../lib/progress';

export default function FacebookLeftSidebar() {
  const { profile, progress } = useApp();
  const route = useRoute();

  if (!profile) return null;

  const currentPath = route.path[0] || '';
  const lvl = levelFor(progress.xp);

  return (
    <aside className="fb-sidebar-left" aria-label="Shortcuts">
      <div className="fb-left-card">
        {/* User Profile shortcut */}
        <div className="fb-user-shortcut" onClick={() => go('profile')} role="button">
          <BeadAvatar grid={progress.avatar} size={40} />
          <div className="fb-user-shortcut-meta">
            <b>{profile.name}</b>
            <span className="small muted">
              {lvl.emoji} {lvl.name} · 🔥 {displayStreak(progress)}d
            </span>
          </div>
        </div>

        <div className="fb-divider" />

        {/* Facebook Main Navigation List */}
        <nav className="fb-menu-list">
          <button
            className={`fb-menu-item ${currentPath === '' || currentPath === 'feed' ? 'active-menu' : ''}`}
            onClick={() => go('')}
          >
            <span className="fb-menu-icon" style={{ background: '#fdf2e9' }}>🏠</span>
            <span>Home Feed</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'ceremonies' || currentPath === 'lobola' || currentPath === 'weddings' ? 'active-menu' : ''}`}
            onClick={() => go('ceremonies')}
          >
            <span className="fb-menu-icon" style={{ background: '#fee2e2' }}>💍</span>
            <span>Lobola & Wedding Ceremonies</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'stories' || currentPath === 'story' ? 'active-menu' : ''}`}
            onClick={() => go('stories')}
          >
            <span className="fb-menu-icon" style={{ background: '#fef08a' }}>📖</span>
            <span>Stories, Fairytales & Intsomi</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'library' || currentPath === 'read' ? 'active-menu' : ''}`}
            onClick={() => go('library')}
          >
            <span className="fb-menu-icon" style={{ background: '#e0e7ff' }}>📚</span>
            <span>Books, Novels & Literature</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'kitchen' ? 'active-menu' : ''}`}
            onClick={() => go('kitchen')}
          >
            <span className="fb-menu-icon" style={{ background: '#fef3c7' }}>🍲</span>
            <span>Traditional Food & Recipes</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'games' || currentPath === 'play' ? 'active-menu' : ''}`}
            onClick={() => go('games')}
          >
            <span className="fb-menu-icon" style={{ background: '#f3e8ff' }}>🎮</span>
            <span>Play Activities & Indigenous Games</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'groups' ? 'active-menu' : ''}`}
            onClick={() => go('groups')}
          >
            <span className="fb-menu-icon" style={{ background: '#dcfce7' }}>👥</span>
            <span>Cultural Communities & Groups</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'collections' ? 'active-menu' : ''}`}
            onClick={() => go('collections')}
          >
            <span className="fb-menu-icon" style={{ background: '#ffedd5' }}>📁</span>
            <span>Saved Collections</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'profile' ? 'active-menu' : ''}`}
            onClick={() => go('profile')}
          >
            <span className="fb-menu-icon" style={{ background: '#fce7f3' }}>👤</span>
            <span>Your Cultural Profile</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'explore' ? 'active-menu' : ''}`}
            onClick={() => go('explore')}
          >
            <span className="fb-menu-icon" style={{ background: '#ede9fe' }}>🌍</span>
            <span>11 Living Cultures & Totems</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'indaba' ? 'active-menu' : ''}`}
            onClick={() => go('indaba')}
          >
            <span className="fb-menu-icon" style={{ background: '#fef9c3' }}>💬</span>
            <span>Indaba Community Q&A</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'archive' ? 'active-menu' : ''}`}
            onClick={() => go('archive')}
          >
            <span className="fb-menu-icon" style={{ background: '#f1f5f9' }}>🎙️</span>
            <span>Heritage Archive & Audio</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'write' ? 'active-menu' : ''}`}
            onClick={() => go('write')}
          >
            <span className="fb-menu-icon" style={{ background: '#ccfbf1' }}>✍️</span>
            <span>Creative Write Studio</span>
          </button>
          <button
            className={`fb-menu-item ${currentPath === 'share' ? 'active-menu' : ''}`}
            onClick={() => go('share')}
          >
            <span className="fb-menu-icon" style={{ background: '#ecfccb' }}>📴</span>
            <span>Offline Sync & Packs</span>
          </button>
        </nav>

        <div className="fb-divider" />

        {/* Pinned Communities */}
        <div className="fb-pinned-groups">
          <span className="fb-section-title">Your Communities</span>
          <div className="fb-group-mini-item" onClick={() => go('stories')} role="button">
            <span className="fb-mini-group-badge" style={{ background: '#d97706' }}>📖</span>
            <div>
              <b>Gogo’s Intsomi & Fairytales Fireside</b>
              <span className="small muted">2.3k members</span>
            </div>
          </div>
          <div className="fb-group-mini-item" onClick={() => go('ceremonies')} role="button">
            <span className="fb-mini-group-badge" style={{ background: '#b91c1c' }}>💍</span>
            <div>
              <b>Lobola & Traditional Weddings</b>
              <span className="small muted">1.8k members</span>
            </div>
          </div>
          <div className="fb-group-mini-item" onClick={() => go('library')} role="button">
            <span className="fb-mini-group-badge" style={{ background: '#1d4ed8' }}>📚</span>
            <div>
              <b>African Literature & Poetry Guild</b>
              <span className="small muted">1.4k members</span>
            </div>
          </div>
          <div className="fb-group-mini-item" onClick={() => go('games')} role="button">
            <span className="fb-mini-group-badge" style={{ background: '#9e3d1b' }}>🎮</span>
            <div>
              <b>Kasi Indigenous Games League</b>
              <span className="small muted">840 members</span>
            </div>
          </div>
          <div className="fb-group-mini-item" onClick={() => go('kitchen')} role="button">
            <span className="fb-mini-group-badge" style={{ background: '#1a7f5a' }}>🍲</span>
            <div>
              <b>Traditional Kitchen & Feast</b>
              <span className="small muted">1.2k members</span>
            </div>
          </div>
        </div>

        <div className="fb-footer-meta">
          <p className="tiny muted">
            DigiHeritage © 2026 · African Cultural Social Media Network · Built faithfully for all 11 South African nations
          </p>
        </div>
      </div>
    </aside>
  );
}
