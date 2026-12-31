import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import {
  daysUntilDate,
  readJsonSetting,
  TIMETABLE_COLORS,
  type CountdownItem,
} from '../utils/agendaExtras';
import { formatDateTR, todayIso } from '../utils/date';

const ICONS = ['🎓', '✈️', '🎂', '⭐', '💼', '🌸', '🏆', '🎵'];

export const CountdownWidget: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const items = readJsonSetting<CountdownItem[]>(settings.monthlyIntentions, '__countdowns', []);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayIso());
  const [icon, setIcon] = useState('🎓');
  const [color, setColor] = useState(TIMETABLE_COLORS[1]);

  const saveItems = async (next: CountdownItem[]) => {
    await updateSettings({
      monthlyIntentions: {
        ...settings.monthlyIntentions,
        __countdowns: JSON.stringify(next),
      },
    });
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    const next: CountdownItem[] = [
      ...items,
      { id: `cd_${Date.now()}`, title: title.trim(), date, icon, color },
    ].sort((a, b) => a.date.localeCompare(b.date));
    await saveItems(next);
    setTitle('');
    setAdding(false);
  };

  const handleDelete = async (id: string) => {
    await saveItems(items.filter((x) => x.id !== id));
  };

  if (compact) {
    if (items.length === 0) return null;
    const upcoming = items
      .map((item) => ({ ...item, days: daysUntilDate(item.date) }))
      .filter((x) => x.days >= 0)
      .slice(0, 3);
    if (upcoming.length === 0) return null;

    return (
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        {upcoming.map((c) => (
          <span
            key={c.id}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '3px 8px',
              background: c.color,
              border: '2px solid var(--ink)',
              borderRadius: 6,
              fontSize: 11.5,
              fontWeight: 700,
              boxShadow: '0 2px 0 var(--ink)',
            }}
          >
            <span>{c.icon}</span>
            <span>{c.title}:</span>
            <span className="font-pixel">
              {c.days === 0 ? 'BUGÜN!' : `${c.days} gün`}
            </span>
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="pixel-card" style={{ padding: 12, background: '#FFFDF9', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div className="font-pixel" style={{ fontSize: 15 }}>⏳ Sınav & Önemli Gün Geri Sayımları</div>
        <button
          type="button"
          className="pixel-btn pixel-btn--pink"
          style={{ fontSize: 11.5, padding: '4px 9px' }}
          onClick={() => setAdding((v) => !v)}
        >
          <Plus size={13} /> {adding ? 'Kapat' : 'Geri Sayım Ekle'}
        </button>
      </div>

      {adding && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            padding: 8,
            background: 'var(--pink-light)',
            border: '2px solid var(--ink)',
            borderRadius: 6,
            alignItems: 'center',
          }}
        >
          <select
            className="pixel-input"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            style={{ width: 58, padding: '5px 4px', fontSize: 14 }}
          >
            {ICONS.map((ic) => (
              <option key={ic} value={ic}>{ic}</option>
            ))}
          </select>
          <input
            type="text"
            className="pixel-input"
            placeholder="Örn: YKS Sınavı, Tatil, Doğum Günü..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ flex: 1, minWidth: 160, fontSize: 12 }}
          />
          <input
            type="date"
            className="pixel-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ fontSize: 12, padding: '5px 6px' }}
          />
          <div style={{ display: 'flex', gap: 3 }}>
            {TIMETABLE_COLORS.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setColor(col)}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 4,
                  background: col,
                  border: color === col ? '2.5px solid var(--ink)' : '1.5px solid var(--ink-muted)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
          <button type="submit" className="pixel-btn pixel-btn--mint" style={{ fontSize: 12, padding: '5px 10px' }}>
            Kaydet
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
          Henüz geri sayım yok — sınav, tatil veya önemli günlerini ekleyerek kalan günleri renkli rozetlerle takip edebilirsin!
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8 }}>
          {items.map((c) => {
            const d = daysUntilDate(c.date);
            return (
              <div
                key={c.id}
                style={{
                  padding: '8px 10px',
                  background: c.color,
                  border: '2px solid var(--ink)',
                  borderRadius: 6,
                  boxShadow: '0 2px 0 var(--ink)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  position: 'relative',
                }}
              >
                <button
                  type="button"
                  title="Sil"
                  onClick={() => void handleDelete(c.id)}
                  style={{
                    position: 'absolute',
                    top: 5,
                    right: 5,
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    color: 'var(--ink)',
                    opacity: 0.7,
                  }}
                >
                  <Trash2 size={12} />
                </button>
                <div style={{ fontSize: 13, fontWeight: 700, paddingRight: 18 }}>
                  {c.icon} {c.title}
                </div>
                <div className="font-pixel" style={{ fontSize: 17 }}>
                  {d > 0 ? `${d} gün kaldı` : d === 0 ? 'BUGÜN! 🎉' : `${Math.abs(d)} gün geçti`}
                </div>
                <div style={{ fontSize: 11, opacity: 0.85 }}>{formatDateTR(c.date)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
