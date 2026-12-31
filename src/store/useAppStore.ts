import { create } from 'zustand';
import { initDatabase, queryOne, runAndSave } from '../db/database';
import type { AppSettings, NavScreen, Outfit } from '../types/models';

interface AppState {
  isReady: boolean;
  schemaVersion: number;
  activeScreen: NavScreen;
  roomCollapsed: boolean;
  settings: AppSettings;
  outfit: Outfit;

  bootstrap: () => Promise<void>;
  setActiveScreen: (screen: NavScreen) => void;
  toggleRoomCollapsed: () => void;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  updateOutfit: (partial: Partial<Outfit>) => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = {
  userName: '',
  wakeTime: '08:00',
  sleepTime: '23:30',
  soundEnabled: true,
  notificationsEnabled: true,
  questModeEnabled: false,
  reducedMotion: false,
  starsBalance: 0,
  lastCookieDate: null,
  onboardingCompleted: false,
  monthlyIntentions: {},
};

const DEFAULT_OUTFIT: Outfit = {
  hairId: 'shoulder',
  hairColorId: 'chestnut',
  faceId: 'happy',
  accessoryId: 'none',
  topId: 'detective_cape',
  bottomId: 'pleated_skirt',
  shoeId: 'brown_boots',
  roomThemeId: 'secret_hq',
  skinToneId: 'peach',
  catBreedId: 'sarman',
  dressId: 'none',
};

export const useAppStore = create<AppState>((set, get) => ({
  isReady: false,
  schemaVersion: 0,
  activeScreen: 'today',
  roomCollapsed: false,
  settings: DEFAULT_SETTINGS,
  outfit: DEFAULT_OUTFIT,

  bootstrap: async () => {
    const { version } = await initDatabase();

    const sRow = queryOne<Record<string, unknown>>('SELECT * FROM settings WHERE id = 1');
    const oRow = queryOne<Record<string, unknown>>('SELECT * FROM outfit WHERE id = 1');

    const settings: AppSettings = sRow
      ? {
          userName: String(sRow.user_name ?? ''),
          wakeTime: String(sRow.wake_time ?? '08:00'),
          sleepTime: String(sRow.sleep_time ?? '23:30'),
          soundEnabled: Boolean(sRow.sound_enabled),
          notificationsEnabled: Boolean(sRow.notifications_enabled),
          questModeEnabled: Boolean(sRow.quest_mode_enabled),
          reducedMotion: Boolean(sRow.reduced_motion),
          starsBalance: Number(sRow.stars_balance ?? 0),
          lastCookieDate: sRow.last_cookie_date ? String(sRow.last_cookie_date) : null,
          onboardingCompleted: Boolean(sRow.onboarding_completed),
          monthlyIntentions: JSON.parse(String(sRow.monthly_intentions_json ?? '{}')),
        }
      : DEFAULT_SETTINGS;

    const outfit: Outfit = oRow
      ? {
          hairId: String(oRow.hair_id ?? 'shoulder'),
          hairColorId: String(oRow.hair_color_id ?? 'chestnut'),
          faceId: String(oRow.face_id ?? 'happy'),
          accessoryId: String(oRow.accessory_id ?? 'magnifier'),
          topId: String(oRow.top_id ?? 'detective_cape'),
          bottomId: String(oRow.bottom_id ?? 'pleated_skirt'),
          shoeId: String(oRow.shoe_id ?? 'brown_boots'),
          roomThemeId: String(oRow.room_theme_id ?? 'secret_hq'),
          skinToneId: String((settings.monthlyIntentions as Record<string, string>).__skinTone ?? 'peach'),
          catBreedId: String((settings.monthlyIntentions as Record<string, string>).__catBreed ?? 'sarman'),
          dressId: String((settings.monthlyIntentions as Record<string, string>).__dressId ?? 'none'),
        }
      : DEFAULT_OUTFIT;

    document.documentElement.dataset.reducedMotion = String(settings.reducedMotion);

    set({
      isReady: true,
      schemaVersion: version,
      settings,
      outfit,
    });
  },

  setActiveScreen: (screen) => set({ activeScreen: screen }),

  toggleRoomCollapsed: () => set((s) => ({ roomCollapsed: !s.roomCollapsed })),

  updateSettings: async (partial) => {
    const next = { ...get().settings, ...partial };
    set({ settings: next });
    document.documentElement.dataset.reducedMotion = String(next.reducedMotion);

    await runAndSave(
      `UPDATE settings SET
        user_name = ?,
        wake_time = ?,
        sleep_time = ?,
        sound_enabled = ?,
        notifications_enabled = ?,
        quest_mode_enabled = ?,
        reduced_motion = ?,
        stars_balance = ?,
        last_cookie_date = ?,
        onboarding_completed = ?,
        monthly_intentions_json = ?
      WHERE id = 1`,
      [
        next.userName,
        next.wakeTime,
        next.sleepTime,
        next.soundEnabled ? 1 : 0,
        next.notificationsEnabled ? 1 : 0,
        next.questModeEnabled ? 1 : 0,
        next.reducedMotion ? 1 : 0,
        next.starsBalance,
        next.lastCookieDate,
        next.onboardingCompleted ? 1 : 0,
        JSON.stringify(next.monthlyIntentions),
      ]
    );
  },

  updateOutfit: async (partial) => {
    const next = { ...get().outfit, ...partial };
    set({ outfit: next });

    if (partial.skinToneId || partial.catBreedId || partial.dressId !== undefined) {
      const curIntentions = get().settings.monthlyIntentions;
      await get().updateSettings({
        monthlyIntentions: {
          ...curIntentions,
          ...(partial.skinToneId ? { __skinTone: partial.skinToneId } : {}),
          ...(partial.catBreedId ? { __catBreed: partial.catBreedId } : {}),
          ...(partial.dressId !== undefined ? { __dressId: partial.dressId } : {}),
        },
      });
    }

    await runAndSave(
      `UPDATE outfit SET
        hair_id = ?,
        hair_color_id = ?,
        face_id = ?,
        accessory_id = ?,
        top_id = ?,
        bottom_id = ?,
        shoe_id = ?,
        room_theme_id = ?
      WHERE id = 1`,
      [
        next.hairId,
        next.hairColorId,
        next.faceId,
        next.accessoryId,
        next.topId,
        next.bottomId,
        next.shoeId,
        next.roomThemeId,
      ]
    );
  },
}));
