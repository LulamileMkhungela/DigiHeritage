import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import AiNav from '../components/ai/AiNav';
import SpecRenderer from '../components/ai/SpecRenderer';
import { createPack, packFileName, packToBlob } from '../lib/pack';
import {
  SOURCE_KIND_INFO,
  designScreen,
  download,
  packPlanFor,
  parsePrompt,
  planFor,
  refineScreen,
  specFromJson,
  specToJson,
  topicSuggestions,
  useNotebook,
  versionOf,
  type ScreenSpec,
  type SpecVersion,
} from '../lib/ai';
import { bump } from '../lib/progress';

const EXAMPLES = [
  'A Zulu lobola ceremony checklist for a family preparing for negotiations',
  'How to cook umngqusho, step by step, with a quiz for grade 6',
  'A timeline of South African literature for teachers',
  'Sesotho proverbs flashcards for beginners',
  'Morabaraba rules and a checklist of what you need to play',
];

export default function Forge() {
  const { items, questions, profile, award, toast, update } = useApp();
  const nb = useNotebook(items, questions);

  const [prompt, setPrompt] = useState('');
  const [showPlan, setShowPlan] = useState(false);
  const [spec, setSpec] = useState<ScreenSpec | null>(null);
  const [versions, setVersions] = useState<SpecVersion[]>([]);
  const [refine, setRefine] = useState('');
  const [tab, setTab] = useState<'screen' | 'versions' | 'pack' | 'json'>('screen');
  const [packing, setPacking] = useState(false);

  const plan = useMemo(() => (showPlan && prompt.trim() ? planFor(prompt) : null), [showPlan, prompt]);
  const intent = useMemo(() => (prompt.trim() ? parsePrompt(prompt) : null), [prompt]);
  const suggestions = useMemo(() => topicSuggestions(nb.corpus, 6), [nb]);

  const generate = useCallback(
    (p: string) => {
      if (!p.trim()) return;
      const s = designScreen(nb.corpus, p);
      setSpec(s);
      setVersions((v) => versionOf(v, s, 'First draft'));
      setTab('screen');
      update((prog) => bump(prog, 'ingqondoGenerations'));
      toast(`Built “${s.name}” from ${s.sourceIds.length} sources`, '⚒️');
    },
    [nb, toast, update],
  );

  const iterate = useCallback(
    (instruction: string) => {
      if (!spec || !instruction.trim()) return;
      const res = refineScreen(nb.corpus, spec, instruction);
      if (!res.applied) return toast(res.change, '🤔');
      setSpec(res.spec);
      setVersions((v) => versionOf(v, res.spec, res.change));
      setRefine('');
      toast(res.change, '✏️');
    },
    [nb, spec, toast],
  );

  const packPlan = useMemo(() => (spec ? packPlanFor(nb.corpus, spec) : []), [nb, spec]);

  const exportPack = async () => {
    if (!spec || !profile) return;
    setPacking(true);
    try {
      const eligibleIds = new Set(packPlan.filter((p) => p.eligible).map((p) => p.source.id));
      const included = items.filter((i) => eligibleIds.has(`archive:${i.id}`));
      const { pack, excluded } = await createPack(included, { name: profile.name, deviceId: profile.deviceId }, {
        note: `Built by Ingqondo Forge from “${spec.prompt}”. ${packPlan.filter((p) => !p.eligible).length} source(s) stayed on this device for cultural-protocol reasons.`,
        questions,
      });
      const blob = packToBlob(pack);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = packFileName(pack);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      award(25, 'Exported a designed pack', (p) => bump(p, 'packsSent'));
      toast(
        excluded.length
          ? `Pack saved with ${pack.items.length} items. ${excluded.length} stayed behind (access level).`
          : `Pack saved with ${pack.items.length} items`,
        '📦',
      );
    } finally {
      setPacking(false);
    }
  };

  const importJson = () => {
    if (typeof window === 'undefined') return;
    const raw = window.prompt('Paste a screen spec JSON:');
    if (!raw) return;
    try {
      const imported = specFromJson(raw);
      setSpec(imported);
      setVersions((v) => versionOf(v, imported, 'Imported'));
      setTab('screen');
      toast('Imported and rendered', '📥');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Not a valid spec', '⚠️');
    }
  };

  useEffect(() => {
    const p = new URLSearchParams(typeof window !== 'undefined' ? window.location.hash.split('?')[1] ?? '' : '');
    const q = p.get('prompt');
    if (q) {
      setPrompt(q);
      generate(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="iq-shell">
      <AiNav active="forge" />
      <header className="iq-header">
        <div>
          <h1>⚒️ Screen Forge</h1>
          <p className="iq-sub">
            Describe a screen and get a <em>working</em> one — not a picture of one. Checklists tick and persist, step timers run, quizzes score,
            and every block carries the source it came from. Then iterate in conversation, keep versions, and ship it as a{' '}
            <span className="mono">.dhpack</span> over Bluetooth or WhatsApp with no data.
          </p>
        </div>
      </header>

      <form
        className="iq-forge-composer"
        onSubmit={(e) => {
          e.preventDefault();
          generate(prompt);
        }}
      >
        <textarea
          className="input iq-forge-input"
          rows={3}
          placeholder="e.g. A Zulu lobola ceremony checklist for a family preparing for negotiations, with a quiz for grade 6"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          aria-label="Describe the screen you want"
        />
        <div className="iq-forge-buttons">
          <button type="submit" className="btn btn-primary" disabled={!prompt.trim()}>
            ⚒️ Build screen
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setShowPlan((v) => !v)} disabled={!prompt.trim()}>
            {showPlan ? 'Hide plan' : '🔍 Show the plan first'}
          </button>
        </div>
      </form>

      {intent && (
        <div className="iq-intent">
          <span className="iq-intent-label">Read as:</span>
          {intent.culture && <span className="pill">🌍 {intent.culture}</span>}
          {intent.lang && <span className="pill">🗣️ {intent.lang}</span>}
          {intent.category && (
            <span className="pill">
              {SOURCE_KIND_INFO['archive'].emoji} {intent.category}
            </span>
          )}
          {intent.audience && <span className="pill">🎓 {intent.audience}</span>}
          {intent.blocks.length > 0 && <span className="pill">🧩 {intent.blocks.join(' · ')}</span>}
          {!intent.culture && !intent.lang && !intent.category && <span className="iq-mode-note">No culture, language or category detected — the whole notebook is in scope.</span>}
        </div>
      )}

      {plan && (
        <ol className="iq-plan">
          {plan.map((p, i) => (
            <li key={i}>
              <strong>{p.step}</strong>
              <span>{p.detail}</span>
            </li>
          ))}
        </ol>
      )}

      {!spec && (
        <div className="iq-forge-examples">
          <h3>Start from something real in your notebook</h3>
          <div className="iq-starters">
            {suggestions.map((s) => (
              <button key={s.label} type="button" className="iq-starter" onClick={() => { setPrompt(s.prompt); generate(s.prompt); }}>
                {s.emoji} {s.label}
              </button>
            ))}
          </div>
          <h3>Or try one of these</h3>
          <div className="iq-starters">
            {EXAMPLES.map((e) => (
              <button key={e} type="button" className="iq-starter" onClick={() => { setPrompt(e); generate(e); }}>
                {e}
              </button>
            ))}
          </div>
        </div>
      )}

      {spec && (
        <>
          <div className="iq-studio-tabs" role="tablist">
            {(
              [
                { id: 'screen', label: 'Live screen', emoji: '🖥️' },
                { id: 'versions', label: `Versions (${versions.length})`, emoji: '🕘' },
                { id: 'pack', label: `.dhpack (${packPlan.filter((p) => p.eligible).length}/${packPlan.length})`, emoji: '📦' },
                { id: 'json', label: 'Spec', emoji: '🧬' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`iq-studio-tab ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <span aria-hidden>{t.emoji}</span> {t.label}
              </button>
            ))}
          </div>

          <form
            className="iq-composer"
            onSubmit={(e) => {
              e.preventDefault();
              iterate(refine);
            }}
          >
            <input
              className="input iq-composer-input"
              placeholder="Iterate — “add a quiz”, “make it for grade 3”, “remove the timeline”, “focus on amaXhosa”, “shorter”"
              value={refine}
              onChange={(e) => setRefine(e.target.value)}
              aria-label="Refine the screen"
            />
            <button type="submit" className="btn" disabled={!refine.trim()}>
              Apply
            </button>
          </form>

          {tab === 'screen' && (
            <div className="iq-forge-preview">
              <div className="iq-forge-preview-head">
                <span className="iq-mode-badge">Live · rendered by your device</span>
                <span className="pill">{spec.blocks.length} blocks</span>
                <span className="pill">{spec.sourceIds.length} sources</span>
              </div>
              <SpecRenderer spec={spec} />
            </div>
          )}

          {tab === 'versions' && (
            <div className="iq-versions">
              <ul>
                {[...versions].reverse().map((v) => (
                  <li key={v.n} className={v.spec === spec ? 'current' : ''}>
                    <span className="iq-version-n">v{v.n}</span>
                    <span className="iq-version-body">
                      <strong>{v.change}</strong>
                      <span className="mono">
                        {v.spec.blocks.length} blocks · {v.spec.sourceIds.length} sources · {new Date(v.createdAt).toLocaleTimeString()}
                      </span>
                    </span>
                    <button type="button" className="btn btn-xs" onClick={() => { setSpec(v.spec); setTab('screen'); }}>
                      {v.spec === spec ? 'Current' : 'Revert'}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="iq-tab-hint">
                Versions are kept so a teacher can walk a screen back after an iteration went the wrong way — the v0 gesture, applied to teaching
                material.
              </p>
            </div>
          )}

          {tab === 'pack' && (
            <div className="iq-pack">
              <p className="iq-panel-hint">
                The screen's sources, checked against the cultural-protocol gate before anything leaves the device. Restricted and family material
                is never packed, whatever the prompt asked for.
              </p>
              <ul className="iq-pack-list">
                {packPlan.map((p) => (
                  <li key={p.source.id} className={p.eligible ? 'ok' : 'no'}>
                    <span aria-hidden>{p.eligible ? '✅' : '⛔'}</span>
                    <span className="iq-pack-body">
                      <strong>{p.source.title}</strong>
                      <span>{p.reason}</span>
                    </span>
                    <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(p.source.route.replace(/^#\/?/, ''))}>
                      Open ↗
                    </button>
                  </li>
                ))}
                {packPlan.length === 0 && <li className="iq-empty">This screen cites no archive items, so there is nothing to pack.</li>}
              </ul>
              <div className="iq-wb-actions">
                <button type="button" className="btn btn-primary" onClick={() => void exportPack()} disabled={packing || packPlan.filter((p) => p.eligible).length === 0}>
                  {packing ? 'Packing…' : `📦 Export .dhpack (${packPlan.filter((p) => p.eligible).length} items)`}
                </button>
                <span className="iq-mode-note">Travels by Quick Share, Bluetooth, WhatsApp, SD card or USB. No data needed.</span>
              </div>
            </div>
          )}

          {tab === 'json' && (
            <div className="iq-json">
              <p className="iq-panel-hint">
                The spec is plain JSON, so it can be forked, shared, version-controlled or rendered by another device. Nothing here depends on a
                model being reachable.
              </p>
              <pre className="mono">{specToJson(spec)}</pre>
              <div className="iq-wb-actions">
                <button type="button" className="btn" onClick={() => download(`${spec.name.replace(/\W+/g, '-').toLowerCase()}.dhscreen.json`, specToJson(spec), 'application/json')}>
                  📤 Download spec
                </button>
                <button type="button" className="btn btn-ghost" onClick={importJson}>
                  📥 Import spec
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => { void navigator.clipboard?.writeText(specToJson(spec)); toast('Spec copied', '📋'); }}>
                  📋 Copy
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
