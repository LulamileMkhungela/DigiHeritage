import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/store';
import { go } from '../router';
import AiNav from '../components/ai/AiNav';
import { BEAD_COLORS, AVATAR_COLS, AVATAR_ROWS, EMPTY } from '../content/beadwork';
import { CULTURES } from '../content/cultures';
import {
  MOTIFS,
  colorById,
  paletteFromText,
  detectMotif,
  generatePattern,
  nearestBead,
  patternFromImage,
  patternFromText,
  patternFromText_,
  patternToPng,
  patternToSvg,
  patternToText,
  readPattern,
  themeForCulture,
  type MotifId,
  type PatternSpec,
} from '../lib/ai';
import { uid } from '../lib/ids';
import { bump } from '../lib/progress';
import type { ArchiveItem } from '../types';

type Mode = 'text' | 'image' | 'motif' | 'theme';

export default function PatternStudio() {
  const { items, profile, saveItem, award, toast, update } = useApp();

  const [mode, setMode] = useState<Mode>('text');
  const [prompt, setPrompt] = useState('a love letter for our marriage');
  const [motif, setMotif] = useState<MotifId>('diamond');
  const [cols, setCols] = useState(AVATAR_COLS * 2);
  const [rows, setRows] = useState(AVATAR_ROWS);
  const [spec, setSpec] = useState<PatternSpec>(() => patternFromText('a love letter for our marriage').spec);
  const [mirror, setMirror] = useState(true);
  const [brush, setBrush] = useState<number>(0);
  const [culture, setCulture] = useState<string>(CULTURES[0]?.id ?? 'zulu');
  const [imageNote, setImageNote] = useState('');
  /** Why each colour was chosen — kept so the reading panel can show its working. */
  const [rationale, setRationale] = useState(() => paletteFromText('a love letter for our marriage').rationale);
  const [detecting, setDetecting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reading = useMemo(() => readPattern(spec, rationale), [spec, rationale]);
  const detected = useMemo(() => (spec.grid.length ? detectMotif(spec).slice(0, 3) : []), [spec]);

  const regenerate = useCallback(() => {
    if (mode === 'text') {
      const r = patternFromText(prompt, { cols, rows, motif });
      setSpec(r.spec);
      setRationale(r.reading.rationale);
      update((p) => bump(p, 'ingqondoGenerations'));
    } else if (mode === 'motif') {
      setSpec(generatePattern({ cols, rows, motif, palette: [2, 1, 0, 5], seed: `${motif}:${cols}x${rows}` }));
      // A motif chosen by hand has no word-to-colour story to tell.
      setRationale([]);
    } else if (mode === 'theme') {
      const theme = themeForCulture(culture);
      setMotif(theme.motif);
      setSpec(generatePattern({ cols, rows, motif: theme.motif, palette: theme.palette, seed: theme.id }));
      setRationale(
        theme.palette.map((id) => ({
          color: colorById(id),
          word: CULTURES.find((c) => c.id === culture)?.name ?? culture,
          note: theme.rationale,
        })),
      );
    }
  }, [mode, prompt, cols, rows, motif, culture, update]);

  useEffect(() => {
    if (mode !== 'image') regenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, motif, cols, rows, culture]);

  const setCell = (c: number, r: number) => {
    setSpec((prev) => {
      const grid = [...prev.grid];
      const put = (cc: number) => {
        if (cc >= 0 && cc < prev.cols) grid[r * prev.cols + cc] = brush;
      };
      put(c);
      if (mirror) put(prev.cols - 1 - c);
      return { ...prev, grid, symmetric: mirror };
    });
  };

  const onImage = async (file: File) => {
    setDetecting(true);
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const maxDim = 320;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const r = patternFromImage({ width: canvas.width, height: canvas.height, data: data.data }, { cols, rows, symmetric: mirror });
        setSpec(r.spec);
        setImageNote(
          `Read ${canvas.width}×${canvas.height}px and snapped it to a ${cols}×${rows} bead grid. ${Math.round(r.coverage * 100)}% of cells took a bead; near-white paper was left as ground.`,
        );
        update((p) => bump(p, 'ingqondoGenerations'));
        URL.revokeObjectURL(url);
        setDetecting(false);
      };
      img.onerror = () => {
        setImageNote('That file could not be read as an image.');
        setDetecting(false);
      };
      img.src = url;
    } catch {
      setImageNote('Image conversion is not available on this device.');
      setDetecting(false);
    }
  };

  const saveToArchive = () => {
    if (!profile) return;
    const now = new Date().toISOString();
    const paletteNames = reading.dominant.slice(0, 4).map((d) => `${d.color.name} (${d.color.zulu}) ${d.pct}%`).join(', ');
    const item: ArchiveItem = {
      id: uid('bead'),
      kind: 'picture',
      title: `Bead panel — ${motif}${culture ? ` (${CULTURES.find((c) => c.id === culture)?.name ?? ''})` : ''}`,
      lang: 'zu',
      description: `A ${cols}×${rows} bead panel in the ${motif} motif, designed in Ingqondo Pattern Studio.`,
      transcript: [
        `Motif: ${MOTIFS.find((m) => m.id === motif)?.name ?? motif}.`,
        `Palette: ${paletteNames}.`,
        mode === 'text' ? `Brief: ${prompt}.` : `Built from a ${mode} input.`,
        ...reading.meanings.map((m) => `${m.color.name} (${m.color.zulu}) — ${m.positive}${m.negative ? `; also ${m.negative}` : ''}.`),
        reading.caveat,
      ].join(' '),
      // The design is stored as a real SVG blob so it renders like any other
      // picture in the archive, travels in a .dhpack, and stays on-device.
      image: { blob: new Blob([patternToSvg(spec)], { type: 'image/svg+xml' }), mime: 'image/svg+xml' },
      speaker: profile.name,
      region: profile.location ?? '',
      culture,
      tags: ['beadwork', motif, 'ingqondo'],
      access: 'family',
      consent: { speakerConsented: true, recordedBy: profile.name, date: now },
      verification: 'unverified',
      endorsements: 0,
      category: 'crafts',
      createdAt: now,
      updatedAt: now,
      provenance: [{ at: now, event: 'created', by: profile.name, device: profile.deviceId }],
      origin: 'local',
    };
    void saveItem(item);
    update((p) => bump(p, 'itemsAdded'));
    award(30, 'Saved a bead design to the archive', (p) => bump(p, 'itemsAdded'));
    toast('Saved — this design is now searchable and citable in Ingqondo', '🧵');
    go(`item/${item.id}`);
  };

  const exportPng = async () => {
    const url = await patternToPng(spec, 24);
    if (!url) return toast('PNG export is not available here', '⚠️');
    const a = document.createElement('a');
    a.href = url;
    a.download = `digiheritage-beads-${motif}-${cols}x${rows}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    award(10, 'Exported a bead pattern', (p) => bump(p, 'shares'));
  };

  const copyText = () => {
    void navigator.clipboard?.writeText(patternToText(spec)).then(
      () => toast('Pattern copied — paste it into another device to rebuild it exactly', '📋'),
      () => toast('Could not copy', '⚠️'),
    );
  };

  const importText = () => {
    const raw = typeof window !== 'undefined' ? window.prompt('Paste a dhbead pattern:') : null;
    if (!raw) return;
    const parsed = patternFromText_(raw);
    if (!parsed) return toast('That is not a dhbead pattern', '⚠️');
    setSpec(parsed);
    setMotif(parsed.motif);
    setCols(parsed.cols);
    setRows(parsed.rows);
    toast('Pattern rebuilt', '🧵');
  };

  return (
    <div className="iq-shell">
      <AiNav active="patterns" />
      <header className="iq-header">
        <div>
          <h1>🧵 Pattern Studio</h1>
          <p className="iq-sub">
            Figma AI generates from your design system; Visily turns a screenshot into editable components. Here the design system is the seven-colour
            bead vocabulary and the components are beads — so a description, a photo of a hand-drawn sketch, or a picture of an existing panel all
            become an editable grid.
          </p>
        </div>
      </header>

      <div className="iq-studio-tabs" role="tablist">
        {(
          [
            { id: 'text', label: 'From words', emoji: '✍️', hint: 'Describe the feeling or occasion.' },
            { id: 'image', label: 'From a sketch or photo', emoji: '📷', hint: 'Snap a drawing or an existing panel.' },
            { id: 'motif', label: 'Motif library', emoji: '🧩', hint: 'Named components of panel work.' },
            { id: 'theme', label: 'Culture theme', emoji: '🎨', hint: 'A palette derived from a culture profile.' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={mode === t.id}
            className={`iq-studio-tab ${mode === t.id ? 'active' : ''}`}
            onClick={() => setMode(t.id)}
            title={t.hint}
          >
            <span aria-hidden>{t.emoji}</span> {t.label}
          </button>
        ))}
      </div>

      <div className="iq-pattern-layout">
        <section className="iq-pattern-controls">
          {mode === 'text' && (
            <>
              <label className="iq-field">
                <span>Describe the panel</span>
                <textarea className="input" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label="Pattern description" />
              </label>
              <p className="iq-panel-hint">
                Colours are chosen from the documented vocabulary: white (purity), black (marriage, rebirth — also sorrow), red (passion — also
                anger), blue (faithfulness, a request), green (contentment, growth), yellow (wealth, fertility), pink (status, a promise).
              </p>
              <button type="button" className="btn btn-primary" onClick={regenerate}>
                ✍️ Generate from words
              </button>
              {reading.rationale.length > 0 && (
                <div className="iq-rationale">
                  <h3>Why these colours</h3>
                  <ul>
                    {reading.rationale.map((r, i) => (
                      <li key={i}>
                        <span className="iq-swatch" style={{ background: r.color.hex }} aria-hidden />
                        <strong>{r.color.name}</strong> ({r.color.zulu}) — chosen by “{r.word}”. {r.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {mode === 'image' && (
            <>
              <p className="iq-panel-hint">
                The image never leaves your device. It is sampled into the grid and snapped to the nearest of the seven bead colours in perceptual
                RGB space — the same trick Visily uses to turn a screenshot into editable components.
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onImage(f);
                }}
                aria-label="Upload a sketch or photo"
              />
              <div className="iq-wb-actions">
                <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()} disabled={detecting}>
                  {detecting ? 'Reading…' : '📷 Choose an image'}
                </button>
              </div>
              {imageNote && <p className="iq-mode-note">{imageNote}</p>}
              <canvas ref={canvasRef} className="iq-pattern-canvas" aria-label="Source image preview" />
            </>
          )}

          {mode === 'motif' && (
            <>
              <div className="iq-motif-grid">
                {MOTIFS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`iq-motif ${motif === m.id ? 'on' : ''}`}
                    onClick={() => setMotif(m.id)}
                    title={m.blurb}
                    aria-pressed={motif === m.id}
                  >
                    <span className="iq-motif-emoji" aria-hidden>
                      {m.emoji}
                    </span>
                    <strong>{m.name}</strong>
                    <span>{m.blurb}</span>
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-primary" onClick={regenerate}>
                🧩 Apply motif
              </button>
            </>
          )}

          {mode === 'theme' && (
            <>
              <label className="iq-field">
                <span>Culture</span>
                <select className="input" value={culture} onChange={(e) => setCulture(e.target.value)} aria-label="Culture">
                  {CULTURES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.selfName})
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="btn btn-primary" onClick={regenerate}>
                🎨 Generate theme
              </button>
              <ThemePanel culture={culture} />
            </>
          )}

          <div className="iq-pattern-size">
            <label className="iq-field">
              <span>Columns</span>
              <input type="range" min={6} max={24} value={cols} onChange={(e) => setCols(Number(e.target.value))} aria-label="Columns" />
              <span className="mono">{cols}</span>
            </label>
            <label className="iq-field">
              <span>Rows</span>
              <input type="range" min={4} max={20} value={rows} onChange={(e) => setRows(Number(e.target.value))} aria-label="Rows" />
              <span className="mono">{rows}</span>
            </label>
            <label className="iq-switch">
              <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} />
              <span>Mirror edits (panel work is worked symmetrically)</span>
            </label>
          </div>

          <div className="iq-brushes" role="group" aria-label="Bead colour">
            {BEAD_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`iq-brush ${brush === c.id ? 'on' : ''}`}
                style={{ background: c.hex }}
                title={`${c.name} (${c.zulu}) — ${c.positive}`}
                aria-label={`Paint with ${c.name}`}
                aria-pressed={brush === c.id}
                onClick={() => setBrush(c.id)}
              />
            ))}
            <button
              type="button"
              className={`iq-brush iq-brush-empty ${brush === EMPTY ? 'on' : ''}`}
              title="No bead (ground)"
              aria-label="Erase bead"
              aria-pressed={brush === EMPTY}
              onClick={() => setBrush(EMPTY)}
            >
              ∅
            </button>
          </div>
        </section>

        <section className="iq-pattern-canvas-panel">
          <div
            className="iq-beadgrid"
            style={{ gridTemplateColumns: `repeat(${spec.cols}, 1fr)` }}
            role="grid"
            aria-label={`Bead pattern, ${spec.cols} by ${spec.rows}`}
          >
            {spec.grid.map((v, i) => {
              const c = i % spec.cols;
              const r = Math.floor(i / spec.cols);
              return (
                <button
                  key={i}
                  type="button"
                  className="iq-bead"
                  style={{ background: v < 0 ? 'transparent' : colorById(v).hex }}
                  onClick={() => setCell(c, r)}
                  role="gridcell"
                  aria-label={`Row ${r + 1}, column ${c + 1}: ${v < 0 ? 'no bead' : colorById(v).name}`}
                />
              );
            })}
          </div>
          <div className="iq-pattern-actions">
            <button type="button" className="btn" onClick={() => void exportPng()}>
              🖼️ PNG
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                const blob = new Blob([patternToSvg(spec)], { type: 'image/svg+xml' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `digiheritage-beads-${motif}.svg`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
              }}
            >
              SVG
            </button>
            <button type="button" className="btn btn-ghost" onClick={copyText}>
              📋 Copy pattern
            </button>
            <button type="button" className="btn btn-ghost" onClick={importText}>
              📥 Paste pattern
            </button>
            <button type="button" className="btn btn-primary" onClick={saveToArchive}>
              💾 Save to archive
            </button>
          </div>
          {items.some((i) => i.tags?.includes('beadwork')) && (
            <p className="iq-mode-note">
              You have saved bead designs. Each one is indexed by Ingqondo, so “red diamond panel” now retrieves <em>your</em> work.
            </p>
          )}
        </section>

        <aside className="iq-pattern-reading">
          <h2>What this panel says</h2>
          <ul className="iq-reading">
            {reading.dominant.map((d) => (
              <li key={d.color.id}>
                <span className="iq-swatch" style={{ background: d.color.hex }} aria-hidden />
                <span className="iq-reading-body">
                  <strong>
                    {d.color.name} · {d.color.zulu}
                  </strong>{' '}
                  {d.pct}%
                  <span>{d.color.positive}</span>
                  {d.color.negative && <span className="iq-reading-negative">Also: {d.color.negative}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="iq-caveat">
            <strong>⚠️ Read this with care.</strong> {reading.caveat}
          </div>
          {detected.length > 0 && (
            <div className="iq-detected">
              <h3>Closest known motifs</h3>
              <ul>
                {detected.map((d) => (
                  <li key={d.motif}>
                    {MOTIFS.find((m) => m.id === d.motif)?.emoji} {MOTIFS.find((m) => m.id === d.motif)?.name} —{' '}
                    {Math.round(d.confidence * 100)}% match
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="iq-detected">
            <h3>Palette</h3>
            <div className="iq-brushes">
              {spec.palette.map((p) => (
                <span key={p} className="iq-brush" style={{ background: colorById(p).hex }} title={colorById(p).name} />
              ))}
            </div>
            <p className="iq-mode-note">
              Nearest bead to any colour is computed in weighted RGB, so a photograph of a faded panel still resolves to a real bead colour.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ThemePanel({ culture }: { culture: string }) {
  const theme = useMemo(() => themeForCulture(culture), [culture]);
  const c = CULTURES.find((x) => x.id === culture);
  return (
    <div className="iq-theme">
      <div className="iq-theme-gradient" style={{ background: theme.gradient }} aria-hidden />
      <h3>{theme.name}</h3>
      <p className="iq-panel-hint">{theme.rationale}</p>
      <div className="iq-brushes">
        {theme.palette.map((p) => (
          <span key={p} className="iq-brush" style={{ background: colorById(p).hex }} title={colorById(p).name} />
        ))}
      </div>
      {c && (
        <dl className="iq-inspect-facts">
          <dt>People</dt>
          <dd>{c.selfName || c.name}</dd>
          <dt>Regions</dt>
          <dd>{c.regions.join(', ')}</dd>
          <dt>Crafts</dt>
          <dd>{c.crafts}</dd>
          <dt>Profile colour</dt>
          <dd>
            <span className="iq-swatch" style={{ background: c.color }} aria-hidden /> {c.color} → nearest bead{' '}
            {colorById(nearestBead(c.color)).name}
          </dd>
        </dl>
      )}
      <button type="button" className="btn btn-ghost" onClick={() => go(`explore/${culture}`)}>
        Open culture profile ↗
      </button>
    </div>
  );
}
