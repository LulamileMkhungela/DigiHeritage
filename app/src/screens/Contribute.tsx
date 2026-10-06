import { useState } from 'react';
import { DECKS, DECK_BY_ID } from '../content/interview';
import { compressImage } from '../lib/image';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { Access, ArchiveItem, CategoryId, GameEra, ItemKind, LangCode } from '../types';
import { CATEGORIES, KIND_CATEGORY } from '../content/categories';
import { CULTURES } from '../content/cultures';
import { LANGUAGES } from '../content/languages';
import { PHRASE_BY_ID } from '../content/phrases';
import { KIND_INFO } from '../components/meta';
import { ACCESS_INFO } from '../lib/pack';
import { recordingSupported, useRecorder } from '../lib/audio';
import { formatDuration, uid } from '../lib/ids';
import { XP, bump } from '../lib/progress';
import CopilotPanel from '../components/ai/CopilotPanel';
import { tidy } from '../lib/ai';

const PROMPTS: Partial<Record<ItemKind, string[]>> = {
  'oral-history': [
    'Where and when were you born? What was the place like?',
    'What games did you play as a child?',
    'What did your grandparents teach you?',
    'How has life in this community changed?',
    'What do you want young people to remember?',
  ],
  recipe: ['Who taught you to cook this?', 'When is it cooked — everyday or special occasions?', 'What is the secret that recipes leave out?'],
  folklore: ['Who told you this story, and when?', 'Is there a song or a refrain that goes with it?', 'What lesson does it teach?'],
  song: ['When is this song sung?', 'What do the words mean?', 'Who leads and who responds?'],
  proverb: ['When would someone say this?', 'Is there a story behind it?'],
};

const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape', 'Outside South Africa'];

async function audioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => resolve(Number.isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => resolve(0);
    a.src = URL.createObjectURL(blob);
  });
}

interface Props {
  kind?: ItemKind;
  phraseId?: string;
  requestId?: string;
  personId?: string;
  interview?: boolean;
}

const REQUEST_KIND: Record<string, ItemKind> = { word: 'pronunciation', phrase: 'pronunciation', story: 'folklore', song: 'song' };

export default function Contribute({ kind: initialKind, phraseId, requestId, personId, interview: interviewInit }: Props) {
  const { profile, saveItem, award, toast, requests, roots, saveRoots } = useApp();
  const phrase = phraseId ? PHRASE_BY_ID[phraseId] : undefined;
  const request = requestId ? requests.find((r) => r.id === requestId) : undefined;
  const person = personId ? roots.find((p) => p.id === personId) : undefined;
  const [kind, setKind] = useState<ItemKind | undefined>(phrase ? 'pronunciation' : request ? REQUEST_KIND[request.kind] : initialKind ?? (person ? 'oral-history' : undefined));
  const [interview, setInterview] = useState(!!interviewInit);
  const [deckId, setDeckId] = useState(DECKS[0].id);
  const [qIdx, setQIdx] = useState(0);
  const [customQ, setCustomQ] = useState('');
  const [chapters, setChapters] = useState<{ t: number; label: string }[]>([]);
  const [image, setImage] = useState<{ blob: Blob; mime: string; url: string }>();
  const rec = useRecorder();
  const [uploaded, setUploaded] = useState<{ blob: Blob; mime: string; durationSec: number; url: string }>();

  const [title, setTitle] = useState(phrase ? `${phrase.text} — ${phrase.english}` : person ? `About ${person.name}` : '');
  const [lang, setLang] = useState<LangCode>(phrase?.lang ?? request?.lang ?? profile?.homeLang ?? 'zu');
  const [speaker, setSpeaker] = useState(phrase ? profile?.name ?? '' : '');
  const [region, setRegion] = useState('');
  const [description, setDescription] = useState('');
  const [transcript, setTranscript] = useState(phrase?.text ?? '');
  const [translation, setTranslation] = useState(phrase?.english ?? '');
  const [description0] = useState(request ? `Answer to community request: “${request.prompt}”` : '');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [tags, setTags] = useState('');
  const [access, setAccess] = useState<Access>(phrase ? 'public' : 'community');
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [category, setCategory] = useState<CategoryId>(kind ? KIND_CATEGORY[kind] : 'history');
  const [culture, setCulture] = useState<string>('');
  const [video, setVideo] = useState<{ blob: Blob; mime: string; durationSec: number; url: string }>();
  const [doc, setDoc] = useState<{ blob: Blob; mime: string; name: string }>();
  // Game-specific fields
  const [gamePlayers, setGamePlayers] = useState('2 players');
  const [gameEra, setGameEra] = useState<GameEra>('both');
  const [gameEquipment, setGameEquipment] = useState('');
  const [gameSteps, setGameSteps] = useState('');

  if (!profile) return null;

  if (!kind) {
    return (
      <div className="stack">
        <button className="btn ghost self-start" onClick={() => back('archive')}>‹ Back</button>
        <section className="card">
          <h1>What would you like to preserve?</h1>
          <div className="kind-grid">
            <button className="kind" onClick={() => { setKind('oral-history'); setInterview(true); }}>
              <span className="big-emoji">🎤</span>
              <b>Interview an elder</b>
              <span className="small muted">Guided question decks. Each question becomes a chapter listeners can jump to.</span>
            </button>
            {(Object.keys(KIND_INFO) as ItemKind[]).filter((k) => k !== 'pronunciation').map((k) => (
              <button key={k} className="kind" onClick={() => setKind(k)}>
                <span className="big-emoji">{KIND_INFO[k].emoji}</span>
                <b>{KIND_INFO[k].label}</b>
                <span className="small muted">{KIND_INFO[k].prompt}</span>
              </button>
            ))}
          </div>
          <p className="muted small">To record how a word is said, open the Phrasebook in Learn and tap 🎙️ next to a phrase.</p>
        </section>
      </div>
    );
  }

  const audio = rec.recording ?? uploaded;
  const needsAudio = kind === 'pronunciation';
  const isRecipe = kind === 'recipe';
  const isPicture = kind === 'picture';
  const deck = DECK_BY_ID[deckId];
  const questions = customQ.trim() ? [...deck.questions, customQ.trim()] : deck.questions;
  const canSave = title.trim() && consent && (!needsAudio || audio) && (!isPicture || image) && rec.state !== 'recording' && rec.state !== 'paused';

  const startRec = async () => {
    setChapters(interview ? [{ t: 0, label: questions[qIdx] }] : []);
    await rec.start();
  };

  const nextQuestion = () => {
    const n = Math.min(questions.length - 1, qIdx + 1);
    if (n === qIdx) return;
    setQIdx(n);
    if (rec.state === 'recording' || rec.state === 'paused') setChapters((c) => [...c, { t: Math.round(rec.elapsed * 10) / 10, label: questions[n] }]);
  };

  const onImage = async (f?: File) => {
    if (!f) return;
    try {
      const out = await compressImage(f);
      setImage({ blob: out.blob, mime: out.mime, url: URL.createObjectURL(out.blob) });
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not use that image.', '⚠️');
    }
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 40 * 1024 * 1024) return toast('That file is too large (max 40 MB).', '⚠️');
    const durationSec = await audioDuration(f);
    setUploaded({ blob: f, mime: f.type || 'audio/mpeg', durationSec, url: URL.createObjectURL(f) });
  };

  const onVideo = async (f?: File) => {
    if (!f) return;
    if (f.size > 25 * 1024 * 1024) return toast('Video too large (max 25 MB).', '⚠️');
    setVideo({ blob: f, mime: f.type || 'video/webm', durationSec: 0, url: URL.createObjectURL(f) });
    toast('Video attached', '📹');
  };

  const onDoc = async (f?: File) => {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) return toast('Document too large (max 10 MB).', '⚠️');
    setDoc({ blob: f, mime: f.type || 'application/pdf', name: f.name });
    toast(`Document attached: ${f.name}`, '📄');
  };

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    const now = new Date().toISOString();
    const item: ArchiveItem = {
      id: uid('item'),
      kind,
      title: title.trim(),
      lang,
      description: [description0, description.trim()].filter(Boolean).join('\n\n'),
      transcript: transcript.trim() || undefined,
      translation: translation.trim() || undefined,
      recipe: isRecipe
        ? { ingredients: ingredients.split('\n').map((s) => s.trim()).filter(Boolean), steps: steps.split('\n').map((s) => s.trim()).filter(Boolean) }
        : undefined,
      phraseId: phrase?.id,
      speaker: speaker.trim(),
      region,
      tags: tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      access,
      consent: { speakerConsented: consent, recordedBy: profile.name, date: now },
      verification: 'unverified',
      endorsements: 0,
      audio: audio ? { mime: audio.mime, durationSec: audio.durationSec, blob: audio.blob } : undefined,
      image: image ? { mime: image.mime, blob: image.blob } : undefined,
      video: video ? { mime: video.mime, durationSec: video.durationSec, blob: video.blob } : undefined,
      doc: doc ? { mime: doc.mime, name: doc.name, blob: doc.blob } : undefined,
      category,
      culture: culture || undefined,
      game: kind === 'game' ? {
        players: gamePlayers.trim() || '2 players',
        era: gameEra,
        equipment: gameEquipment.split('\n').map((s) => s.trim()).filter(Boolean),
        steps: gameSteps.split('\n').map((s) => s.trim()).filter(Boolean),
      } : undefined,
      chapters: rec.recording && chapters.length > 1 ? chapters : undefined,
      requestId: request?.id,
      personId: person?.id,
      createdAt: now,
      updatedAt: now,
      provenance: [{ at: now, event: 'created', by: profile.name, device: profile.deviceId }],
      origin: 'local',
    };
    await saveItem(item);
    if (person) await saveRoots(roots.map((p) => (p.id === person.id ? { ...p, itemIds: [...p.itemIds, item.id] } : p)));
    const bounty = request && request.device !== profile.deviceId ? request.bounty : 0;
    const xp = kind === 'pronunciation' ? XP.pronunciation : kind === 'recipe' ? XP.recipe : audio ? XP.recording : XP.recipe;
    award(xp, request ? 'Request answered' : 'Heritage preserved', (p) => {
      let next = bump(p, kind === 'pronunciation' && !request ? 'pron' : 'record');
      if (item.chapters) next = bump(next, 'interview', item.chapters.length);
      if (request) next = bump(next, 'ask');
      return {
        ...next,
        beads: next.beads + bounty,
        counters: {
          ...next.counters,
          recordings: next.counters.recordings + (audio && kind !== 'pronunciation' ? 1 : 0),
          recipes: next.counters.recipes + (isRecipe ? 1 : 0),
          answers: (next.counters.answers ?? 0) + (request ? 1 : 0),
        },
      };
    });
    if (bounty) toast(`+${bounty} beads bounty`, '📿');
    go(phrase ? `phrasebook/${phrase.lang}` : person ? `roots/${person.id}` : `item/${item.id}`);
  };

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('archive')}>‹ Back</button>
      <section className="card">
        <p className="eyebrow">New {KIND_INFO[kind].label.toLowerCase()}</p>
        <h1>{KIND_INFO[kind].emoji} {phrase ? `Say “${phrase.text}”` : KIND_INFO[kind].prompt}</h1>
        {phrase?.note && <p className="small note">{phrase.note}</p>}
        {request && <p className="note">📣 Answering: <b>{request.prompt}</b>{request.context ? ` — ${request.context}` : ''} <span className="muted small">(asked by {request.requestedBy})</span></p>}
        {person && <p className="note">🌳 This will be linked to <b>{person.name}</b> in your family tree.</p>}
        {kind === 'oral-history' && !interview && <button className="btn ghost self-start" onClick={() => setInterview(true)}>🎤 Use Interview Mode (guided questions + chapters)</button>}
      </section>

      {isPicture && (
        <section className="card">
          <h3>📷 Photo</h3>
          {image ? (
            <div className="stack-sm">
              <img src={image.url} alt="Your photo" className="photo-preview" />
              <span className="small muted">{(image.blob.size / 1024).toFixed(0)} KB after compression</span>
              <button className="btn ghost self-start" onClick={() => setImage(undefined)}>↺ Choose another photo</button>
            </div>
          ) : (
            <label className="btn primary big file-btn">
              📸 Take or choose a photo
              <input type="file" accept="image/*" capture="environment" onChange={(e) => onImage(e.target.files?.[0])} hidden />
            </label>
          )}
          <p className="small muted">Name what is in the photo in your language below, and record how it is said. Photos are compressed on your phone so they travel easily in packs.</p>
        </section>
      )}

      {interview && (
        <section className="card interview">
          <div className="row between">
            <h3>🎤 Interview Mode</h3>
            <button className="btn ghost small" onClick={() => setInterview(false)}>Turn off</button>
          </div>
          <div className="chip-row">
            {DECKS.map((d) => (
              <button key={d.id} className={`chip ${d.id === deckId ? 'on' : ''}`} onClick={() => { setDeckId(d.id); setQIdx(0); }} disabled={rec.state === 'recording' || rec.state === 'paused'}>
                {d.emoji} {d.title}
              </button>
            ))}
          </div>
          <p className="eyebrow">Question {qIdx + 1} of {questions.length}</p>
          <p className="interview-q">{questions[qIdx]}</p>
          <div className="row gap">
            <button className="btn" onClick={() => setQIdx(Math.max(0, qIdx - 1))} disabled={qIdx === 0 || rec.state === 'recording' || rec.state === 'paused'}>‹ Previous</button>
            <button className="btn primary" onClick={nextQuestion} disabled={qIdx >= questions.length - 1}>Next question ›</button>
          </div>
          <input className="input" value={customQ} onChange={(e) => setCustomQ(e.target.value)} placeholder="Add your own question (optional)" />
          <p className="small muted">Start recording below. Each time you tap “Next question” while recording, a chapter marker is saved — listeners can jump straight to each answer.</p>
          {chapters.length > 0 && (
            <ol className="small chapters-live">
              {chapters.map((c) => <li key={c.t}>{formatDuration(c.t)} — {c.label}</li>)}
            </ol>
          )}
        </section>
      )}

      {/* ---- Consent first: it is the foundation of ethical archiving */}
      <section className="card consent">
        <h3>🤝 Consent</h3>
        {isPicture ? (
          <p className="small">Only photograph objects, places, plants or animals — or people who agreed. Avoid sacred objects or ceremonies unless the knowledge holder approves.</p>
        ) : kind === 'pronunciation' ? (
          <p className="small">You are recording your own voice. It will help other learners hear the phrase spoken by a real person.</p>
        ) : (
          <>
            <p className="small">Before recording someone, explain in their language:</p>
            <ul className="small">
              <li>what you are recording and why,</li>
              <li>who will be able to hear it (see “Who can access this?” below),</li>
              <li>that they can say no, stop at any time, or ask you to delete it later.</li>
            </ul>
            <p className="small muted">Tip: start the recording with the speaker saying their name, the date, and that they agree to be recorded.</p>
          </>
        )}
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{isPicture ? 'I took this photo (or have permission) and anyone identifiable in it agreed.' : kind === 'pronunciation' ? 'I agree to share my voice recording.' : 'The speaker understands and has agreed to this recording and its access level.'}</span>
        </label>
      </section>

      {/* ---- Recorder */}
      <section className="card recorder">
        <h3>🎙️ Recording {needsAudio ? '' : <span className="muted small">(optional)</span>}</h3>
        {!recordingSupported() && <p className="small warn">This browser can’t record audio. You can attach a recording made with your phone’s voice recorder instead.</p>}
        {recordingSupported() && !audio && (
          <div className="rec-ui">
            <div className={`rec-dot ${rec.state === 'recording' ? 'live' : ''}`} style={{ ['--lvl' as string]: rec.level }} />
            <div className="rec-time">{formatDuration(rec.elapsed)}</div>
            <div className="row gap center">
              {(rec.state === 'idle' || rec.state === 'error') && <button className="btn primary big" onClick={startRec}>● Start recording</button>}
              {rec.state === 'recording' && (<><button className="btn" onClick={rec.pause}>❚❚ Pause</button><button className="btn danger" onClick={rec.stop}>■ Stop</button></>)}
              {rec.state === 'paused' && (<><button className="btn" onClick={rec.resume}>● Resume</button><button className="btn danger" onClick={rec.stop}>■ Stop</button></>)}
            </div>
            {rec.error && <p className="small warn">Microphone error: {rec.error}. Check permissions, or attach a file below.</p>}
          </div>
        )}
        {audio && (
          <div className="stack-sm">
            <audio controls src={audio.url} className="player" />
            <div className="row between">
              <span className="small muted">{formatDuration(audio.durationSec)} · {(audio.blob.size / 1024).toFixed(0)} KB</span>
              <button className="btn ghost" onClick={() => { rec.reset(); setUploaded(undefined); setChapters([]); setQIdx(0); }}>↺ Record again</button>
            </div>
          </div>
        )}
        {!audio && (
          <label className="file small">
            or attach an audio file <input type="file" accept="audio/*" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
        )}
        {PROMPTS[kind] && !interview && (
          <details className="prompts">
            <summary>Interview prompts</summary>
            <ul className="small">{PROMPTS[kind]!.map((p) => <li key={p}>{p}</li>)}</ul>
          </details>
        )}
      </section>

      {/* ---- Video or Document Demonstration (Optional) */}
      <section className="card">
        <h3>📹 Video or 📄 Document (optional)</h3>
        <p className="small muted">Attach a short video demo (e.g. cooking, traditional dancing, game steps) or a family document/recipe card (PDF).</p>
        <div className="row gap wrap">
          <label className="file small btn" style={{ cursor: 'pointer' }}>
            📹 {video ? 'Change video' : 'Attach video (max 25MB)'}
            <input type="file" accept="video/*" capture="environment" onChange={(e) => onVideo(e.target.files?.[0])} hidden />
          </label>
          <label className="file small btn" style={{ cursor: 'pointer' }}>
            📄 {doc ? doc.name : 'Attach document (PDF/Word)'}
            <input type="file" accept=".pdf,.doc,.docx,application/pdf" onChange={(e) => onDoc(e.target.files?.[0])} hidden />
          </label>
        </div>
        {video && (
          <div className="stack-sm" style={{ marginTop: 8 }}>
            <video controls src={video.url} style={{ maxHeight: 200, borderRadius: 8, background: '#000' }} />
            <button className="btn ghost small self-start" onClick={() => setVideo(undefined)}>✕ Remove video</button>
          </div>
        )}
        {doc && (
          <div className="row between center" style={{ marginTop: 8, padding: '8px 12px', background: '#f5f9fc', borderRadius: 8 }}>
            <span className="small">📄 <b>{doc.name}</b></span>
            <button className="btn ghost small" onClick={() => setDoc(undefined)}>✕ Remove</button>
          </div>
        )}
      </section>

      {/* ---- Details */}
      <section className="card form">
        <h3>📝 Details</h3>
        <label>{isPicture ? 'Word in your language' : 'Title'}<input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isPicture ? 'e.g. imbiza (clay pot)' : isRecipe ? 'e.g. Gogo’s umngqusho' : 'e.g. How my grandfather came to Soweto'} /></label>
        <div className="grid2">
          <label>Category
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
            </select>
          </label>
          <label>Culture / People (optional)
            <select className="input" value={culture} onChange={(e) => setCulture(e.target.value)}>
              <option value="">—</option>
              {CULTURES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
            </select>
          </label>
        </div>
        <div className="grid2">
          <label>Language
            <select className="input" value={lang} onChange={(e) => setLang(e.target.value as LangCode)} disabled={!!phrase || !!request}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </label>
          <label>Region
            <select className="input" value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="">—</option>
              {PROVINCES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
        </div>
        <label>Speaker / knowledge holder<input className="input" value={speaker} onChange={(e) => setSpeaker(e.target.value)} placeholder="Name (or “Anonymous”)" /></label>
        {!phrase && <label>Description<textarea className="input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Context: who, where, when, why it matters" /></label>}
        {isRecipe && (
          <>
            <label>Ingredients <span className="muted small">(one per line)</span><textarea className="input" rows={4} value={ingredients} onChange={(e) => setIngredients(e.target.value)} /></label>
            <label>Method <span className="muted small">(one step per line)</span><textarea className="input" rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} /></label>
          </>
        )}
        {kind === 'game' && (
          <>
            <div className="grid2">
              <label>Players<input className="input" value={gamePlayers} onChange={(e) => setGamePlayers(e.target.value)} placeholder="e.g. 2 players or Teams of 4" /></label>
              <label>Era
                <select className="input" value={gameEra} onChange={(e) => setGameEra(e.target.value as GameEra)}>
                  <option value="both">Both (olden days & today)</option>
                  <option value="olden">Olden days</option>
                  <option value="today">Today (street/kasi)</option>
                </select>
              </label>
            </div>
            <label>Equipment / What you need <span className="muted small">(one item per line)</span><textarea className="input" rows={3} value={gameEquipment} onChange={(e) => setGameEquipment(e.target.value)} placeholder="10 small stones&#10;1 ghoen throwing stone" /></label>
            <label>How to play <span className="muted small">(step by step, one per line)</span><textarea className="input" rows={5} value={gameSteps} onChange={(e) => setGameSteps(e.target.value)} placeholder="1. Dig a small hole&#10;2. Throw the ghoen..." /></label>
          </>
        )}
        {!isRecipe && (
          <>
            {!isPicture && <label>Transcript / words <span className="muted small">(in the original language)</span><textarea className="input" rows={3} value={transcript} onChange={(e) => setTranscript(e.target.value)} /></label>}
            <label>{isPicture ? 'Meaning in English' : 'Translation'} <span className="muted small">(optional)</span><textarea className="input" rows={2} value={translation} onChange={(e) => setTranslation(e.target.value)} /></label>
          </>
        )}
        <label>Tags <span className="muted small">(comma separated)</span><input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="wedding, harvest, initiation-free" /></label>
      </section>

      {/* ---- Copilot: grounded writing assistance and pre-publish review */}
      <CopilotPanel
        draft={{
          title,
          description,
          transcript,
          translation,
          speaker,
          tags,
          access,
          consent: { speakerConsented: consent, recordedBy: profile?.name ?? '', date: new Date().toISOString() },
          lang,
          region,
          kind,
          audioSeconds: audio?.durationSec,
        }}
        onApply={(patch) => {
          if (patch.transcript !== undefined) setTranscript(patch.transcript);
          if (patch.description !== undefined) setDescription(patch.description);
          if (patch.title !== undefined) setTitle(patch.title);
          if (patch.translation !== undefined) setTranslation(patch.translation);
          if (patch.speaker !== undefined) setSpeaker(patch.speaker);
          if (patch.tags !== undefined) setTags(patch.tags);
        }}
        onTidy={(field) => {
          if (field === 'transcript') setTranscript(tidy(transcript));
          else setDescription(tidy(description));
        }}
      />

      {/* ---- Access */}
      <section className="card">
        <h3>🔐 Who can access this?</h3>
        <div className="access-list">
          {(Object.keys(ACCESS_INFO) as Access[]).map((a) => (
            <label key={a} className={`access ${access === a ? 'on' : ''}`}>
              <input type="radio" name="access" checked={access === a} onChange={() => setAccess(a)} />
              <span className="grow">
                <b>{ACCESS_INFO[a].emoji} {ACCESS_INFO[a].label}</b>
                <span className="small muted block">{ACCESS_INFO[a].help}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="small muted">Some knowledge (e.g. initiation, sacred rituals, healing practices) is not for everyone. When in doubt, ask the knowledge holder and choose a more private level — you can open it up later.</p>
      </section>

      <button className="btn primary big" disabled={!canSave || saving} onClick={save}>
        {saving ? 'Saving…' : !consent ? 'Confirm consent to save' : needsAudio && !audio ? 'Record first' : isPicture && !image ? 'Add a photo first' : 'Save to archive'}
      </button>
    </div>
  );
}
