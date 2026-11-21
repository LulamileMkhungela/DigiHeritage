import { useState, useEffect } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import type { CategoryId, HeritageCollection, HeritageGroup } from '../types';
import { CATEGORIES } from '../content/categories';
import { CULTURES } from '../content/cultures';
import GroupItemModal from '../components/GroupItemModal';
import MakeItemModal from '../components/MakeItemModal';

interface GroupsHubProps {
  initialGroupId?: string;
  initialColId?: string;
}

export default function GroupsHub({ initialGroupId, initialColId }: GroupsHubProps) {
  const {
    groups,
    collections,
    items,
    profile,
    toggleJoinGroup,
    saveGroup,
    saveCollection,
    removeItemFromCollection,
    savePost,
    toast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'groups' | 'collections'>(initialColId ? 'collections' : 'groups');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(initialGroupId || null);
  const [selectedColId, setSelectedColId] = useState<string | null>(initialColId || null);

  useEffect(() => {
    setSelectedGroupId(initialGroupId || null);
    setSelectedColId(initialColId || null);
    if (initialColId) setActiveTab('collections');
  }, [initialGroupId, initialColId]);

  // Group Detail sub-tab
  const [groupSubTab, setGroupSubTab] = useState<'items' | 'feed' | 'members'>('items');
  const [filterCategory, setFilterCategory] = useState<CategoryId | 'all'>('all');

  // Modals
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showCreateCol, setShowCreateCol] = useState(false);
  const [showMakeItemModal, setShowMakeItemModal] = useState(false);
  const [groupingItem, setGroupingItem] = useState<{ id: string; title: string } | null>(null);

  // Create Group Form State
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupHandle, setNewGroupHandle] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupEmoji, setNewGroupEmoji] = useState('🦁');
  const [newGroupCulture, setNewGroupCulture] = useState('zulu');

  // Create Collection Form State
  const [newColTitle, setNewColTitle] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColEmoji, setNewColEmoji] = useState('📁');
  const [newColCategory, setNewColCategory] = useState<CategoryId | 'mixed'>('mixed');

  // Group detail view
  const activeGroup = groups.find((g) => g.id === selectedGroupId);
  const activeCol = collections.find((c) => c.id === selectedColId);

  // Filtered grouped items in active group
  const groupItems = activeGroup
    ? items.filter((it) => (activeGroup.itemIds || []).includes(it.id) || it.groupId === activeGroup.id)
    : [];
  const filteredGroupItems = filterCategory === 'all' ? groupItems : groupItems.filter((i) => i.category === filterCategory);

  // Items in active collection
  const colItems = activeCol ? items.filter((it) => (activeCol.itemIds || []).includes(it.id)) : [];

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    const grpId = `grp-${Date.now()}`;
    const newGroup: HeritageGroup = {
      id: grpId,
      name: newGroupName.trim(),
      handle: newGroupHandle.trim().startsWith('@') ? newGroupHandle.trim() : `@${newGroupHandle.trim() || newGroupName.toLowerCase().replace(/\s+/g, '_')}`,
      description: newGroupDesc.trim() || `Community dedicated to preserving ${newGroupName.trim()}.`,
      emoji: newGroupEmoji,
      culture: newGroupCulture,
      membersCount: 1,
      isJoined: true,
      elders: [profile?.name || 'Founder'],
      itemIds: [],
      rules: ['Respect each other and uphold cultural heritage.', 'Share authentic stories and questions.'],
      createdAt: new Date().toISOString(),
    };

    await saveGroup(newGroup);
    setShowCreateGroup(false);
    setNewGroupName(''); setNewGroupHandle(''); setNewGroupDesc('');
    setSelectedGroupId(grpId);
    toast(`Created group “${newGroupName}”!`, '🎉');
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;

    const colId = `col-${Date.now()}`;
    const newCol: HeritageCollection = {
      id: colId,
      title: newColTitle.trim(),
      description: newColDesc.trim() || `Curated anthology created by ${profile?.name || 'You'}.`,
      emoji: newColEmoji,
      category: newColCategory,
      createdBy: {
        name: profile?.name || 'You',
        handle: profile?.handle || `@${(profile?.name || 'user').toLowerCase().replace(/\s+/g, '_')}`,
        clan: profile?.clan || 'Custodian',
      },
      itemIds: [],
      isPublic: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      likes: 0,
    };

    await saveCollection(newCol);
    setShowCreateCol(false);
    setNewColTitle(''); setNewColDesc('');
    setSelectedColId(colId);
    toast(`Created collection “${newColTitle}”!`, '📁');
  };

  const handleShareCollectionToKraal = async (col: HeritageCollection) => {
    await savePost({
      id: `post-col-${Date.now()}`,
      author: {
        name: profile?.name || 'You',
        handle: profile?.handle || '@you',
        clan: profile?.clan || 'Custodian',
        avatarEmoji: profile?.avatarEmoji || '👤',
        badge: 'Curator',
      },
      text: `Check out my curated collection: “${col.title}” (${col.emoji}). It brings together ${col.itemIds?.length || 0} traditional treasures!`,
      createdAt: new Date().toISOString(),
      category: col.category === 'mixed' ? undefined : col.category,
      reactions: { respect: 1, beads: 0, love: 1, fire: 0 },
      userReactions: ['respect'],
      comments: [],
      shares: 1,
      collectionIds: [col.id],
    });
    toast(`Collection shared to Kraal feed!`, '🚀');
  };

  // ---------------------------------------------------------------- RENDER: GROUP DETAIL
  if (activeGroup) {
    return (
      <div className="stack group-detail-view">
        <button className="link small" onClick={() => setSelectedGroupId(null)}>
          ← Back to All Groups
        </button>

        <section
          className="card group-banner"
          style={{ background: activeGroup.bannerGradient || 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}
        >
          <div className="row between items-center">
            <span className="big-emoji" style={{ fontSize: '3rem' }}>{activeGroup.emoji}</span>
            <button
              className={`btn ${activeGroup.isJoined ? '' : 'primary'}`}
              onClick={() => toggleJoinGroup(activeGroup.id)}
            >
              {activeGroup.isJoined ? 'Joined ✓' : '＋ Join Group (+10 beads)'}
            </button>
          </div>
          <h2>{activeGroup.name}</h2>
          <p className="small" style={{ opacity: 0.9 }}>
            {activeGroup.handle} · {activeGroup.membersCount} members · Culture: {activeGroup.culture}
          </p>
          <p style={{ marginTop: '8px' }}>{activeGroup.description}</p>
          <div className="group-elders-tag">
            <span className="small">Elders & Custodians: {activeGroup.elders.join(', ')}</span>
          </div>
        </section>

        {/* Group Subtabs */}
        <div className="tab-pills group-detail-tabs" aria-label="Group sections">
          <button aria-pressed={groupSubTab === 'items'} className={groupSubTab === 'items' ? 'active' : ''} onClick={() => setGroupSubTab('items')}>
            📁 Grouped Items ({groupItems.length})
          </button>
          <button aria-pressed={groupSubTab === 'feed'} className={groupSubTab === 'feed' ? 'active' : ''} onClick={() => setGroupSubTab('feed')}>
            💬 Group Feed
          </button>
          <button aria-pressed={groupSubTab === 'members'} className={groupSubTab === 'members' ? 'active' : ''} onClick={() => setGroupSubTab('members')}>
            👥 Community & Rules
          </button>
        </div>

        {/* SUBTAB: GROUPED ITEMS */}
        {groupSubTab === 'items' && (
          <section className="stack-sm">
            <div className="row between items-center group-detail-actions">
              <h3>Grouped Cultural Items</h3>
              <button
                className="btn primary small"
                onClick={() => setShowMakeItemModal(true)}
              >
                ＋ Add Item to Group
              </button>
            </div>

            {/* Category Filter */}
            <div className="chip-row">
              <button
                className={`chip small ${filterCategory === 'all' ? 'active' : ''}`}
                onClick={() => setFilterCategory('all')}
              >
                All ({groupItems.length})
              </button>
              {CATEGORIES.map((cat) => {
                const count = groupItems.filter((i) => i.category === cat.id).length;
                if (count === 0) return null;
                return (
                  <button
                    key={cat.id}
                    className={`chip small ${filterCategory === cat.id ? 'active' : ''}`}
                    onClick={() => setFilterCategory(cat.id)}
                  >
                    {cat.emoji} {cat.label} ({count})
                  </button>
                );
              })}
            </div>

            {filteredGroupItems.length === 0 ? (
              <div className="card text-center stack-xs" style={{ padding: '30px' }}>
                <p className="big-emoji">📁</p>
                <b>No items in this category yet.</b>
                <p className="muted small">Be the first to group or create a recipe, game, story, or song for this community!</p>
                <div>
                  <button className="btn primary small" onClick={() => setShowMakeItemModal(true)}>
                    ＋ Contribute & Group an Item
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid2">
                {filteredGroupItems.map((it) => (
                  <div key={it.id} className="card item-card compact" onClick={() => go(`item/${it.id}`)} role="button">
                    <div className="row between">
                      <span className="tag-pill">{it.kind}</span>
                      <span className="small muted">{it.region}</span>
                    </div>
                    <h4>{it.title}</h4>
                    <p className="small muted clamp2">{it.description}</p>
                    <div className="row between items-center" style={{ marginTop: 'auto', paddingTop: '8px' }}>
                      <span className="small muted">by {it.speaker}</span>
                      <button
                        className="btn small"
                        onClick={(e) => {
                          e.stopPropagation();
                          setGroupingItem(it);
                        }}
                      >
                        📁 Group
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* SUBTAB: GROUP FEED */}
        {groupSubTab === 'feed' && (
          <section className="stack-sm">
            <div className="card compact group-composer-box">
              <p className="small muted">Share a reflection, question, or story inside {activeGroup.name}:</p>
              <button className="btn primary small" onClick={() => setShowMakeItemModal(true)}>
                ✍️ Post to this Group
              </button>
            </div>
            <p className="muted small text-center" style={{ padding: '20px' }}>
              Group posts are saved on this device. Open the community feed to browse posts.
            </p>
            <button className="btn small" onClick={() => go('feed')}>Open community feed</button>
          </section>
        )}

        {/* SUBTAB: COMMUNITY & RULES */}
        {groupSubTab === 'members' && (
          <section className="stack-sm">
            <div className="card">
              <h4>📜 Community Rules & Protocols</h4>
              <ul className="rules-list">
                {activeGroup.rules.map((rule, idx) => (
                  <li key={idx} className="small">{rule}</li>
                ))}
              </ul>
            </div>
            <div className="card">
              <h4>👥 Custodians & Elders</h4>
              <div className="stack-xs">
                {activeGroup.elders.map((elder, idx) => (
                  <div key={idx} className="row gap-sm items-center">
                    <span className="big-emoji">👵🏿</span>
                    <div>
                      <b>{elder}</b>
                      <p className="small muted">Elder & Oral Keeper</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {groupingItem && (
          <GroupItemModal item={groupingItem} isOpen={true} onClose={() => setGroupingItem(null)} />
        )}
        {showMakeItemModal && (
          <MakeItemModal
            isOpen={true}
            onClose={() => setShowMakeItemModal(false)}
            defaultGroupId={activeGroup.id}
          />
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------- RENDER: COLLECTION DETAIL
  if (activeCol) {
    return (
      <div className="stack col-detail-view">
        <button className="link small" onClick={() => setSelectedColId(null)}>
          ← Back to All Collections
        </button>

        <section className="card col-header-card" style={{ borderLeft: `6px solid ${activeCol.color || '#d97706'}` }}>
          <div className="row between items-center">
            <span className="big-emoji" style={{ fontSize: '3rem' }}>{activeCol.emoji}</span>
            <div className="row gap-xs">
              <button className="btn small" onClick={() => handleShareCollectionToKraal(activeCol)}>
                🚀 Share to Kraal
              </button>
            </div>
          </div>
          <h2>{activeCol.title}</h2>
          <p className="small muted">
            Curated by <b>{activeCol.createdBy.name}</b> ({activeCol.createdBy.clan || activeCol.createdBy.handle}) · {colItems.length} items
          </p>
          <p style={{ marginTop: '8px' }}>{activeCol.description}</p>
        </section>

        <div className="row between items-center group-detail-actions">
          <h3>Items Grouped in this Anthology ({colItems.length})</h3>
          <button className="btn primary small" onClick={() => go('archive')}>
            ＋ Add More Items from Archive
          </button>
        </div>

        {colItems.length === 0 ? (
          <div className="card text-center stack-xs" style={{ padding: '30px' }}>
            <p className="big-emoji">📁</p>
            <b>This collection is empty.</b>
            <p className="muted small">Browse the Archive, Recipes, or Games and click “Group” to add treasures here.</p>
            <div>
              <button className="btn primary small" onClick={() => go('archive')}>
                Browse Archive
              </button>
            </div>
          </div>
        ) : (
          <div className="grid2">
            {colItems.map((it) => (
              <div key={it.id} className="card item-card compact" onClick={() => go(`item/${it.id}`)} role="button">
                <div className="row between">
                  <span className="tag-pill">{it.kind}</span>
                  <button
                    className="icon-btn small"
                    title="Remove from collection"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItemFromCollection(activeCol.id, it.id);
                    }}
                  >
                    ✕
                  </button>
                </div>
                <h4>{it.title}</h4>
                <p className="small muted clamp2">{it.description}</p>
                <div className="row between items-center" style={{ marginTop: 'auto', paddingTop: '8px' }}>
                  <span className="small muted">by {it.speaker}</span>
                  <span className="small tag-pill">✓ In Anthology</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------- RENDER: HUBS OVERVIEW
  return (
    <div className="stack groups-hub-screen">
      <section className="groups-intro" aria-labelledby="groups-title">
        <div className="groups-intro-top">
          <div><h1 id="groups-title">Groups &amp; Collections</h1><p>Find a group or keep your favourite heritage items together.</p></div>
          <button className="btn primary small groups-create" onClick={() => (activeTab === 'groups' ? setShowCreateGroup(true) : setShowCreateCol(true))}>
            {activeTab === 'groups' ? '+ Create group' : '+ Create collection'}
          </button>
        </div>
        <div className="main-groups-switcher" role="group" aria-label="Browse groups or collections">
          <button aria-pressed={activeTab === 'groups'} className={activeTab === 'groups' ? 'active' : ''} onClick={() => setActiveTab('groups')}>
            Groups <span>{groups.length}</span>
          </button>
          <button aria-pressed={activeTab === 'collections'} className={activeTab === 'collections' ? 'active' : ''} onClick={() => setActiveTab('collections')}>
            Collections <span>{collections.length}</span>
          </button>
        </div>
        <p className="groups-local-note">Sample communities and collections · Changes stay on this device.</p>
      </section>

      {activeTab === 'groups' && (
        <section className="groups-list-section" aria-labelledby="community-heading">
          <div className="groups-list-heading"><h2 id="community-heading">Explore groups</h2><p>Open a group to see its items and details.</p></div>
          <div className="community-list">
            {groups.map((grp) => (
              <article className="community-row" key={grp.id}>
                <button className="community-open" onClick={() => setSelectedGroupId(grp.id)}>
                  <span className="community-avatar" aria-hidden="true">{grp.emoji}</span>
                  <span className="community-copy"><strong>{grp.name}</strong><small>{grp.handle} · {grp.membersCount} members</small><span>{grp.description}</span><span className="community-open-hint">View group →</span></span>
                </button>
                <button className={`community-join ${grp.isJoined ? 'joined' : ''}`} aria-label={`${grp.isJoined ? 'Leave' : 'Join'} ${grp.name}`} aria-pressed={grp.isJoined} onClick={() => toggleJoinGroup(grp.id)}>
                  {grp.isJoined ? 'Joined ✓' : 'Join'}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'collections' && (
        <section className="groups-list-section" aria-labelledby="collections-heading">
          <div className="groups-list-heading"><h2 id="collections-heading">Collections</h2><p>Keep stories, recipes and other items together.</p></div>
          <div className="community-list">
            {collections.map((col) => {
              const count = col.itemIds?.length || 0;
              return <article className="community-row" key={col.id}>
                <button className="community-open" onClick={() => setSelectedColId(col.id)}>
                  <span className="community-avatar" aria-hidden="true">{col.emoji}</span>
                  <span className="community-copy"><strong>{col.title}</strong><small>{count} item{count === 1 ? '' : 's'} · by {col.createdBy.name}</small><span>{col.description}</span><span className="community-open-hint">View collection →</span></span>
                </button>
              </article>;
            })}
          </div>
        </section>
      )}

      {/* MODAL: CREATE GROUP */}
      {showCreateGroup && (
        <div className="modal-backdrop" onClick={() => setShowCreateGroup(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Create Group">
            <div className="modal-head">
              <h3>Create Cultural Community</h3>
              <button type="button" className="icon-btn" aria-label="Close create group" onClick={() => setShowCreateGroup(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateGroup} className="modal-body stack-sm">
              <div className="form-group">
                <label htmlFor="group-name">Group Name</label>
                <input id="group-name"
                  type="text"
                  required
                  placeholder="e.g. Free State Blanket Keepers"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="group-handle">Handle</label>
                <input id="group-handle"
                  type="text"
                  placeholder="@blanket_keepers"
                  value={newGroupHandle}
                  onChange={(e) => setNewGroupHandle(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="group-desc">Description</label>
                <textarea id="group-desc"
                  rows={3}
                  placeholder="What is this community circle dedicated to?"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                />
              </div>
              <div className="grid2">
                <div className="form-group">
                  <label htmlFor="group-emoji">Icon Emoji</label>
                  <input id="group-emoji"
                    type="text"
                    maxLength={4}
                    value={newGroupEmoji}
                    onChange={(e) => setNewGroupEmoji(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="group-culture">Culture / Tribe</label>
                  <select id="group-culture" value={newGroupCulture} onChange={(e) => setNewGroupCulture(e.target.value)}>
                    {CULTURES.map((c) => (
                      <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn" onClick={() => setShowCreateGroup(false)}>Cancel</button>
                <button type="submit" className="btn primary grow">Create Community Circle</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE COLLECTION */}
      {showCreateCol && (
        <div className="modal-backdrop" onClick={() => setShowCreateCol(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Create Collection">
            <div className="modal-head">
              <h3>Create Curated Collection</h3>
              <button type="button" className="icon-btn" aria-label="Close create collection" onClick={() => setShowCreateCol(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateCollection} className="modal-body stack-sm">
              <div className="form-group">
                <label htmlFor="collection-title">Collection Title</label>
                <input id="collection-title"
                  type="text"
                  required
                  placeholder="e.g. Grandma’s Warm Stews & Breads"
                  value={newColTitle}
                  onChange={(e) => setNewColTitle(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="collection-desc">Description</label>
                <textarea id="collection-desc"
                  rows={3}
                  placeholder="Describe this curated bundle of heritage treasures…"
                  value={newColDesc}
                  onChange={(e) => setNewColDesc(e.target.value)}
                />
              </div>
              <div className="grid2">
                <div className="form-group">
                  <label htmlFor="collection-emoji">Emoji Icon</label>
                  <input id="collection-emoji"
                    type="text"
                    maxLength={4}
                    value={newColEmoji}
                    onChange={(e) => setNewColEmoji(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="collection-category">Category Domain</label>
                  <select id="collection-category" value={newColCategory} onChange={(e) => setNewColCategory(e.target.value as never)}>
                    <option value="mixed">Mixed / All</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn" onClick={() => setShowCreateCol(false)}>Cancel</button>
                <button type="submit" className="btn primary grow">Create Collection</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showMakeItemModal && (
        <MakeItemModal isOpen={true} onClose={() => setShowMakeItemModal(false)} />
      )}
    </div>
  );
}
