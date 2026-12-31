import React, { useState } from 'react';
import { Flame, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import { calculateHabitStreak, usePlannerStore } from '../store/usePlannerStore';
import { formatDateTR, getDayShortTR, todayIso } from '../utils/date';

const HABIT_PRESETS = [
  { title: 'Su iç', icon: '💧', roomItem: 'cup', mayaAction: 'rest' },
  { title: '5 dk esne', icon: '🧘', roomItem: 'mat', mayaAction: 'sport' },
  { title: '10 sayfa oku', icon: '📖', roomItem: 'book', mayaAction: 'study' },
];

export const HabitsScreen: React.FC = () => {
  const habits = usePlannerStore((s) => s.habits);
  const habitLogs = usePlannerStore((s) => s.habitLogs);
  const sleepLogs = usePlannerStore((s) => s.sleepLogs);
  const addHabit = usePlannerStore((s) => s.addHabit);
  const toggleHabitForDate = usePlannerStore((s) => s.toggleHabitForDate);
  const deleteHabit = usePlannerStore((s) => s.deleteHabit);
  const setMorningModalOpen = usePlannerStore((s) => s.setMorningModalOpen);
  const setNightModalOpen = usePlannerStore((s) => s.setNightModalOpen);

  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('💧');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);
  const [roomItem, setRoomItem] = useState('cup');

  const today = todayIso();
  const todaySleep = sleepLogs.find((s) => s.date === today);

  const toggleDay = (d: number) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addHabit({
      title,
      icon,
      daysOfWeek: days.length ? days : [1, 2, 3, 4, 5, 6, 7],
      roomItem,
      mayaAction: roomItem === 'book' ? 'study' : roomItem === 'mat' ? 'sport' : 'rest',
    });
    setTitle('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 25 }}>Alışkanlıklar & Günlük Akış</h1>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', fontWeight: 700 }}>
            Planlanmayan günler serini bozmaz · İşaretleyince Ajan Mim&apos;in rafına eşya gelir!
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="pixel-btn pixel-btn--blue" onClick={() => setMorningModalOpen(true)}>
            <Sun size={15} /> Sabah Uykusu
          </button>
          <button type="button" className="pixel-btn pixel-btn--pink" onClick={() => setNightModalOpen(true)}>
            <Moon size={15} /> Günü Bitir & Ajan Raporu
          </button>
        </div>
      </div>

      {/* Bugünün uyku özeti */}
      {todaySleep && (
        <div className="pixel-card" style={{ padding: 12, background: 'var(--blue-light)', fontSize: 13.5, fontWeight: 700 }}>
          🌙 Bugünün uyku kaydı ({formatDateTR(today)}): {Math.floor(todaySleep.durationMin / 60)} sa{' '}
          {todaySleep.durationMin % 60} dk ({todaySleep.bedAt.slice(11, 16)} → {todaySleep.wakeAt.slice(11, 16)})
        </div>
      )}

      {/* Yeni alışkanlık ekle */}
      <form className="pixel-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }} onSubmit={(e) => void handleAdd(e)}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="pixel-input"
            style={{ width: 64, textAlign: 'center' }}
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            title="Simge"
          />
          <input
            type="text"
            className="pixel-input"
            style={{ flex: 1, minWidth: 180 }}
            placeholder="Yeni alışkanlık (örn: 10 sayfa oku, su iç)..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="pixel-input"
            style={{ width: 140 }}
            value={roomItem}
            onChange={(e) => setRoomItem(e.target.value)}
          >
            <option value="cup">Raf eşyası: Bardak</option>
            <option value="book">Raf eşyası: Kitap</option>
            <option value="mat">Minder: Esneme</option>
          </select>
          <button type="submit" className="pixel-btn pixel-btn--mint">
            <Plus size={15} /> Ekle
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(d)}
                className={`pixel-btn ${days.includes(d) ? 'pixel-btn--lilac' : ''}`}
                style={{ padding: '4px 8px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
              >
                {getDayShortTR(d - 1)}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {HABIT_PRESETS.map((p) => (
              <button
                key={p.title}
                type="button"
                className="pixel-btn pixel-btn--ghost"
                style={{ fontSize: 12, padding: '4px 8px' }}
                onClick={() =>
                  void addHabit({
                    title: p.title,
                    icon: p.icon,
                    daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
                    roomItem: p.roomItem,
                    mayaAction: p.mayaAction,
                  })
                }
              >
                + {p.icon} {p.title}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* Alışkanlık listesi */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
        {habits.length === 0 ? (
          <div className="pixel-card" style={{ padding: 20, background: 'var(--bg)', color: 'var(--ink-soft)' }}>
            Henüz alışkanlık eklemedin. Yukarıdan hazır bir örnek seçebilir veya kendi alışkanlığını ekleyebilirsin!
          </div>
        ) : (
          habits.map((h) => {
            const doneToday = habitLogs.some((l) => l.habitId === h.id && l.date === today);
            const streak = calculateHabitStreak(h, habitLogs, today);

            return (
              <div
                key={h.id}
                className="pixel-card"
                style={{
                  padding: 14,
                  background: doneToday ? 'var(--mint-light)' : '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={doneToday}
                    onChange={() => void toggleHabitForDate(h.id, today)}
                    style={{ width: 20, height: 20, accentColor: '#4B3A55', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>
                      {h.icon} {h.title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-soft)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Flame size={13} color="#E482A8" />
                      <span>{streak} günlük seri</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="pixel-btn pixel-btn--ghost"
                  style={{ padding: 5 }}
                  onClick={() => void deleteHabit(h.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
