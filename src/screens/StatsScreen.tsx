import React, { useMemo, useState } from 'react';
import { Award, Download, Flame } from 'lucide-react';
import { calculateHabitStreak, usePlannerStore } from '../store/usePlannerStore';
import { useAppStore } from '../store/useAppStore';
import { addDaysIso, formatDateTR, getWeekStartIso, todayIso } from '../utils/date';
import { MimLiveSprite } from '../maya/MimLiveSprite';

type Period = 'day' | 'week' | 'month';

export const StatsScreen: React.FC = () => {
  const [period, setPeriod] = useState<Period>('week');
  const timeBlocks = usePlannerStore((s) => s.timeBlocks);
  const habits = usePlannerStore((s) => s.habits);
  const habitLogs = usePlannerStore((s) => s.habitLogs);
  const sleepLogs = usePlannerStore((s) => s.sleepLogs);
  const tasks = usePlannerStore((s) => s.tasks);
  const mediaItems = usePlannerStore((s) => s.mediaItems);
  const outfit = useAppStore((s) => s.outfit);
  const settings = useAppStore((s) => s.settings);

  const today = todayIso();

  const dateRange = useMemo(() => {
    if (period === 'day') return [today];
    if (period === 'week') {
      const start = getWeekStartIso(today);
      return Array.from({ length: 7 }, (_, i) => addDaysIso(start, i));
    }
    const prefix = today.slice(0, 7);
    const days: string[] = [];
    const d = new Date(Number(prefix.slice(0, 4)), Number(prefix.slice(5, 7)) - 1, 1);
    while (d.toISOString().slice(0, 7) === prefix) {
      days.push(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      );
      d.setDate(d.getDate() + 1);
    }
    return days;
  }, [period, today]);

  const dateSet = useMemo(() => new Set(dateRange), [dateRange]);

  const completedBlocks = useMemo(
    () => timeBlocks.filter((b) => b.status === 'completed' && dateSet.has(b.date)),
    [timeBlocks, dateSet]
  );

  const minutesFor = (cats: string[]) =>
    Math.round(
      completedBlocks
        .filter((b) => cats.includes(b.category))
        .reduce((sum, b) => sum + (b.actualSeconds || b.durationMin * 60), 0) / 60
    );

  const workStudyMin = minutesFor(['work', 'study']);
  const restMin = minutesFor(['rest']);
  const sportMin = minutesFor(['sport']);
  const otherMin = minutesFor(['home', 'personal']);
  const totalMin = workStudyMin + restMin + sportMin + otherMin;

  const periodSleep = sleepLogs.filter((s) => dateSet.has(s.date));
  const avgSleepMin = periodSleep.length
    ? Math.round(periodSleep.reduce((a, b) => a + b.durationMin, 0) / periodSleep.length)
    : 0;

  const periodHabitLogs = habitLogs.filter((l) => dateSet.has(l.date));
  const expectedHabits = habits.length * dateRange.length;
  const habitRate = expectedHabits > 0 ? Math.min(100, Math.round((periodHabitLogs.length / expectedHabits) * 100)) : 0;

  // Tüm zamanlar toplam odak -> Cezasız Ajan Rütbesi & Rozetler
  const allCompletedBlocks = timeBlocks.filter((b) => b.status === 'completed');
  const allCompletedTasks = tasks.filter((t) => t.isCompleted);
  const totalAllHours =
    allCompletedBlocks.reduce((s, b) => s + (b.actualSeconds || b.durationMin * 60), 0) / 3600;

  const rank =
    totalAllHours >= 25
      ? 'Baş Dedektif Mim'
      : totalAllHours >= 10
      ? 'İpucu Avcısı'
      : totalAllHours >= 2
      ? 'Büyüteç Çırağı'
      : 'Çaylak Gözlemci';

  const badges = [
    { id: 'first_task', title: 'İlk Görev Dosyası', icon: '📁', earned: allCompletedTasks.length >= 1 },
    { id: 'five_blocks', title: '5 Odak Bloğu', icon: '⏱️', earned: allCompletedBlocks.length >= 5 },
    { id: 'habit_friend', title: 'Alışkanlık Dostu', icon: '🌱', earned: habitLogs.length >= 3 },
    { id: 'sleep_guard', title: 'Uyku Muhafızı', icon: '🌙', earned: sleepLogs.length >= 1 },
    { id: 'cookie_fan', title: 'Kurabiye Kaşifi', icon: '🍪', earned: Boolean(settings.lastCookieDate) },
  ];

  // Piksel halka grafik (SVG strokeDasharray)
  const segments = [
    { label: 'İş & Ders', min: workStudyMin, color: '#C9B6E8' },
    { label: 'Spor', min: sportMin, color: '#B8E2C8' },
    { label: 'Dinlenme', min: restMin, color: '#F5A9C4' },
    { label: 'Ev & Kişisel', min: otherMin, color: '#F9E2A0' },
  ];

  const barDays = dateRange.slice(-7);
  const barData = barDays.map((d) => ({
    date: d,
    min: Math.round(
      timeBlocks
        .filter((b) => b.date === d && b.status === 'completed')
        .reduce((s, b) => s + (b.actualSeconds || b.durationMin * 60), 0) / 60
    ),
  }));
  const maxBar = Math.max(60, ...barData.map((b) => b.min));

  const hasAnyData = totalMin > 0 || periodSleep.length > 0 || periodHabitLogs.length > 0;

  const exportWeeklyCardPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pastel arka plan & çerçeve
    ctx.fillStyle = '#FFF6F9';
    ctx.fillRect(0, 0, 560, 640);
    ctx.strokeStyle = '#4B3A55';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 532, 612);

    // Üst başlık şeridi
    ctx.fillStyle = '#F5A9C4';
    ctx.fillRect(24, 24, 512, 68);
    ctx.strokeStyle = '#4B3A55';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 512, 68);

    ctx.fillStyle = '#4B3A55';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px monospace';
    ctx.fillText("★ MİM'İN ODASI · AJAN KARNESİ ★", 280, 56);
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${settings.userName || 'Ajan'} · ${rank} · ${formatDateTR(today)}`, 280, 80);

    // 4 Özet Kutusu
    const boxes = [
      { label: 'Odak Süresi', val: `${Math.floor(totalMin / 60)}s ${totalMin % 60}dk`, bg: '#EFE8FA' },
      { label: 'Biten Blok', val: `${completedBlocks.length} adet`, bg: '#E5F6EC' },
      { label: 'Alışkanlık', val: `%${habitRate}`, bg: '#FCE4EE' },
      { label: 'Ort. Uyku', val: avgSleepMin ? `${Math.floor(avgSleepMin / 60)}s ${avgSleepMin % 60}dk` : '-', bg: '#E4F2FC' },
    ];
    boxes.forEach((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 34 + col * 252;
      const by = 114 + row * 92;
      ctx.fillStyle = b.bg;
      ctx.fillRect(bx, by, 238, 76);
      ctx.strokeRect(bx, by, 238, 76);
      ctx.fillStyle = '#7B6A86';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(b.label, bx + 119, by + 28);
      ctx.fillStyle = '#4B3A55';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(b.val, bx + 119, by + 60);
    });

    // Son 7 Gün Çubuk Grafiği
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(34, 314, 492, 180);
    ctx.strokeRect(34, 314, 492, 180);
    ctx.fillStyle = '#4B3A55';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('Son 7 Gün Odak Dağılımı', 280, 340);

    barData.forEach((d, idx) => {
      const bx = 56 + idx * 66;
      const barH = Math.max(8, Math.round((d.min / maxBar) * 95));
      ctx.fillStyle = idx % 2 === 0 ? '#C9B6E8' : '#F5A9C4';
      ctx.fillRect(bx, 456 - barH, 38, barH);
      ctx.strokeRect(bx, 456 - barH, 38, barH);
      ctx.fillStyle = '#4B3A55';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(d.date.slice(8), bx + 19, 478);
    });

    // Kültür & Alt not
    const doneCulture = mediaItems.filter((m) => m.status === 'completed').length;
    ctx.fillStyle = '#FDF5DB';
    ctx.fillRect(34, 512, 492, 54);
    ctx.strokeRect(34, 512, 492, 54);
    ctx.fillStyle = '#4B3A55';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`📚 Biten Kitap/Dizi/Anime: ${doneCulture}  ·  🪙 Mim Coin: ${settings.starsBalance}`, 280, 545);

    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#7B6A86';
    ctx.fillText('Her küçük adım büyük bir zaferdir! — Ajan Mim ♥', 280, 598);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `ajan-karnesi-${today}.png`;
    a.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ fontSize: 25 }}>İstatistikler & Ajan Rütbesi</h1>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="pixel-btn pixel-btn--butter"
            style={{ fontSize: 12.5, padding: '6px 10px' }}
            onClick={exportWeeklyCardPng}
          >
            <Download size={14} /> Haftalık Karne (PNG)
          </button>
          {(
            [
              ['day', 'Gün'],
              ['week', 'Hafta'],
              ['month', 'Ay'],
            ] as [Period, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`pixel-btn ${period === id ? 'pixel-btn--pink' : ''}`}
              onClick={() => setPeriod(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Özet Kartlar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        <div className="pixel-card" style={{ padding: 12, background: 'var(--lilac-light)' }}>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', fontWeight: 700 }}>İş & Ders</div>
          <div className="font-pixel" style={{ fontSize: 22 }}>{(workStudyMin / 60).toFixed(1)} sa</div>
        </div>
        <div className="pixel-card" style={{ padding: 12, background: 'var(--pink-light)' }}>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', fontWeight: 700 }}>Dinlenme</div>
          <div className="font-pixel" style={{ fontSize: 22 }}>{(restMin / 60).toFixed(1)} sa</div>
        </div>
        <div className="pixel-card" style={{ padding: 12, background: 'var(--mint-light)' }}>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', fontWeight: 700 }}>Spor</div>
          <div className="font-pixel" style={{ fontSize: 22 }}>{(sportMin / 60).toFixed(1)} sa</div>
        </div>
        <div className="pixel-card" style={{ padding: 12, background: 'var(--butter-light)' }}>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', fontWeight: 700 }}>Biten Blok</div>
          <div className="font-pixel" style={{ fontSize: 22 }}>{completedBlocks.length}</div>
        </div>
        <div className="pixel-card" style={{ padding: 12, background: 'var(--blue-light)' }}>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', fontWeight: 700 }}>Alışkanlık / Uyku</div>
          <div className="font-pixel" style={{ fontSize: 18 }}>
            %{habitRate} · {avgSleepMin ? `${(avgSleepMin / 60).toFixed(1)} sa` : '—'}
          </div>
        </div>
      </div>

      {!hasAnyData ? (
        <div
          className="pixel-card"
          style={{
            padding: 24,
            background: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            flexWrap: 'wrap',
          }}
        >
          <MimLiveSprite outfit={outfit} state="idle" height={135} />
          <div>
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>Henüz kayıtlı veri yok!</h3>
            <p style={{ margin: 0, color: 'var(--ink-soft)', maxWidth: 420 }}>
              Bugün ekranında bir blok başlatıp bitirdiğinde veya uyku/alışkanlık kaydettiğinde burada rengârenk piksel grafiklerin belirecek. Acele yok, kendi ritminde!
            </p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 14 }}>
          {/* Piksel Halka Grafik */}
          <div className="pixel-card" style={{ padding: 16 }}>
            <h3 style={{ fontSize: 16, marginBottom: 12 }}>Zaman Dağılımı</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <svg width="130" height="130" viewBox="0 0 42 42" style={{ imageRendering: 'pixelated' }}>
                <circle cx="21" cy="21" r="15.9" fill="transparent" stroke="#F4ECF6" strokeWidth="6" />
                {(() => {
                  let offset = 25;
                  return segments.map((seg) => {
                    const pct = totalMin > 0 ? (seg.min / totalMin) * 100 : 0;
                    const el = (
                      <circle
                        key={seg.label}
                        cx="21"
                        cy="21"
                        r="15.9"
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth="6"
                        strokeDasharray={`${pct} ${100 - pct}`}
                        strokeDashoffset={offset}
                      />
                    );
                    offset -= pct;
                    return el;
                  });
                })()}
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                {segments.map((s) => (
                  <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 12, height: 12, background: s.color, border: '1.5px solid var(--ink)', display: 'inline-block' }} />
                    <span>{s.label}: <strong>{s.min} dk</strong></span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Çubuk Grafik */}
          <div className="pixel-card" style={{ padding: 16 }}>
            <h3 style={{ fontSize: 16, marginBottom: 12 }}>Günlük Odak Süresi (dk)</h3>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 130, paddingTop: 10 }}>
              {barData.map((b) => (
                <div key={b.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700 }}>{b.min > 0 ? b.min : ''}</span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 32,
                      height: `${Math.max(6, (b.min / maxBar) * 95)}%`,
                      background: 'var(--pink)',
                      border: '2px solid var(--ink)',
                      borderRadius: 2,
                    }}
                  />
                  <span style={{ fontSize: 10, color: 'var(--ink-soft)', fontWeight: 700 }}>
                    {formatDateTR(b.date).slice(0, 5)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Seri Listesi + Cezasız Ajan Rütbe & Rozet Defteri */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 14 }}>
        <div className="pixel-card" style={{ padding: 16 }}>
          <h3 style={{ fontSize: 16, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Flame size={16} color="#E482A8" /> Alışkanlık Serileri
          </h3>
          {habits.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Henüz alışkanlık eklenmedi.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {habits.map((h) => (
                <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700 }}>
                  <span>{h.icon} {h.title}</span>
                  <span>{calculateHabitStreak(h, habitLogs, today)} gün</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pixel-card" style={{ padding: 16, background: 'var(--butter-light)' }}>
          <h3 style={{ fontSize: 16, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Award size={16} /> Ajan Rütbesi: {rank}
          </h3>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginBottom: 10 }}>
            Kazanılan rozetler asla silinmez, ceza yok!
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {badges.map((b) => (
              <span
                key={b.id}
                className="pixel-card"
                style={{
                  padding: '4px 8px',
                  fontSize: 12,
                  fontWeight: 700,
                  background: b.earned ? '#FFFFFF' : 'rgba(255,255,255,0.45)',
                  opacity: b.earned ? 1 : 0.55,
                }}
              >
                {b.icon} {b.title}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
