import { useState } from 'react';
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

  const finish = () =>
    saveProfile({
      deviceId: uid('dev'),
      name: name.trim() || 'Friend',
      homeLang,
      learningLang,
      dailyGoal: goal,
      custodian: false,
      createdAt: new Date().toISOString(),
    });

  return (
    <div className="onboarding">
      <div className="pattern-band" />
      {step === 0 && (
        <section className="card hero">
          <img src="/icon.svg" width={72} height={72} alt="" />
          <h1>Sawubona · Molo · Dumela · Hallo</h1>
          <p>
            DigiHeritage helps you <b>learn South Africa’s languages</b>, <b>record the stories, songs and recipes</b> of your elders,
            and <b>share them phone-to-phone</b> — even with no internet.
          </p>
          <ul className="ticks">
            <li>🎮 Short, game-like lessons and stories</li>
            <li>🎙️ Preserve oral histories with consent and care</li>
            <li>📴 Works offline · shares via Bluetooth / Quick Share</li>
          </ul>
          <button className="btn primary big" onClick={() => setStep(1)}>Get started</button>
        </section>
      )}
      {step === 1 && (
        <section className="card">
          <h2>What should we call you?</h2>
          <input className="input" autoFocus placeholder="Your name or nickname" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          <p className="muted small">Your name is stored only on this phone. It is shown as “recorded by” on items you choose to share.</p>
          <h3>Which language do you speak at home?</h3>
          <div className="chip-grid">
            {LANGUAGES.map((l) => (
              <button key={l.code} className={`chip ${homeLang === l.code ? 'on' : ''}`} onClick={() => setHome(l.code)}>
                {l.name}
              </button>
            ))}
          </div>
          <button className="btn primary big" onClick={() => setStep(2)}>Next</button>
        </section>
      )}
      {step === 2 && (
        <section className="card">
          <h2>Which language would you like to learn?</h2>
          <div className="lang-cards">
            {STARTER_LANGS.map((l) => (
              <button key={l.code} className={`lang-card ${learningLang === l.code ? 'on' : ''}`} style={{ ['--lc' as string]: l.color }} onClick={() => setLearning(l.code)}>
                <span className="lang-greet">{l.greeting}</span>
                <span className="lang-name">{l.name}</span>
                <span className="muted small">{l.homePct}% speak it at home</span>
              </button>
            ))}
          </div>
          <p className="muted small">More languages (Xitsonga, siSwati, Tshivenḓa, isiNdebele, SASL) are being built with community contributors — you can help!</p>
          <h3>Daily goal</h3>
          <div className="chip-grid">
            {[
              [30, 'Casual · 5 min'],
              [50, 'Regular · 10 min'],
              [100, 'Serious · 20 min'],
            ].map(([xp, label]) => (
              <button key={xp} className={`chip ${goal === xp ? 'on' : ''}`} onClick={() => setGoal(xp as number)}>
                {label}
              </button>
            ))}
          </div>
          <div className="row">
            <button className="btn ghost" onClick={() => setStep(1)}>Back</button>
            <button className="btn primary big grow" onClick={finish}>Start learning</button>
          </div>
        </section>
      )}
    </div>
  );
}
