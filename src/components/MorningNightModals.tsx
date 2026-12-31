import React, { useState } from 'react';
import { Download, Moon, Pin, Sun, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import { downloadAgentReceiptPng } from '../utils/receiptPng';
import {
  calculateSleepDurationMinutes,
  formatDateTR,
  getWeekStartIso,
  todayIso,
} from '../utils/date';

const MOODS = [
  { id: 1, icon: '🌧️', label: 'Yorgun' },
  { id: 2, icon: '☁️', label: 'Sakin' },
  { id: 3, icon: '🌤️', label: 'İyi' },
  { id: 4, icon: '🌷', label: 'Neşeli' },
  { id: 5, icon: '✨', label: 'Harika' },
];

export const MorningNightModals: React.FC = () => {
  const settings = useAppStore((s) => s.settings);
  const morningModalOpen = usePlannerStore((s) => s.morningModalOpen);
  const nightModalOpen = usePlannerStore((s) => s.nightModalOpen);
  const clueBoardOpen = usePlannerStore((s) => s.clueBoardOpen);
  const setMorningModalOpen = usePlannerStore((s) => s.setMorningModalOpen);
  const setNightModalOpen = usePlannerStore((s) => s.setNightModalOpen);
  const setClueBoardOpen = usePlannerStore((s) => s.setClueBoardOpen);
  const saveSleepLog = usePlannerStore((s) => s.saveSleepLog);
  const saveDayJournal = usePlannerStore((s) => s.saveDayJournal);
  const tasks = usePlannerStore((s) => s.tasks);
  const timeBlocks = usePlannerStore((s) => s.timeBlocks);
  const habits = usePlannerStore((s) => s.habits);
  const habitLogs = usePlannerStore((s) => s.habitLogs);
  const weeklyGoals = usePlannerStore((s) => s.weeklyGoals);

  const [bedTime, setBedTime] = useState(settings.sleepTime || '23:30');
  const [wakeTime, setWakeTime] = useState(settings.wakeTime || '08:00');
  const [mood, setMood] = useState(4);
  const [note, setNote] = useState('');
  const [showReceipt, setShowReceipt] = useState(false);

  const today = todayIso();
  const sleepPreviewMin = calculateSleepDurationMinutes(bedTime, wakeTime);

  const completedTodayTasks = tasks
    .filter((t) => t.scheduledDate === today && t.isCompleted)
    .map((t) => t.title);
  const completedTodayHabits = habits
    .filter((h) => habitLogs.some((l) => l.habitId === h.id && l.date === today))
    .map((h) => `${h.icon} ${h.title}`);
  const totalFocusMinutes = Math.round(
    timeBlocks
      .filter((b) => b.date === today && b.status === 'completed')
      .reduce((acc, b) => acc + (b.actualSeconds || b.durationMin * 60), 0) / 60
  );
  const moodObj = MOODS.find((m) => m.id === mood) ?? MOODS[3];

  const todayTopTasks = tasks.filter((t) => t.scheduledDate === today && !t.isCompleted).slice(0, 3);
  const weekGoals = weeklyGoals.filter((g) => g.weekStartDate === getWeekStartIso(today) && g.title.trim());

  return (
    <>
      {/* Sabah Uyku Kaydı Modalı */}
      {morningModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(75,58,85,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 140,
            padding: 16,
          }}
          onClick={() => setMorningModalOpen(false)}
        >
          <div
            className="pixel-card"
            style={{ width: 420, maxWidth: '100%', padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sun size={18} /> Günaydın {settings.userName || 'Ajan'}!
              </h3>
              <button type="button" className="pixel-btn pixel-btn--ghost" onClick={() => setMorningModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-soft)' }}>
              Dün gece kaçta yattın, bugün kaçta kalktın? (Gece 00.00 geçişi otomatik hesaplanır.)
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="font-pixel" style={{ fontSize: 13 }}>Yatma saati</span>
                <input type="time" className="pixel-input" value={bedTime} onChange={(e) => setBedTime(e.target.value)} />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="font-pixel" style={{ fontSize: 13 }}>Kalkma saati</span>
                <input type="time" className="pixel-input" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} />
              </label>
            </div>
            <div className="pixel-card" style={{ padding: 10, background: 'var(--blue-light)', fontSize: 13.5, fontWeight: 700, textAlign: 'center' }}>
              Toplam uyku: {Math.floor(sleepPreviewMin / 60)} saat {sleepPreviewMin % 60} dakika
            </div>
            <button
              type="button"
              className="pixel-btn pixel-btn--pink"
              onClick={() => void saveSleepLog(today, bedTime, wakeTime)}
            >
              Kaydet ve Güne Başla ☀️
            </button>
          </div>
        </div>
      )}

      {/* Gece "Günü Bitir" & Ajan Raporu Modalı */}
      {nightModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(75,58,85,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 140,
            padding: 16,
          }}
          onClick={() => {
            setShowReceipt(false);
            setNightModalOpen(false);
          }}
        >
          <div
            className="pixel-card"
            style={{ width: 460, maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Moon size={18} /> {showReceipt ? 'Ajan Raporu (Günlük Fiş)' : 'Günü Bitir'}
              </h3>
              <button
                type="button"
                className="pixel-btn pixel-btn--ghost"
                onClick={() => {
                  setShowReceipt(false);
                  setNightModalOpen(false);
                }}
              >
                <X size={16} />
              </button>
            </div>

            {!showReceipt ? (
              <>
                <div>
                  <div className="font-pixel" style={{ fontSize: 14, marginBottom: 8 }}>Bugün kendini nasıl hissediyorsun?</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    {MOODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`pixel-btn ${mood === m.id ? 'pixel-btn--pink' : ''}`}
                        style={{ flex: 1, flexDirection: 'column', padding: '8px 4px', fontSize: 11.5 }}
                        onClick={() => setMood(m.id)}
                      >
                        <span style={{ fontSize: 20 }}>{m.icon}</span>
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="font-pixel" style={{ fontSize: 14, marginBottom: 6 }}>Günden birkaç satır not & Çıkartmalar</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
                    {['💖', '☕', '🐱', '⭐', '🍪', '📚', '🎀', '🌸', '🎧', '✨'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className="pixel-btn"
                        style={{ padding: '2px 6px', fontSize: 14, boxShadow: '0 2px 0 var(--ink)' }}
                        title="Notuna çıkartma ekle"
                        onClick={() => setNote((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${st}`)}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <textarea
                    className="pixel-input"
                    rows={3}
                    placeholder="Bugün seni gülümseten küçük bir anı yaz..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="pixel-btn pixel-btn--lilac"
                  onClick={async () => {
                    await saveDayJournal(today, mood, note, true);
                    await useAppStore.getState().updateSettings({
                      starsBalance: useAppStore.getState().settings.starsBalance + 20,
                    });
                    setShowReceipt(true);
                  }}
                >
                  Ajan Raporunu Oluştur (+20 🪙) 🧾
                </button>
              </>
            ) : (
              <>
                {/* Kasa fişi görünümü */}
                <div
                  style={{
                    background: '#FFFDF9',
                    border: '2px dashed var(--ink)',
                    padding: 16,
                    fontFamily: 'monospace',
                    fontSize: 13,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ textAlign: 'center', fontWeight: 700 }}>
                    ★ MİM&apos;İN ODASI · AJAN RAPORU ★
                    <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                      {formatDateTR(today)} · {settings.userName || 'Ajan'}
                    </div>
                  </div>
                  <hr style={{ border: 'none', borderTop: '1px dashed var(--lilac)', width: '100%' }} />
                  <div>
                    <strong>Biten Görevler ({completedTodayTasks.length}):</strong>
                    {completedTodayTasks.length ? (
                      completedTodayTasks.map((t, i) => <div key={i}>✓ {t}</div>)
                    ) : (
                      <div>(Bugün dinlenme günü)</div>
                    )}
                  </div>
                  <div>
                    <strong>Alışkanlıklar ({completedTodayHabits.length}):</strong>
                    {completedTodayHabits.length ? (
                      completedTodayHabits.map((h, i) => <div key={i}>★ {h}</div>)
                    ) : (
                      <div>(Alışkanlık kaydı yok)</div>
                    )}
                  </div>
                  <hr style={{ border: 'none', borderTop: '1px dashed var(--lilac)', width: '100%' }} />
                  <div><strong>Toplam Odak:</strong> {totalFocusMinutes} dk</div>
                  <div><strong>Ruh Hali:</strong> {moodObj.icon} {moodObj.label}</div>
                  <div><strong>Not:</strong> {note.trim() || 'Kendime nazik bir gündü.'}</div>
                </div>

                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="pixel-btn pixel-btn--mint"
                    onClick={() =>
                      downloadAgentReceiptPng({
                        date: today,
                        userName: settings.userName || 'Ajan',
                        completedTasks: completedTodayTasks,
                        completedHabits: completedTodayHabits,
                        totalFocusMinutes,
                        moodLabel: `${moodObj.icon} ${moodObj.label}`,
                        note,
                      })
                    }
                  >
                    <Download size={15} /> PNG olarak kaydet
                  </button>
                  <button
                    type="button"
                    className="pixel-btn pixel-btn--pink"
                    onClick={() => {
                      setShowReceipt(false);
                      setNightModalOpen(false);
                    }}
                  >
                    İyi Geceler Mim 🌙
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Duvardaki İpucu Panosu Modalı */}
      {clueBoardOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(75,58,85,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 140,
            padding: 16,
          }}
          onClick={() => setClueBoardOpen(false)}
        >
          <div
            className="pixel-card"
            style={{ width: 460, maxWidth: '100%', padding: 20, background: '#F3DFC8', display: 'flex', flexDirection: 'column', gap: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Pin size={17} color="#E06B88" /> İpli İpucu Panosu
              </h3>
              <button type="button" className="pixel-btn pixel-btn--ghost" onClick={() => setClueBoardOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="pixel-card" style={{ padding: 12, background: '#FFFDF9' }}>
              <div className="font-pixel" style={{ fontSize: 13, marginBottom: 6 }}>📌 Günün Öncelikli İpuçları</div>
              {todayTopTasks.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Bekleyen görev yok, her şey yolunda!</div>
              ) : (
                todayTopTasks.map((t) => <div key={t.id} style={{ fontSize: 13.5, fontWeight: 700 }}>• {t.title}</div>)
              )}
            </div>
            <div className="pixel-card" style={{ padding: 12, background: 'var(--butter-light)' }}>
              <div className="font-pixel" style={{ fontSize: 13, marginBottom: 6 }}>🧶 Haftalık Hedefler</div>
              {weekGoals.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Hafta ekranından 3 hedef ekleyebilirsin.</div>
              ) : (
                weekGoals.map((g) => (
                  <div key={g.id} style={{ fontSize: 13.5, fontWeight: 700 }}>
                    {g.isCompleted ? '✓ ' : '○ '} {g.title}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
