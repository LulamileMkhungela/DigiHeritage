import { useMemo, useState, useEffect, useRef } from 'react';
import { useApp } from '../state/store';
import { go, back } from '../router';
import { RECIPES, RECIPE_BY_ID } from '../content/recipes';
import { CULTURE_BY_ID } from '../content/cultures';
import { bump } from '../lib/progress';
import GroupItemModal from '../components/GroupItemModal';

export default function Kitchen({ recipeId }: { recipeId?: string }) {
  const { profile, award, toast, savePost } = useApp();
  const [filter, setFilter] = useState<'all' | 'vegetarian' | 'sweet' | 'everyday' | 'celebration'>('all');
  const [q, setQ] = useState('');
  const [servingsMultiplier, setServingsMultiplier] = useState(1);
  const [cookStep, setCookStep] = useState<number>(); // undefined = regular view, number = step-by-step cook mode
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [groupingRecipe, setGroupingRecipe] = useState<{ id: string; title: string; kind?: 'recipe' } | null>(null);

  // Timer state for Cook mode
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef<number>();

  useEffect(() => {
    if (timerActive && timerSeconds > 0) {
      timerRef.current = window.setInterval(() => {
        setTimerSeconds((s) => {
          if (s <= 1) {
            setTimerActive(false);
            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
              new Notification('DigiHeritage Kitchen', { body: 'Step timer finished!' });
            }
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      window.clearInterval(timerRef.current);
    }
    return () => window.clearInterval(timerRef.current);
  }, [timerActive, timerSeconds]);

  const active = recipeId ? RECIPE_BY_ID[recipeId] : undefined;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return RECIPES.filter((r) => {
      if (filter === 'vegetarian' && !r.tags.includes('vegetarian')) return false;
      if (filter === 'sweet' && !r.tags.includes('sweet')) return false;
      if (filter === 'everyday' && !r.tags.includes('everyday')) return false;
      if (filter === 'celebration' && !r.tags.includes('celebration') && !r.tags.includes('Sunday lunch') && !r.tags.includes('Heritage Day')) return false;
      if (needle) {
        const text = [r.title, r.localName ?? '', r.story, ...r.tags, ...r.ingredients.map((i) => i.item)].join(' ').toLowerCase();
        return text.includes(needle);
      }
      return true;
    });
  }, [filter, q]);

  if (!profile) return null;

  // Single Recipe Detail / Cook Mode
  if (active) {
    const baseServings = active.servings;
    // baseServings * multiplier used directly in scaleQty

    const scaleQty = (q?: number) => {
      if (q === undefined) return '';
      const scaled = q * servingsMultiplier;
      // Friendly fractions: 0.25, 0.5, 0.75, 1.5 etc
      if (Math.abs(scaled - 0.25) < 0.05) return '¼';
      if (Math.abs(scaled - 0.5) < 0.05) return '½';
      if (Math.abs(scaled - 0.75) < 0.05) return '¾';
      if (Math.abs(scaled - 1.5) < 0.05) return '1 ½';
      if (Math.abs(scaled - 2.5) < 0.05) return '2 ½';
      return scaled % 1 === 0 ? String(scaled) : scaled.toFixed(1);
    };

    const toggleIngredient = (idx: number) => {
      setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }));
    };

    const startStepTimer = (minutes: number) => {
      setTimerSeconds(minutes * 60);
      setTimerActive(true);
      toast(`Timer set for ${minutes} minute(s)`, '⏱️');
    };

    const formatTimer = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m}:${String(s).padStart(2, '0')}`;
    };

    const finishCooking = () => {
      award(30, 'Cooked a heritage dish', (p) => {
        const next = bump(p, 'cooked');
        return {
          ...next,
          counters: {
            ...next.counters,
            cooked: (next.counters.cooked ?? 0) + 1,
          },
        };
      });
      setCookStep(undefined);
      toast('Meal complete! +30 XP', '🍲');
    };

    // Step-by-step Cook Mode View
    if (cookStep !== undefined) {
      const step = active.steps[cookStep];
      const isLast = cookStep === active.steps.length - 1;

      return (
        <div className="stack">
          <div className="row between">
            <button className="btn ghost" onClick={() => setCookStep(undefined)}>✕ Exit Cook Mode</button>
            <span className="small muted">Step {cookStep + 1} of {active.steps.length}</span>
          </div>

          <div className="card" style={{ padding: '24px 20px', minHeight: '320px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <p className="eyebrow">{active.emoji} {active.localName || active.title}</p>
              <h2 style={{ fontSize: '1.4rem', lineHeight: 1.4 }}>{step.text}</h2>
              {step.timer && (
                <div className="banner" style={{ marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px' }}>
                  <div className="row gap">
                    <span style={{ fontSize: '1.6rem' }}>⏱️</span>
                    <div>
                      <b>{step.timer} Minute Timer</b>
                      {timerSeconds > 0 && <span className="small mono block" style={{ fontSize: '1.2rem', color: 'var(--accent)' }}>{formatTimer(timerSeconds)}</span>}
                    </div>
                  </div>
                  <div className="row gap">
                    {!timerActive ? (
                      <button className="btn primary" onClick={() => startStepTimer(step.timer!)}>Start</button>
                    ) : (
                      <button className="btn" onClick={() => setTimerActive(false)}>Pause</button>
                    )}
                    {timerSeconds > 0 && (
                      <button className="btn ghost" onClick={() => { setTimerActive(false); setTimerSeconds(0); }}>Reset</button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="row between" style={{ marginTop: 24 }}>
              <button className="btn" onClick={() => setCookStep(Math.max(0, cookStep - 1))} disabled={cookStep === 0}>
                ‹ Previous
              </button>
              {!isLast ? (
                <button className="btn primary" onClick={() => setCookStep(cookStep + 1)}>
                  Next step ›
                </button>
              ) : (
                <button className="btn primary" onClick={finishCooking}>
                  🎉 Done cooking!
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Standard Recipe Detail
    return (
      <div className="stack">
        <button className="btn ghost self-start" onClick={() => back('kitchen')}>‹ All recipes</button>

        <section className="card">
          <div className="row between">
            <div>
              <span className="big-emoji">{active.emoji}</span>
              <h1>{active.localName || active.title}</h1>
              {active.localName && <p className="muted small">{active.title}</p>}
            </div>
            <div className="row gap-xs">
              <button className="btn" onClick={() => setGroupingRecipe({ id: `recipe-${active.id}`, title: active.localName || active.title, kind: 'recipe' })}>
                📁 Group
              </button>
              <button
                className="btn"
                onClick={async () => {
                  if (!profile) return;
                  await savePost({
                    id: `post-recipe-${Date.now()}`,
                    author: {
                      name: profile.name,
                      handle: profile.handle || `@${profile.name.toLowerCase().replace(/\s+/g, '_')}`,
                      clan: profile.clan,
                      avatarEmoji: profile.avatarEmoji || '👤',
                    },
                    text: `Cooking ${active.localName || active.title} today! ${active.story.slice(0, 120)}…`,
                    createdAt: new Date().toISOString(),
                    category: 'food',
                    attachedItemTitle: active.localName || active.title,
                    attachedItemKind: 'recipe',
                    attachedItemExcerpt: active.story,
                    reactions: { respect: 1, beads: 0, love: 1, fire: 0 },
                    userReactions: ['love'],
                    comments: [],
                    shares: 0,
                  });
                  toast('Recipe shared to Kraal!', '🚀');
                }}
              >
                🚀 Share to Kraal
              </button>
              <button className="btn primary" onClick={() => setCookStep(0)}>
                👨‍🍳 Start Cook Mode
              </button>
            </div>
          </div>
          <p>{active.story}</p>
          <div className="tags">
            {active.cultures.map((c) => (
              <span key={c} className="tag" onClick={() => go(`explore/${c}`)} style={{ cursor: 'pointer' }}>
                {CULTURE_BY_ID[c]?.emoji} {CULTURE_BY_ID[c]?.name ?? c}
              </span>
            ))}
            <span className="tag">⏱️ {active.prepMin} min prep + {active.cookMin} min cook</span>
            <span className="tag">📊 {active.difficulty}</span>
            {active.tags.map((t) => (
              <span key={t} className="tag">{t}</span>
            ))}
          </div>
          {active.ahead && (
            <div className="banner" style={{ marginTop: 12, padding: '10px 14px', borderRadius: 12 }}>
              <b>Ahead of time:</b> {active.ahead}
            </div>
          )}
        </section>

        {/* Servings scaler & Ingredients */}
        <section className="card">
          <div className="row between">
            <h3>Ingredients</h3>
            <div className="row gap center">
              <span className="small muted">Serves:</span>
              {[0.5, 1, 1.5, 2].map((m) => (
                <button
                  key={m}
                  className={`chip small ${servingsMultiplier === m ? 'on' : ''}`}
                  style={{ padding: '3px 9px' }}
                  onClick={() => setServingsMultiplier(m)}
                >
                  {Math.round(baseServings * m)}
                </button>
              ))}
            </div>
          </div>
          <ul className="select-list" style={{ border: 0, maxHeight: 'none' }}>
            {active.ingredients.map((ing, i) => (
              <li key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                <label className="check" style={{ alignItems: 'flex-start' }}>
                  <input type="checkbox" checked={!!checkedIngredients[i]} onChange={() => toggleIngredient(i)} />
                  <span style={{ textDecoration: checkedIngredients[i] ? 'line-through' : 'none', opacity: checkedIngredients[i] ? 0.6 : 1 }}>
                    <b>{scaleQty(ing.q)} {ing.unit}</b> {ing.item} {ing.note && <span className="muted small">({ing.note})</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        {/* Method */}
        <section className="card">
          <div className="row between">
            <h3>Method</h3>
            <button className="btn primary small" onClick={() => setCookStep(0)}>Step-by-step</button>
          </div>
          <ol className="recipe-steps" style={{ paddingLeft: 20, lineHeight: 1.6 }}>
            {active.steps.map((st, i) => (
              <li key={i} style={{ marginBottom: 12 }}>
                {st.text}
                {st.timer && (
                  <button className="chip small" style={{ marginLeft: 8 }} onClick={() => startStepTimer(st.timer!)}>
                    ⏱️ {st.timer}m timer
                  </button>
                )}
              </li>
            ))}
          </ol>
          {active.tips.length > 0 && (
            <div className="banner" style={{ background: '#f5fbf7', border: '1px solid #c2e5cf', padding: '10px 14px', borderRadius: 12, marginTop: 12 }}>
              <b>💡 Secrets from experienced cooks:</b>
              <ul className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
                {active.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Community Actions: Gogo's version & Video / Doc contribution */}
        <section className="card">
          <h3>Your family’s version</h3>
          <p className="small muted">
            Every family cooks this dish with its own secrets and twists. You can record your gogo’s method, attach a short cooking video, or photograph a handwritten recipe card.
          </p>
          <div className="row gap wrap">
            <button
              className="btn primary"
              onClick={() => go(`contribute?kind=recipe&title=${encodeURIComponent(`Gogo’s ${active.localName || active.title}`)}`)}
            >
              🍲 Record our family’s recipe
            </button>
            <button
              className="btn"
              onClick={() => go(`contribute?kind=recipe&title=${encodeURIComponent(`How we make ${active.localName || active.title}`)}`)}
            >
              📹 Attach video or 📄 doc
            </button>
            <button
              className="btn"
              onClick={() => go(`indaba?topic=food&recipe=${active.id}`)}
            >
              💬 Ask about this dish
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Browse all recipes
  return (
    <div className="stack kitchen-screen">
      <section className="card fb-page-header-card">
        <div className="row between items-center wrap-sm" style={{ marginBottom: 12 }}>
          <div>
            <h1 className="fb-page-header-title">🍲 The Heritage Kitchen</h1>
            <p className="fb-page-header-subtitle" style={{ marginBottom: 0 }}>
              Traditional South African dishes with step-by-step Cook Mode, interactive timers, and family variations.
            </p>
          </div>
          <button className="btn primary" onClick={() => go('contribute?kind=recipe')}>＋ Add a recipe</button>
        </div>
        <input
          className="input"
          placeholder="Search recipes, ingredients (samp, beans, mopane, pumpkin)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ width: '100%', marginBottom: 12 }}
        />
        <div className="chip-row">
          <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>All</button>
          <button className={`chip ${filter === 'everyday' ? 'on' : ''}`} onClick={() => setFilter('everyday')}>Everyday staples</button>
          <button className={`chip ${filter === 'celebration' ? 'on' : ''}`} onClick={() => setFilter('celebration')}>Sunday & celebration</button>
          <button className={`chip ${filter === 'vegetarian' ? 'on' : ''}`} onClick={() => setFilter('vegetarian')}>Vegetarian</button>
          <button className={`chip ${filter === 'sweet' ? 'on' : ''}`} onClick={() => setFilter('sweet')}>Sweet & bakes</button>
        </div>
      </section>

      <div className="kind-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}>
        {filtered.map((r) => (
          <button key={r.id} className="kind" onClick={() => go(`kitchen/${r.id}`)}>
            <div className="row between">
              <span className="big-emoji">{r.emoji}</span>
              <span className="small muted">{r.cookMin + r.prepMin} min</span>
            </div>
            <b>{r.localName || r.title}</b>
            {r.localName && <span className="small muted">{r.title}</span>}
            <span className="small muted" style={{ lineHeight: 1.4 }}>{r.story.slice(0, 90)}…</span>
            <div className="tags" style={{ marginTop: 8 }}>
              {r.cultures.map((c) => (
                <span key={c} className="tag">{CULTURE_BY_ID[c]?.name ?? c}</span>
              ))}
              <span className="tag">Serves {r.servings}</span>
            </div>
          </button>
        ))}
      </div>

      {groupingRecipe && (
        <GroupItemModal
          item={groupingRecipe}
          isOpen={true}
          onClose={() => setGroupingRecipe(null)}
        />
      )}
    </div>
  );
}
