import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, Plus, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import { playSoftChime } from '../utils/sound';

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ActiveTimerBar: React.FC = () => {
  const timeBlocks = usePlannerStore((s) => s.timeBlocks);
  const pauseBlockTimer = usePlannerStore((s) => s.pauseBlockTimer);
  const resumeBlockTimer = usePlannerStore((s) => s.resumeBlockTimer);
  const finishBlockTimer = usePlannerStore((s) => s.finishBlockTimer);
  const cancelBlockTimer = usePlannerStore((s) => s.cancelBlockTimer);
  const extendBlockTimer = usePlannerStore((s) => s.extendBlockTimer);
  const timerExpiredBlockId = usePlannerStore((s) => s.timerExpiredBlockId);
  const setTimerExpiredBlockId = usePlannerStore((s) => s.setTimerExpiredBlockId);
  const settings = useAppStore((s) => s.settings);

  const activeBlock = timeBlocks.find((b) => b.status === 'running' || b.status === 'paused');
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!activeBlock || activeBlock.status !== 'running') return;
    const interval = window.setInterval(() => {
      setTick((x) => x + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeBlock?.id, activeBlock?.status]);

  if (!activeBlock) return null;

  const extraElapsed =
    activeBlock.status === 'running' && activeBlock.timerStartedAt
      ? Math.max(0, Math.floor((Date.now() - new Date(activeBlock.timerStartedAt).getTime()) / 1000))
      : 0;
  const elapsedSeconds = activeBlock.accumulatedSeconds + extraElapsed;
  const targetSeconds = activeBlock.durationMin * 60;
  const remainingSeconds = Math.max(0, targetSeconds - elapsedSeconds);
  const progressPct = Math.min(100, Math.round((elapsedSeconds / Math.max(1, targetSeconds)) * 100));

  // Süre dolduğunda yumuşak ses + "Bitirdin mi?" sorusu
  if (
    activeBlock.status === 'running' &&
    remainingSeconds === 0 &&
    timerExpiredBlockId !== activeBlock.id
  ) {
    playSoftChime(settings.soundEnabled);
    setTimerExpiredBlockId(activeBlock.id);
  }

  return (
    <div
      className="pixel-card"
      data-category={activeBlock.category}
      style={{
        padding: '10px 14px',
        background: 'var(--cat-bg, var(--pink-light))',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              fontSize: 21,
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
              background: '#FFFFFF',
              padding: '2px 10px',
              border: '2px solid var(--ink)',
              borderRadius: 4,
            }}
          >
            {formatClock(remainingSeconds)}
          </span>
          <div>
            <div className="font-pixel" style={{ fontSize: 15 }}>
              {settings.questModeEnabled ? '⭐ Macera Sayacı: ' : '🔍 Aktif Görev: '}
              {activeBlock.title}
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-soft)', fontWeight: 700 }}>
              {activeBlock.status === 'running' ? 'Görev sürüyor...' : 'Duraklatıldı'} · Geçen:{' '}
              {Math.floor(elapsedSeconds / 60)} dk
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {activeBlock.status === 'running' ? (
            <button
              type="button"
              className="pixel-btn pixel-btn--butter"
              onClick={() => void pauseBlockTimer(activeBlock.id)}
            >
              <Pause size={15} />
              Duraklat
            </button>
          ) : (
            <button
              type="button"
              className="pixel-btn pixel-btn--blue"
              onClick={() => void resumeBlockTimer(activeBlock.id)}
            >
              <Play size={15} />
              Devam
            </button>
          )}
          <button
            type="button"
            className="pixel-btn pixel-btn--mint"
            onClick={() => void finishBlockTimer(activeBlock.id)}
          >
            <Check size={15} />
            Bitir
          </button>
          <button
            type="button"
            className="pixel-btn"
            onClick={() => void cancelBlockTimer(activeBlock.id)}
          >
            <X size={15} />
            Vazgeç
          </button>
        </div>
      </div>

      {settings.questModeEnabled && (
        <div
          style={{
            height: 10,
            background: '#FFFFFF',
            border: '2px solid var(--ink)',
            borderRadius: 3,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              background: 'var(--pink)',
              transition: 'width 0.5s ease',
            }}
          />
        </div>
      )}

      {timerExpiredBlockId === activeBlock.id && (
        <div
          className="pixel-card"
          style={{
            padding: '10px 12px',
            background: 'var(--butter-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <span className="font-pixel" style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={16} />
            Süre doldu! Bitirdin mi?
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="pixel-btn pixel-btn--mint"
              onClick={() => void finishBlockTimer(activeBlock.id)}
            >
              Evet, Bitir!
            </button>
            <button
              type="button"
              className="pixel-btn pixel-btn--lilac"
              onClick={() => void extendBlockTimer(activeBlock.id, 10)}
            >
              <Plus size={14} />
              +10 dk
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
