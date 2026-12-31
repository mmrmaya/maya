import React, { useEffect, useState } from 'react';
import { Download, Heart, Lock, Mail, Plus, Trash2, Unlock, Wind, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import { addDaysIso, formatDateTR, todayIso } from '../utils/date';
import { downloadAgentReceiptPng } from '../utils/receiptPng';

const MOODS_MAP: Record<number, string> = {
  1: '🌧️ Yorgun',
  2: '☁️ Sakin',
  3: '🌤️ İyi',
  4: '🌷 Neşeli · Gururlu',
  5: '✨ Harika',
};

interface ExtraModalsProps {
  breathingOpen: boolean;
  onCloseBreathing: () => void;
  capsulesOpen: boolean;
  onCloseCapsules: () => void;
  archiveOpen: boolean;
  onCloseArchive: () => void;
}

export const ExtraFeaturesModals: React.FC<ExtraModalsProps> = ({
  breathingOpen,
  onCloseBreathing,
  capsulesOpen,
  onCloseCapsules,
  archiveOpen,
  onCloseArchive,
}) => {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const timeCapsules = usePlannerStore((s) => s.timeCapsules);
  const addTimeCapsule = usePlannerStore((s) => s.addTimeCapsule);
  const openTimeCapsule = usePlannerStore((s) => s.openTimeCapsule);
  const deleteTimeCapsule = usePlannerStore((s) => s.deleteTimeCapsule);
  const dayJournals = usePlannerStore((s) => s.dayJournals);
  const tasks = usePlannerStore((s) => s.tasks);
  const habits = usePlannerStore((s) => s.habits);
  const habitLogs = usePlannerStore((s) => s.habitLogs);
  const timeBlocks = usePlannerStore((s) => s.timeBlocks);

  // 1. Nefes & Mola Rehberi (4-4-4)
  const [breathSec, setBreathSec] = useState(60);
  const [breathRunning, setBreathRunning] = useState(false);

  useEffect(() => {
    if (!breathingOpen || !breathRunning) return;
    if (breathSec <= 0) {
      setBreathRunning(false);
      return;
    }
    const id = window.setInterval(() => setBreathSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [breathingOpen, breathRunning, breathSec]);

  const elapsed = 60 - breathSec;
  const phaseIdx = Math.floor((elapsed % 12) / 4); // 0: Al, 1: Tut, 2: Ver
  const phaseLabel = phaseIdx === 0 ? 'Derin Nefes Al...' : phaseIdx === 1 ? 'Yavaşça Tut...' : 'Sakince Ver...';
  const phaseScale = phaseIdx === 0 ? 1.25 : phaseIdx === 1 ? 1.25 : 0.92;

  // 2. Zaman Kapsülü
  const today = todayIso();
  const [capTitle, setCapTitle] = useState('');
  const [capContent, setCapContent] = useState('');
  const [capDate, setCapDate] = useState(addDaysIso(today, 7));

  // 3. Kilitli Ajan Raporu Arşivi (İsteğe bağlı 4 haneli PIN)
  const savedPin = settings.monthlyIntentions.__archivePin || '';
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(!savedPin);
  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);

  useEffect(() => {
    if (archiveOpen) {
      setUnlocked(!savedPin);
      setPinInput('');
      setPinMsg(null);
    }
  }, [archiveOpen, savedPin]);

  return (
    <>
      {/* 1. NEFES & MOLA REHBERİ */}
      {breathingOpen && (
        <div className="cozy-overlay-backdrop" onClick={onCloseBreathing}>
          <div
            className="pixel-card"
            style={{ width: 410, maxWidth: '100%', padding: 24, background: 'var(--mint-light)', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Wind size={18} /> 1 Dakikalık Nefes Molası
              </h3>
              <button type="button" className="pixel-btn pixel-btn--ghost" onClick={onCloseBreathing}>
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'var(--pink-light)',
                border: '3px solid var(--ink)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${breathRunning ? phaseScale : 1})`,
                transition: 'transform 3.5s ease-in-out',
                margin: '10px 0',
              }}
            >
              <Heart size={44} fill="#F5A9C4" color="#4B3A55" />
            </div>

            <div className="font-pixel" style={{ fontSize: 18 }}>
              {breathSec === 0 ? 'Harika! Zihnin tazelendi ✨' : breathRunning ? phaseLabel : '4-4-4 Nefes Egzersizi'}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              00:{String(breathSec).padStart(2, '0')}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
              İpucu: Gözlerini ekrandan 6 metre uzağa odaklayıp omuzlarını gevşet.
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="pixel-btn pixel-btn--pink"
                onClick={() => {
                  if (breathSec === 0) setBreathSec(60);
                  setBreathRunning((v) => !v);
                }}
              >
                {breathRunning ? 'Duraklat' : 'Başlat'}
              </button>
              <button
                type="button"
                className="pixel-btn"
                onClick={() => {
                  setBreathRunning(false);
                  setBreathSec(60);
                }}
              >
                Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. ZAMAN KAPSÜLÜ (GELECEĞE MEKTUP) */}
      {capsulesOpen && (
        <div className="cozy-overlay-backdrop" onClick={onCloseCapsules}>
          <div
            className="pixel-card"
            style={{ width: 520, maxWidth: '100%', maxHeight: '86vh', overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Mail size={18} /> Zaman Kapsülü (Geleceğe Mektup)
              </h3>
              <button type="button" className="pixel-btn pixel-btn--ghost" onClick={onCloseCapsules}>
                <X size={16} />
              </button>
            </div>

            <form
              className="pixel-card"
              style={{ padding: 12, background: 'var(--butter-light)', display: 'flex', flexDirection: 'column', gap: 8 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!capContent.trim()) return;
                await addTimeCapsule(capTitle, capContent, capDate);
                setCapTitle('');
                setCapContent('');
              }}
            >
              <input
                type="text"
                className="pixel-input"
                placeholder="Mektup başlığı (örn: Gelecekteki Bana)..."
                value={capTitle}
                onChange={(e) => setCapTitle(e.target.value)}
              />
              <textarea
                className="pixel-input"
                rows={3}
                placeholder="Gelecekteki kendine ne söylemek istersin?"
                value={capContent}
                onChange={(e) => setCapContent(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <button type="button" className="pixel-btn" style={{ padding: '4px 8px', fontSize: 11.5 }} onClick={() => setCapDate(addDaysIso(today, 7))}>
                    +1 Hafta
                  </button>
                  <button type="button" className="pixel-btn" style={{ padding: '4px 8px', fontSize: 11.5 }} onClick={() => setCapDate(addDaysIso(today, 30))}>
                    +1 Ay
                  </button>
                  <input
                    type="date"
                    className="pixel-input"
                    style={{ width: 140, padding: '4px 6px', fontSize: 12 }}
                    value={capDate}
                    onChange={(e) => setCapDate(e.target.value)}
                  />
                </div>
                <button type="submit" className="pixel-btn pixel-btn--pink">
                  <Plus size={14} /> Mühürle
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {timeCapsules.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--ink-soft)', textAlign: 'center', padding: 12 }}>
                  Henüz mühürlenmiş mektup yok. Günü geldiğinde odada parlayan zarf belirecek! 💌
                </div>
              ) : (
                timeCapsules.map((c) => {
                  const isReady = c.openDate <= today;
                  return (
                    <div
                      key={c.id}
                      className="pixel-card"
                      style={{
                        padding: 12,
                        background: c.isOpened ? '#FFFFFF' : isReady ? 'var(--pink-light)' : 'var(--lilac-light)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: 14 }}>
                          {c.isOpened ? '📖' : isReady ? '💌' : '🔒'} {c.title}
                        </strong>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 11.5, color: 'var(--ink-soft)', fontWeight: 700 }}>
                            Açılış: {formatDateTR(c.openDate)}
                          </span>
                          <button type="button" className="pixel-btn pixel-btn--ghost" style={{ padding: 3 }} onClick={() => void deleteTimeCapsule(c.id)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {c.isOpened ? (
                        <div style={{ fontSize: 13.5, whiteSpace: 'pre-wrap' }}>{c.content}</div>
                      ) : isReady ? (
                        <button type="button" className="pixel-btn pixel-btn--mint" style={{ alignSelf: 'flex-start' }} onClick={() => void openTimeCapsule(c.id)}>
                          Zarfı Aç 💌
                        </button>
                      ) : (
                        <div style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
                          Ajan Mim bu mektubu {formatDateTR(c.openDate)} tarihine kadar güvenle saklıyor!
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. GEÇMİŞ AJAN RAPORLARI ARŞİVİ (+ İSTEĞE BAĞLI 4 HANELİ KİLİT) */}
      {archiveOpen && (
        <div className="cozy-overlay-backdrop" onClick={onCloseArchive}>
          <div
            className="pixel-card"
            style={{ width: 560, maxWidth: '100%', maxHeight: '86vh', overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 6 }}>
                {savedPin ? <Lock size={17} /> : <Unlock size={17} />} Ajan Raporları Arşivi
              </h3>
              <button type="button" className="pixel-btn pixel-btn--ghost" onClick={onCloseArchive}>
                <X size={16} />
              </button>
            </div>

            {!unlocked ? (
              <form
                style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', padding: 20 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (pinInput === savedPin) {
                    setUnlocked(true);
                    setPinMsg(null);
                  } else {
                    setPinMsg('Şifre eşleşmedi, tekrar deneyebilirsin.');
                  }
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 700 }}>4 haneli gizli kasa şifreni gir:</div>
                <input
                  type="password"
                  maxLength={4}
                  className="pixel-input"
                  style={{ width: 140, textAlign: 'center', fontSize: 20, letterSpacing: '0.3em' }}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  autoFocus
                />
                {pinMsg && <div style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>{pinMsg}</div>}
                <button type="submit" className="pixel-btn pixel-btn--pink">Kasayı Aç</button>
              </form>
            ) : (
              <>
                {/* PIN Ayarı */}
                <div className="pixel-card" style={{ padding: 10, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                    {savedPin ? '🔒 4 haneli kilit aktif' : '🔓 İsteğe bağlı 4 haneli kilit'}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="4 hane"
                      className="pixel-input"
                      style={{ width: 88, padding: '4px 6px', fontSize: 12, textAlign: 'center' }}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    />
                    <button
                      type="button"
                      className="pixel-btn pixel-btn--lilac"
                      style={{ padding: '4px 8px', fontSize: 12 }}
                      onClick={async () => {
                        if (newPin.length !== 4) return;
                        await updateSettings({
                          monthlyIntentions: { ...settings.monthlyIntentions, __archivePin: newPin },
                        });
                        setNewPin('');
                        setPinMsg('Kilit ayarlandı!');
                      }}
                    >
                      Kilitle
                    </button>
                    {savedPin && (
                      <button
                        type="button"
                        className="pixel-btn"
                        style={{ padding: '4px 8px', fontSize: 12 }}
                        onClick={async () => {
                          const next = { ...settings.monthlyIntentions };
                          delete next.__archivePin;
                          await updateSettings({ monthlyIntentions: next });
                          setPinMsg('Kilit kaldırıldı.');
                        }}
                      >
                        Kaldır
                      </button>
                    )}
                  </div>
                </div>
                {pinMsg && <div style={{ fontSize: 12, fontWeight: 700 }}>✓ {pinMsg}</div>}

                {/* Geçmiş Raporlar */}
                {dayJournals.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, fontSize: 13.5, color: 'var(--ink-soft)' }}>
                    Henüz kaydedilmiş Ajan Raporu yok. Akşamları &quot;Ajan Raporu&quot; ile gününü kapatınca burada birikecek!
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {dayJournals.map((j) => {
                      const dTasks = tasks.filter((t) => t.scheduledDate === j.date && t.isCompleted).map((t) => t.title);
                      const dHabits = habits
                        .filter((h) => habitLogs.some((l) => l.habitId === h.id && l.date === j.date))
                        .map((h) => `${h.icon} ${h.title}`);
                      const dFocus = Math.round(
                        timeBlocks
                          .filter((b) => b.date === j.date && b.status === 'completed')
                          .reduce((a, b) => a + (b.actualSeconds || b.durationMin * 60), 0) / 60
                      );

                      return (
                        <div key={j.date} className="pixel-card" style={{ padding: 12, background: '#FFFDF9', display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 14 }}>
                              {formatDateTR(j.date)} · {MOODS_MAP[j.mood] ?? '🌷'}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                              {dTasks.length} görev · {dHabits.length} alışkanlık · {dFocus} dk odak
                            </div>
                            {j.note && <div style={{ fontSize: 13, marginTop: 4 }}>{j.note}</div>}
                          </div>
                          <button
                            type="button"
                            className="pixel-btn pixel-btn--mint"
                            style={{ padding: '4px 8px', fontSize: 11.5, flexShrink: 0 }}
                            onClick={() =>
                              downloadAgentReceiptPng({
                                date: j.date,
                                userName: settings.userName || 'Ajan',
                                completedTasks: dTasks,
                                completedHabits: dHabits,
                                totalFocusMinutes: dFocus,
                                moodLabel: MOODS_MAP[j.mood] ?? '🌷',
                                note: j.note,
                              })
                            }
                          >
                            <Download size={13} /> PNG
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
