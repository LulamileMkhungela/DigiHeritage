import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import type { CategoryId, ItemKind, LangCode } from '../types';
import { LANGUAGES, LANG_BY_CODE } from '../content/languages';
import { CATEGORIES, categoryOf, CATEGORY_BY_ID } from '../content/categories';
import { KIND_INFO, VERIFICATION_INFO } from '../components/meta';
import { ACCESS_INFO } from '../lib/pack';
import { formatDuration } from '../lib/ids';
import { blobUrl } from '../lib/image';
import GroupItemModal from '../components/GroupItemModal';

export default function Archive() {
  const { items } = useApp();
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [kind, setKind] = useState<ItemKind | 'all'>('all');
  const [lang, setLang] = useState<LangCode | 'all'>('all');
  const [q, setQ] = useState('');

  // Batch Grouping Mode
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupModalItem, setGroupModalItem] = useState<{ id: string; title: string; kind?: ItemKind } | null>(null);
  const [showBatchModal, setShowBatchModal] = useState(false);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items
      .filter((i) => (cat === 'all' ? true : categoryOf(i) === cat))
      .filter((i) => (kind === 'all' ? i.kind !== 'pronunciation' : i.kind === kind))
      .filter((i) => lang === 'all' || i.lang === lang)
      .filter((i) => !needle || [i.title, i.description, i.speaker, i.region, i.transcript, ...(i.tags ?? [])].join(' ').toLowerCase().includes(needle))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [items, cat, kind, lang, q]);

  const usedLangs = LANGUAGES.filter((l) => items.some((i) => i.lang === l.code));

  const handleSelectAll = () => {
    if (selectedIds.length === list.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(list.map((i) => i.id));
    }
  };

  return (
    <div className="stack archive-screen">
      <section className="card">
        <div className="row between items-center">
          <div>
            <h1>🎙️ Heritage archive</h1>
            <p className="muted small">Categorized community knowledge stored offline on your phone.</p>
          </div>
          <div className="row gap-xs">
            <button
              className={`btn small ${batchMode ? 'primary' : ''}`}
              onClick={() => {
                setBatchMode(!batchMode);
                if (batchMode) setSelectedIds([]);
              }}
            >
              {batchMode ? 'Done Selecting' : '📁 Batch Group'}
            </button>
            <button className="btn primary small" onClick={() => go('contribute')}>
              ＋ Add
            </button>
          </div>
        </div>

        {/* Quick Hubs Navigation */}
        <div className="chip-row">
          <button className="chip" onClick={() => go('requests')}>📣 Community requests</button>
          <button className="chip" onClick={() => go('groups')}>👥 Groups & Collections</button>
          <button className="chip" onClick={() => go('kitchen')}>🍲 Kitchen</button>
          <button className="chip" onClick={() => go('games')}>🎯 Games</button>
          <button className="chip" onClick={() => go('library')}>📚 Library</button>
          <button className="chip" onClick={() => go('explore')}>🌍 Explore</button>
          <button className="chip" onClick={() => go('indaba')}>💬 Indaba</button>
          <button className="chip" onClick={() => go('write')}>✍️ Write</button>
          <button className="chip" onClick={() => go('roots')}>🌳 Roots</button>
        </div>

        <input className="input" placeholder="Search stories, recipes, poems, games, places…" value={q} onChange={(e) => setQ(e.target.value)} />

        {/* Category Filter Chips */}
        <div className="chip-row">
          <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>All categories</button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>
              {c.emoji} {c.label}
            </button>
          ))}
        </div>

        {/* Kind Filter Chips */}
        <div className="chip-row">
          <button className={`chip small ${kind === 'all' ? 'on' : ''}`} onClick={() => setKind('all')}>All types</button>
          {(Object.keys(KIND_INFO) as ItemKind[]).filter((k) => k !== 'pronunciation').map((k) => (
            <button key={k} className={`chip small ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>
              {KIND_INFO[k].emoji} {KIND_INFO[k].label}
            </button>
          ))}
        </div>

        {usedLangs.length > 1 && (
          <div className="chip-row">
            <button className={`chip small ${lang === 'all' ? 'on' : ''}`} onClick={() => setLang('all')}>All languages</button>
            {usedLangs.map((l) => (
              <button key={l.code} className={`chip small ${lang === l.code ? 'on' : ''}`} onClick={() => setLang(l.code)}>{l.name}</button>
            ))}
          </div>
        )}
      </section>

      {/* Batch Grouping Toolbar */}
      {batchMode && (
        <div className="card batch-action-bar row between items-center sticky-bar">
          <div>
            <b>{selectedIds.length} items selected</b>
            <button className="link small" style={{ marginLeft: '12px' }} onClick={handleSelectAll}>
              {selectedIds.length === list.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
          <button
            className="btn primary small"
            disabled={selectedIds.length === 0}
            onClick={() => setShowBatchModal(true)}
          >
            📁 Group Selected ({selectedIds.length})
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <div className="card center">
          <p>No items found matching your filters.</p>
          <button className="btn primary" onClick={() => go(`contribute${kind !== 'all' ? `?kind=${kind}` : ''}`)}>Be the first to add one</button>
        </div>
      ) : (
        <div className="list">
          {list.map((i) => {
            const itemCat = categoryOf(i);
            const catInfo = CATEGORY_BY_ID[itemCat];
            const isSelected = selectedIds.includes(i.id);

            return (
              <div
                key={i.id}
                className={`list-item archive-list-item ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  if (batchMode) {
                    setSelectedIds((prev) => (prev.includes(i.id) ? prev.filter((x) => x !== i.id) : [...prev, i.id]));
                  } else {
                    go(`item/${i.id}`);
                  }
                }}
                role="button"
              >
                {batchMode && (
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() =>
                      setSelectedIds((prev) =>
                        prev.includes(i.id) ? prev.filter((x) => x !== i.id) : [...prev, i.id]
                      )
                    }
                    className="batch-item-checkbox"
                  />
                )}

                {i.image?.blob ? (
                  <img className="thumb" src={blobUrl(i.image.blob)} alt="" />
                ) : (
                  <span className="emoji">{KIND_INFO[i.kind]?.emoji ?? '🎙️'}</span>
                )}

                <span className="grow left">
                  <b>{i.title}</b>
                  <span className="small muted block">
                    {LANG_BY_CODE[i.lang]?.name} · {i.speaker || 'Unknown'} {i.region && `· ${i.region}`}
                  </span>
                  <span className="tags">
                    {catInfo && <span className="tag" style={{ background: '#fef3e9', color: 'var(--accent)', fontWeight: 700 }}>{catInfo.emoji} {catInfo.label}</span>}
                    <span className="tag">{ACCESS_INFO[i.access]?.emoji} {ACCESS_INFO[i.access]?.label}</span>
                    <span className="tag">{VERIFICATION_INFO[i.verification]?.emoji} {VERIFICATION_INFO[i.verification]?.label}</span>
                    {i.video && <span className="tag">📹 Video</span>}
                    {i.doc && <span className="tag">📄 Document</span>}
                    {i.origin === 'peer' && <span className="tag">📲 from a peer</span>}
                    {i.origin === 'server' && <span className="tag">☁️ community</span>}
                    {i.origin === 'seed' && <span className="tag">📦 example</span>}
                  </span>
                </span>

                <div className="row gap-xs items-center" onClick={(e) => e.stopPropagation()}>
                  {i.audio && <span className="small muted">🔊 {formatDuration(i.audio.durationSec)}</span>}
                  <button
                    className="btn small group-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setGroupModalItem(i);
                    }}
                    title="Group into collection"
                  >
                    📁 Group
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {groupModalItem && (
        <GroupItemModal
          item={groupModalItem}
          isOpen={true}
          onClose={() => setGroupModalItem(null)}
        />
      )}

      {showBatchModal && (
        <GroupItemModal
          itemIds={selectedIds}
          isOpen={true}
          onClose={() => {
            setShowBatchModal(false);
            setBatchMode(false);
            setSelectedIds([]);
          }}
        />
      )}
    </div>
  );
}
