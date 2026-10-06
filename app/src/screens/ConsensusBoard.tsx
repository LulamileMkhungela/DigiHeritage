import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import AiNav from '../components/ai/AiNav';
import { ConsensusMeter, TrustPill } from '../components/ai/Citations';
import {
  TRUST_LABEL,
  buildCitationGraph,
  measureConsensus,
  useNotebook,
  VERDICT_INFO,
  type CitationGraph,
} from '../lib/ai';
import { bump } from '../lib/progress';

const CLAIMS = [
  'Is umngqusho a Xhosa dish or a Zulu dish?',
  'Is lobola a purchase of the bride?',
  'Does the gate-opening fee come before the negotiation?',
  'Is Morabaraba played with twelve cows?',
  'Was Sol Plaatje writing in the 1900s?',
];

export default function ConsensusBoard() {
  const { items, questions, update } = useApp();
  const nb = useNotebook(items, questions);
  const [claim, setClaim] = useState('');
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [graphSeed, setGraphSeed] = useState('ingqondo');
  const [maxNodes, setMaxNodes] = useState(45);

  const result = useMemo(
    () => (submitted ? measureConsensus(nb.corpus, submitted) : null),
    [nb, submitted],
  );
  const graph = useMemo(() => buildCitationGraph(nb.corpus, { maxNodes, seed: graphSeed }), [nb, maxNodes, graphSeed]);

  const run = (c: string) => {
    const v = c.trim();
    if (!v) return;
    setSubmitted(v);
    update((p) => bump(p, 'ingqondoConsensus'));
  };

  return (
    <div className="iq-shell">
      <AiNav active="consensus" />
      <header className="iq-header">
        <div>
          <h1>⚖️ Consensus</h1>
          <p className="iq-sub">
            Does your community record actually agree? Consensus.ai measures whether the literature agrees; this measures whether the <em>archive</em>{' '}
            agrees — and reports regional variation separately, because in heritage work disagreement between cultures is usually not error.
          </p>
        </div>
      </header>

      <form
        className="iq-composer"
        onSubmit={(e) => {
          e.preventDefault();
          run(claim);
        }}
      >
        <input
          className="input iq-composer-input"
          placeholder="Test a claim — e.g. Is umngqusho a Xhosa dish?"
          value={claim}
          onChange={(e) => setClaim(e.target.value)}
          aria-label="Claim to test"
        />
        <button type="submit" className="btn btn-primary" disabled={!claim.trim()}>
          Measure
        </button>
      </form>

      <div className="iq-starters">
        {CLAIMS.map((c) => (
          <button key={c} type="button" className="iq-starter" onClick={() => run(c)}>
            {c}
          </button>
        ))}
      </div>

      {result && (
        <section className="iq-consensus">
          <h2 className="iq-claim">“{result.claim}”</h2>
          <ConsensusMeter result={result} />

          {result.evidence.length === 0 ? (
            <p className="iq-gap">
              <span aria-hidden>🕳️</span> No passages in your notebook bear on this claim. Record it, or ask in the Indaba.
            </p>
          ) : (
            <>
              <h3>
                Evidence ({result.evidence.length} passages, {result.independent} sources)
              </h3>
              <ul className="iq-evidence">
                {result.evidence.map((e) => (
                  <li key={e.spanId} className={`iq-evidence-${e.polarity}`}>
                    <span className="iq-evidence-pol" aria-hidden>
                      {e.polarity === 'support' ? '🟢' : e.polarity === 'contrast' ? '🔴' : '⚪'}
                    </span>
                    <span className="iq-evidence-body">
                      <span className="iq-evidence-quote">“{e.quote}”</span>
                      <span className="iq-evidence-meta">
                        {e.title}
                        {e.culture ? ` · 🌍 ${e.culture}` : ''}
                        {e.region ? ` · 📍 ${e.region}` : ''}
                        {e.speaker ? ` · 🎙️ ${e.speaker}` : ''}
                        <TrustPill trust={e.trust} />
                        <button type="button" className="btn btn-xs btn-ghost" onClick={() => go(e.route.replace(/^#\/?/, ''))}>
                          Open ↗
                        </button>
                      </span>
                    </span>
                  </li>
                ))}
              </ul>

              <h3>By community</h3>
              <div className="iq-region-grid">
                {result.regions.map((r) => (
                  <div className="iq-region" key={r.key}>
                    <strong>{r.label}</strong>
                    <span className="iq-region-bar">
                      <span className="iq-region-support" style={{ width: `${(r.support / Math.max(1, r.items.length)) * 100}%` }} />
                      <span className="iq-region-contrast" style={{ width: `${(r.contrast / Math.max(1, r.items.length)) * 100}%` }} />
                    </span>
                    <span className="iq-region-counts">
                      {r.support} support · {r.contrast} contrast · {r.items.length} passages
                    </span>
                  </div>
                ))}
              </div>
              <p className="iq-tab-hint">
                Grade {result.evidenceGrade}: {result.gradeWhy}
              </p>
            </>
          )}
        </section>
      )}

      <section className="iq-graph-section">
        <div className="iq-panel-head">
          <h2>🕸️ Citation graph</h2>
          <div className="chip-row">
            <label className="iq-range">
              Nodes
              <input type="range" min={15} max={80} value={maxNodes} onChange={(e) => setMaxNodes(Number(e.target.value))} aria-label="Graph size" />
              <span className="mono">{maxNodes}</span>
            </label>
            <button type="button" className="btn btn-xs btn-ghost" onClick={() => setGraphSeed(`${Date.now()}`)}>
              🔀 Re-layout
            </button>
          </div>
        </div>
        <p className="iq-panel-hint">
          Sources that share distinctive vocabulary pull together. Hover an edge to see which terms joined them. The layout is deterministic for a
          given seed, so a shared map looks the same on every device.
        </p>
        <GraphView graph={graph} />
        <div className="iq-graph-legend">
          {graph.clusters.slice(0, 6).map((c) => (
            <span className="iq-graph-cluster" key={c.id} style={{ ['--c' as string]: c.color }}>
              <i /> {c.label} ({c.members.length})
            </span>
          ))}
          <span className="iq-graph-cluster-note">
            {graph.nodes.length} nodes · {graph.edges.length} edges
          </span>
        </div>
      </section>

      <section className="iq-verdicts">
        <h3>How to read the meter</h3>
        <ul>
          {(Object.keys(VERDICT_INFO) as (keyof typeof VERDICT_INFO)[]).map((k) => (
            <li key={k}>
              <span aria-hidden>{VERDICT_INFO[k].emoji}</span> <strong style={{ color: VERDICT_INFO[k].color }}>{VERDICT_INFO[k].label}</strong> —{' '}
              {VERDICT_INFO[k].blurb}
            </li>
          ))}
        </ul>
        <p className="iq-tab-hint">
          Trust ladder: {(['custodian-verified', 'curated', 'community-endorsed', 'personal', 'unverified'] as const)
            .map((t) => TRUST_LABEL[t])
            .join(' → ')}
          . Higher rungs weigh more in the meter, so a verified elder's account is not outvoted by twenty anonymous posts.
        </p>
      </section>
    </div>
  );
}

function GraphView({ graph }: { graph: CitationGraph }) {
  const [hover, setHover] = useState<{ x: number; y: number; text: string } | null>(null);
  const clusterOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of graph.clusters) for (const id of c.members) m.set(id, c.color);
    return m;
  }, [graph]);
  const nodeById = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes]);

  return (
    <div className="iq-graph-wrap">
      <svg
        className="iq-graph"
        viewBox={`0 0 ${graph.width} ${graph.height}`}
        role="img"
        aria-label={`Citation graph with ${graph.nodes.length} sources and ${graph.edges.length} connections`}
        onMouseLeave={() => setHover(null)}
      >
        {graph.edges.map((e, i) => {
          const a = nodeById.get(e.a);
          const b = nodeById.get(e.b);
          if (!a || !b) return null;
          return (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={clusterOf.get(e.a) ?? '#c9bfae'}
              strokeOpacity={Math.min(0.65, 0.12 + e.weight * 0.02)}
              strokeWidth={Math.min(4, 0.6 + e.weight * 0.12)}
              onMouseEnter={(ev) =>
                setHover({
                  x: ev.clientX,
                  y: ev.clientY,
                  text: `${a.title} ↔ ${b.title}\nShared terms: ${e.via.join(', ')} (${e.weight})`,
                })
              }
            />
          );
        })}
        {graph.nodes.map((n) => (
          <g key={n.id} className="iq-graph-node" onClick={() => go(n.route.replace(/^#\/?/, ''))} role="link" aria-label={`Open ${n.title}`}>
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r}
              fill={clusterOf.get(n.id) ?? '#9e3d1b'}
              stroke={n.trust === 'custodian-verified' ? '#1a7f5a' : '#fff'}
              strokeWidth={n.trust === 'custodian-verified' ? 3 : 1.5}
              onMouseEnter={(ev) => setHover({ x: ev.clientX, y: ev.clientY, text: `${n.emoji} ${n.title}\n${TRUST_LABEL[n.trust]} · ${n.degree} link(s)` })}
            />
            <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize={Math.max(8, n.r * 0.9)} aria-hidden>
              {n.emoji}
            </text>
          </g>
        ))}
      </svg>
      {hover && (
        <div className="iq-graph-tip" style={{ left: hover.x, top: hover.y }}>
          {hover.text.split('\n').map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}
