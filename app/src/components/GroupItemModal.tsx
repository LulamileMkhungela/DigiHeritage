import { useState } from 'react';
import { useApp } from '../state/store';
import type { ArchiveItem, CategoryId, ItemKind } from '../types';
import { CATEGORIES } from '../content/categories';

interface GroupItemModalProps {
  item?: ArchiveItem | { id: string; title: string; kind?: ItemKind; category?: CategoryId };
  itemIds?: string[];
  isOpen: boolean;
  onClose: () => void;
}

export default function GroupItemModal({ item, itemIds, isOpen, onClose }: GroupItemModalProps) {
  const { collections, groups, profile, saveCollection, addItemToCollection, removeItemFromCollection, batchGroupItems, addItemToGroup } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newEmoji, setNewEmoji] = useState('📁');
  const [newCategory, setNewCategory] = useState<CategoryId | 'mixed'>('mixed');

  if (!isOpen) return null;

  const targetIds = itemIds && itemIds.length > 0 ? itemIds : item ? [item.id] : [];
  const displayTitle = targetIds.length > 1 ? `${targetIds.length} Selected Items` : item ? item.title : 'Selected Items';

  const handleToggleCollection = async (colId: string, isMember: boolean) => {
    if (targetIds.length > 1) {
      await batchGroupItems(colId, targetIds);
      return;
    }

    if (item) {
      if (isMember) {
        await removeItemFromCollection(colId, item.id);
      } else {
        await addItemToCollection(colId, item.id);
      }
    }
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const colId = `col-${Date.now()}`;
    await saveCollection({
      id: colId,
      title: newTitle.trim(),
      description: newDesc.trim() || `Curated collection featuring ${displayTitle}.`,
      emoji: newEmoji,
      category: newCategory,
      createdBy: {
        name: profile?.name || 'You',
        handle: profile?.handle || `@${(profile?.name || 'user').toLowerCase().replace(/\s+/g, '_')}`,
        clan: profile?.clan || 'Custodian',
      },
      itemIds: targetIds,
      isPublic: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      likes: 1,
    });

    setNewTitle('');
    setNewDesc('');
    setShowCreate(false);
  };

  const handleAddToGroup = async (groupId: string) => {
    for (const id of targetIds) {
      await addItemToGroup(groupId, id);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet group-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Group this item">
        <div className="modal-head">
          <div>
            <p className="eyebrow">Group & Curate</p>
            <h3>Group “{displayTitle}”</h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close modal">✕</button>
        </div>

        <div className="modal-body stack-sm">
          <p className="small muted">
            Save {targetIds.length > 1 ? `these ${targetIds.length} items` : 'this cultural treasure'} into your custom collections or contribute to an indigenous community group.
          </p>

          <section className="group-section">
            <div className="row between">
              <h4>📁 Your Collections & Anthologies</h4>
              <button className="link small" onClick={() => setShowCreate(!showCreate)}>
                {showCreate ? 'Cancel' : '＋ New Collection'}
              </button>
            </div>

            {showCreate && (
              <form onSubmit={handleCreateAndAdd} className="card sub-card create-col-form">
                <div className="form-group">
                  <label className="small">Collection Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sunday Kasi Games, Gogo’s Stews"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="small">Description</label>
                  <input
                    type="text"
                    placeholder="Short description of this anthology…"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                  />
                </div>
                <div className="grid2">
                  <div className="form-group">
                    <label className="small">Emoji Icon</label>
                    <select value={newEmoji} onChange={(e) => setNewEmoji(e.target.value)}>
                      <option value="📁">📁 Folder</option>
                      <option value="🍲">🍲 Traditional Food</option>
                      <option value="🎮">🎮 Games & Street Play</option>
                      <option value="📜">📜 Praise Poetry</option>
                      <option value="🦁">🦁 Folktales</option>
                      <option value="📿">📿 Beadwork & Crafts</option>
                      <option value="🎶">🎶 Music & Song</option>
                      <option value="🌌">🌌 Star & Land Lore</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="small">Domain</label>
                    <select value={newCategory} onChange={(e) => setNewCategory(e.target.value as never)}>
                      <option value="mixed">Mixed / Any</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.emoji} {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn primary small full">
                  Create & Add ({targetIds.length} items) (+15 XP)
                </button>
              </form>
            )}

            <div className="col-checklist">
              {collections.map((col) => {
                const isMember = targetIds.length === 1 && (col.itemIds || []).includes(targetIds[0]);
                const includesCount = targetIds.filter((id) => (col.itemIds || []).includes(id)).length;

                return (
                  <label key={col.id} className={`col-check-item ${isMember || includesCount === targetIds.length ? 'selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={isMember || includesCount === targetIds.length}
                      onChange={() => handleToggleCollection(col.id, isMember)}
                    />
                    <span className="col-icon">{col.emoji}</span>
                    <div className="grow">
                      <b className="col-title">{col.title}</b>
                      <span className="small muted">
                        {col.itemIds?.length || 0} item{(col.itemIds?.length || 0) === 1 ? '' : 's'} · by {col.createdBy.name}
                      </span>
                    </div>
                    {isMember && <span className="tag-pill">Added ✓</span>}
                    {targetIds.length > 1 && includesCount > 0 && (
                      <span className="tag-pill">{includesCount}/{targetIds.length}</span>
                    )}
                  </label>
                );
              })}
            </div>
          </section>

          <section className="group-section">
            <h4>👥 Contribute to Community Groups</h4>
            <div className="group-chips-list">
              {groups.map((grp) => {
                const hasItem = targetIds.some((id) => (grp.itemIds || []).includes(id));
                return (
                  <button
                    key={grp.id}
                    className={`group-chip-btn ${hasItem ? 'active' : ''}`}
                    onClick={() => handleAddToGroup(grp.id)}
                    title={hasItem ? 'Items in this group' : `Add to ${grp.name}`}
                  >
                    <span>{grp.emoji}</span>
                    <span className="grow text-left">{grp.name}</span>
                    <span className="small">{hasItem ? '✓ In Group' : '＋ Add'}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="modal-foot">
          <button className="btn primary full" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
