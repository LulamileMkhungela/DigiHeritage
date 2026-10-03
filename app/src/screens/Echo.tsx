import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { ArchiveItem, Phrase } from '../types';
import { LANG_BY_CODE } from '../content/languages';
import { PHRASE_BY_ID, phrasesFor } from '../content/phrases';
import { findPronunciation, recordingSupported, useRecorder } from '../lib/audio';
import { CLICKS, CLICK_VARIANTS, compare, decodeToMono16k, type EchoResult } from '../lib/echo';
import { bump } from '../lib/progress';
import ProgressRing from '../components/ProgressRing';

function Overlay({ result }: { result: EchoResult }) {
  const W = 300;
  const H = 70;
  const path = (env: number[], invert = false) =>
    env.map((v, i) => `${i === 0 ? 'M' : 'L'}${((i / Math.max(1, env.length - 1)) * W).toFixed(1)},${(H / 2 + (invert ? 1 : -1) * v * (H / 2 - 2)).toFixed(1)}`).join(' ');
  const pitchPath = (p: number[]) => {
    const voiced = p.filter((x) => x > 0);
    if (voiced.length < 3) return '';
    const lo = Math.min(...voiced);
    const hi = Math.max(...voiced);
    const span = Math.max(20, hi - lo);
    let d = '';
    let pen = false;
    p.forEach((v, i) => {
      if (!v) {
        pen = false;
        return;
      }
      const x = (i / Math.max(1, p.length - 1)) * W;
      const y = H - 6 - ((v - lo) / span) * (H - 12);
      d += `${pen ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)} `;
      pen = true;
    });
    return d;
  };
  return (
    <div className="stack-sm">
      <p className="small muted">Loudness shape — <span className="key-ref">■ reference</span> (top) vs <span className="key-you">■ you</span> (bottom)</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="wave" role="img" aria-label="Waveform comparison">
        <line x1="0" x2={W} y1={H / 2} y2={H / 2} className="axis" />
        <path d={path(result.refEnvelope)} className="ref" />
        <path d={path(result.youEnvelope, true)} className="you" />
      </svg>
      <p className="small muted">Melody (pitch) — tone carries meaning in Nguni and Sotho-Tswana languages</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="wave" role="img" aria-label="Pitch comparison">
        <path d={pitchPath(result.refPitch)} className="ref" />
        <path d={pitchPath(result.youPitch)} className="you" />
      </svg>
    </div>
  );
}

export default function Echo({ itemId, phraseId }: { itemId?: string; phraseId?: string }) {
  const { profile, items, progress, award } = useApp();
  const rec = useRecorder(12);
  const lang = profile?.learningLang ?? 'zu';
  const phrases = phrasesFor(lang);
  const fixedItem = itemId ? items.find((i) => i.id === itemId) : undefined;
  const [selected, setSelected] = useState<string>(fixedItem?.phraseId ?? phraseId ?? phrases.find((p) => findPronunciation(items, p.id))?.id ?? phrases[0]?.id);
  const phrase: Phrase | undefined = fixedItem?.phraseId ? PHRASE_BY_ID[fixedItem.phraseId] : PHRASE_BY_ID[selected];
  const reference: ArchiveItem | undefined = fixedItem ?? (phrase ? findPronunciation(items, phrase.id) : undefined);
  const refUrl = useMemo(() => (reference?.audio?.blob ? URL.createObjectURL(reference.audio.blob) : undefined), [reference?.audio?.blob]);
  useEffect(() => () => { if (refUrl) URL.revokeObjectURL(refUrl); }, [refUrl]);
  const [result, setResult] = useState<EchoResult>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const key = reference?.id ?? '';
  const best = progress.bestEcho?.[key] ?? 0;

  useEffect(() => {
    setResult(undefined);
    setError(undefined);
    rec.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const analyse = async () => {
    if (!rec.recording) return;
    setBusy(true);
    setError(undefined);
    try {
      if (!reference?.audio?.blob) {
        award(5, 'Self-review practice', (p) => bump(p, 'echo'));
        return;
      }
      const [a, b] = await Promise.all([decodeToMono16k(reference.audio.blob), decodeToMono16k(rec.recording.blob)]);
      const r = compare(a, b);
      setResult(r);
      const improved = r.score > best;
      award(r.score >= 80 && best < 80 ? 20 : 5, r.score >= 80 ? 'Great pronunciation!' : 'Echo practice', (p) =>
        bump({ ...p, bestEcho: improved ? { ...p.bestEcho, [key]: r.score } : p.bestEcho }, 'echo'),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not analyse the recording.');
    } finally {
      setBusy(false);
    }
  };

  if (!profile) return null;

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('play')}>‹ Play</button>
      <section className="card">
        <h1>🎧 Echo pronunciation coach</h1>
        <p className="small muted">Listen to a community speaker, record yourself, and see how closely your rhythm, loudness and melody match. Runs entirely on your phone — nothing is uploaded.</p>
        {!fixedItem && (
          <label className="form">
            Phrase ({LANG_BY_CODE[lang].name})
            <select className="input" value={selected} onChange={(e) => setSelected(e.target.value)}>
              {phrases.map((p) => (
                <option key={p.id} value={p.id}>{findPronunciation(items, p.id) ? '🎙️ ' : ''}{p.text} — {p.english}</option>
              ))}
            </select>
          </label>
        )}
        {fixedItem && <p><b>{fixedItem.title}</b></p>}
      </section>

      <section className="card">
        <h3>1 · Listen</h3>
        {refUrl ? (
          <>
            <audio controls src={refUrl} className="player" />
            <p className="small muted">Reference: {reference?.speaker || 'community speaker'} · {reference?.verification === 'custodian-verified' ? '🟢 custodian verified' : reference?.verification === 'community-endorsed' ? '🟡 community endorsed' : '⚪ unverified'}</p>
          </>
        ) : (
          <div className="note">
            <p>No community recording of <b>{phrase?.text}</b> yet, so there is nothing to compare against. You can still record yourself and listen back (self-review), or <b>be the first to record a reference</b> if you speak it well.</p>
            {phrase && <button className="btn" onClick={() => go(`contribute?phrase=${encodeURIComponent(phrase.id)}`)}>🎙️ Record the reference</button>}
          </div>
        )}
      </section>

      <section className="card">
        <h3>2 · Your turn</h3>
        {!recordingSupported() && <p className="warn small">This browser can’t record audio.</p>}
        {recordingSupported() && (
          <div className="row gap wrap">
            {(rec.state === 'idle' || rec.state === 'error') && <button className="btn primary big" onClick={rec.start}>● Record</button>}
            {rec.state === 'recording' && <button className="btn danger big" onClick={rec.stop}>■ Stop</button>}
            {rec.state === 'done' && (
              <>
                <audio controls src={rec.recording?.url} className="player" />
                <button className="btn primary" onClick={analyse} disabled={busy}>{busy ? 'Analysing…' : reference ? 'Compare' : 'Done listening'}</button>
                <button className="btn ghost" onClick={() => { rec.reset(); setResult(undefined); }}>↺ Again</button>
              </>
            )}
          </div>
        )}
        {rec.state === 'recording' && <div className="bar"><span style={{ width: `${rec.level * 100}%` }} /></div>}
        {rec.error && <p className="warn small">Microphone: {rec.error}</p>}
        {error && <p className="warn small">{error}</p>}
      </section>

      {result && (
        <section className="card">
          <div className="row gap">
            <ProgressRing value={result.score / 100} label={`${result.score}`} sub="similarity" />
            <div className="grow">
              <h3>{result.score >= 80 ? 'Excellent!' : result.score >= 60 ? 'Good match' : result.score >= 40 ? 'Getting there' : 'Keep practising'}</h3>
              <p className="small muted">Personal best for this phrase: {Math.max(best, result.score)}</p>
            </div>
          </div>
          <ul className="small">{result.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          <Overlay result={result} />
          <p className="small muted">This compares you with one speaker using Dynamic Time Warping — it measures similarity, not “correctness”. Accents and regional variants are valid; try several reference speakers.</p>
        </section>
      )}

      <section className="card">
        <h3>👅 Click consonant guide</h3>
        <p className="small muted">isiZulu and isiXhosa (and siSwati, isiNdebele) use click consonants written c, q and x.</p>
        {CLICKS.map((c) => (
          <details key={c.letter} className="click-card">
            <summary><b className="click-letter">{c.letter}</b> {c.name}</summary>
            <p className="small">{c.how}</p>
            <ul className="small">
              {c.examples.map((e) => <li key={e.word}><b>{e.word}</b> ({LANG_BY_CODE[e.lang as 'zu'].name}) — {e.meaning}</li>)}
            </ul>
          </details>
        ))}
        <p className="small muted">{CLICK_VARIANTS} Example words are prototype content pending custodian review.</p>
      </section>
    </div>
  );
}
