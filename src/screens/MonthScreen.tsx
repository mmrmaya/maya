import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { CountdownWidget } from '../components/CountdownWidget';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import type { CalendarEvent } from '../types/models';
import { formatDateTR, getDayShortTR, toIsoDate, todayIso } from '../utils/date';

const MONTHS_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

const EVENT_TYPES: { id: CalendarEvent['eventType']; label: string; color: string }[] = [
  { id: 'appointment', label: 'Randevu', color: '#AFD4F0' },
  { id: 'birthday', label: 'Doğum Günü (Her yıl)', color: '#F5A9C4' },
  { id: 'exam', label: 'Sınav', color: '#C9B6E8' },
  { id: 'holiday', label: 'Tatil', color: '#B8E2C8' },
];

const MOOD_ICONS = ['', '🌧️', '☁️', '🌤️', '🌷', '✨'];

export const MonthScreen: React.FC = () => {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0..11
  const [selectedDay, setSelectedDay] = useState<string>(todayIso());

  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<CalendarEvent['eventType']>('appointment');

  const events = usePlannerStore((s) => s.events);
  const dayJournals = usePlannerStore((s) => s.dayJournals);
  const addEvent = usePlannerStore((s) => s.addEvent);
  const deleteEvent = usePlannerStore((s) => s.deleteEvent);

  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  const intention = settings.monthlyIntentions[monthKey] ?? '';

  const calendarCells = useMemo(() => {
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Pazartesi = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(toIsoDate(new Date(year, month, d)));
    }
    return cells;
  }, [year, month]);

  const getEventsForDate = (iso: string) => {
    const md = iso.slice(5);
    return events.filter((e) => e.date === iso || (e.isYearly && e.monthDay === md));
  };

  const selectedEvents = getEventsForDate(selectedDay);
  const selectedJournal = dayJournals.find((j) => j.date === selectedDay);

  const handlePrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    await addEvent({
      title: evTitle.trim(),
      eventType: evType,
      date: selectedDay,
      isYearly: evType === 'birthday',
      notes: '',
    });
    setEvTitle('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ fontSize: 25 }}>
          {MONTHS_TR[month]} {year}
        </h1>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="pixel-btn" onClick={handlePrevMonth}>
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--blue"
            onClick={() => {
              setYear(now.getFullYear());
              setMonth(now.getMonth());
              setSelectedDay(todayIso());
            }}
          >
            Bu Ay
          </button>
          <button type="button" className="pixel-btn" onClick={handleNextMonth}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <CountdownWidget />

      <div className="today-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(240px, 1fr)', gap: 14 }}>
        {/* Takvim Izgarası */}
        <div className="pixel-card" style={{ padding: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 8 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="font-pixel" style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink-soft)' }}>
                {getDayShortTR(i)}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {calendarCells.map((iso, idx) => {
              if (!iso) return <div key={`empty-${idx}`} />;
              const dayEvents = getEventsForDate(iso);
              const journal = dayJournals.find((j) => j.date === iso);
              const isSelected = iso === selectedDay;
              const isToday = iso === todayIso();

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDay(iso)}
                  style={{
                    minHeight: 58,
                    padding: 5,
                    border: isSelected ? '2px solid var(--ink)' : '1.5px solid rgba(75,58,85,0.2)',
                    borderRadius: 4,
                    background: isSelected
                      ? 'var(--pink-light)'
                      : isToday
                      ? 'var(--butter-light)'
                      : '#FFFFFF',
                    boxShadow: isSelected ? '0 2px 0 var(--ink)' : 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-pixel" style={{ fontSize: 13 }}>
                      {Number(iso.slice(8))}
                    </span>
                    {journal && <span style={{ fontSize: 12 }}>{MOOD_ICONS[journal.mood]}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                    {dayEvents.slice(0, 4).map((e) => {
                      const col = EVENT_TYPES.find((t) => t.id === e.eventType)?.color ?? '#C9B6E8';
                      return (
                        <span
                          key={e.id}
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: col,
                            border: '1px solid var(--ink)',
                          }}
                        />
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Seçili Gün Yan Paneli */}
        <div className="pixel-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ fontSize: 17 }}>{formatDateTR(selectedDay)}</h3>

          <form onSubmit={(e) => void handleAddEvent(e)} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              type="text"
              className="pixel-input"
              placeholder="Etkinlik adı..."
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 6 }}>
              <select
                className="pixel-input"
                value={evType}
                onChange={(e) => setEvType(e.target.value as CalendarEvent['eventType'])}
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <button type="submit" className="pixel-btn pixel-btn--pink">
                <Plus size={15} />
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {selectedEvents.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Bu gün için kayıtlı etkinlik yok.</div>
            ) : (
              selectedEvents.map((ev) => {
                const info = EVENT_TYPES.find((t) => t.id === ev.eventType);
                return (
                  <div
                    key={ev.id}
                    className="pixel-card"
                    style={{
                      padding: '8px 10px',
                      background: info?.color ?? 'var(--lilac-light)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{ev.title}</div>
                      <div style={{ fontSize: 11 }}>{info?.label}</div>
                    </div>
                    <button
                      type="button"
                      className="pixel-btn pixel-btn--ghost"
                      style={{ padding: 4 }}
                      onClick={() => void deleteEvent(ev.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {selectedJournal && (
            <div className="pixel-card" style={{ padding: 10, background: 'var(--bg)', fontSize: 13 }}>
              <div className="font-pixel" style={{ fontSize: 12, marginBottom: 4 }}>
                Ruh Hali: {MOOD_ICONS[selectedJournal.mood]}
              </div>
              <div>{selectedJournal.note || 'Not yazılmadı.'}</div>
            </div>
          )}
        </div>
      </div>

      {/* Bu Ayın Niyetleri */}
      <div className="pixel-card" style={{ padding: 14, background: 'var(--butter-light)' }}>
        <div className="font-pixel" style={{ fontSize: 15, marginBottom: 8 }}>
          ✨ Bu Ayın Niyetleri ({MONTHS_TR[month]})
        </div>
        <textarea
          className="pixel-input"
          rows={3}
          placeholder="Bu ay kendine nasıl nazik davranmak istiyorsun? Niyetlerini buraya yaz..."
          value={intention}
          onChange={(e) =>
            void updateSettings({
              monthlyIntentions: {
                ...settings.monthlyIntentions,
                [monthKey]: e.target.value,
              },
            })
          }
        />
      </div>
    </div>
  );
};
