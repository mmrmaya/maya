import React from 'react';
import { PanelRightClose, PanelRightOpen, Search } from 'lucide-react';
import { t } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { getTimeOfDay } from '../utils/date';
import { MayaEmblem } from './MayaEmblem';

const TIME_LABELS: Record<ReturnType<typeof getTimeOfDay>, { label: string; bg: string }> = {
  morning: { label: 'Sabah güneşi', bg: '#FDF5DB' },
  day: { label: 'Aydınlık gün', bg: '#E4F2FC' },
  sunset: { label: 'Gün batımı', bg: '#FCE4EE' },
  night: { label: 'Yıldızlı gece', bg: '#EFE8FA' },
};

export const MayaRoomPreview: React.FC = () => {
  const roomCollapsed = useAppStore((s) => s.roomCollapsed);
  const toggleRoomCollapsed = useAppStore((s) => s.toggleRoomCollapsed);
  const settings = useAppStore((s) => s.settings);
  const outfit = useAppStore((s) => s.outfit);

  const timeOfDay = getTimeOfDay();
  const timeInfo = TIME_LABELS[timeOfDay];

  if (roomCollapsed) {
    return (
      <aside className="room-sidebar room-sidebar--collapsed">
        <button
          type="button"
          className="pixel-btn pixel-btn--pink"
          style={{ padding: '6px' }}
          onClick={toggleRoomCollapsed}
          title={t('room.expand')}
          aria-label={t('room.expand')}
        >
          <PanelRightOpen size={18} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="room-sidebar">
      <div className="room-sidebar__header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Search size={16} />
          <h3 style={{ fontSize: 15 }}>{t('room.title')}</h3>
        </div>
        <button
          type="button"
          className="pixel-btn pixel-btn--ghost"
          style={{ padding: '4px 6px' }}
          onClick={toggleRoomCollapsed}
          title={t('room.collapse')}
          aria-label={t('room.collapse')}
        >
          <PanelRightClose size={18} />
        </button>
      </div>

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12, flex: 1, overflowY: 'auto' }}>
        <div
          className="pixel-card"
          style={{
            background: timeInfo.bg,
            padding: 16,
            minHeight: 220,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              alignSelf: 'stretch',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--ink-soft)',
            }}
          >
            <span>Pencere: {timeInfo.label}</span>
            <span>✦ Üs aktif</span>
          </div>

          <div
            style={{
              width: 96,
              height: 112,
              background: '#FFFFFF',
              border: '2px solid var(--ink)',
              borderRadius: 4,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              boxShadow: '0 3px 0 var(--ink)',
            }}
          >
            <MayaEmblem size={68} title="Ajan Mim" />
            <span className="font-pixel" style={{ fontSize: 13 }}>
              Ajan Mim
            </span>
          </div>

          <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
            {settings.userName
              ? `Merhaba ${settings.userName}! Aşama 3'te piksel odam ve tüm animasyonlarım canlanacak.`
              : "Aşama 3'te 48×64 piksel Mim ve gizli üssü burada canlanacak."}
          </div>
        </div>

        <div className="pixel-card" style={{ padding: 12, background: 'var(--bg)' }}>
          <div className="font-pixel" style={{ fontSize: 13, marginBottom: 6 }}>
            Kayıtlı Ajan Profili
          </div>
          <div style={{ fontSize: 13, display: 'grid', gap: 4, color: 'var(--ink-soft)' }}>
            <div>• Mesai: {settings.wakeTime} – {settings.sleepTime}</div>
            <div>• Kıyafet: {outfit.topId}</div>
            <div>• Saç: {outfit.hairId} ({outfit.hairColorId})</div>
          </div>
        </div>
      </div>
    </aside>
  );
};
