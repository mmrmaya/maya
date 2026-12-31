import React, { useEffect, useState } from 'react';
import {
  Archive,
  BarChart3,
  BookLock,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarRange,
  Check,
  ClipboardList,
  CloudRain,
  Coins,
  Cookie,
  Droplets,
  FolderKanban,
  Gamepad2,
  Image,
  Mail,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings,
  Shirt,
  Sparkles,
  Volume2,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { t } from './i18n';
import { COOKIE_MESSAGES } from './i18n/cookieMessages';
import { useAppStore } from './store/useAppStore';
import { usePlannerStore } from './store/usePlannerStore';
import type { NavScreen } from './types/models';
import { formatDateTR, getDayShortTR, getIsoWeekday, minutesToTimeStr, todayIso } from './utils/date';
import { getAmbientKind, getAmbientVolume, playSoftChime, setAmbientSound, setAmbientVolume, type AmbientKind } from './utils/sound';
import { MayaEmblem } from './components/MayaEmblem';
import { MainRoomScene } from './maya/MainRoomScene';
import { MimLiveSprite } from './maya/MimLiveSprite';
import type { WeatherEffect } from './maya/WeatherOverlay';
import { ExtraFeaturesModals } from './components/ExtraFeaturesModals';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { CountdownWidget } from './components/CountdownWidget';
import { readJsonSetting, type DailyWellbeing } from './utils/agendaExtras';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { TodayScreen } from './screens/TodayScreen';
import { WeekScreen } from './screens/WeekScreen';
import { MonthScreen } from './screens/MonthScreen';
import { ProjectsScreen } from './screens/ProjectsScreen';
import { HabitsScreen } from './screens/HabitsScreen';
import { StatsScreen } from './screens/StatsScreen';
import { BoardScreen } from './screens/BoardScreen';
import { WardrobeScreen } from './screens/WardrobeScreen';
import { CultureScreen } from './screens/CultureScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { QuickDumpModal } from './components/QuickDumpModal';
import { MorningNightModals } from './components/MorningNightModals';
import { ConfettiBurst } from './components/ConfettiBurst';

const MOOD_LIST = [
  { id: 1, icon: '🌧️', label: 'Yorgun' },
  { id: 2, icon: '☁️', label: 'Sakin' },
  { id: 3, icon: '🌤️', label: 'İyi' },
  { id: 4, icon: '🌷', label: 'Neşeli · Gururlu' },
  { id: 5, icon: '✨', label: 'Harika' },
];

const AMBIENT_LIST: { id: AmbientKind; label: string }[] = [
  { id: 'off', label: 'Sessiz' },
  { id: 'rain', label: 'Yağmur' },
  { id: 'lofi', label: 'Lofi Kafe' },
  { id: 'piano', label: 'Piyano' },
  { id: 'library', label: 'Kütüphane' },
  { id: 'typewriter', label: 'Daktilo' },
  { id: 'fireplace', label: 'Şömine' },
  { id: 'night', label: 'Gece' },
];

const WEATHER_LIST: { id: WeatherEffect; label: string }[] = [
  { id: 'none', label: 'Açık' },
  { id: 'rain', label: '🌧️' },
  { id: 'sakura', label: '🌸' },
  { id: 'snow', label: '❄️' },
  { id: 'sparkles', label: '✦' },
];

function HeartMeter({ filled, total = 5 }: { filled: number; total?: number }) {
  return (
    <span style={{ display: 'inline-flex', gap: 2, fontSize: 13, lineHeight: 1 }}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} style={{ color: i < filled ? '#E85D95' : '#DEC8DA' }}>
          {i < filled ? '♥' : '♡'}
        </span>
      ))}
    </span>
  );
}

function formatClockMMSS(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export const App: React.FC = () => {
  const isReady = useAppStore((s) => s.isReady);
  const settings = useAppStore((s) => s.settings);
  const outfit = useAppStore((s) => s.outfit);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const loaded = usePlannerStore((s) => s.loaded);
  const loadAll = usePlannerStore((s) => s.loadAll);
  const tasks = usePlannerStore((s) => s.tasks);
  const timeBlocks = usePlannerStore((s) => s.timeBlocks);
  const habits = usePlannerStore((s) => s.habits);
  const habitLogs = usePlannerStore((s) => s.habitLogs);
  const sleepLogs = usePlannerStore((s) => s.sleepLogs);
  const dayJournals = usePlannerStore((s) => s.dayJournals);
  const mimState = usePlannerStore((s) => s.mimState);
  const toggleTask = usePlannerStore((s) => s.toggleTask);
  const toggleHabitForDate = usePlannerStore((s) => s.toggleHabitForDate);
  const startBlockTimer = usePlannerStore((s) => s.startBlockTimer);
  const pauseBlockTimer = usePlannerStore((s) => s.pauseBlockTimer);
  const finishBlockTimer = usePlannerStore((s) => s.finishBlockTimer);
  const startQuickFocus = usePlannerStore((s) => s.startQuickFocus);
  const saveDayJournal = usePlannerStore((s) => s.saveDayJournal);
  const undoToast = usePlannerStore((s) => s.undoToast);
  const clearUndoToast = usePlannerStore((s) => s.clearUndoToast);
  const setQuickDumpOpen = usePlannerStore((s) => s.setQuickDumpOpen);
  const quickDumpOpen = usePlannerStore((s) => s.quickDumpOpen);
  const setMorningModalOpen = usePlannerStore((s) => s.setMorningModalOpen);
  const setNightModalOpen = usePlannerStore((s) => s.setNightModalOpen);
  const waterByDate = usePlannerStore((s) => s.waterByDate);
  const setWaterCups = usePlannerStore((s) => s.setWaterCups);
  const timeCapsules = usePlannerStore((s) => s.timeCapsules);

  // null = Ana Oda Ekranı; seçiliyse o ekran piksel pencere olarak açılır
  const [openOverlay, setOpenOverlay] = useState<NavScreen | null>(null);
  const [nowClock, setNowClock] = useState(new Date());
  const [cookiePopup, setCookiePopup] = useState<string | null>(null);
  const [ambient, setAmbient] = useState<AmbientKind>(getAmbientKind());
  const [ambientVol, setAmbientVol] = useState<number>(getAmbientVolume());
  const [weather, setWeather] = useState<WeatherEffect>('none');
  const [moodPickerOpen, setMoodPickerOpen] = useState(false);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [capsulesOpen, setCapsulesOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [miniMode, setMiniMode] = useState(false);
  const [giftPopup, setGiftPopup] = useState<{ coins: number; streak: number } | null>(null);
  const [reminderBlock, setReminderBlock] = useState<{ id: string; title: string } | null>(null);
  const [remindedIds, setRemindedIds] = useState<Record<string, boolean>>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [pomoMode, setPomoMode] = useState(true);

  const toggleMiniMode = async () => {
    const next = !miniMode;
    setMiniMode(next);
    if (window.electronAPI?.setMiniMode) {
      await window.electronAPI.setMiniMode(next);
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        await bootstrap();
        loadAll();
      } catch (err) {
        setBootError(err instanceof Error ? err.message : String(err));
      }
    })();
  }, [bootstrap, loadAll]);

  useEffect(() => {
    const id = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Masaüstü Nazik Hatırlatıcı (bloğun saati gelince kırmızı uyarısız yumuşak davet!)
  useEffect(() => {
    if (!settings.notificationsEnabled) return;
    const todayStr = todayIso();
    const curMin = nowClock.getHours() * 60 + nowClock.getMinutes();
    const due = timeBlocks.find(
      (b) => b.date === todayStr && b.status === 'planned' && b.startMinute === curMin && !remindedIds[b.id]
    );
    if (due) {
      setRemindedIds((prev) => ({ ...prev, [due.id]: true }));
      setReminderBlock({ id: due.id, title: due.title });
      playSoftChime(settings.soundEnabled);
    }
  }, [nowClock, timeBlocks, settings.notificationsEnabled, settings.soundEnabled, remindedIds]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickDumpOpen(!quickDumpOpen);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else if (openOverlay) setOpenOverlay(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickDumpOpen, setQuickDumpOpen, openOverlay, searchOpen]);

  if (bootError) {
    return (
      <div style={{ height: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: 16 }}>
        <div className="pixel-card" style={{ padding: '20px 24px', maxWidth: 360, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="font-pixel" style={{ fontSize: 16 }}>Veritabanı başlatılamadı</span>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', wordBreak: 'break-word' }}>{bootError}</div>
          <button type="button" className="pixel-btn pixel-btn--pink" onClick={() => window.location.reload()}>
            Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  if (!isReady || !loaded) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
        <div className="pixel-card" style={{ padding: '20px 28px' }}>
          <span className="font-pixel" style={{ fontSize: 18 }}>✦ {t('app.loading')}</span>
        </div>
      </div>
    );
  }

  if (!settings.onboardingCompleted) {
    return <OnboardingScreen />;
  }

  const today = todayIso();
  const lastGiftDate = (settings.monthlyIntentions as Record<string, string>).__dailyGiftDate ?? '';
  const giftStreak = Number((settings.monthlyIntentions as Record<string, string>).__dailyGiftStreak ?? '0');
  const canClaimGift = lastGiftDate !== today;

  const claimDailyGift = async () => {
    if (!canClaimGift) {
      setGiftPopup({ coins: 0, streak: giftStreak });
      return;
    }
    const nextStreak = (giftStreak % 7) + 1;
    const coins = nextStreak === 7 ? 50 : 15;
    playSoftChime(settings.soundEnabled);
    await updateSettings({
      starsBalance: settings.starsBalance + coins,
      monthlyIntentions: {
        ...settings.monthlyIntentions,
        __dailyGiftDate: today,
        __dailyGiftStreak: String(nextStreak),
      },
    });
    setGiftPopup({ coins, streak: nextStreak });
  };

  const todayWater = waterByDate[today] ?? 0;
  const hasReadyCapsule = timeCapsules.some((c) => !c.isOpened && c.openDate <= today);
  const todayTasks = tasks.filter((x) => x.scheduledDate === today);
  const doneTasksCount = todayTasks.filter((x) => x.isCompleted).length;
  const todayDoneHabits = habits.filter((h) => habitLogs.some((l) => l.habitId === h.id && l.date === today)).length;
  const todaySleep = sleepLogs.find((s) => s.date === today);
  const todayJournal = dayJournals.find((j) => j.date === today);
  const currentMood = MOOD_LIST.find((m) => m.id === (todayJournal?.mood ?? 4)) ?? MOOD_LIST[3];

  // Kalpli bar hesapları (0..5)
  const taskHearts = todayTasks.length ? Math.round((doneTasksCount / todayTasks.length) * 5) : 0;
  const habitHearts = habits.length ? Math.round((todayDoneHabits / habits.length) * 5) : 0;
  const sleepHearts = todaySleep ? Math.min(5, Math.round((todaySleep.durationMin / 480) * 5)) : 0;

  // Cezasız Seviye & XP hesabı
  const totalXp =
    tasks.filter((x) => x.isCompleted).length * 15 +
    timeBlocks.filter((b) => b.status === 'completed').length * 30 +
    habitLogs.length * 10 +
    sleepLogs.length * 15;
  const level = Math.floor(totalXp / 100) + 1;
  const xpInLevel = totalXp % 100;

  // Aktif veya sıradaki blok ("Şu An")
  const activeBlock =
    timeBlocks.find((b) => b.status === 'running' || b.status === 'paused') ??
    timeBlocks.find((b) => b.date === today && b.status === 'planned') ??
    null;

  let displaySeconds = activeBlock ? activeBlock.durationMin * 60 : 25 * 60;
  let isRunning = false;
  if (activeBlock && (activeBlock.status === 'running' || activeBlock.status === 'paused')) {
    isRunning = activeBlock.status === 'running';
    const extra =
      isRunning && activeBlock.timerStartedAt
        ? Math.max(0, Math.floor((nowClock.getTime() - new Date(activeBlock.timerStartedAt).getTime()) / 1000))
        : 0;
    displaySeconds = Math.max(0, activeBlock.durationMin * 60 - (activeBlock.accumulatedSeconds + extra));
  }

  const sceneLabelMap: Record<typeof mimState, string> = {
    idle: 'Gizli Üs · Nöbette',
    sleep: 'Yatak Odası · Uyuyor',
    wake: 'Yatak Odası · Günaydın!',
    work: `Çalışma Masası · ${activeBlock?.title ?? 'Odak'}`,
    study: `Ders Köşesi · ${activeBlock?.title ?? 'Okuma'}`,
    cook: `Mutfak · ${activeBlock?.title ?? 'Yemek'}`,
    sport: `Spor Köşesi · ${activeBlock?.title ?? 'Egzersiz'}`,
    swim: `Mini Havuz · ${activeBlock?.title ?? 'Yüzme'}`,
    rest: 'Dinlenme · Çay Molası',
    celebrate: 'Gizli Üs · Harikasın! ✨',
  };

  const handleOpenCookie = async () => {
    const daySeed = Number(today.replace(/-/g, ''));
    const msg = COOKIE_MESSAGES[daySeed % COOKIE_MESSAGES.length];
    if (settings.lastCookieDate !== today) {
      await updateSettings({ lastCookieDate: today });
      playSoftChime(settings.soundEnabled);
    }
    setCookiePopup(msg);
  };

  const timeStr = `${String(nowClock.getHours()).padStart(2, '0')}:${String(nowClock.getMinutes()).padStart(2, '0')}`;
  const weekdayShort = getDayShortTR(getIsoWeekday(today) - 1);

  const OVERLAY_TITLES: Record<NavScreen, string> = {
    today: '📋 Yapılacaklar & Zaman Çizelgesi',
    week: '🌈 Haftalık Plan',
    month: '📅 Aylık Takvim',
    projects: '📁 Projeler',
    habits: '🌱 Alışkanlıklar & Uyku',
    stats: '📊 İstatistikler & Ajan Rütbesi',
    board: '🖼️ Hayal Panosu',
    wardrobe: '🎀 Dolap & Evcil Hayvan Mağazası',
    culture: '📚 Kültür Köşesi (Kitap · Dizi/Film · Anime · Manga)',
    settings: '⚙️ Ayarlar',
  };

  const renderOverlayContent = (screen: NavScreen) => {
    switch (screen) {
      case 'today': return <TodayScreen />;
      case 'week': return <WeekScreen />;
      case 'month': return <MonthScreen />;
      case 'projects': return <ProjectsScreen />;
      case 'habits': return <HabitsScreen />;
      case 'stats': return <StatsScreen />;
      case 'board': return <BoardScreen />;
      case 'wardrobe': return <WardrobeScreen />;
      case 'culture': return <CultureScreen />;
      case 'settings': return <SettingsScreen />;
    }
  };

  if (miniMode) {
    return (
      <div
        style={{
          height: '100vh',
          width: '100vw',
          background: 'var(--bg)',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            WebkitAppRegion: 'drag',
          } as React.CSSProperties}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
            {window.electronAPI?.isElectron && (
              <button
                type="button"
                className="cozy-win-btn cozy-win-btn--close"
                style={{ width: 20, height: 20, fontSize: 10 }}
                onClick={() => void window.electronAPI?.windowClose?.()}
                title="Kapat"
              >
                ✕
              </button>
            )}
            <span className="font-pixel" style={{ fontSize: 13 }}>♥ Ajan Mim</span>
          </div>
          <button
            type="button"
            className="pixel-btn pixel-btn--lilac"
            style={{ padding: '3px 8px', fontSize: 11.5, WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            onClick={() => void toggleMiniMode()}
          >
            <Maximize2 size={12} /> Büyüt
          </button>
        </div>

        <MimLiveSprite outfit={outfit} state={mimState} height={145} />

        <div style={{ fontWeight: 800, fontSize: 13, textAlign: 'center' }}>
          {activeBlock ? activeBlock.title : 'Hızlı Odak'}
        </div>

        <div
          style={{
            width: '100%',
            textAlign: 'center',
            fontSize: 26,
            fontWeight: 800,
            fontVariantNumeric: 'tabular-nums',
            background: '#FFF',
            border: '2px solid var(--ink)',
            borderRadius: 4,
            padding: '2px 0',
          }}
        >
          {formatClockMMSS(displaySeconds)}
        </div>

        <div style={{ display: 'flex', gap: 6, width: '100%' }}>
          {activeBlock ? (
            <>
              <button
                type="button"
                className="pixel-btn pixel-btn--pink"
                style={{ flex: 1 }}
                onClick={() =>
                  isRunning ? void pauseBlockTimer(activeBlock.id) : void startBlockTimer(activeBlock.id)
                }
              >
                {isRunning ? <Pause size={15} /> : <Play size={15} />}
              </button>
              <button
                type="button"
                className="pixel-btn pixel-btn--mint"
                style={{ flex: 1 }}
                onClick={() => void finishBlockTimer(activeBlock.id)}
              >
                <Check size={15} /> Bitti
              </button>
            </>
          ) : (
            <button
              type="button"
              className="pixel-btn pixel-btn--pink"
              style={{ width: '100%' }}
              onClick={() => void startQuickFocus('Hızlı Odak Görevi', 'work', 25)}
            >
              <Zap size={14} /> 25 dk Başlat
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="cozy-frame">
      {/* 1. ÜST RETRO BAR: Özel Sol Pencere Düğmeleri · Tarih · ♥ MİM'İN ODASI ♥ · Araçlar & Saat */}
      <header className="cozy-topbar">
        <div className="cozy-topbar__left">
          {window.electronAPI?.isElectron && (
            <div className="cozy-win-controls">
              <button
                type="button"
                className="cozy-win-btn cozy-win-btn--close"
                onClick={() => void window.electronAPI?.windowClose?.()}
                title="Uygulamayı kapat"
                aria-label="Kapat"
              >
                ✕
              </button>
              <button
                type="button"
                className="cozy-win-btn cozy-win-btn--min"
                onClick={() => void window.electronAPI?.windowMinimize?.()}
                title="Simge durumuna küçült"
                aria-label="Küçült"
              >
                —
              </button>
              <button
                type="button"
                className="cozy-win-btn cozy-win-btn--max"
                onClick={() => void window.electronAPI?.windowToggleMaximize?.()}
                title="Tam ekran / Normal boyut"
                aria-label="Büyüt"
              >
                ✦
              </button>
            </div>
          )}
          <span className="cozy-badge-muted">TARİH</span>
          <span style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
            {formatDateTR(today).slice(0, 5)} {weekdayShort}
          </span>
        </div>

        <div className="cozy-topbar__center">
          <MayaEmblem size={24} />
          <span className="font-pixel" style={{ fontSize: 17, letterSpacing: '0.08em' }}>
            ♥ {(settings.userName || "MİM'İN ODASI").toLocaleUpperCase('tr-TR')} ♥
          </span>
        </div>

        <div className="cozy-topbar__right">
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '3px 7px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
            onClick={() => setSearchOpen(true)}
            title="Hızlı Arama & #Etiketler (Ctrl+F)"
          >
            <Search size={13} /> Ara
          </button>
          <button
            type="button"
            className={`pixel-btn ${canClaimGift ? 'pixel-btn--pink' : ''}`}
            style={{ padding: '3px 7px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
            onClick={() => void claimDailyGift()}
            title={canClaimGift ? 'Günlük Sürpriz Ajan Hediyeni Aç (+15 🪙)!' : 'Günlük hediye alındı'}
          >
            🎁 {canClaimGift ? 'Hediye!' : `${giftStreak}/7`}
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--mint"
            style={{ padding: '3px 7px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
            onClick={() => setBreathingOpen(true)}
            title="1 Dakikalık Nefes & Göz Molası"
          >
            <Wind size={13} /> Nefes
          </button>
          <button
            type="button"
            className={`pixel-btn ${hasReadyCapsule ? 'pixel-btn--pink' : ''}`}
            style={{ padding: '3px 7px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
            onClick={() => setCapsulesOpen(true)}
            title="Zaman Kapsülü (Geleceğe Mektup)"
          >
            <Mail size={13} /> {hasReadyCapsule ? 'Mektup!' : 'Kapsül'}
          </button>
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '3px 7px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
            onClick={() => setArchiveOpen(true)}
            title="Geçmiş Ajan Raporları Arşivi"
          >
            <Archive size={13} /> Arşiv
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--butter"
            style={{ padding: '3px 7px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
            onClick={() => void handleOpenCookie()}
            title="Günün Kurabiye Kavanozu"
          >
            <Cookie size={13} />
          </button>
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '3px 7px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
            onClick={() => setQuickDumpOpen(true)}
            title="Gizli Not Defteri (Ctrl+K)"
          >
            <BookLock size={13} />
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--lilac desktop-only"
            style={{ padding: '3px 7px', fontSize: 11.5, boxShadow: '0 2px 0 var(--ink)' }}
            onClick={() => void toggleMiniMode()}
            title="Masaüstü Mini Mod (Her Zaman Üstte)"
          >
            <Minimize2 size={13} />
          </button>
          <span style={{ fontSize: 14.5, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{timeStr}</span>
        </div>
      </header>

      {/* 2. KALPLİ DURUM ÇUBUĞU + PROJELER/PANO/İSTATİSTİK + SV/XP */}
      <div className="cozy-hud">
        <div className="cozy-hearts-grid">
          <button type="button" className="cozy-heart-row" onClick={() => setOpenOverlay('today')}>
            <span className="cozy-heart-label">Görevler</span>
            <HeartMeter filled={taskHearts} />
            <span className="cozy-heart-val">{doneTasksCount}/{todayTasks.length}</span>
          </button>
          <button type="button" className="cozy-heart-row" onClick={() => setOpenOverlay('habits')}>
            <span className="cozy-heart-label">Alışkanlık</span>
            <HeartMeter filled={habitHearts} />
            <span className="cozy-heart-val">{todayDoneHabits}/{habits.length}</span>
          </button>
          <button type="button" className="cozy-heart-row" onClick={() => setMorningModalOpen(true)}>
            <span className="cozy-heart-label">Uyku</span>
            <HeartMeter filled={sleepHearts} />
            <span className="cozy-heart-val">
              {todaySleep ? `${Math.floor(todaySleep.durationMin / 60)}sa ${todaySleep.durationMin % 60}dk` : 'Gir'}
            </span>
          </button>
        </div>

        <div className="cozy-hud-actions">
          <button type="button" className="pixel-btn pixel-btn--pink" style={{ padding: '6px 10px', fontSize: 12.5 }} onClick={() => setOpenOverlay('culture')}>
            <BookMarked size={14} /> Kültür
          </button>
          <button type="button" className="pixel-btn" style={{ padding: '6px 10px', fontSize: 12.5 }} onClick={() => setOpenOverlay('projects')}>
            <FolderKanban size={14} /> Projeler
          </button>
          <button type="button" className="pixel-btn" style={{ padding: '6px 10px', fontSize: 12.5 }} onClick={() => setOpenOverlay('board')}>
            <Image size={14} /> Pano
          </button>
          <button type="button" className="pixel-btn" style={{ padding: '6px 10px', fontSize: 12.5 }} onClick={() => setOpenOverlay('stats')}>
            <BarChart3 size={14} /> İstatistik
          </button>

          <button
            type="button"
            className="pixel-btn pixel-btn--butter"
            style={{ padding: '5px 10px', fontSize: 13 }}
            onClick={() => setOpenOverlay('wardrobe')}
            title="Mim Coin bakiyen — Dolap & Evcil Hayvan Mağazasında harca!"
          >
            <Coins size={14} color="#A66D1E" /> {settings.starsBalance} 🪙
          </button>

          <div className="cozy-xp-box" title="Görev, blok ve alışkanlık bitirdikçe XP kazanırsın!">
            <span className="font-pixel" style={{ fontSize: 16 }}>
              SV. {String(level).padStart(2, '0')}
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div className="cozy-xp-track">
                <div className="cozy-xp-fill" style={{ width: `${xpInLevel}%` }} />
              </div>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-soft)' }}>
                XP {totalXp}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. ANA SAHNE: SOL BÜYÜK PİKSEL ODA + SAĞ ANLIK GÖREV PANELİ */}
      <div className="cozy-stage">
        <div className="cozy-stage__room">
          <MainRoomScene
            onNavigate={(scr) => setOpenOverlay(scr)}
            onOpenCookie={() => void handleOpenCookie()}
            onOpenCapsules={() => setCapsulesOpen(true)}
            hasReadyCapsule={hasReadyCapsule}
            weather={weather}
            activeLabel={sceneLabelMap[mimState]}
            activeClockText={isRunning ? formatClockMMSS(displaySeconds) : null}
          />
        </div>

        <aside className="cozy-stage__right">
          {/* KART 1: Şu An (Up now) */}
          <div className="pixel-card" style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="font-pixel" style={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>Şu an</span>
              {activeBlock && (
                <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontWeight: 700 }}>
                  {minutesToTimeStr(activeBlock.startMinute)}–{minutesToTimeStr(activeBlock.startMinute + activeBlock.durationMin)}
                </span>
              )}
            </div>

            <div style={{ fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {activeBlock ? `🔍 ${activeBlock.title}` : '✨ Hızlı Odak Görevi'}
            </div>

            <div
              style={{
                textAlign: 'center',
                fontSize: 28,
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                background: 'var(--bg)',
                border: '2px solid var(--ink)',
                borderRadius: 4,
                padding: '4px 0',
                letterSpacing: '0.04em',
              }}
            >
              {formatClockMMSS(displaySeconds)}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className={`pixel-btn ${pomoMode ? 'pixel-btn--butter' : ''}`}
                style={{ padding: '2px 7px', fontSize: 11, boxShadow: '0 2px 0 var(--ink)' }}
                onClick={() => setPomoMode((v) => !v)}
                title="Pomodoro modu: 25 dk çalışma bitince 5 dk otomatik mola önerir"
              >
                🍅 Pomodoro 25/5 {pomoMode ? 'Açık' : 'Kapalı'}
              </button>
              <span style={{ fontSize: 11.5, fontWeight: 700 }}>
                🍅 ×{readJsonSetting<DailyWellbeing>(settings.monthlyIntentions, `__wellbeing_${today}`, { gratitude: ['', '', ''], caffeine: 0, steps: 0, pomodoros: 0 }).pomodoros}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              {activeBlock ? (
                <>
                  <button
                    type="button"
                    className="pixel-btn pixel-btn--pink"
                    style={{ padding: '7px 12px' }}
                    onClick={() =>
                      isRunning ? void pauseBlockTimer(activeBlock.id) : void startBlockTimer(activeBlock.id)
                    }
                    title={isRunning ? 'Duraklat' : 'Göreve çık'}
                  >
                    {isRunning ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                  <button
                    type="button"
                    className="pixel-btn"
                    style={{ flex: 1, fontSize: 13 }}
                    onClick={async () => {
                      const wasRest = activeBlock.category === 'rest';
                      await finishBlockTimer(activeBlock.id);
                      if (pomoMode && !wasRest) {
                        const wbKey = `__wellbeing_${today}`;
                        const cur = readJsonSetting<DailyWellbeing>(settings.monthlyIntentions, wbKey, {
                          gratitude: ['', '', ''],
                          caffeine: 0,
                          steps: 0,
                          pomodoros: 0,
                        });
                        await updateSettings({
                          monthlyIntentions: {
                            ...settings.monthlyIntentions,
                            [wbKey]: JSON.stringify({ ...cur, pomodoros: cur.pomodoros + 1 }),
                          },
                        });
                        await startQuickFocus('☕ 5 dk Pomodoro Molası', 'rest', 5);
                      }
                    }}
                  >
                    <Check size={15} /> Bitti
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="pixel-btn pixel-btn--pink"
                  style={{ flex: 1, fontSize: 13 }}
                  onClick={() => void startQuickFocus(pomoMode ? '🍅 Pomodoro Odağı' : 'Hızlı Odak Görevi', 'work', 25)}
                >
                  <Zap size={15} /> {pomoMode ? '🍅 Pomodoro (25 dk)' : 'Göreve Çık (25 dk)'}
                </button>
              )}
            </div>
          </div>

          {/* KART 2: Bugünün Görev Dosyaları + Görev Modu */}
          <div className="pixel-card" style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => setOpenOverlay('today')}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'var(--font-pixel)', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}
              >
                Bugün {doneTasksCount}/{todayTasks.length} ›
              </button>
              <button
                type="button"
                onClick={() => void updateSettings({ questModeEnabled: !settings.questModeEnabled })}
                style={{
                  background: settings.questModeEnabled ? '#4B3A55' : 'var(--lilac-light)',
                  color: settings.questModeEnabled ? '#FFF6F9' : 'var(--ink)',
                  border: '2px solid var(--ink)',
                  borderRadius: 4,
                  padding: '2px 7px',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Gamepad2 size={12} /> Görev Modu
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, overflowY: 'auto', flex: 1 }}>
              {todayTasks.length === 0 ? (
                <button
                  type="button"
                  className="pixel-btn pixel-btn--lilac"
                  style={{ fontSize: 12, marginTop: 6 }}
                  onClick={() => setOpenOverlay('today')}
                >
                  + İlk görev dosyasını ekle
                </button>
              ) : (
                todayTasks.slice(0, 5).map((task) => (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 12.5,
                      padding: '3px 4px',
                      borderRadius: 4,
                      background: task.isCompleted ? 'var(--mint-light)' : 'transparent',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={task.isCompleted}
                      onChange={() => void toggleTask(task.id)}
                      style={{ width: 15, height: 15, accentColor: '#4B3A55', cursor: 'pointer' }}
                    />
                    <span
                      style={{
                        flex: 1,
                        minWidth: 0,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        fontWeight: 700,
                        textDecoration: task.isCompleted ? 'line-through' : 'none',
                        color: task.isCompleted ? 'var(--ink-soft)' : 'var(--ink)',
                      }}
                    >
                      {task.title}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{task.durationMin}dk</span>
                    {!task.isCompleted && (
                      <button
                        type="button"
                        onClick={() => void startQuickFocus(task.title, task.category, task.durationMin)}
                        title="Hemen başlat"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: 'var(--ink)' }}
                      >
                        <Play size={11} />
                      </button>
                    )}
                  </div>
                ))
              )}
              {todayTasks.length > 5 && (
                <button
                  type="button"
                  onClick={() => setOpenOverlay('today')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11.5, fontWeight: 700, color: 'var(--ink-soft)' }}
                >
                  +{todayTasks.length - 5} görev daha...
                </button>
              )}
            </div>
          </div>

          {/* KART 3: Bugünün Alışkanlıkları + Odak Radyosu */}
          <div className="pixel-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
            <button
              type="button"
              onClick={() => setOpenOverlay('habits')}
              style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', fontFamily: 'var(--font-pixel)', fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' }}
            >
              Alışkanlıklar {todayDoneHabits}/{habits.length} ›
            </button>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {habits.length === 0 ? (
                <button
                  type="button"
                  className="pixel-btn pixel-btn--mint"
                  style={{ fontSize: 11.5, padding: '4px 8px' }}
                  onClick={() => setOpenOverlay('habits')}
                >
                  + Alışkanlık ekle
                </button>
              ) : (
                habits.slice(0, 6).map((h) => {
                  const done = habitLogs.some((l) => l.habitId === h.id && l.date === today);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => void toggleHabitForDate(h.id, today)}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 4,
                        border: '2px solid var(--ink)',
                        background: done ? 'var(--pink)' : '#FFFFFF',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        color: 'var(--ink)',
                      }}
                    >
                      {h.icon} {h.title}
                    </button>
                  );
                })
              )}
            </div>

            {/* 8 Piksel Su Bardağı Takipçisi */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px dashed var(--lilac)', paddingTop: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Droplets size={13} color="#5DA5DE" /> Su {todayWater}/8
              </span>
              <div style={{ display: 'flex', gap: 3 }}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => void setWaterCups(today, todayWater === n ? n - 1 : n)}
                    title={`${n}. su bardağı`}
                    style={{
                      width: 17,
                      height: 19,
                      borderRadius: 3,
                      border: '1.5px solid var(--ink)',
                      background: n <= todayWater ? '#AFD4F0' : '#FFFFFF',
                      cursor: 'pointer',
                      padding: 0,
                      fontSize: 10,
                    }}
                  >
                    {n <= todayWater ? '💧' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Mini Odak Radyosu + Oda Atmosfer Efektleri */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', borderTop: '1px dashed var(--lilac)', paddingTop: 6 }}>
              <Volume2 size={13} />
              {AMBIENT_LIST.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setAmbient(a.id);
                    setAmbientSound(a.id, ambientVol);
                    if (a.id === 'rain') setWeather('rain');
                    else if (a.id === 'off' && weather === 'rain') setWeather('none');
                  }}
                  style={{
                    padding: '2px 6px',
                    fontSize: 10.5,
                    fontWeight: 700,
                    borderRadius: 3,
                    border: '1.5px solid var(--ink)',
                    background: ambient === a.id ? 'var(--mint)' : '#FFF',
                    cursor: 'pointer',
                  }}
                >
                  {a.label}
                </button>
              ))}
              {ambient !== 'off' && (
                <input
                  type="range"
                  min={5}
                  max={80}
                  value={Math.round(ambientVol * 100)}
                  onChange={(e) => {
                    const v = Number(e.target.value) / 100;
                    setAmbientVol(v);
                    setAmbientVolume(v);
                  }}
                  title="Ses seviyesi"
                  style={{ width: 64, accentColor: '#4B3A55', cursor: 'pointer' }}
                />
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              <CloudRain size={13} />
              {WEATHER_LIST.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWeather(w.id)}
                  style={{
                    padding: '1px 6px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 3,
                    border: '1.5px solid var(--ink)',
                    background: weather === w.id ? 'var(--pink-light)' : '#FFF',
                    cursor: 'pointer',
                  }}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* 4. HİSSEDİLEN (MOOD) ŞERİDİ */}
      <div className="cozy-feeling-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="cozy-badge-pink">HİSSEDİLEN</span>
          <button
            type="button"
            onClick={() => setMoodPickerOpen((v) => !v)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}
          >
            Bugünkü ruh hali: {currentMood.icon} {currentMood.label}
          </button>
          {moodPickerOpen && (
            <div style={{ display: 'inline-flex', gap: 4 }}>
              {MOOD_LIST.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={async () => {
                    await saveDayJournal(today, m.id, todayJournal?.note ?? '', todayJournal?.dayEnded ?? false);
                    setMoodPickerOpen(false);
                  }}
                  style={{
                    border: '1.5px solid var(--ink)',
                    borderRadius: 4,
                    background: m.id === currentMood.id ? 'var(--pink-light)' : '#FFF',
                    padding: '1px 6px',
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  {m.icon}
                </button>
              ))}
            </div>
          )}
          <CountdownWidget compact />
        </div>
        <span style={{ color: '#E85D95', fontSize: 14 }}>♥</span>
      </div>

      {/* 5. ALT BÜYÜK PİKSEL MENÜ ÇUBUĞU (7 Sekme) */}
      <nav className="cozy-bottom-dock">
        <button type="button" className="cozy-dock-btn" onClick={() => setOpenOverlay('today')}>
          <ClipboardList size={20} color="#9D83D4" />
          <span>Yapılacaklar</span>
        </button>
        <button type="button" className="cozy-dock-btn" onClick={() => setOpenOverlay('habits')}>
          <Sparkles size={20} color="#E85D95" />
          <span>Alışkanlık</span>
        </button>
        <button type="button" className="cozy-dock-btn" onClick={() => setOpenOverlay('week')}>
          <CalendarRange size={20} color="#6AAEE0" />
          <span>Hafta</span>
        </button>
        <button type="button" className="cozy-dock-btn" onClick={() => setOpenOverlay('month')}>
          <Calendar size={20} color="#E482A8" />
          <span>Takvim</span>
        </button>
        <button type="button" className="cozy-dock-btn" onClick={() => setNightModalOpen(true)}>
          <BookOpen size={20} color="#7CB894" />
          <span>Ajan Raporu</span>
        </button>
        <button type="button" className="cozy-dock-btn" onClick={() => setOpenOverlay('wardrobe')}>
          <Shirt size={20} color="#E85D95" />
          <span>Dolap</span>
        </button>
        <button type="button" className="cozy-dock-btn" onClick={() => setOpenOverlay('settings')}>
          <Settings size={20} color="#7B6A86" />
          <span>Ayarlar</span>
        </button>
      </nav>

      {/* AÇILIR PİKSEL PENCERE (Alt/Üst Sekmeler için) */}
      {openOverlay && (
        <div className="cozy-overlay-backdrop" onClick={() => setOpenOverlay(null)}>
          <div className="cozy-overlay-window pixel-card" onClick={(e) => e.stopPropagation()}>
            <div className="cozy-overlay-header">
              <span className="font-pixel" style={{ fontSize: 16 }}>
                {OVERLAY_TITLES[openOverlay]}
              </span>
              <button
                type="button"
                className="pixel-btn pixel-btn--pink"
                style={{ padding: '4px 10px', fontSize: 12.5, WebkitAppRegion: 'no-drag' } as React.CSSProperties}
                onClick={() => setOpenOverlay(null)}
              >
                <X size={15} /> Odaya Dön
              </button>
            </div>
            <div className="cozy-overlay-body">{renderOverlayContent(openOverlay)}</div>
          </div>
        </div>
      )}

      {/* Hızlı Arama & #Etiketler Penceresi (Ctrl+F) */}
      {searchOpen && <GlobalSearchModal onClose={() => setSearchOpen(false)} />}

      {/* Kurabiye Kavanozu Penceresi */}
      {cookiePopup && (
        <div className="cozy-overlay-backdrop" onClick={() => setCookiePopup(null)}>
          <div
            className="pixel-card"
            style={{ maxWidth: 380, padding: 24, background: 'var(--butter-light)', textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: 32, marginBottom: 6 }}>🍪</div>
            <h3 style={{ fontSize: 18, marginBottom: 10 }}>Günün Kurabiye Notu</h3>
            <p style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>{cookiePopup}</p>
            <button type="button" className="pixel-btn pixel-btn--pink" onClick={() => setCookiePopup(null)}>
              Teşekkürler Mim ♡
            </button>
          </div>
        </div>
      )}

      <QuickDumpModal />
      <MorningNightModals />
      <ExtraFeaturesModals
        breathingOpen={breathingOpen}
        onCloseBreathing={() => setBreathingOpen(false)}
        capsulesOpen={capsulesOpen}
        onCloseCapsules={() => setCapsulesOpen(false)}
        archiveOpen={archiveOpen}
        onCloseArchive={() => setArchiveOpen(false)}
      />
      <ConfettiBurst />

      {/* Günlük Sürpriz Giriş Hediyesi Popup */}
      {giftPopup && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(75,58,85,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 160,
            padding: 16,
          }}
          onClick={() => setGiftPopup(null)}
        >
          <div
            className="pixel-card"
            style={{ width: 370, maxWidth: '100%', padding: 22, background: '#FFFDF9', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: 38 }}>🎁✨</div>
            <h3 style={{ fontSize: 20 }}>
              {giftPopup.coins > 0 ? 'Günlük Ajan Hediyen Açıldı!' : 'Bugünün Hediyesini Zaten Aldın!'}
            </h3>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-soft)' }}>
              {giftPopup.coins > 0
                ? `+${giftPopup.coins} 🪙 Mim Coin hesabına eklendi! (${giftPopup.streak}/7 gün serisi — 7. günde +50 🪙 sürpriz bonus!)`
                : `Şu an ${giftPopup.streak}/7 gün serisindesin. Yarın yeni sürpriz kutun seni bekliyor! 💖`}
            </p>
            <button type="button" className="pixel-btn pixel-btn--pink" onClick={() => setGiftPopup(null)}>
              Harika! 🎀
            </button>
          </div>
        </div>
      )}

      {/* Nazik Masaüstü Blok Hatırlatıcısı */}
      {reminderBlock && (
        <div
          className="pixel-card"
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 155,
            padding: '12px 16px',
            background: 'var(--butter-light)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            maxWidth: 360,
          }}
        >
          <span style={{ fontSize: 20 }}>🔔</span>
          <div style={{ flex: 1, fontSize: 13, fontWeight: 700 }}>
            Ajan Mim masada seni bekliyor! &ldquo;{reminderBlock.title}&rdquo; için göreve çıkalım mı?
          </div>
          <button
            type="button"
            className="pixel-btn pixel-btn--mint"
            style={{ padding: '4px 8px', fontSize: 12 }}
            onClick={() => {
              void startBlockTimer(reminderBlock.id);
              setReminderBlock(null);
            }}
          >
            ▶ Başlat
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ padding: 2 }}
            onClick={() => setReminderBlock(null)}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 5 Saniyelik Geri Al Bildirimi */}
      {undoToast && (
        <div
          className="pixel-card"
          style={{
            position: 'fixed',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 220,
            padding: '10px 14px',
            background: 'var(--butter-light)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 13.5, fontWeight: 700 }}>{undoToast.label}</span>
          <button
            type="button"
            className="pixel-btn pixel-btn--pink"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={async () => {
              await undoToast.onUndo();
              clearUndoToast();
            }}
          >
            <RotateCcw size={13} /> {t('common.undo')}
          </button>
        </div>
      )}
    </div>
  );
};
