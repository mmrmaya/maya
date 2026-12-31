import React from 'react';
import { FolderOpen } from 'lucide-react';
import { t } from '../i18n';
import { formatDateLongTR, todayIso } from '../utils/date';
import { useAppStore } from '../store/useAppStore';

interface ScreenStageCardProps {
  title: string;
  description: string;
  accentColor: string;
  showGreeting?: boolean;
}

export const ScreenStageCard: React.FC<ScreenStageCardProps> = ({
  title,
  description,
  accentColor,
  showGreeting = false,
}) => {
  const userName = useAppStore((s) => s.settings.userName) || 'Ajan';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h1 style={{ fontSize: 26 }}>
            {showGreeting ? t('today.greetingMorning', { name: userName }) : title}
          </h1>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', fontWeight: 700 }}>
            {formatDateLongTR(todayIso())}
          </div>
        </div>
      </div>

      <div className="pixel-card" style={{ padding: 24, background: accentColor }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <FolderOpen size={22} />
          <h2 style={{ fontSize: 18 }}>{title}</h2>
        </div>
        <p style={{ margin: 0, fontSize: 15 }}>{description}</p>
      </div>
    </div>
  );
};
