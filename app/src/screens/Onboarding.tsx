import { useState } from 'react';
import { Button, TextField } from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import { useApp } from '../state/store';
import { LANGUAGES, STARTER_LANGS } from '../content/languages';
import type { LangCode } from '../types';
import { uid } from '../lib/ids';

export default function Onboarding() {
  const { saveProfile } = useApp();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [homeLang, setHome] = useState<LangCode>('zu');
  const [learningLang, setLearning] = useState<LangCode>('xh');
  const [goal, setGoal] = useState(50);
  const finish = (preview = false) => saveProfile({ deviceId: uid('dev'), name: preview ? 'Friend' : name.trim() || 'Friend', homeLang, learningLang, dailyGoal: goal, custodian: false, createdAt: new Date().toISOString() });
  return <div className="onboarding-page"><div className="onboarding-inner">
    <div className="onboard-brand"><span className="brand-mark">d<span>.</span></span><span>Digi<span>Heritage</span></span></div>
    {step === 0 ? <div className="onboard-layout"><div className="onboard-photo"><div className="photo-caption">A PLACE FOR OUR STORIES <span>01 / 03</span></div></div><div className="onboard-copy"><span className="overline">WELCOME TO DIGIHERITAGE</span><h1>Culture is a story we share.</h1><p>Learn a language, discover traditions and keep the stories that matter close.</p><div className="onboard-actions"><Button variant="contained" disableElevation endIcon={<ArrowForwardRounded />} onClick={() => setStep(1)}>Get started</Button><Button variant="text" onClick={() => finish(true)}>Explore the app</Button></div><div className="onboard-footnote"><span>✳</span><p>Made for connection.<br />Designed to work offline.</p></div></div></div> : <div className="onboard-form">
      <button className="back-link" onClick={() => setStep(step - 1)}><ArrowBackRounded fontSize="small" /> Back</button><div className="step-indicator">GETTING STARTED <span>0{step} / 02</span></div><div className="step-bars"><span className="active" /><span className={step === 2 ? 'active' : ''} /></div>
      {step === 1 ? <><h1>Let’s get to know you.</h1><p>Make this space your own. You can change your choices later.</p><label className="field-label" htmlFor="profile-name">What should we call you?</label><TextField id="profile-name" fullWidth placeholder="Your name or nickname" value={name} onChange={e => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 40 } }} /><p className="field-hint">Your name is stored on this device and shown on items you choose to share.</p><h2>Which language do you speak at home?</h2><div className="choice-grid">{LANGUAGES.map(l => <button key={l.code} className={homeLang === l.code ? 'chosen' : ''} onClick={() => setHome(l.code)} aria-pressed={homeLang === l.code}>{l.name}</button>)}</div><Button variant="contained" disableElevation fullWidth endIcon={<ArrowForwardRounded />} onClick={() => setStep(2)}>Next</Button></> : <><h1>What would you like to learn?</h1><p>Choose a language to start with. You can switch at any time.</p><div className="language-choices">{STARTER_LANGS.map(l => <button key={l.code} className={learningLang === l.code ? 'chosen' : ''} onClick={() => setLearning(l.code)} aria-pressed={learningLang === l.code}><span><strong>{l.name}</strong><small>{l.greeting}</small></span><span className="choice-radio" /></button>)}</div><h2>Set a daily goal</h2><div className="choice-grid">{[[30, 'Casual · 5 min'], [50, 'Regular · 10 min'], [100, 'Focused · 20 min']].map(([xp, label]) => <button key={xp} className={goal === xp ? 'chosen' : ''} onClick={() => setGoal(xp as number)} aria-pressed={goal === xp}>{label}</button>)}</div><Button variant="contained" disableElevation fullWidth endIcon={<ArrowForwardRounded />} onClick={() => finish()}>Start learning</Button></>}
    </div>}
  </div></div>;
}
