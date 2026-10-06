import { useState } from 'react';
import { playClick, playFanfare } from '../../lib/audio';
import { useApp } from '../../state/store';

export default function LobolaCalculator({ onClose }: { onClose?: () => void }) {
  const { profile, savePost, toast } = useApp();

  const [tradition, setTradition] = useState<'zulu' | 'xhosa' | 'sotho' | 'tswana' | 'venda'>('zulu');
  const [groomClan, setGroomClan] = useState('Mntungwa');
  const [brideClan, setBrideClan] = useState('Jobe');
  const [cowsCount, setCowsCount] = useState(11);
  const [cowRate, setCowRate] = useState(9500); // Standard customary rand equivalent per cow
  const [gateFee, setGateFee] = useState(2500); // Ivula-mnyango / Vulamlomo
  const [motherCowGift, setMotherCowGift] = useState(true); // Inkomo kamama
  const [slaughterBeast, setSlaughterBeast] = useState(true); // Imvume
  const [umembesoGifts, setUmembesoGifts] = useState(8000); // Blankets & coats

  const totalCattleValue = cowsCount * cowRate;
  const motherCowVal = motherCowGift ? cowRate : 0;
  const slaughterVal = slaughterBeast ? cowRate : 0;
  const totalValuation = totalCattleValue + motherCowVal + slaughterVal + gateFee + umembesoGifts;

  const handleShareToFeed = async () => {
    if (!profile) return;
    playFanfare();

    const summaryText = `🐂 [CUSTOMARY LOBOLA PROTOCOL & VALUATION SUMMARY]\n\n💍 Binding Clans: ${groomClan} & ${brideClan}\n📜 Customary Tradition: ${tradition.toUpperCase()}\n\n• Main Cattle Herd: ${cowsCount} cows (@ R${cowRate.toLocaleString()} ea) = R${totalCattleValue.toLocaleString()}\n• Ivula-mnyango (Gate fee): R${gateFee.toLocaleString()}\n• Inkomo KaMama (Mother's beast): ${motherCowGift ? `R${cowRate.toLocaleString()}` : 'Included'}\n• Imvume (Slaughter beast): ${slaughterBeast ? `R${cowRate.toLocaleString()}` : 'N/A'}\n• Umembeso / Elder gifts: R${umembesoGifts.toLocaleString()}\n\n💰 Total Valuation: R${totalValuation.toLocaleString()}\n\n“Ukulobola akukona ukuthenga umfazi, kodwa ukwakha ubuhlobo obuhlala unomphela phakathi kwemindeni emibili.” (Lobola is not buying a bride, but establishing an eternal bond of kinship between two clans). 💍🐂✨`;

    await savePost({
      id: `post-lobola-calc-${Date.now()}`,
      author: {
        name: profile.name,
        handle: profile.handle || `@${profile.name.toLowerCase().replace(/\s+/g, '_')}`,
        clan: profile.clan,
        avatarEmoji: '💍',
      },
      text: summaryText,
      createdAt: new Date().toISOString(),
      category: 'ceremonies',
      attachedItemTitle: `Lobola Protocol: ${groomClan} & ${brideClan}`,
      attachedItemKind: 'story',
      attachedItemExcerpt: `${cowsCount} Cattle herd valuation under ${tradition.toUpperCase()} customary protocol.`,
      reactions: { respect: 4, beads: 3, love: 5, fire: 2 },
      userReactions: ['respect', 'love'],
      comments: [],
      shares: 0,
    });

    toast('Lobola Valuation summary shared to Kraal feed!', '💍');
    if (onClose) onClose();
  };

  return (
    <div className="fb-card lobola-calculator" style={{ padding: 22, marginTop: 14 }}>
      <div className="row between items-center wrap-sm" style={{ marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, color: '#9e3d1b', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>🐂</span> Customary Lobola & Bogadi Valuation Guide
          </h2>
          <span className="small muted">
            Educational Abakhongi Delegation Protocol & Kinship Cattle Calculator
          </span>
        </div>
        {onClose && (
          <button className="icon-btn" onClick={onClose} title="Close calculator">
            ✕
          </button>
        )}
      </div>

      {/* Tradition Selector */}
      <div style={{ marginBottom: 16 }}>
        <label className="small" style={{ fontWeight: 700, color: 'var(--fb-text)', display: 'block', marginBottom: 6 }}>
          Customary Tradition & Legal Custom:
        </label>
        <div className="chip-row">
          {[
            { id: 'zulu', label: 'Zulu (Amalobolo)' },
            { id: 'xhosa', label: 'Xhosa (Ikhazi)' },
            { id: 'sotho', label: 'Basotho (Bogadi)' },
            { id: 'tswana', label: 'Batswana (Bogadi)' },
            { id: 'venda', label: 'Vhavenda (Malobolo)' },
          ].map((t) => (
            <button
              key={t.id}
              className={`chip ${tradition === t.id ? 'on' : ''}`}
              onClick={() => {
                playClick();
                setTradition(t.id as any);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clan names */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
        <div>
          <label className="small" style={{ fontWeight: 700 }}>Groom Clan (Abakhongi Delegation):</label>
          <input
            className="input"
            value={groomClan}
            onChange={(e) => setGroomClan(e.target.value)}
            placeholder="e.g. Mntungwa / Sithole"
            style={{ marginTop: 4 }}
          />
        </div>
        <div>
          <label className="small" style={{ fontWeight: 700 }}>Bride Clan (Abasekhaya Host):</label>
          <input
            className="input"
            value={brideClan}
            onChange={(e) => setBrideClan(e.target.value)}
            placeholder="e.g. Jobe / Khumalo"
            style={{ marginTop: 4 }}
          />
        </div>
      </div>

      {/* Cattle Sliders & Toggles */}
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginBottom: 18 }}>
        <div className="row between items-center wrap-sm" style={{ marginBottom: 12 }}>
          <div>
            <b style={{ color: 'var(--fb-text)' }}>Main Cattle Herd ({cowsCount} cows):</b>
            <span className="small muted block">Standard customary request ranges from 8 to 15 cows</span>
          </div>
          <div className="row gap-xs items-center">
            <button className="btn small" onClick={() => setCowsCount((c) => Math.max(1, c - 1))}>-1</button>
            <b style={{ minWidth: 40, textAlign: 'center' }}>{cowsCount}</b>
            <button className="btn small" onClick={() => setCowsCount((c) => Math.min(30, c + 1))}>+1</button>
          </div>
        </div>

        <div className="row between items-center wrap-sm" style={{ marginBottom: 12 }}>
          <div>
            <b style={{ color: 'var(--fb-text)' }}>Valuation per Beast (Rand equivalent):</b>
            <span className="small muted block">Current prevailing regional rate per cow</span>
          </div>
          <div className="row gap-xs items-center">
            <button className="btn small" onClick={() => setCowRate((r) => Math.max(5000, r - 500))}>-R500</button>
            <b style={{ minWidth: 80, textAlign: 'center' }}>R{cowRate.toLocaleString()}</b>
            <button className="btn small" onClick={() => setCowRate((r) => Math.min(25000, r + 500))}>+R500</button>
          </div>
        </div>

        <div className="row between items-center wrap-sm" style={{ marginBottom: 12 }}>
          <div>
            <b style={{ color: 'var(--fb-text)' }}>Ivula-mnyango / Vulamlomo (Gate-Opening Fee):</b>
            <span className="small muted block">Customary token placed in the saucer to allow discussion</span>
          </div>
          <div className="row gap-xs items-center">
            <button className="btn small" onClick={() => setGateFee((g) => Math.max(500, g - 500))}>-R500</button>
            <b style={{ minWidth: 70, textAlign: 'center' }}>R{gateFee.toLocaleString()}</b>
            <button className="btn small" onClick={() => setGateFee((g) => g + 500)}>+R500</button>
          </div>
        </div>

        <div className="row between items-center wrap-sm" style={{ marginBottom: 12 }}>
          <div>
            <b style={{ color: 'var(--fb-text)' }}>Umembeso / Elder Gifts:</b>
            <span className="small muted block">Blankets, coats and gifts for the bride’s elders</span>
          </div>
          <div className="row gap-xs items-center">
            <button className="btn small" onClick={() => setUmembesoGifts((u) => Math.max(0, u - 1000))}>-R1000</button>
            <b style={{ minWidth: 70, textAlign: 'center' }}>R{umembesoGifts.toLocaleString()}</b>
            <button className="btn small" onClick={() => setUmembesoGifts((u) => u + 1000)}>+R1000</button>
          </div>
        </div>

        <div className="row between items-center" style={{ marginBottom: 10 }}>
          <label className="check" style={{ padding: 0 }}>
            <input
              type="checkbox"
              checked={motherCowGift}
              onChange={(e) => setMotherCowGift(e.target.checked)}
            />
            <div>
              <b>Inkomo KaMama / Isiphakanyiswa (Mother's Cow)</b>
              <span className="small muted block">Customary appreciation beast gifted specifically to the bride's mother</span>
            </div>
          </label>
          <span className="small font-bold">{motherCowGift ? `+R${cowRate.toLocaleString()}` : 'Excluded'}</span>
        </div>

        <div className="row between items-center" style={{ marginBottom: 10 }}>
          <label className="check" style={{ padding: 0 }}>
            <input
              type="checkbox"
              checked={slaughterBeast}
              onChange={(e) => setSlaughterBeast(e.target.checked)}
            />
            <div>
              <b>Imvume / Ukuhlaba Beast</b>
              <span className="small muted block">Beast slaughtered to seal the agreement and feed both delegations</span>
            </div>
          </label>
          <span className="small font-bold">{slaughterBeast ? `+R${cowRate.toLocaleString()}` : 'Excluded'}</span>
        </div>
      </div>

      {/* Valuation Summary Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, #fef3c7 0%, #fed7aa 100%)',
          border: '1px solid #fde68a',
          borderRadius: 12,
          padding: '16px 20px',
          marginBottom: 16,
        }}
      >
        <div className="row between items-center wrap-sm">
          <div>
            <span className="small" style={{ color: '#92400e', fontWeight: 800, textTransform: 'uppercase' }}>
              Kinship Settlement Valuation
            </span>
            <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#78350f', marginTop: 2 }}>
              R{totalValuation.toLocaleString()}
            </div>
            <span className="small" style={{ color: '#92400e' }}>
              Includes {cowsCount + (motherCowGift ? 1 : 0) + (slaughterBeast ? 1 : 0)} total cattle equivalents + customary fees
            </span>
          </div>

          <div className="row gap-xs">
            <button className="btn primary" onClick={handleShareToFeed} style={{ background: '#b45309', borderColor: '#78350f' }}>
              🚀 Share Valuation to Kraal
            </button>
          </div>
        </div>
      </div>

      <div className="banner small" style={{ background: '#fffbeb', border: '1px solid #fef3c7', padding: '10px 14px', borderRadius: 8, color: '#92400e' }}>
        💡 <b>Inhlonipho (Cultural Custom Note):</b> In South African customary law, lobola is an evolving family consensus. It is never a commercial purchase, but a spiritual and social merging of two lineages (*ukuhlanganisa izizwe*).
      </div>
    </div>
  );
}
