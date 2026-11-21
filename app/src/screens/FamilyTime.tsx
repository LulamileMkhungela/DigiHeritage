import { useEffect, useRef, useState } from 'react';
import { Button, ToggleButton, ToggleButtonGroup } from '@mui/material';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import MenuBookOutlined from '@mui/icons-material/MenuBookOutlined';
import { FAMILY_STORIES, type FamilyStory } from '../content/family';
import { go } from '../router';
import FamilyGames from '../components/FamilyGames';
import { readFamilyMarkers, writeFamilyMarkers } from '../lib/familyReading';

type Section = 'read' | 'play' | 'tips';
type SpeechState = 'idle' | 'playing' | 'paused' | 'error';

/** One honest, device-generated read-aloud. Cancel on navigation and unmount. */
function ReadAloud({ text }: { text: string }) {
  const [status, setStatus] = useState<SpeechState>('idle');
  const [error, setError] = useState('');
  const session = useRef(0);
  const supported = typeof window !== 'undefined' && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function';
  useEffect(() => () => { session.current++; window.speechSynthesis?.cancel(); }, [text]);
  const stop = () => { session.current++; window.speechSynthesis?.cancel(); setStatus('idle'); };
  const play = () => {
    if (!supported) return;
    const current = ++session.current;
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'en';
    utterance.onend = () => { if (session.current === current) setStatus('idle'); };
    utterance.onerror = () => { if (session.current === current) { setStatus('error'); setError('Could not play the story. Check your device audio and try again.'); } };
    setError(''); setStatus('playing');
    try { window.speechSynthesis.speak(utterance); } catch { setStatus('error'); setError('Could not start read-aloud on this device.'); }
  };
  return <div className="family-audio"><p>Listen with your device’s voice. It is not a recording.</p>
    {!supported && <p role="status">Read-aloud is not available on this device. You can still read the story below.</p>}
    {error && <p role="alert">{error}</p>}
    <div className="family-audio-actions">
      {status === 'playing' ? <Button variant="contained" disableElevation onClick={() => { window.speechSynthesis.pause(); setStatus('paused'); }}>Pause</Button> : status === 'paused' ? <Button variant="contained" disableElevation onClick={() => { window.speechSynthesis.resume(); setStatus('playing'); }}>Resume</Button> : <Button variant="contained" disableElevation disabled={!supported} onClick={play}>Listen</Button>}
      <Button variant="outlined" disabled={status !== 'playing' && status !== 'paused'} onClick={stop}>Stop</Button>
    </div>
  </div>;
}

const choices = {
  who: ['a child', 'a grandmother', 'a clever bird'],
  where: ['a garden', 'a kitchen', 'a river'],
  what: ['found a lost basket', 'heard a new song', 'helped a neighbour'],
};

export default function FamilyTime({ storyId }: { storyId?: string }) {
  const [section, setSection] = useState<Section>('read');
  const [who, setWho] = useState(choices.who[0]);
  const [where, setWhere] = useState(choices.where[0]);
  const [what, setWhat] = useState(choices.what[0]);
  const [showPrompt, setShowPrompt] = useState(false);
  const [feeling, setFeeling] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<string[]>(readFamilyMarkers);
  const [markerError, setMarkerError] = useState(false);
  const story: FamilyStory | undefined = FAMILY_STORIES.find(s => s.id === storyId);
  const toggleRead = (id: string) => {
    const next = readIds.includes(id) ? readIds.filter(value => value !== id) : [...readIds, id];
    if (writeFamilyMarkers(next)) { setReadIds(next); setMarkerError(false); }
    else setMarkerError(true);
  };

  if (story) return <div className="family-page family-story">
    <button className="family-back" onClick={() => go('family')}><ArrowBackRounded fontSize="small" /> All family stories</button>
    <p className="family-kicker">READ TOGETHER · {story.minutes} MIN · ENGLISH</p>
    <h1>{story.title}</h1><p className="family-intro">An original DigiHeritage story about {story.topic.toLowerCase()}. Caregivers should preview it; this starter story has not yet been reviewed by child-development specialists.</p>
    <ReadAloud text={[story.title, ...story.paragraphs].join(' ')} />
    <article className="family-story-text">{story.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}</article>
    <section className="family-panel" aria-labelledby="talk-title"><h2 id="talk-title">Talk about it</h2><p>There is more than one way to answer.</p><ol>{story.questions.map(q => <li key={q}>{q}</li>)}</ol></section>
    <section className="family-panel"><h2>Try it together</h2><p>{story.activity}</p></section>
    <section className="family-panel"><h2>Remember this story</h2><p>Optional: mark it as read on this browser. No name is needed.</p><Button variant="outlined" onClick={() => toggleRead(story.id)} aria-pressed={readIds.includes(story.id)}>{readIds.includes(story.id) ? 'Remove read mark' : 'Mark as read'}</Button>{readIds.includes(story.id) && <p role="status">Marked as read on this browser.</p>}{markerError && <p role="alert">Could not save on this browser. You can still read the story.</p>}</section>
  </div>;

  return <div className="family-page">
    <p className="family-kicker">FAMILY TIME</p><h1>Read, play and talk together</h1>
    <p className="family-intro">Simple stories and activities to enjoy with a child. Choose what feels right for your family.</p>
    <p className="family-safety">For parents and caregivers: preview each activity, stay with your child, including elsewhere in the app, and use your own judgement. This starter content has not yet been reviewed by child-development specialists.</p>
    <ToggleButtonGroup exclusive value={section} onChange={(_, value: Section | null) => { if (value) setSection(value); }} aria-label="Family activities" className="family-tabs" fullWidth>
      <ToggleButton value="read">Read</ToggleButton><ToggleButton value="play">Play</ToggleButton><ToggleButton value="tips">Tips</ToggleButton>
    </ToggleButtonGroup>
    {section === 'read' && <section aria-labelledby="family-read-title"><h2 id="family-read-title">Pick a story</h2><p className="family-subtitle">Short original stories in English. Read together or use your device’s voice.</p>
      <div className="family-list">{FAMILY_STORIES.map(s => <button key={s.id} className="family-list-item" onClick={() => go(`family/${s.id}`)}><span className="family-list-icon" aria-hidden="true"><MenuBookOutlined /></span><span><strong>{s.title}</strong><small>{s.topic} · {s.minutes} min · English{readIds.includes(s.id) ? ' · Read' : ''}</small></span><span aria-hidden="true">›</span></button>)}</div>
      <p className="family-footnote">These starter stories are original fiction, not traditional tales. More languages and independent review are still needed.</p>
    </section>}
    {section === 'play' && <div className="family-play">
      <FamilyGames />
      <section className="family-panel"><h2>Make up a story</h2><p>Pick three ideas, then make up what happens next.</p>
        <div className="family-selects"><label>Who?<select value={who} onChange={e => { setWho(e.target.value); setShowPrompt(false); }}>{choices.who.map(v => <option key={v}>{v}</option>)}</select></label><label>Where?<select value={where} onChange={e => { setWhere(e.target.value); setShowPrompt(false); }}>{choices.where.map(v => <option key={v}>{v}</option>)}</select></label><label>What happened?<select value={what} onChange={e => { setWhat(e.target.value); setShowPrompt(false); }}>{choices.what.map(v => <option key={v}>{v}</option>)}</select></label></div>
        <Button variant="contained" disableElevation onClick={() => setShowPrompt(true)}>Start our story</Button>
        {showPrompt && <div className="family-result" role="status"><strong>Once upon a time, {who} was in {where} and {what}.</strong><p>What happened next? Take turns adding a sentence.</p></div>}
      </section>
      <section className="family-panel"><h2>Talk about feelings</h2><p>Choose a feeling. Talk about a time you felt that way. You can also choose not to share.</p>
        <div className="family-feelings">{['Happy', 'Worried', 'Excited', 'Sad'].map(f => <Button key={f} variant={feeling === f ? 'contained' : 'outlined'} onClick={() => setFeeling(f)} aria-pressed={feeling === f}>{f}</Button>)}</div>
        {feeling && <p className="family-result" role="status">What helps when you feel {feeling.toLowerCase()}? Who could you talk to?</p>}
      </section>
    </div>}
    {section === 'tips' && <section aria-labelledby="family-tips-title"><h2 id="family-tips-title">Tips for reading together</h2><div className="family-panel"><ol><li>Let your child help choose a story.</li><li>Read slowly. Pause to talk about what is happening.</li><li>Use a language you both enjoy. You can tell the story in your own words.</li><li>Ask open questions and listen. It is fine to stop and try again later.</li><li>Invite your child to draw, act or make up a different ending.</li></ol></div><p className="family-footnote">There is no score or reward here. Enjoy the time together.</p></section>}
  </div>;
}
