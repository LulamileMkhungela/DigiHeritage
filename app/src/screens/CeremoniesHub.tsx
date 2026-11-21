import { useState } from 'react';
import { CEREMONIES, TraditionalCeremony, CeremonyStep } from '../content/ceremonies';
import { useApp } from '../state/store';
import { go } from '../router';
import { playClick } from '../lib/audio';
import GroupItemModal from '../components/GroupItemModal';
import MakeItemModal from '../components/MakeItemModal';
import LobolaCalculator from '../components/ceremonies/LobolaCalculator';

interface CeremoniesHubProps {
  ceremonyId?: string;
}

export default function CeremoniesHub({ ceremonyId }: CeremoniesHubProps) {
  const { profile, savePost, award, toast } = useApp();

  const [filterType, setFilterType] = useState<'all' | 'lobola' | 'wedding' | 'attire'>('all');
  const [filterCulture, setFilterCulture] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCeremony, setSelectedCeremony] = useState<TraditionalCeremony | null>(
    ceremonyId ? CEREMONIES.find((c) => c.id === ceremonyId) || null : null
  );

  // Completed steps tracker for interactive checklists
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  // Modals
  const [groupModalItem, setGroupModalItem] = useState<{ id: string; title: string; kind: 'story' } | null>(null);
  const [isMakeModalOpen, setIsMakeModalOpen] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);

  const filteredCeremonies = CEREMONIES.filter((c) => {
    const ceremonyType = c.category || c.type;
    if (filterType !== 'all' && filterType !== 'attire') {
      if (ceremonyType !== filterType) return false;
    }
    const cultureKey = c.cultureId || '';
    if (filterCulture !== 'all' && cultureKey !== filterCulture) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const nativeStr = c.nativeTitle || c.nativeName || '';
      const summaryStr = c.summary || c.description || '';
      const matchTitle = c.title.toLowerCase().includes(q) || nativeStr.toLowerCase().includes(q);
      const matchSummary = summaryStr.toLowerCase().includes(q);
      const matchSteps = c.steps.some(
        (s) => s.title.toLowerCase().includes(q) || s.nativeTerm.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
      );
      const matchAttire =
        c.attire.bride.toLowerCase().includes(q) ||
        c.attire.groom.toLowerCase().includes(q) ||
        c.attire.elders.toLowerCase().includes(q);
      if (!matchTitle && !matchSummary && !matchSteps && !matchAttire) return false;
    }
    return true;
  });

  const toggleStep = (stepKey: string) => {
    playClick();
    const willBeChecked = !checkedSteps[stepKey];
    setCheckedSteps((prev) => ({ ...prev, [stepKey]: willBeChecked }));
    if (willBeChecked) {
      award(5, 'Completed ceremony preparation step', (p) => ({
        ...p,
        beads: p.beads + 2,
      }));
      toast('Step marked completed! +5 XP +2 Beads', '💍');
    }
  };

  const handleShareCeremonyToFeed = async (c: TraditionalCeremony) => {
    playClick();
    const ceremonyCulture = c.cultureId || 'all';
    const nativeStr = c.nativeTitle || c.nativeName || '';
    const newPost = {
      id: `post-ceremony-${Date.now()}`,
      author: {
        name: profile?.name || 'Cultural Custodian',
        handle: profile?.handle || '@custodian',
        clan: profile?.clan || 'Mntungwa',
        culture: ceremonyCulture,
        avatarEmoji: profile?.avatarEmoji || '💍',
        badge: 'Ceremony Guide',
      },
      text: `Preserving our sacred traditions: "${c.title}" (${nativeStr}). Let us honor the respect rules, the negotiations of our elders, and the sacred binding of two clans! 💍🐂✨`,
      createdAt: new Date().toISOString(),
      culture: ceremonyCulture,
      category: 'ceremonies' as const,
      attachedItemId: c.id,
      attachedItemKind: 'story' as const,
      attachedItemTitle: c.title,
      attachedItemExcerpt: c.summary || c.description || '',
      reactions: { respect: 2, beads: 1, love: 3, fire: 0 },
      userReactions: ['respect' as const],
      comments: [],
      shares: 0,
    };
    await savePost(newPost);
    toast(`"${c.title}" shared to the Kraal feed!`, '🎉');
  };

  return (
    <div className="ceremonies-container">
      {/* Top Banner Hero */}
      <section className="fb-card ceremony-hero-card" style={{ marginBottom: 16 }}>
        <div className="row between items-center wrap-sm" style={{ gap: 16 }}>
          <div>
            <div className="row items-center gap-xs" style={{ marginBottom: 4 }}>
              <span className="badge badge-accent">Sacred Customs & Kinship</span>
              <span className="small muted">South African Customary Protocols</span>
            </div>
            <h1 className="fb-greeting-heading" style={{ fontSize: '1.6rem', margin: '4px 0' }}>
              💍 Traditional Marriage & Lobola Hub
            </h1>
            <p className="fb-feed-subtext" style={{ maxWidth: 680 }}>
              Starter guides to some marriage customs and clothing. Practices vary between families, places and generations; these descriptions are not universal rules or verified advice. Ask the people involved and knowledgeable community members what is appropriate, and respect everyone’s consent.
            </p>
          </div>
          <div className="row items-center gap-sm wrap-xs">
            <button
              className="fb-action-btn"
              onClick={() => {
                playClick();
                setShowCalculator(!showCalculator);
              }}
              style={{ background: showCalculator ? '#fee2e2' : '#ffffff', color: '#991b1b', border: '1.5px solid #f87171', padding: '10px 16px', borderRadius: 20, fontWeight: 700 }}
            >
              🐂 {showCalculator ? 'Hide Calculator' : 'Lobola Cattle Calculator'}
            </button>
            <button
              className="fb-action-btn primary-action"
              onClick={() => {
                playClick();
                setIsMakeModalOpen(true);
              }}
              style={{ background: '#b3261e', color: '#fff', padding: '10px 18px', borderRadius: 20, fontWeight: 600 }}
            >
              ＋ Share Custom / Post
            </button>
            <button
              className="fb-action-btn"
              onClick={() => go('collections')}
              style={{ padding: '10px 16px', borderRadius: 20, border: '1px solid #ddd' }}
            >
              📁 Saved Collections
            </button>
          </div>
        </div>

        {/* Lobola Calculator Drawer */}
        {showCalculator && (
          <LobolaCalculator onClose={() => setShowCalculator(false)} />
        )}

        {/* Filters and Search Bar */}
        <div className="fb-divider" style={{ margin: '14px 0' }} />
        <div className="row between items-center wrap-sm gap-sm">
          <div className="chip-row">
            <button
              className={`chip ${filterType === 'all' ? 'active' : ''}`}
              onClick={() => setFilterType('all')}
            >
              🌟 All Protocols
            </button>
            <button
              className={`chip ${filterType === 'lobola' ? 'active' : ''}`}
              onClick={() => setFilterType('lobola')}
            >
              🐂 Lobola & Bogadi
            </button>
            <button
              className={`chip ${filterType === 'wedding' ? 'active' : ''}`}
              onClick={() => setFilterType('wedding')}
            >
              👰 Traditional Weddings
            </button>
            <button
              className={`chip ${filterType === 'attire' ? 'active' : ''}`}
              onClick={() => setFilterType('attire')}
            >
              👗 Attire & Isidwaba
            </button>
          </div>

          <div className="row items-center gap-xs">
            <select
              value={filterCulture}
              onChange={(e) => setFilterCulture(e.target.value)}
              className="fb-search-field"
              style={{ padding: '6px 12px', borderRadius: 16, fontSize: '0.88rem' }}
            >
              <option value="all">🌍 All Cultures</option>
              <option value="zulu">Zulu (Umgcagco & Umabo)</option>
              <option value="xhosa">Xhosa (Umtshato & Amasi)</option>
              <option value="basotho">Basotho (Lenyalo & Kobo)</option>
              <option value="batswana">Batswana (Bogadi & Magadi)</option>
              <option value="venda">Vhavenda (Malobolo & Tshikona)</option>
            </select>
            <input
              type="text"
              placeholder="Search customs, terms (e.g. ivulamnyango)…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="fb-search-field"
              style={{ width: 220, padding: '6px 12px', borderRadius: 16 }}
            />
          </div>
        </div>
      </section>

      {/* Main Ceremonies Grid */}
      <div className="ceremonies-main-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
        {filteredCeremonies.map((c) => (
          <article
            key={c.id}
            className={`fb-card ceremony-card ${selectedCeremony?.id === c.id ? 'active-ceremony' : ''}`}
            style={{
              cursor: 'pointer',
              border: selectedCeremony?.id === c.id ? '2px solid #b3261e' : '1px solid #e5e7eb',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
            onClick={() => {
              playClick();
              setSelectedCeremony(c);
            }}
          >
            <div>
              <div className="row between items-center" style={{ marginBottom: 8 }}>
                <div className="row items-center gap-xs">
                  <span style={{ fontSize: '1.5rem' }}>{c.emoji || '💍'}</span>
                  <span className="badge" style={{ background: '#fef2f2', color: '#991b1b', fontWeight: 600 }}>
                    {c.cultureName}
                  </span>
                </div>
                <span className="badge" style={{ background: '#f3f4f6', color: '#374151', textTransform: 'capitalize' }}>
                  {c.category || c.type}
                </span>
              </div>

              <h3 style={{ margin: '6px 0 2px', fontSize: '1.15rem', color: '#111827' }}>{c.title}</h3>
              <p className="small" style={{ color: '#b3261e', fontStyle: 'italic', marginBottom: 8 }}>
                "{c.nativeTitle || c.nativeName}"
              </p>
              <p className="small" style={{ color: '#4b5563', lineHeight: 1.45, marginBottom: 12 }}>
                {c.summary || c.description}
              </p>

              {/* Protocol Highlights */}
              <div style={{ background: '#fafaf9', padding: '10px 12px', borderRadius: 8, marginBottom: 12, border: '1px solid #f0f0f0' }}>
                <div className="row items-center gap-xs" style={{ marginBottom: 4 }}>
                  <span className="small" style={{ fontWeight: 600, color: '#374151' }}>
                    📜 Key Stages ({c.steps.length} Steps):
                  </span>
                </div>
                <ul className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
                  {c.steps.slice(0, 3).map((s) => (
                    <li key={s.stepNumber} style={{ marginBottom: 2 }}>
                      <b>{s.nativeTerm}:</b> {s.title}
                    </li>
                  ))}
                  {c.steps.length > 3 && <li>+ {c.steps.length - 3} more sacred steps…</li>}
                </ul>
              </div>

              {/* Traditional Attire Snippet */}
              <div className="small muted" style={{ marginBottom: 12 }}>
                <b>👗 Attire:</b> {c.attire.bride.slice(0, 70)}…
              </div>
            </div>

            {/* Card Actions */}
            <div className="fb-divider" style={{ margin: '10px 0' }} />
            <div className="row between items-center">
              <button
                className="fb-action-btn"
                style={{ color: '#b3261e', fontWeight: 600, padding: '6px 12px' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedCeremony(c);
                }}
              >
                View Protocol Guide →
              </button>
              <div className="row items-center gap-xs">
                <button
                  className="icon-btn"
                  title="Group into Collection"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGroupModalItem({ id: c.id, title: c.title, kind: 'story' });
                  }}
                >
                  📁
                </button>
                <button
                  className="icon-btn"
                  title="Share to Kraal Feed"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShareCeremonyToFeed(c);
                  }}
                >
                  🔄
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Selected Ceremony Full Interactive Reader Modal */}
      {selectedCeremony && (
        <div className="modal-backdrop" onClick={() => setSelectedCeremony(null)}>
          <div
            className="modal-sheet ceremony-detail-modal"
            style={{ maxWidth: 840, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={selectedCeremony.title}
          >
            <div className="modal-head" style={{ borderBottom: '1px solid #eee', paddingBottom: 12 }}>
              <div>
                <div className="row items-center gap-xs">
                  <span style={{ fontSize: '1.8rem' }}>{selectedCeremony.emoji || '💍'}</span>
                  <span className="badge" style={{ background: '#b3261e', color: '#fff' }}>
                    {selectedCeremony.cultureName} Customary Protocol
                  </span>
                  <span className="badge">{(selectedCeremony.category || selectedCeremony.type).toUpperCase()}</span>
                </div>
                <h2 style={{ margin: '8px 0 2px' }}>{selectedCeremony.title}</h2>
                <p className="small muted">
                  Native Designation: <b>{selectedCeremony.nativeTitle || selectedCeremony.nativeName}</b>
                </p>
              </div>
              <button className="icon-btn" onClick={() => setSelectedCeremony(null)} aria-label="Close modal">
                ✕
              </button>
            </div>

            <div className="modal-body stack-md" style={{ paddingTop: 16 }}>
              <p className="discover-scope">This starter guide has not been independently verified. Customs vary across families and communities; consult the people involved, respect consent, and do not treat these descriptions as fixed rules.</p>
              {/* Cultural Significance Banner */}
              <div style={{ background: '#fffbeb', borderLeft: '4px solid #f59e0b', padding: '12px 16px', borderRadius: 6 }}>
                <b style={{ color: '#92400e', display: 'block', marginBottom: 4 }}>Sacred Cultural Covenant:</b>
                <p style={{ margin: 0, color: '#78350f', fontSize: '0.95rem', lineHeight: 1.5 }}>
                  {selectedCeremony.significance || selectedCeremony.importance || selectedCeremony.description}
                </p>
              </div>

              {/* Key Participants */}
              <div className="ceremony-participants-card" style={{ background: '#f8fafc', padding: 14, borderRadius: 8 }}>
                <h4 style={{ margin: '0 0 8px', color: '#1e293b' }}>👥 Key Customary Participants & Spokespersons</h4>
                <div className="row wrap-sm gap-xs">
                  {(selectedCeremony.keyParticipants || [
                    'Abakhongi (Groom Delegation)',
                    'Omalume (Uncles & Negotiators)',
                    'Elders & Custodians',
                    'Makoti & Ngwetsi (Bride)',
                  ]).map((p: string, i: number) => (
                    <span key={i} className="chip" style={{ background: '#fff', border: '1px solid #cbd5e1', color: '#334155' }}>
                      👤 {p}
                    </span>
                  ))}
                </div>
              </div>

              {/* Interactive Step-by-Step Protocol Walkthrough */}
              <div>
                <div className="row between items-center" style={{ marginBottom: 12 }}>
                  <h3 style={{ margin: 0, fontSize: '1.25rem' }}>
                    📜 Step-by-Step Customary Protocol ({selectedCeremony.steps.length} Stages)
                  </h3>
                  <span className="small muted">Interactive checklist for families & delegations</span>
                </div>

                <div className="stack-sm">
                  {selectedCeremony.steps.map((step: CeremonyStep) => {
                    const stepKey = `${selectedCeremony.id}-step-${step.stepNumber}`;
                    const isChecked = !!checkedSteps[stepKey];

                    return (
                      <div
                        key={step.stepNumber}
                        style={{
                          border: isChecked ? '1px solid #10b981' : '1px solid #e2e8f0',
                          background: isChecked ? '#f0fdf4' : '#fff',
                          borderRadius: 8,
                          padding: 14,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div className="row between items-start">
                          <div className="row items-center gap-sm">
                            <button
                              onClick={() => toggleStep(stepKey)}
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: '50%',
                                border: isChecked ? 'none' : '2px solid #cbd5e1',
                                background: isChecked ? '#10b981' : '#fff',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                              }}
                              title={isChecked ? 'Mark uncompleted' : 'Mark completed'}
                            >
                              {isChecked ? '✓' : step.stepNumber}
                            </button>
                            <div>
                              <div className="row items-center gap-xs">
                                <span className="small" style={{ fontWeight: 700, color: '#b3261e' }}>
                                  STAGE {step.stepNumber}: {step.nativeTerm}
                                </span>
                              </div>
                              <h4 style={{ margin: '2px 0 4px', fontSize: '1.05rem', color: '#111827' }}>
                                {step.title}
                              </h4>
                            </div>
                          </div>
                          {isChecked && <span className="badge badge-accent">Completed ✓</span>}
                        </div>

                        <p style={{ margin: '8px 0', color: '#475569', fontSize: '0.92rem', lineHeight: 1.5, paddingLeft: 36 }}>
                          {step.description}
                        </p>

                        <div style={{ paddingLeft: 36, display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div className="small" style={{ background: '#f8fafc', padding: '6px 10px', borderRadius: 6, color: '#334155' }}>
                            <b>Inhlonipho & Etiquette:</b> {step.etiquette}
                          </div>

                          {step.itemsOrGifts && step.itemsOrGifts.length > 0 && (
                            <div className="small" style={{ color: '#64748b' }}>
                              <b>Required Items / Gifts:</b> {step.itemsOrGifts.join(' · ')}
                            </div>
                          )}

                          {(step.sacredPhrase || step.keyQuotes) && (
                            <div
                              className="small"
                              style={{
                                background: '#fef2f2',
                                color: '#991b1b',
                                padding: '6px 10px',
                                borderRadius: 6,
                                fontStyle: 'italic',
                              }}
                            >
                              🗣️ <b>Recitation Phrase:</b> "{step.sacredPhrase || step.keyQuotes}"
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sacred Respect & Inhlonipho Rules */}
              <div style={{ background: '#fdf4ff', border: '1px solid #f5d0fe', padding: 14, borderRadius: 8 }}>
                <h4 style={{ margin: '0 0 8px', color: '#86198f' }}>🛡️ Sacred Inhlonipho & Customary Taboos</h4>
                <ul className="small" style={{ paddingLeft: 20, margin: 0, color: '#701a75' }}>
                  {selectedCeremony.respectRules.map((rule, idx) => (
                    <li key={idx} style={{ marginBottom: 4 }}>
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Traditional Attire Guide */}
              <div style={{ background: '#f0fdfa', border: '1px solid #ccfbf1', padding: 14, borderRadius: 8 }}>
                <h4 style={{ margin: '0 0 8px', color: '#115e59' }}>👗 Traditional Attire & Regalia Guide</h4>
                <div className="stack-xs small" style={{ color: '#134e4a' }}>
                  <div>
                    <b>Bride (Makoti / Ngwetsi):</b> {selectedCeremony.attire.bride}
                  </div>
                  <div>
                    <b>Groom (Mkwenyane / Mukwasha):</b> {selectedCeremony.attire.groom}
                  </div>
                  {selectedCeremony.attire.guests && (
                    <div>
                      <b>Guests & Family:</b> {selectedCeremony.attire.guests}
                    </div>
                  )}
                  <div>
                    <b>Elders:</b> {selectedCeremony.attire.elders}
                  </div>
                </div>
              </div>

              {/* Modern Adaptations */}
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 6 }}>
                <b className="small" style={{ color: '#475569' }}>💡 Modern Adaptation & Tips:</b>
                <p className="small muted" style={{ margin: '4px 0 0' }}>
                  {selectedCeremony.modernAdaptations}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="row between items-center wrap-sm gap-sm" style={{ paddingTop: 10, borderTop: '1px solid #eee' }}>
                <button
                  className="fb-action-btn primary-action"
                  onClick={() => handleShareCeremonyToFeed(selectedCeremony)}
                  style={{ background: '#b3261e', color: '#fff', padding: '10px 20px', borderRadius: 20 }}
                >
                  🔄 Share this Guide to Kraal Feed
                </button>
                <div className="row items-center gap-xs">
                  <button
                    className="fb-action-btn"
                    onClick={() => setGroupModalItem({ id: selectedCeremony.id, title: selectedCeremony.title, kind: 'story' })}
                    style={{ border: '1px solid #ddd', padding: '10px 16px', borderRadius: 20 }}
                  >
                    📁 Group into Collection
                  </button>
                  <button
                    className="fb-action-btn"
                    onClick={() => setSelectedCeremony(null)}
                    style={{ padding: '10px 16px', borderRadius: 20 }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grouping Modal */}
      {groupModalItem && (
        <GroupItemModal
          isOpen={true}
          onClose={() => setGroupModalItem(null)}
          item={{ id: groupModalItem.id, title: groupModalItem.title, kind: groupModalItem.kind }}
        />
      )}

      {/* Creator Modal */}
      {isMakeModalOpen && (
        <MakeItemModal
          isOpen={true}
          onClose={() => setIsMakeModalOpen(false)}
          defaultKind="story"
        />
      )}
    </div>
  );
}
