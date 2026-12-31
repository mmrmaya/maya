import React, { useState } from 'react';
import { Sparkles, Plus, Coffee, Footprints, Droplets } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import {
  DEFAULT_ROUTINES,
  readJsonSetting,
  type DailyWellbeing,
  type RoutinePack,
} from '../utils/agendaExtras';

export const RoutinePacksBar: React.FC<{ targetDate: string }> = ({ targetDate }) => {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const addTask = usePlannerStore((s) => s.addTask);
  const tasks = usePlannerStore((s) => s.tasks);
  const sayMim = usePlannerStore((s) => s.sayMim);

  const customPacks = readJsonSetting<RoutinePack[]>(settings.monthlyIntentions, '__routines', []);
  const allPacks = [...DEFAULT_ROUTINES, ...customPacks];
  const [savingCustom, setSavingCustom] = useState(false);
  const [packName, setPackName] = useState('');

  const applyPack = async (pack: RoutinePack) => {
    for (const item of pack.items) {
      await addTask(item.title, item.category, item.durationMin, targetDate);
    }
    sayMim(`${pack.icon} "${pack.name}" paketindeki ${pack.items.length} görev bugüne eklendi!`);
  };

  const handleSaveTodayAsPack = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = packName.trim();
    if (!name) return;
    const todayTasks = tasks.filter((t) => t.scheduledDate === targetDate);
    if (todayTasks.length === 0) {
      sayMim('Önce bugüne birkaç görev ekle, sonra paket olarak kaydedebilirsin!');
      return;
    }
    const nextPack: RoutinePack = {
      id: `rt_${Date.now()}`,
      name,
      icon: '⭐',
      items: todayTasks.slice(0, 8).map((t) => ({
        title: t.title,
        category: t.category,
        durationMin: t.durationMin,
      })),
    };
    await updateSettings({
      monthlyIntentions: {
        ...settings.monthlyIntentions,
        __routines: JSON.stringify([...customPacks, nextPack]),
      },
    });
    setPackName('');
    setSavingCustom(false);
    sayMim(`"${name}" rutin paketi kaydedildi! ✨`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-soft)' }}>⚡ Rutin Paketleri:</span>
        {allPacks.map((pack) => (
          <button
            key={pack.id}
            type="button"
            className="pixel-btn pixel-btn--butter"
            style={{ fontSize: 11, padding: '3px 7px', boxShadow: '0 2px 0 var(--ink)' }}
            title={`${pack.items.length} görevi tek tıkla ekle`}
            onClick={() => void applyPack(pack)}
          >
            {pack.icon} {pack.name}
          </button>
        ))}
        <button
          type="button"
          className="pixel-btn"
          style={{ fontSize: 10.5, padding: '3px 7px', boxShadow: '0 2px 0 var(--ink)' }}
          onClick={() => setSavingCustom((v) => !v)}
        >
          <Plus size={11} /> Bugünü Paket Yap
        </button>
      </div>
      {savingCustom && (
        <form onSubmit={(e) => void handleSaveTodayAsPack(e)} style={{ display: 'flex', gap: 5 }}>
          <input
            type="text"
            className="pixel-input"
            placeholder="Yeni rutin paketi adı..."
            value={packName}
            onChange={(e) => setPackName(e.target.value)}
            style={{ flex: 1, fontSize: 11.5, padding: '4px 7px' }}
          />
          <button type="submit" className="pixel-btn pixel-btn--mint" style={{ fontSize: 11, padding: '4px 9px' }}>
            Kaydet
          </button>
        </form>
      )}
    </div>
  );
};

export const DailyWellbeingCard: React.FC<{ date: string }> = ({ date }) => {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const waterByDate = usePlannerStore((s) => s.waterByDate);
  const waterCups = waterByDate[date] ?? 0;
  const setWaterCups = usePlannerStore((s) => s.setWaterCups);

  const key = `__wellbeing_${date}`;
  const data = readJsonSetting<DailyWellbeing>(settings.monthlyIntentions, key, {
    gratitude: ['', '', ''],
    caffeine: 0,
    steps: 0,
    pomodoros: 0,
  });

  const save = async (next: DailyWellbeing) => {
    await updateSettings({
      monthlyIntentions: {
        ...settings.monthlyIntentions,
        [key]: JSON.stringify(next),
      },
    });
  };

  const updateGratitude = (idx: 0 | 1 | 2, val: string) => {
    const nextG: [string, string, string] = [...data.gratitude] as [string, string, string];
    nextG[idx] = val;
    void save({ ...data, gratitude: nextG });
  };

  return (
    <div
      className="pixel-card"
      style={{
        padding: 12,
        background: '#FFFDF9',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div className="font-pixel" style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 5 }}>
        <Sparkles size={14} /> Günlük Şükür (3 Güzel Şey) & Mini Takip
      </div>

      {/* Su / Kafein / Adım / Pomodoro */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 6 }}>
        <div
          style={{
            padding: '6px 8px',
            background: 'var(--blue-light)',
            border: '2px solid var(--ink)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 11.5,
            fontWeight: 700,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Droplets size={13} /> Su: {waterCups}/8
          </span>
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '1px 6px', fontSize: 11, boxShadow: 'none' }}
            onClick={() => void setWaterCups(date, Math.min(12, waterCups + 1))}
          >
            +
          </button>
        </div>

        <div
          style={{
            padding: '6px 8px',
            background: 'var(--butter-light)',
            border: '2px solid var(--ink)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 11.5,
            fontWeight: 700,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Coffee size={13} /> Kafein: {data.caffeine}
          </span>
          <div style={{ display: 'flex', gap: 2 }}>
            <button
              type="button"
              className="pixel-btn"
              style={{ padding: '1px 5px', fontSize: 11, boxShadow: 'none' }}
              onClick={() => void save({ ...data, caffeine: Math.max(0, data.caffeine - 1) })}
            >
              -
            </button>
            <button
              type="button"
              className="pixel-btn"
              style={{ padding: '1px 5px', fontSize: 11, boxShadow: 'none' }}
              onClick={() => void save({ ...data, caffeine: data.caffeine + 1 })}
            >
              +
            </button>
          </div>
        </div>

        <div
          style={{
            padding: '6px 8px',
            background: 'var(--mint-light)',
            border: '2px solid var(--ink)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 11.5,
            fontWeight: 700,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Footprints size={13} /> {data.steps} adım
          </span>
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '1px 5px', fontSize: 10.5, boxShadow: 'none' }}
            onClick={() => void save({ ...data, steps: data.steps + 1000 })}
          >
            +1k
          </button>
        </div>

        <div
          style={{
            padding: '6px 8px',
            background: 'var(--pink-light)',
            border: '2px solid var(--ink)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 11.5,
            fontWeight: 700,
          }}
        >
          <span>🍅 Pomo: {data.pomodoros}</span>
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '1px 5px', fontSize: 11, boxShadow: 'none' }}
            onClick={() => void save({ ...data, pomodoros: data.pomodoros + 1 })}
          >
            +
          </button>
        </div>
      </div>

      {/* 3 Güzel Şey */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {([0, 1, 2] as const).map((idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-soft)' }}>{idx + 1}.</span>
            <input
              type="text"
              className="pixel-input"
              placeholder={
                idx === 0
                  ? 'Bugün seni gülümseten 1. güzel şey...'
                  : idx === 1
                  ? 'Şükrettiğin 2. güzel şey...'
                  : 'Kendinle gurur duyduğun 3. şey...'
              }
              defaultValue={data.gratitude[idx]}
              key={`${date}-g-${idx}-${data.gratitude[idx]}`}
              onBlur={(e) => updateGratitude(idx, e.target.value)}
              style={{ flex: 1, fontSize: 12, padding: '5px 8px' }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
