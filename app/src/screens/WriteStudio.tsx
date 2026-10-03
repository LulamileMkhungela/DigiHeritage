import { useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { Access, ArchiveItem, LangCode } from '../types';
import { LANGUAGES } from '../content/languages';
import { useRecorder, recordingSupported } from '../lib/audio';
import { formatDuration, uid } from '../lib/ids';
import { bump } from '../lib/progress';

export default function WriteStudio() {
  const { profile, saveItem, award, toast } = useApp();
  const [kind, setKind] = useState<'poem' | 'writing'>('poem');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [lang, setLang] = useState<LangCode>(profile?.homeLang ?? 'zu');
  const [authorName, setAuthorName] = useState(profile?.name ?? '');
  const access: Access = 'public';
  const consent = true;
  const [saving, setSaving] = useState(false);

  // Audio recitation recorder
  const rec = useRecorder();

  if (!profile) return null;

  const lines = body.split('\n');
  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const lineCount = body.trim() ? lines.length : 0;

  const handleInsertTemplate = (type: 'izibongo' | 'intsomi' | 'haiku') => {
    if (type === 'izibongo') {
      setBody(
        `[Name of person, place, or ancestor],\n` +
        `The [metaphor of strength or nature],\n` +
        `Who [action of courage or endurance],\n` +
        `Child of [clan name and lineage],\n` +
        `Who never turned back when the wind was cold,\n` +
        `Remembered wherever the people gather.`
      );
    } else if (type === 'intsomi') {
      setBody(
        `Kwasukasukela... (Once upon a time...)\n\n` +
        `Long ago in the hills of [Place],\n` +
        `When animals could speak and the river sang,\n` +
        `There lived [Character],\n` +
        `Who taught the people that...`
      );
    }
  };

  const handleSave = async () => {
    const t = title.trim();
    const b = body.trim();
    if (!t) return toast('Please give your writing a title', '⚠️');
    if (!b) return toast('Please write some content', '⚠️');

    setSaving(true);
    const now = new Date().toISOString();
    const item: ArchiveItem = {
      id: uid('item'),
      kind,
      title: t,
      lang,
      description: `${kind === 'poem' ? 'Original poem' : 'Original writing'} by ${authorName || profile.name}.`,
      transcript: b,
      speaker: authorName || profile.name,
      region: 'South Africa',
      tags: [kind, 'literature', 'creative'],
      access,
      consent: { speakerConsented: consent, recordedBy: profile.name, date: now },
      verification: 'unverified',
      endorsements: 0,
      audio: rec.recording ? { mime: rec.recording.mime, durationSec: rec.recording.durationSec, blob: rec.recording.blob } : undefined,
      category: 'literature',
      createdAt: now,
      updatedAt: now,
      provenance: [{ at: now, event: 'created', by: profile.name, device: profile.deviceId, note: 'Written in Write Studio' }],
      origin: 'local',
    };

    await saveItem(item);
    award(40, kind === 'poem' ? 'Poem published' : 'Writing published', (p) => {
      const next = bump(p, 'record');
      return {
        ...next,
        counters: {
          ...next.counters,
          writings: (next.counters.writings ?? 0) + 1,
        },
      };
    });

    toast(kind === 'poem' ? 'Poem saved to Archive! +40 XP' : 'Writing saved! +40 XP', '📜');
    go(`item/${item.id}`);
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('library')}>‹ Back to Library</button>

      <section className="card">
        <div className="row between">
          <div>
            <h1>✍️ The Writers’ Studio</h1>
            <p className="small muted">Compose original poetry, praise poems (izibongo), memoirs or heritage stories.</p>
          </div>
          <div className="chip-row" style={{ margin: 0 }}>
            <button className={`chip small ${kind === 'poem' ? 'on' : ''}`} onClick={() => setKind('poem')}>📜 Poem</button>
            <button className={`chip small ${kind === 'writing' ? 'on' : ''}`} onClick={() => setKind('writing')}>✍️ Prose / Memoir</button>
          </div>
        </div>

        {/* Templates helper */}
        <div className="row gap center" style={{ marginTop: 12 }}>
          <span className="small muted">Need inspiration?</span>
          <button className="chip small" onClick={() => handleInsertTemplate('izibongo')}>Praise poem structure</button>
          <button className="chip small" onClick={() => handleInsertTemplate('intsomi')}>Folktale opener</button>
        </div>
      </section>

      {/* Editor Form */}
      <section className="card form">
        <label>
          Title
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={kind === 'poem' ? 'e.g. Dawn over the Maloti' : 'e.g. A morning at the Durban harbour'}
          />
        </label>

        <div className="grid2">
          <label>
            Language
            <select className="input" value={lang} onChange={(e) => setLang(e.target.value as LangCode)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
          </label>
          <label>
            Author / Pen name
            <input
              className="input"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your name"
            />
          </label>
        </div>

        <label>
          Your {kind === 'poem' ? 'poem' : 'writing'}
          <textarea
            className="input"
            rows={12}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={kind === 'poem' ? 'Write your verses here…' : 'Write your essay or story here…'}
            style={{ fontFamily: kind === 'poem' ? 'Georgia, serif' : 'inherit', fontSize: '1.05rem', lineHeight: 1.6 }}
          />
        </label>

        {/* Live Counters */}
        <div className="row between center" style={{ marginTop: -4, marginBottom: 12 }}>
          <span className="small muted mono">{wordCount} words · {lineCount} lines</span>
          <span className="small muted">Saved to your phone</span>
        </div>

        {/* Voice Recitation Recorder */}
        <div className="card recorder" style={{ background: '#fffdf9', marginTop: 8 }}>
          <div className="row between">
            <b>🎙️ Recite your work (optional)</b>
            {rec.recording && <span className="small muted">Recorded</span>}
          </div>
          <p className="small muted">Record your voice reciting the poem so listeners can hear the rhythm and feeling.</p>

          {!rec.recording && recordingSupported() && (
            <div className="row gap center" style={{ marginTop: 8 }}>
              {rec.state === 'idle' && (
                <button className="btn primary small" onClick={() => rec.start()}>● Start recitation</button>
              )}
              {rec.state === 'recording' && (
                <>
                  <span className="small mono">{formatDuration(rec.elapsed)}</span>
                  <button className="btn danger small" onClick={() => rec.stop()}>■ Stop</button>
                </>
              )}
            </div>
          )}

          {rec.recording && (
            <div className="stack-sm" style={{ marginTop: 8 }}>
              <audio controls src={rec.recording.url} className="player" />
              <button className="btn ghost small self-start" onClick={() => rec.reset()}>↺ Re-record</button>
            </div>
          )}
        </div>

        {/* Save button */}
        <button className="btn primary big" onClick={handleSave} disabled={saving || !title.trim() || !body.trim()}>
          {saving ? 'Publishing…' : `Publish ${kind === 'poem' ? 'poem' : 'writing'} to Archive (+40 XP)`}
        </button>
      </section>
    </div>
  );
}
