import React, { useState } from 'react';
import { Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { t } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { MayaEmblem } from '../components/MayaEmblem';

const HAIR_OPTIONS = [
  { id: 'shoulder', label: 'Omuz hizası' },
  { id: 'bob', label: 'Küt kesim' },
  { id: 'pigtails', label: 'İki örgü' },
  { id: 'bun', label: 'Topuz' },
];

const HAIR_COLORS = [
  { id: 'chestnut', label: 'Kestane', hex: '#7A4B3A' },
  { id: 'plum_purple', label: 'Erik Moru', hex: '#5E2F63' },
  { id: 'midnight', label: 'Gece siyahı', hex: '#342B3D' },
  { id: 'honey', label: 'Bal sarısı', hex: '#E3B469' },
  { id: 'berry', label: 'Böğürtlen', hex: '#B46089' },
  { id: 'lavender', label: 'Lavanta', hex: '#A78ED6' },
];

const OUTFIT_OPTIONS = [
  { id: 'lilac_cozy_cardigan', label: 'Lila Cepli Hırka' },
  { id: 'detective_cape', label: 'Lila Dedektif Pelerini' },
  { id: 'knit_sweater_pink', label: 'Pembe Örgü Kazak' },
  { id: 'sky_hoodie', label: 'Mavi Kapüşonlu' },
];

export const OnboardingScreen: React.FC = () => {
  const settings = useAppStore((s) => s.settings);
  const outfit = useAppStore((s) => s.outfit);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const updateOutfit = useAppStore((s) => s.updateOutfit);

  const [step, setStep] = useState(1);
  const [name, setName] = useState(settings.userName || '');
  const [hairId, setHairId] = useState(outfit.hairId);
  const [hairColorId, setHairColorId] = useState(outfit.hairColorId);
  const [topId, setTopId] = useState(outfit.topId);
  const [wakeTime, setWakeTime] = useState(settings.wakeTime);
  const [sleepTime, setSleepTime] = useState(settings.sleepTime);

  const finishOnboarding = async () => {
    await updateOutfit({ hairId, hairColorId, topId });
    await updateSettings({
      userName: name.trim() || 'Ajan',
      wakeTime,
      sleepTime,
      onboardingCompleted: true,
    });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        backgroundColor: 'var(--bg)',
        backgroundImage: 'radial-gradient(var(--bg-dots) 1.5px, transparent 1.5px)',
        backgroundSize: '20px 20px',
      }}
    >
      <div className="pixel-card" style={{ width: '100%', maxWidth: 540, padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                style={{
                  width: 28,
                  height: 8,
                  border: '2px solid var(--ink)',
                  borderRadius: 2,
                  background: n <= step ? 'var(--pink)' : 'var(--bg)',
                }}
              />
            ))}
          </div>
          <button type="button" className="pixel-btn pixel-btn--ghost" onClick={finishOnboarding}>
            {t('common.skip')}
          </button>
        </div>

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <MayaEmblem size={52} title="Ajan Mim" />
              <h1 style={{ fontSize: 24 }}>{t('onboarding.step1Title')}</h1>
            </div>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{t('onboarding.step1Subtitle')}</p>
            <input
              type="text"
              className="pixel-input"
              placeholder={t('onboarding.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setStep(2);
              }}
              autoFocus
            />
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h1 style={{ fontSize: 22 }}>{t('onboarding.step2Title')}</h1>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{t('onboarding.step2Subtitle')}</p>

            <div>
              <div className="font-pixel" style={{ fontSize: 13, marginBottom: 8 }}>
                {t('onboarding.hairLabel')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {HAIR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pixel-btn ${hairId === opt.id ? 'pixel-btn--lilac' : ''}`}
                    onClick={() => setHairId(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-pixel" style={{ fontSize: 13, marginBottom: 8 }}>
                {t('onboarding.hairColorLabel')}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {HAIR_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`pixel-btn ${hairColorId === c.id ? 'pixel-btn--pink' : ''}`}
                    style={{ padding: '6px 10px' }}
                    onClick={() => setHairColorId(c.id)}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 2,
                        border: '2px solid var(--ink)',
                        background: c.hex,
                        display: 'inline-block',
                      }}
                    />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-pixel" style={{ fontSize: 13, marginBottom: 8 }}>
                {t('onboarding.outfitLabel')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {OUTFIT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pixel-btn ${topId === opt.id ? 'pixel-btn--mint' : ''}`}
                    onClick={() => setTopId(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h1 style={{ fontSize: 22 }}>{t('onboarding.step3Title')}</h1>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{t('onboarding.step3Subtitle')}</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="font-pixel" style={{ fontSize: 14 }}>{t('onboarding.wakeLabel')}</span>
                <input
                  type="time"
                  className="pixel-input"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="font-pixel" style={{ fontSize: 14 }}>{t('onboarding.sleepLabel')}</span>
                <input
                  type="time"
                  className="pixel-input"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                />
              </label>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h1 style={{ fontSize: 22 }}>{t('onboarding.step4Title')}</h1>
            <div className="pixel-card" style={{ padding: 12, background: 'var(--lilac-light)' }}>
              <div className="font-pixel" style={{ fontSize: 14 }}>{t('onboarding.tour1Title')}</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>{t('onboarding.tour1Desc')}</div>
            </div>
            <div className="pixel-card" style={{ padding: 12, background: 'var(--blue-light)' }}>
              <div className="font-pixel" style={{ fontSize: 14 }}>{t('onboarding.tour2Title')}</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>{t('onboarding.tour2Desc')}</div>
            </div>
            <div className="pixel-card" style={{ padding: 12, background: 'var(--mint-light)' }}>
              <div className="font-pixel" style={{ fontSize: 14 }}>{t('onboarding.tour3Title')}</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>{t('onboarding.tour3Desc')}</div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
          {step > 1 ? (
            <button type="button" className="pixel-btn" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft size={16} />
              {t('common.back')}
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button type="button" className="pixel-btn pixel-btn--pink" onClick={() => setStep((s) => s + 1)}>
              {t('common.next')}
              <ArrowRight size={16} />
            </button>
          ) : (
            <button type="button" className="pixel-btn pixel-btn--mint" onClick={finishOnboarding}>
              <Check size={16} />
              {t('onboarding.finishBtn')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
