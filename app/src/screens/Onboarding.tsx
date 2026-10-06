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
    <div className="onboarding fb-onboarding-wrap" style={{ maxWidth: 580, margin: '30px auto', padding: '0 16px' }}>
      {step === 0 && (
        <section className="fb-card hero fb-onboarding-card" style={{ textAlign: 'center', padding: '36px 28px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 68, height: 68, borderRadius: '50%', background: 'var(--fb-primary)', color: '#fff', fontSize: '2.5rem', fontWeight: 900, margin: '0 auto 16px', boxShadow: '0 4px 12px rgba(158, 61, 27, 0.3)' }}>
            d
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--fb-text)', marginBottom: 8 }}>
            DigiHeritage
          </h1>
          <p className="eyebrow" style={{ color: 'var(--fb-primary)', marginBottom: 12 }}>
            The South African Cultural Social Network
          </p>
          <p style={{ fontSize: '1rem', color: 'var(--fb-muted)', lineHeight: 1.5, marginBottom: 24, maxWidth: 460, margin: '0 auto 24px' }}>
            Connect with elders, celebrate customary <b>Lobola & wedding ceremonies</b>, read indigenous <b>books & poetry</b>, cook authentic <b>traditional recipes</b>, and play <b>indigenous games</b>.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 360, margin: '0 auto' }}>
            <button
              className="btn primary big"
              onClick={() => {
                saveProfile({
                  deviceId: uid('dev'),
                  name: 'Sipho Zulu',
                  handle: '@sipho_zulu',
                  clan: 'Mntungwa, Mbulazi kaMabhedla',
                  homeLang: 'zu',
                  learningLang: 'xh',
                  dailyGoal: 50,
                  custodian: true,
                  createdAt: new Date().toISOString(),
                });
              }}
              style={{ background: 'var(--fb-primary)', color: '#fff', height: 46, borderRadius: 8, fontSize: '1rem', fontWeight: 700 }}
            >
              🚀 Explore The Kraal (Instant Preview)
            </button>
            <button
              className="btn big"
              onClick={() => setStep(1)}
              style={{ background: '#e4e6eb', color: '#050505', height: 42, borderRadius: 8, fontSize: '0.95rem', fontWeight: 600, border: 'none' }}
            >
              Get started
            </button>
          </div>
        </section>
      )}
      {step === 1 && (
        <section className="fb-card fb-onboarding-card" style={{ padding: '28px 24px' }}>
          <h2 style={{ fontSize: '1.4rem', margin: '0 0 12px' }}>What should we call you?</h2>
          <input className="input" autoFocus placeholder="Your name or nickname" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} style={{ width: '100%', marginBottom: 8 }} />
          <p className="muted small" style={{ marginBottom: 20 }}>Your name is stored only on this phone. It is shown as “recorded by” on items you choose to share.</p>
          <h3 style={{ fontSize: '1.1rem', margin: '0 0 10px' }}>Which language do you speak at home?</h3>
          <div className="chip-grid" style={{ marginBottom: 24 }}>
            {LANGUAGES.map((l) => (
              <button key={l.code} className={`chip ${homeLang === l.code ? 'on' : ''}`} onClick={() => setHome(l.code)}>
                {l.name}
              </button>
            ))}
          </div>
          <button className="btn primary big" onClick={() => setStep(2)} style={{ width: '100%', background: 'var(--fb-primary)', color: '#fff', borderRadius: 8 }}>Next</button>
        </section>
      )}
      {step === 2 && (
        <section className="fb-card fb-onboarding-card" style={{ padding: '28px 24px' }}>
          <h2 style={{ fontSize: '1.4rem', margin: '0 0 12px' }}>Which language would you like to explore?</h2>
          <div className="lang-cards" style={{ marginBottom: 16 }}>
            {STARTER_LANGS.map((l) => (
              <button key={l.code} className={`lang-card ${learningLang === l.code ? 'on' : ''}`} style={{ ['--lc' as string]: l.color }} onClick={() => setLearning(l.code)}>
                <span className="lang-greet">{l.greeting}</span>
                <span className="lang-name">{l.name}</span>
                <span className="muted small">{l.homePct}% speak it at home</span>
              </button>
            ))}
          </div>
          <p className="muted small" style={{ marginBottom: 16 }}>More languages (Xitsonga, siSwati, Tshivenḓa, isiNdebele, SASL) are being built with community contributors.</p>
          <h3 style={{ fontSize: '1.1rem', margin: '0 0 10px' }}>Daily cultural goal</h3>
          <div className="chip-grid" style={{ marginBottom: 24 }}>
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
          <div className="row" style={{ gap: 12 }}>
            <button className="btn ghost" onClick={() => setStep(1)} style={{ borderRadius: 8 }}>Back</button>
            <button className="btn primary big grow" onClick={finish} style={{ background: 'var(--fb-primary)', color: '#fff', borderRadius: 8 }}>Start learning</button>
          </div>
        </section>
      )}
    </div>
  );
}
