import { useApp } from '../state/store';
import { go } from '../router';
import BeadAvatar from './BeadAvatar';
import { displayStreak } from '../lib/progress';

// ------------------------------------------------------------- CREATE DROPDOWN
interface CreateDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectOption: (kind: string, category?: string) => void;
}

export function FacebookCreateDropdown({ isOpen, onClose, onSelectOption }: CreateDropdownProps) {
  if (!isOpen) return null;

  const items = [
    {
      title: 'Post on Feed',
      subtitle: 'Share a story, reflection, question or clan news',
      icon: '✍️',
      action: () => onSelectOption('story'),
    },
    {
      title: 'Lobola & Wedding Ceremony',
      subtitle: 'Document a customary stage, checklist or advice',
      icon: '💍',
      action: () => onSelectOption('story', 'ceremonies'),
    },
    {
      title: 'Book, Novel or Praise Poem',
      subtitle: 'Publish literature or clan Izibongo verses',
      icon: '📖',
      action: () => onSelectOption('writing', 'literature'),
    },
    {
      title: 'Traditional Recipe',
      subtitle: 'Add an authentic South African culinary dish',
      icon: '🍲',
      action: () => onSelectOption('recipe', 'food'),
    },
    {
      title: 'Indigenous Game or Activity',
      subtitle: 'Share play rules or challenge on Morabaraba',
      icon: '🎮',
      action: () => onSelectOption('game', 'games'),
    },
    {
      title: 'Cultural Group (Isizwe)',
      subtitle: 'Form a community around a language or region',
      icon: '👥',
      action: () => {
        onClose();
        go('groups');
      },
    },
    {
      title: 'Curated Collection (Isikhwama)',
      subtitle: 'Bundle traditional knowledge into an anthology',
      icon: '📁',
      action: () => {
        onClose();
        go('collections');
      },
    },
  ];

  return (
    <div
      className="fb-dropdown fb-create-dropdown"
      style={{
        position: 'absolute',
        top: 52,
        right: 140,
        width: 320,
        backgroundColor: '#ffffff',
        borderRadius: 8,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
        border: '1px solid #ced0d4',
        zIndex: 1100,
        padding: '8px 0',
      }}
    >
      <div style={{ padding: '8px 16px', borderBottom: '1px solid #e4e6eb' }}>
        <b style={{ fontSize: '1.05rem', color: '#050505' }}>Create (Ukudala)</b>
      </div>
      <div style={{ maxHeight: 380, overflowY: 'auto' }}>
        {items.map((it, idx) => (
          <div
            key={idx}
            onClick={() => {
              it.action();
              onClose();
            }}
            role="button"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 16px',
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f2f5')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <span style={{ fontSize: '1.4rem' }}>{it.icon}</span>
            <div>
              <b style={{ fontSize: '0.9rem', color: '#050505', display: 'block' }}>{it.title}</b>
              <span className="tiny muted" style={{ display: 'block', lineHeight: 1.3 }}>{it.subtitle}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------- NOTIFICATIONS DROPDOWN
interface NotifsDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FacebookNotifsDropdown({ isOpen, onClose }: NotifsDropdownProps) {
  const { notifications, markNotificationRead, clearNotifications } = useApp();

  if (!isOpen) return null;

  return (
    <div
      className="fb-dropdown fb-notifs-dropdown"
      style={{
        position: 'absolute',
        top: 52,
        right: 80,
        width: 340,
        backgroundColor: '#ffffff',
        borderRadius: 8,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
        border: '1px solid #ced0d4',
        zIndex: 1100,
        padding: '8px 0',
      }}
    >
      <div className="row between items-center" style={{ padding: '8px 16px', borderBottom: '1px solid #e4e6eb' }}>
        <b style={{ fontSize: '1.05rem', color: '#050505' }}>Notifications</b>
        <button
          onClick={() => clearNotifications()}
          style={{ border: 'none', background: 'transparent', color: 'var(--fb-primary)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
        >
          Mark all read
        </button>
      </div>
      <div style={{ maxHeight: 360, overflowY: 'auto' }}>
        {notifications.length === 0 ? (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: '#65676b', fontSize: '0.9rem' }}>
            No new notifications. All quiet in the kraal!
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                markNotificationRead(n.id);
                onClose();
              }}
              role="button"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                padding: '10px 16px',
                cursor: 'pointer',
                backgroundColor: n.read ? 'transparent' : '#f0f7ff',
                borderBottom: '1px solid #f0f2f5',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f2f5')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = n.read ? 'transparent' : '#f0f7ff')}
            >
              <span style={{ fontSize: '1.4rem' }}>{n.actor?.avatarEmoji || '🔔'}</span>
              <div style={{ flex: 1 }}>
                <b style={{ fontSize: '0.88rem', color: '#050505', display: 'block' }}>{n.actor?.name || 'Community'}</b>
                <p style={{ margin: '2px 0 4px', fontSize: '0.82rem', color: '#65676b', lineHeight: 1.35 }}>{n.text}</p>
                <span className="tiny muted">{new Date(n.createdAt).toLocaleDateString()}</span>
              </div>
              {!n.read && (
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'var(--fb-primary)', marginTop: 6 }} />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------- PROFILE DROPDOWN
interface ProfileDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FacebookProfileDropdown({ isOpen, onClose }: ProfileDropdownProps) {
  const { profile, progress } = useApp();

  if (!isOpen || !profile) return null;

  return (
    <div
      className="fb-dropdown fb-profile-dropdown"
      style={{
        position: 'absolute',
        top: 52,
        right: 16,
        width: 300,
        backgroundColor: '#ffffff',
        borderRadius: 8,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
        border: '1px solid #ced0d4',
        zIndex: 1100,
        padding: '8px 0',
      }}
    >
      {/* User Card */}
      <div
        onClick={() => {
          onClose();
          go('profile');
        }}
        role="button"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 16px',
          margin: '0 8px 8px',
          borderRadius: 8,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          cursor: 'pointer',
          backgroundColor: '#ffffff',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f2f5')}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
      >
        <BeadAvatar grid={progress.avatar} size={40} />
        <div>
          <b style={{ fontSize: '0.95rem', color: '#050505', display: 'block' }}>{profile.name}</b>
          <span className="tiny muted">{profile.clan || 'Cultural Custodian'} · View profile</span>
        </div>
      </div>

      <div style={{ height: 1, backgroundColor: '#e4e6eb', margin: '4px 0' }} />

      <div style={{ padding: '4px 0' }}>
        {[
          { icon: '📿', title: `${progress.beads} Beads · Shop`, route: 'shop' },
          { icon: '🔥', title: `Streak: ${displayStreak(progress)} days`, route: 'profile' },
          { icon: '🌳', title: 'Family Roots Tree', route: 'roots' },
          { icon: '🗓️', title: 'Heritage Calendar', route: 'calendar' },
          { icon: '🎞️', title: 'Weekly Cultural Recap', route: 'wrapped' },
          { icon: '📴', title: 'Offline Pack Sync', route: 'share' },
        ].map((item, idx) => (
          <div
            key={idx}
            onClick={() => {
              onClose();
              go(item.route);
            }}
            role="button"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              color: '#050505',
              fontWeight: 500,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f2f5')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
            <span>{item.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------- SEARCH RESULTS DROPDOWN
interface SearchDropdownProps {
  query: string;
  isOpen: boolean;
  onClose: () => void;
}

export function FacebookSearchDropdown({ query, isOpen, onClose }: SearchDropdownProps) {
  if (!isOpen || !query.trim()) return null;

  const q = query.toLowerCase();

  const searchResults = [
    // Ceremonies
    { title: 'Zulu Lobola Protocol & Abakhongi Steps', type: '💍 Ceremony', route: 'ceremonies' },
    { title: 'Zulu Umgcagco & Umabo Mat Gifting', type: '👰 Wedding', route: 'ceremonies' },
    { title: 'Xhosa Umtshato & Ukutyiswa Amasi', type: '👰 Wedding', route: 'ceremonies' },
    { title: 'Basotho Lenyalo & Seanamarena Blanket', type: '💍 Ceremony', route: 'ceremonies' },
    // Literature
    { title: 'Mhudi by Sol T. Plaatje (1930)', type: '📖 Novel', route: 'read/work-mhudi' },
    { title: 'The Story of an African Farm (Schreiner)', type: '📖 Classic', route: 'read/work-african-farm' },
    { title: 'Izibongo zeNkosi uShaka kaSenzangakhona', type: '📜 Praise Poem', route: 'library' },
    // Recipes
    { title: 'Umngqusho (Samp and Sugar Beans)', type: '🍲 Traditional Food', route: 'kitchen/umngqusho' },
    { title: 'Ting ya Mabele (Fermented Sorghum Porridge)', type: '🍲 Traditional Food', route: 'kitchen/ting' },
    { title: 'Durban Mutton Bunny Chow', type: '🍲 Traditional Food', route: 'kitchen/bunny-chow' },
    // Games
    { title: 'Morabaraba Board (Playable Online AI)', type: '🎮 Indigenous Game', route: 'games/morabaraba' },
    { title: 'Diketo (Stone Coordination & Counting)', type: '🎮 Play Activity', route: 'games/diketo' },
    { title: 'Kgati (Skipping Rope Rhymes)', type: '🎮 Play Activity', route: 'games/kgati' },
    // Groups
    { title: 'Zulu Folklore & Wisdom Keepers', type: '👥 Community', route: 'groups/grp-zulu-lore' },
    { title: 'Township Indigenous Games League', type: '👥 Community', route: 'groups/grp-kasi-games' },
    { title: 'African Literature & Poetry Guild', type: '👥 Community', route: 'groups/grp-african-literature' },
  ].filter((r) => r.title.toLowerCase().includes(q) || r.type.toLowerCase().includes(q));

  return (
    <div
      className="fb-dropdown fb-search-results-dropdown"
      style={{
        position: 'absolute',
        top: 50,
        left: 0,
        width: 360,
        backgroundColor: '#ffffff',
        borderRadius: 8,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
        border: '1px solid #ced0d4',
        zIndex: 1100,
        padding: '8px 0',
      }}
    >
      <div style={{ padding: '6px 14px', borderBottom: '1px solid #e4e6eb' }}>
        <span className="tiny muted">Results for “{query}”</span>
      </div>
      <div style={{ maxHeight: 320, overflowY: 'auto' }}>
        {searchResults.length === 0 ? (
          <div style={{ padding: '16px', textAlign: 'center', color: '#65676b', fontSize: '0.88rem' }}>
            No exact matches found. Press Enter to search community archive.
          </div>
        ) : (
          searchResults.map((r, i) => (
            <div
              key={i}
              onClick={() => {
                onClose();
                go(r.route);
              }}
              role="button"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 14px',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f2f5')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <div>
                <b style={{ fontSize: '0.88rem', color: '#050505', display: 'block' }}>{r.title}</b>
                <span className="tiny muted">{r.type}</span>
              </div>
              <span className="tiny" style={{ color: 'var(--fb-primary)', fontWeight: 600 }}>Open →</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
