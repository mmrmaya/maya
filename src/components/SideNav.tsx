import React from 'react';
import {
  BookLock,
  Calendar,
  CalendarDays,
  CalendarRange,
  FolderKanban,
  Sparkles,
  BarChart3,
  Image,
  Shirt,
  Settings,
} from 'lucide-react';
import { t } from '../i18n';
import type { NavScreen } from '../types/models';
import { MayaEmblem } from './MayaEmblem';

interface SideNavProps {
  activeScreen: NavScreen;
  onSelect: (screen: NavScreen) => void;
  onOpenQuickDump?: () => void;
}

const NAV_ITEMS: { id: NavScreen; labelKey: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'today', labelKey: 'nav.today', icon: Calendar },
  { id: 'week', labelKey: 'nav.week', icon: CalendarRange },
  { id: 'month', labelKey: 'nav.month', icon: CalendarDays },
  { id: 'projects', labelKey: 'nav.projects', icon: FolderKanban },
  { id: 'habits', labelKey: 'nav.habits', icon: Sparkles },
  { id: 'stats', labelKey: 'nav.stats', icon: BarChart3 },
  { id: 'board', labelKey: 'nav.board', icon: Image },
  { id: 'wardrobe', labelKey: 'nav.wardrobe', icon: Shirt },
  { id: 'settings', labelKey: 'nav.settings', icon: Settings },
];

export const SideNav: React.FC<SideNavProps> = ({ activeScreen, onSelect, onOpenQuickDump }) => {
  return (
    <nav className="side-nav" aria-label={t('app.title')}>
      <div className="side-nav__brand" title={t('app.title')} style={{ padding: 2, height: 54, background: 'var(--pink-light)' }}>
        <MayaEmblem size={46} title={t('app.title')} />
      </div>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeScreen === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`side-nav__item ${isActive ? 'side-nav__item--active' : ''}`}
            onClick={() => onSelect(item.id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon size={20} />
            <span>{t(item.labelKey)}</span>
          </button>
        );
      })}
      {onOpenQuickDump && (
        <button
          type="button"
          className="side-nav__item"
          onClick={onOpenQuickDump}
          title={t('common.quickDumpShortcut')}
          style={{ marginTop: 'auto', background: 'var(--butter-light)', borderColor: 'var(--ink)' }}
        >
          <BookLock size={18} />
          <span>Not</span>
        </button>
      )}
    </nav>
  );
};
