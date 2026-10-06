import { useState } from 'react';
import { useApp } from '../state/store';
import { go, back } from '../router';
import { SEED_PROFILES } from '../content/social';
import BeadAvatar from '../components/BeadAvatar';
import GroupItemModal from '../components/GroupItemModal';

interface SocialProfileProps {
  handle?: string;
}

export default function SocialProfile({ handle }: SocialProfileProps) {
  const { profile, progress, items, posts, collections, groups, toggleFollow, saveProfile, toast } = useApp();

  const [activeTab, setActiveTab] = useState<'posts' | 'collections' | 'groups' | 'badges'>('posts');
  const [isEditing, setIsEditing] = useState(false);
  const [editClan, setEditClan] = useState(profile?.clan || 'Mntungwa');
  const [editBio, setEditBio] = useState(profile?.bio || 'Preserving our living South African heritage.');
  const [editLocation, setEditLocation] = useState(profile?.location || 'Gauteng, South Africa');
  const [groupingItem, setGroupingItem] = useState<{ id: string; title: string } | null>(null);

  // If handle is provided and not current user, find seeded profile
  const userHandle = profile?.handle || `@${(profile?.name || 'user').toLowerCase().replace(/\s+/g, '_')}`;
  const isMe = !handle || handle === userHandle;

  const targetProfile = isMe
    ? {
        name: profile?.name || 'You',
        handle: userHandle,
        clan: profile?.clan || 'Custodian of Heritage',
        location: profile?.location || 'South Africa',
        role: profile?.custodian ? 'Community Custodian' : 'Heritage Enthusiast',
        avatarEmoji: profile?.avatarEmoji || '👤',
        bio: profile?.bio || 'Learning languages, preserving family recipes, playing traditional games, and honoring our elders.',
        followers: 120,
        following: progress.following?.length || 2,
        postsCount: posts.filter((p) => p.author.handle === userHandle).length,
        itemsGrouped: progress.counters.itemsGrouped || 3,
        beads: progress.beads,
      }
    : SEED_PROFILES.find((p) => p.handle === handle) || SEED_PROFILES[0];

  const isFollowing = progress.following?.includes(targetProfile.handle);

  // Author's posts & items
  const authorPosts = posts.filter(
    (p) => p.author.handle === targetProfile.handle || (isMe && p.author.name === profile?.name),
  );
  const authorItems = items.filter(
    (i) => i.origin === (isMe ? 'local' : 'seed') && (isMe ? true : i.speaker.toLowerCase().includes(targetProfile.name.toLowerCase().split(' ')[0])),
  );
  const authorCollections = collections.filter(
    (c) => c.createdBy.handle === targetProfile.handle || (isMe && c.createdBy.name === profile?.name),
  );
  const authorGroups = groups.filter((g) => (isMe ? g.isJoined : g.elders.some((e) => e.includes(targetProfile.name))));

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await saveProfile({
      ...profile,
      clan: editClan.trim(),
      bio: editBio.trim(),
      location: editLocation.trim(),
    });
    setIsEditing(false);
    toast('Profile updated!', '✨');
  };

  return (
    <div className="stack social-profile-screen">
      <div className="row between items-center">
        <button className="link small" onClick={() => back('')}>
          ← Back
        </button>
        {/* Switch profiles selector */}
        <div className="row gap-xs items-center">
          <span className="small muted">View profile:</span>
          <select
            className="small"
            value={isMe ? userHandle : targetProfile.handle}
            onChange={(e) => {
              if (e.target.value === userHandle) go('profile');
              else go(`user/${e.target.value}`);
            }}
          >
            <option value={userHandle}>{profile?.name} (You)</option>
            {SEED_PROFILES.map((sp) => (
              <option key={sp.handle} value={sp.handle}>
                {sp.name} ({sp.handle})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Profile Header Card */}
      <section className="card profile-header-card">
        <div className="profile-header-top row between items-start">
          <div className="profile-avatar-wrap">
            {isMe ? (
              <BeadAvatar grid={progress.avatar} size={72} />
            ) : (
              <span className="big-emoji" style={{ fontSize: '3.5rem' }}>{targetProfile.avatarEmoji}</span>
            )}
          </div>
          <div className="row gap-xs">
            {isMe ? (
              <button className="btn small" onClick={() => setIsEditing(!isEditing)}>
                {isEditing ? 'Cancel' : 'Edit Profile'}
              </button>
            ) : (
              <>
                <button
                  className={`btn small ${isFollowing ? '' : 'primary'}`}
                  onClick={() => toggleFollow(targetProfile.handle)}
                >
                  {isFollowing ? 'Following ✓' : '＋ Follow'}
                </button>
                <button className="btn small" onClick={() => go('messages')}>
                  💬 Message
                </button>
              </>
            )}
          </div>
        </div>

        <div className="profile-info-block">
          <h2>{targetProfile.name}</h2>
          <p className="profile-handle small muted">
            {targetProfile.handle} · {targetProfile.role}
          </p>
          {targetProfile.clan && (
            <p className="profile-clan">
              <b>Clan / Isiduko:</b> {targetProfile.clan}
            </p>
          )}
          {targetProfile.location && (
            <p className="small muted">📍 {targetProfile.location}</p>
          )}
          <p className="profile-bio" style={{ marginTop: '8px' }}>
            {targetProfile.bio}
          </p>
        </div>

        {/* Stats Row */}
        <div className="profile-stats-bar">
          <div className="stat-unit">
            <b>{authorPosts.length + authorItems.length}</b>
            <span>Items & Posts</span>
          </div>
          <div className="stat-unit">
            <b>{authorCollections.length}</b>
            <span>Collections</span>
          </div>
          <div className="stat-unit">
            <b>{targetProfile.followers}</b>
            <span>Followers</span>
          </div>
          <div className="stat-unit">
            <b>{targetProfile.following}</b>
            <span>Following</span>
          </div>
          <div className="stat-unit">
            <b>📿 {targetProfile.beads}</b>
            <span>Beads</span>
          </div>
        </div>
      </section>

      {/* Edit Form Modal/Card */}
      {isEditing && (
        <form onSubmit={handleSaveEdit} className="card stack-xs edit-profile-box">
          <h4>Edit Cultural Identity</h4>
          <div className="form-group">
            <label className="small">Clan Name / Isiduko / Isithakazelo / Totem</label>
            <input
              type="text"
              placeholder="e.g. Mntungwa, Dlomo, Bhele, Mofokeng"
              value={editClan}
              onChange={(e) => setEditClan(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="small">Bio</label>
            <textarea
              rows={2}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="small">Location</label>
            <input
              type="text"
              placeholder="e.g. Soweto, Gauteng"
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
            />
          </div>
          <div className="row gap-xs">
            <button type="submit" className="btn primary small grow">Save Profile</button>
            <button type="button" className="btn small" onClick={() => setIsEditing(false)}>Cancel</button>
          </div>
        </form>
      )}

      {/* Profile Tabs */}
      <div className="tab-pills">
        <button className={activeTab === 'posts' ? 'active' : ''} onClick={() => setActiveTab('posts')}>
          📝 Posts & Items ({authorPosts.length + authorItems.length})
        </button>
        <button className={activeTab === 'collections' ? 'active' : ''} onClick={() => setActiveTab('collections')}>
          📁 Collections ({authorCollections.length})
        </button>
        <button className={activeTab === 'groups' ? 'active' : ''} onClick={() => setActiveTab('groups')}>
          👥 Groups ({authorGroups.length})
        </button>
        {isMe && (
          <button className={activeTab === 'badges' ? 'active' : ''} onClick={() => setActiveTab('badges')}>
            📿 Badges ({Object.keys(progress.badges || {}).length})
          </button>
        )}
      </div>

      {/* TAB: POSTS & ITEMS */}
      {activeTab === 'posts' && (
        <div className="stack-sm">
          {authorPosts.map((post) => (
            <div key={post.id} className="card post-card">
              <div className="row between items-center">
                <span className="small tag-pill">{post.category || 'culture'}</span>
                <span className="small muted">{new Date(post.createdAt).toLocaleDateString()}</span>
              </div>
              <p style={{ margin: '8px 0' }}>{post.text}</p>
              {post.attachedItemTitle && (
                <div className="post-attached-box" onClick={() => go(`item/${post.attachedItemId}`)}>
                  <b>{post.attachedItemTitle}</b>
                  {post.attachedItemExcerpt && <p className="small muted clamp2">{post.attachedItemExcerpt}</p>}
                </div>
              )}
              <div className="post-actions-bar">
                <span>👏 {post.reactions.respect}</span>
                <span>💎 {post.reactions.beads}</span>
                <span>❤️ {post.reactions.love}</span>
                <span>🔥 {post.reactions.fire}</span>
                <span>💬 {post.comments?.length || 0} comments</span>
              </div>
            </div>
          ))}

          {authorItems.map((item) => (
            <div key={item.id} className="card item-card compact" onClick={() => go(`item/${item.id}`)} role="button">
              <div className="row between">
                <span className="tag-pill">{item.kind}</span>
                <span className="small muted">{item.region}</span>
              </div>
              <h4>{item.title}</h4>
              <p className="small muted clamp2">{item.description}</p>
              <div className="row between items-center" style={{ marginTop: 'auto', paddingTop: '8px' }}>
                <span className="small muted">by {item.speaker}</span>
                <button
                  className="btn small"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGroupingItem(item);
                  }}
                >
                  📁 Group
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: COLLECTIONS */}
      {activeTab === 'collections' && (
        <div className="grid2">
          {authorCollections.length === 0 ? (
            <div className="card text-center" style={{ gridColumn: '1 / -1', padding: '30px' }}>
              <p className="big-emoji">📁</p>
              <p className="muted">No collections created yet.</p>
              {isMe && (
                <button className="btn primary small" style={{ marginTop: '10px' }} onClick={() => go('groups')}>
                  Create Collection
                </button>
              )}
            </div>
          ) : (
            authorCollections.map((col) => (
              <div key={col.id} className="card col-card" onClick={() => go('groups')} role="button">
                <span className="big-emoji">{col.emoji}</span>
                <h4>{col.title}</h4>
                <p className="small muted clamp2">{col.description}</p>
                <div className="row between items-center" style={{ marginTop: 'auto', paddingTop: '8px' }}>
                  <span className="small muted">{col.itemIds?.length || 0} items</span>
                  <span className="link small">View Collection →</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: GROUPS */}
      {activeTab === 'groups' && (
        <div className="grid2">
          {authorGroups.map((grp) => (
            <div key={grp.id} className="card group-card" onClick={() => go(`groups/${grp.id}`)} role="button">
              <span className="big-emoji">{grp.emoji}</span>
              <h4>{grp.name}</h4>
              <p className="small muted clamp2">{grp.description}</p>
              <span className="link small" style={{ marginTop: 'auto' }}>Open Group →</span>
            </div>
          ))}
        </div>
      )}

      {/* TAB: BADGES */}
      {activeTab === 'badges' && (
        <div className="grid2">
          {Object.entries(progress.badges || {}).map(([id, date]) => (
            <div key={id} className="card badge earned compact">
              <span className="big-emoji">📿</span>
              <div>
                <b>{id.replace(/-/g, ' ')}</b>
                <p className="small muted">Earned on {new Date(date).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {groupingItem && (
        <GroupItemModal item={groupingItem} isOpen={true} onClose={() => setGroupingItem(null)} />
      )}
    </div>
  );
}
