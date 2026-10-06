import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import AiNav from '../components/ai/AiNav';
import { TrustPill } from '../components/ai/Citations';
import {
  PRESETS,
  SOURCE_KIND_INFO,
  applyOverride,
  defaultColumns,
  download,
  presetCriteria,
  screen,
  screeningToCsv,
  toCsv,
  useNotebook,
  type Criterion,
  type ExtractionColumn,
  type ScreeningRun,
  type SourceKind,
} from '../lib/ai';
import { bump } from '../lib/progress';

const OPS: Criterion['op'][] = ['is', 'is-not', 'contains', 'any-of', 'gte', 'lte', 'truthy', 'falsy', 'regex'];

export default function Workbench() {
  const { items, questions, profile, toast, update, award } = useApp();
  const nb = useNotebook(items, questions);

  const [preset, setPreset] = useState<string>('publish');
  const [criteria, setCriteria] = useState<Criterion[]>(() => presetCriteria('publish'));
  const [kinds, setKinds] = useState<SourceKind[]>(['archive']);
  const [run, setRun] = useState<ScreeningRun | null>(null);
  const [columns, setColumns] = useState<ExtractionColumn[]>([]);
  const [show, setShow] = useState<'decisions' | 'matrix' | 'criteria' | 'prisma'>('decisions');
  const [decisionFilter, setDecisionFilter] = useState<'all' | 'include' | 'exclude'>('all');
  const [overriding, setOverriding] = useState<string | null>(null);
  const [overrideTo, setOverrideTo] = useState<'include' | 'exclude'>('include');
  const [overrideReason, setOverrideReason] = useState('');

  useEffect(() => {
    setCriteria(presetCriteria(preset));
    setRun(null);
  }, [preset]);

  useEffect(() => {
    if (run) setColumns(run.matrix.columns);
    else setColumns(defaultColumns(nb.corpus));
  }, [run, nb]);

  const doScreen = () => {
    const p = PRESETS.find((x) => x.id === preset);
    const name = p?.name ?? 'Custom protocol';
    const r = screen(nb.corpus, name, criteria, { kinds: kinds.length ? kinds : undefined });
    setRun(r);
    setColumns(r.matrix.columns);
    update((prog) => bump(prog, 'ingqondoScreenings'));
    toast(`Screened ${r.prisma.screened} items — ${r.prisma.included} included`, '🛡️');
  };

  const decisions = useMemo(() => {
    if (!run) return [];
    return run.decisions.filter((d) => (decisionFilter === 'all' ? true : d.decision === decisionFilter));
  }, [run, decisionFilter]);

  const recordOverride = (sourceId: string) => {
    if (!run || !profile) return;
    if (!overrideReason.trim()) return toast('Give a reason — an override without one is not auditable', '⚠️');
    setRun(
      applyOverride(run, sourceId, overrideTo, overrideReason.trim(), `${profile.name} (${profile.custodian ? 'custodian' : 'member'})`),
    );
    setOverriding(null);
    setOverrideReason('');
    update((p) => bump(p, 'verifications'));
    award(20, 'Adjudicated an item', (p) => bump(p, 'verifications'));
    toast('Override recorded with your name and reason', '✍️');
  };

  return (
    <div className="iq-shell">
      <AiNav active="workbench" />
      <header className="iq-header">
        <div>
          <h1>🛡️ Verification Workbench</h1>
          <p className="iq-sub">
            Elicit screens thousands of papers against explicit inclusion criteria and keeps an auditable decision for each one. A custodian
            council has exactly the same job. Every decision here records <em>which criterion</em> triggered it and <em>which passage</em> supported
            it — and any human override is stored with a name and a reason.
          </p>
        </div>
      </header>

      <section className="iq-wb-protocols">
        <h2>Protocol</h2>
        <div className="iq-report-grid">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`iq-report-card ${preset === p.id ? 'on' : ''}`}
              onClick={() => setPreset(p.id)}
              aria-pressed={preset === p.id}
            >
              <strong>{p.name}</strong>
              <span className="iq-report-note">{p.blurb}</span>
              <span className="iq-report-note mono">{p.criteria.length} criteria</span>
            </button>
          ))}
          <button
            type="button"
            className={`iq-report-card ${preset === 'custom' ? 'on' : ''}`}
            onClick={() => {
              setPreset('custom');
              setCriteria([
                { id: 'x1', label: 'Has speaker consent', field: 'Consent', op: 'truthy', value: true, role: 'include', enabled: true },
              ]);
            }}
            aria-pressed={preset === 'custom'}
          >
            <strong>Custom protocol</strong>
            <span className="iq-report-note">Start from one criterion and build your own.</span>
          </button>
        </div>

        <h3>Scope</h3>
        <div className="chip-row" role="group" aria-label="Which sources to screen">
          {(['archive', 'story', 'recipe', 'ceremony', 'library', 'game', 'culture', 'indaba'] as SourceKind[]).map((k) => (
            <button
              key={k}
              type="button"
              className={`chip ${kinds.includes(k) ? 'chip-on' : ''}`}
              onClick={() => setKinds((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]))}
            >
              {SOURCE_KIND_INFO[k].emoji} {SOURCE_KIND_INFO[k].label}
            </button>
          ))}
        </div>

        <div className="iq-wb-actions">
          <button type="button" className="btn btn-primary" onClick={doScreen}>
            ▶ Run screening
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setShow('criteria')}>
            ✏️ Edit criteria
          </button>
        </div>
      </section>

      {run && (
        <>
          <div className="iq-studio-tabs" role="tablist">
            {(
              [
                { id: 'decisions', label: `Decisions (${run.decisions.length})`, emoji: '🧾' },
                { id: 'prisma', label: 'Audit flow', emoji: '🔀' },
                { id: 'matrix', label: `Extraction matrix (${run.matrix.rows.length})`, emoji: '📊' },
                { id: 'criteria', label: `Criteria (${criteria.filter((c) => c.enabled).length})`, emoji: '✏️' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={show === t.id}
                className={`iq-studio-tab ${show === t.id ? 'active' : ''}`}
                onClick={() => setShow(t.id)}
              >
                <span aria-hidden>{t.emoji}</span> {t.label}
              </button>
            ))}
          </div>

          {show === 'prisma' && (
            <section className="iq-prisma">
              <div className="iq-prisma-flow">
                <div className="iq-prisma-box">
                  <span className="iq-prisma-n">{run.prisma.identified}</span>
                  <span className="iq-prisma-l">Identified in notebook</span>
                </div>
                <span className="iq-prisma-arrow" aria-hidden>
                  →
                </span>
                <div className="iq-prisma-box">
                  <span className="iq-prisma-n">{run.prisma.screened}</span>
                  <span className="iq-prisma-l">Screened against {criteria.filter((c) => c.enabled).length} criteria</span>
                </div>
                <span className="iq-prisma-arrow" aria-hidden>
                  →
                </span>
                <div className="iq-prisma-split">
                  <div className="iq-prisma-box bad">
                    <span className="iq-prisma-n">{run.prisma.excluded}</span>
                    <span className="iq-prisma-l">Excluded</span>
                  </div>
                  <div className="iq-prisma-box good">
                    <span className="iq-prisma-n">{run.prisma.included}</span>
                    <span className="iq-prisma-l">Included</span>
                  </div>
                </div>
              </div>
              <h3>Exclusions by criterion</h3>
              <ul className="iq-prisma-reasons">
                {run.prisma.byReason.map((r) => (
                  <li key={r.reason}>
                    <span className="iq-prisma-reason-n">{r.n}</span>
                    {r.reason}
                  </li>
                ))}
                {run.prisma.byReason.length === 0 && <li className="iq-empty">Nothing was excluded.</li>}
              </ul>
              {run.prisma.overridden > 0 && (
                <p className="iq-tab-hint">
                  ✍️ {run.prisma.overridden} decision(s) were overridden by a human. Overrides are kept with a name, a reason and a timestamp —
                  the automated decision is not erased.
                </p>
              )}
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => download(`screening-${Date.now()}.csv`, screeningToCsv(run))}>
                  📤 Export decisions (CSV)
                </button>
              </div>
            </section>
          )}

          {show === 'decisions' && (
            <section className="iq-decisions">
              <div className="chip-row" role="group" aria-label="Filter decisions">
                {(['all', 'include', 'exclude'] as const).map((f) => (
                  <button key={f} type="button" className={`chip ${decisionFilter === f ? 'chip-on' : ''}`} onClick={() => setDecisionFilter(f)}>
                    {f === 'all' ? `All (${run.decisions.length})` : f === 'include' ? `Included (${run.prisma.included})` : `Excluded (${run.prisma.excluded})`}
                  </button>
                ))}
              </div>
              <ul className="iq-decision-list">
                {decisions.map((d) => (
                  <li key={d.sourceId} className={`iq-decision iq-decision-${d.decision}`}>
                    <div className="iq-decision-head">
                      <span className={`iq-decision-badge ${d.decision}`}>{d.decision === 'include' ? '✓ Include' : '✗ Exclude'}</span>
                      <strong>{d.title}</strong>
                      <TrustPill trust={d.trust} />
                      <span className="iq-decision-completeness" title="Share of inclusion criteria satisfied">
                        {Math.round(d.completeness * 100)}%
                      </span>
                    </div>
                    {d.triggeredLabel && (
                      <p className="iq-decision-why">
                        <span className="iq-decision-why-label">Triggered by:</span> {d.triggeredLabel}
                      </p>
                    )}
                    {d.quote && <p className="iq-decision-quote">“{d.quote}”</p>}
                    {d.override && (
                      <p className="iq-decision-override">
                        ✍️ Overridden to <strong>{d.override.to}</strong> by {d.override.by} — “{d.override.reason}” ({d.override.at.slice(0, 10)})
                      </p>
                    )}
                    <details className="iq-decision-checks">
                      <summary>All {d.checks.length} criterion checks</summary>
                      <ul>
                        {d.checks.map((c) => (
                          <li key={c.criterionId} className={c.passed ? 'pass' : 'fail'}>
                            <span aria-hidden>{c.passed ? '✓' : '✗'}</span> <strong>{c.label}</strong> <span className="mono">{c.detail}</span>
                            <span className="iq-decision-role">{c.role}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                    <div className="iq-decision-actions">
                      <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(d.route.replace(/^#\/?/, ''))}>
                        Open ↗
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs"
                        onClick={() => {
                          setOverriding(d.sourceId);
                          setOverrideTo(d.decision === 'include' ? 'exclude' : 'include');
                        }}
                      >
                        Override
                      </button>
                    </div>
                    {overriding === d.sourceId && (
                      <div className="iq-override">
                        <div className="chip-row">
                          {(['include', 'exclude'] as const).map((t) => (
                            <button key={t} type="button" className={`chip ${overrideTo === t ? 'chip-on' : ''}`} onClick={() => setOverrideTo(t)}>
                              {t}
                            </button>
                          ))}
                        </div>
                        <input
                          className="input"
                          placeholder="Reason (required — this goes in the audit trail)"
                          value={overrideReason}
                          onChange={(e) => setOverrideReason(e.target.value)}
                          aria-label="Override reason"
                        />
                        <div className="iq-wb-actions">
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => recordOverride(d.sourceId)}>
                            Record override
                          </button>
                          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setOverriding(null)}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
                {decisions.length === 0 && <li className="iq-empty">Nothing in this filter.</li>}
              </ul>
            </section>
          )}

          {show === 'matrix' && (
            <section className="iq-matrix">
              <div className="iq-panel-head">
                <h2>Extraction matrix</h2>
                <div className="iq-wb-actions">
                  <button type="button" className="btn btn-sm" onClick={() => download(`matrix-${Date.now()}.csv`, toCsv(run.matrix))}>
                    📤 CSV
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      const suggested = defaultColumns(nb.corpus).filter((c) => !columns.some((x) => x.label === c.label));
                      if (!suggested.length) return toast('No further shared fields to suggest', '📊');
                      setColumns([...columns, ...suggested.slice(0, 3)]);
                    }}
                  >
                    ✨ Suggest columns
                  </button>
                </div>
              </div>
              <p className="iq-panel-hint">
                Columns read the structured facts each source already carries — consent, verification, language, region, media, word count — so the
                matrix is a view of real data, not a guess. Add your own to match the council's minute template.
              </p>
              <div className="iq-matrix-cols">
                {columns.map((c) => (
                  <span className="pill" key={c.id}>
                    {c.label}
                    {c.auto && <em title="Suggested from the corpus"> ✨</em>}
                    <button
                      type="button"
                      className="iq-matrix-x"
                      aria-label={`Remove column ${c.label}`}
                      onClick={() => setColumns((prev) => prev.filter((x) => x.id !== c.id))}
                    >
                      ✕
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  className="btn btn-xs btn-ghost"
                  onClick={() => {
                    const label = typeof window !== 'undefined' ? window.prompt('Column label (matches a fact key, e.g. Region, Endorsements)') : null;
                    if (!label) return;
                    setColumns((prev) => [...prev, { id: `u${prev.length}`, label, factKey: label }]);
                  }}
                >
                  + Add column
                </button>
              </div>
              <div className="iq-table-wrap">
                <table className="iq-table iq-matrix-table">
                  <thead>
                    <tr>
                      <th>Source</th>
                      {columns.map((c) => (
                        <th key={c.id}>{c.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {run.matrix.rows.map((r) => (
                      <tr key={r.sourceId}>
                        <th>
                          <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(r.route.replace(/^#\/?/, ''))}>
                            {r.title} ↗
                          </button>
                        </th>
                        {columns.map((c) => (
                          <td key={c.id}>
                            {String(r.cells[c.id] ?? '')}
                            {r.cells[c.id] === true && <span aria-hidden> ✓</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                    {run.matrix.rows.length === 0 && (
                      <tr>
                        <td colSpan={columns.length + 1} className="iq-empty">
                          Nothing was included, so the matrix is empty. Loosen a criterion or override a decision.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {show === 'criteria' && (
            <section className="iq-criteria">
              <ul className="iq-criteria-list">
                {criteria.map((c, i) => (
                  <li key={c.id} className={c.enabled ? '' : 'off'}>
                    <label className="iq-criteria-check">
                      <input
                        type="checkbox"
                        checked={c.enabled}
                        onChange={(e) =>
                          setCriteria((prev) => prev.map((x, j) => (j === i ? { ...x, enabled: e.target.checked } : x)))
                        }
                        aria-label={`Enable ${c.label}`}
                      />
                    </label>
                    <div className="iq-criteria-body">
                      <input
                        className="input"
                        value={c.label}
                        onChange={(e) => setCriteria((prev) => prev.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                        aria-label="Criterion label"
                      />
                      <div className="iq-criteria-rule">
                        <input
                          className="input"
                          value={c.field}
                          onChange={(e) => setCriteria((prev) => prev.map((x, j) => (j === i ? { ...x, field: e.target.value } : x)))}
                          aria-label="Field"
                          placeholder="Field"
                        />
                        <select
                          className="input"
                          value={c.op}
                          onChange={(e) => setCriteria((prev) => prev.map((x, j) => (j === i ? { ...x, op: e.target.value as Criterion['op'] } : x)))}
                          aria-label="Operator"
                        >
                          {OPS.map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                        {!['truthy', 'falsy'].includes(c.op) && (
                          <input
                            className="input"
                            value={String(c.value)}
                            onChange={(e) =>
                              setCriteria((prev) =>
                                prev.map((x, j) =>
                                  j === i ? { ...x, value: c.op === 'gte' || c.op === 'lte' ? Number(e.target.value) || 0 : e.target.value } : x,
                                ),
                              )
                            }
                            aria-label="Value"
                            placeholder="Value"
                          />
                        )}
                        <select
                          className="input"
                          value={c.role}
                          onChange={(e) => setCriteria((prev) => prev.map((x, j) => (j === i ? { ...x, role: e.target.value as Criterion['role'] } : x)))}
                          aria-label="Role"
                        >
                          <option value="include">must pass to include</option>
                          <option value="exclude">if it matches, exclude</option>
                        </select>
                        <button
                          type="button"
                          className="btn btn-xs btn-ghost"
                          aria-label={`Delete ${c.label}`}
                          onClick={() => setCriteria((prev) => prev.filter((_, j) => j !== i))}
                        >
                          🗑️
                        </button>
                      </div>
                      {c.rationale && <p className="iq-criteria-why">{c.rationale}</p>}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="iq-wb-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() =>
                    setCriteria((prev) => [
                      ...prev,
                      { id: `n${prev.length}`, label: 'New criterion', field: 'Words', op: 'gte', value: 10, role: 'include', enabled: true },
                    ])
                  }
                >
                  + Add criterion
                </button>
                <button type="button" className="btn btn-primary" onClick={doScreen}>
                  ▶ Re-run screening
                </button>
              </div>
              <p className="iq-tab-hint">
                Direction matters: an <em>inclusion</em> criterion must pass for an item to be included; an <em>exclusion</em> criterion that
                matches excludes it. Criteria read the structured facts on each source — try <span className="mono">Consent</span>,{' '}
                <span className="mono">Access</span>, <span className="mono">Verification</span>, <span className="mono">Endorsements</span>,{' '}
                <span className="mono">Words</span>, <span className="mono">Has transcript</span>, or <span className="mono">text</span> for a
                full-text search.
              </p>
            </section>
          )}
        </>
      )}

      {!run && (
        <div className="iq-empty-big">
          <span aria-hidden>🛡️</span>
          <p>Pick a protocol and run the screening. Nothing is uploaded; this runs against the notebook already on your device.</p>
          <div className="iq-wb-actions">
            <button type="button" className="btn btn-primary" onClick={doScreen}>
              ▶ Run screening now
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => go('archive')}>
              Browse the archive
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
