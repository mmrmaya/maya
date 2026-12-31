import { create } from 'zustand';
import { getDb, persistDatabase, queryAll, runAndSave } from '../db/database';
import type {
  BoardItem,
  CalendarEvent,
  DayJournal,
  DumpItem,
  Habit,
  HabitLog,
  InventoryItem,
  MediaItem,
  MediaStatus,
  MediaType,
  PetSlots,
  Project,
  ProjectStep,
  SleepLog,
  Task,
  TaskCategory,
  TimeBlock,
  WeeklyGoal,
} from '../types/models';
import {
  addDaysIso,
  calculateSleepDurationMinutes,
  getIsoWeekday,
  todayIso,
} from '../utils/date';
import { playCelebrationSound, playSoftChime, playStampSound } from '../utils/sound';
import { useAppStore } from './useAppStore';

export type MimAnimState =
  | 'idle'
  | 'sleep'
  | 'wake'
  | 'work'
  | 'study'
  | 'cook'
  | 'sport'
  | 'swim'
  | 'rest'
  | 'celebrate';

export interface TimeCapsule {
  id: string;
  title: string;
  content: string;
  openDate: string; // YYYY-MM-DD
  isOpened: boolean;
  createdAt: string;
}

export interface UndoToast {
  id: string;
  label: string;
  onUndo: () => Promise<void>;
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getMimStateForBlock(category: TaskCategory, title: string): MimAnimState {
  if (category === 'sport') {
    const low = title.toLocaleLowerCase('tr-TR');
    if (low.includes('yüzme') || low.includes('yuzme') || low.includes('havuz')) {
      return 'swim';
    }
    return 'sport';
  }
  if (category === 'work') return 'work';
  if (category === 'study') return 'study';
  if (category === 'home') return 'cook';
  if (category === 'rest') return 'rest';
  return 'work';
}

export function calculateHabitStreak(habit: Habit, logs: HabitLog[], refDate = todayIso()): number {
  const scheduled = new Set(habit.daysOfWeek.length ? habit.daysOfWeek : [1, 2, 3, 4, 5, 6, 7]);
  const doneDates = new Set(logs.filter((l) => l.habitId === habit.id).map((l) => l.date));

  let streak = 0;
  let cursor = refDate;

  // Bugün planlı ama henüz yapılmadıysa dünden başlayarak say (suçluluksuz)
  if (scheduled.has(getIsoWeekday(cursor)) && !doneDates.has(cursor)) {
    cursor = addDaysIso(cursor, -1);
  }

  for (let i = 0; i < 365; i++) {
    const wd = getIsoWeekday(cursor);
    if (!scheduled.has(wd)) {
      // Planlanmayan günler seriyi bozmaz!
      cursor = addDaysIso(cursor, -1);
      continue;
    }
    if (doneDates.has(cursor)) {
      streak++;
      cursor = addDaysIso(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

interface PlannerState {
  loaded: boolean;
  tasks: Task[];
  timeBlocks: TimeBlock[];
  weeklyGoals: WeeklyGoal[];
  events: CalendarEvent[];
  projects: Project[];
  projectSteps: ProjectStep[];
  habits: Habit[];
  habitLogs: HabitLog[];
  sleepLogs: SleepLog[];
  dayJournals: DayJournal[];
  dumpItems: DumpItem[];
  boardItems: BoardItem[];
  inventory: InventoryItem[];
  waterByDate: Record<string, number>;
  timeCapsules: TimeCapsule[];
  mediaItems: MediaItem[];
  petSlots: PetSlots;

  // Canlı arayüz & Mim durumu
  mimState: MimAnimState;
  mimSpeech: string | null;
  confettiTick: number;
  undoToast: UndoToast | null;
  quickDumpOpen: boolean;
  morningModalOpen: boolean;
  nightModalOpen: boolean;
  clueBoardOpen: boolean;
  timerExpiredBlockId: string | null;

  loadAll: () => void;

  // Mim & Modal kontrolleri
  setMimState: (state: MimAnimState) => void;
  sayMim: (text: string, durationMs?: number) => void;
  triggerConfetti: () => void;
  showUndoToast: (label: string, onUndo: () => Promise<void>) => void;
  clearUndoToast: () => void;
  setQuickDumpOpen: (open: boolean) => void;
  setMorningModalOpen: (open: boolean) => void;
  setNightModalOpen: (open: boolean) => void;
  setClueBoardOpen: (open: boolean) => void;
  setTimerExpiredBlockId: (id: string | null) => void;

  // Görevler
  addTask: (title: string, category: TaskCategory, durationMin: number, scheduledDate: string, projectStepId?: string | null) => Promise<Task>;
  updateTask: (id: string, partial: Partial<Pick<Task, 'title' | 'category' | 'durationMin' | 'scheduledDate'>>) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string, withUndo?: boolean) => Promise<void>;

  // Zaman Blokları & Sayaç
  addTimeBlock: (params: {
    taskId?: string | null;
    title: string;
    category: TaskCategory;
    date: string;
    startMinute: number;
    durationMin: number;
  }) => Promise<TimeBlock>;
  updateTimeBlock: (id: string, partial: Partial<Pick<TimeBlock, 'title' | 'category' | 'date' | 'startMinute' | 'durationMin'>>) => Promise<void>;
  deleteTimeBlock: (id: string, withUndo?: boolean) => Promise<void>;
  duplicateTimeBlock: (id: string) => Promise<void>;
  moveBlockToTomorrow: (id: string) => Promise<void>;
  returnBlockToList: (id: string) => Promise<void>;

  startBlockTimer: (id: string) => Promise<void>;
  pauseBlockTimer: (id: string) => Promise<void>;
  resumeBlockTimer: (id: string) => Promise<void>;
  extendBlockTimer: (id: string, extraMin?: number) => Promise<void>;
  finishBlockTimer: (id: string) => Promise<void>;
  cancelBlockTimer: (id: string) => Promise<void>;
  startQuickFocus: (title: string, category: TaskCategory, durationMin?: number) => Promise<void>;

  // Haftalık hedefler & Aktarma
  saveWeeklyGoal: (weekStartDate: string, slotIndex: number, title: string, isCompleted: boolean) => Promise<void>;
  transferUnfinishedToDate: (taskIds: string[], targetDate: string) => Promise<void>;

  // Aylık Etkinlikler
  addEvent: (event: Omit<CalendarEvent, 'id' | 'monthDay'>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;

  // Projeler
  addProject: (params: { title: string; color: string; icon: string; targetDate: string | null }) => Promise<void>;
  toggleProjectFocus: (id: string) => Promise<{ ok: boolean; reason?: string }>;
  deleteProject: (id: string) => Promise<void>;
  addProjectStep: (params: {
    projectId: string;
    title: string;
    dueDate: string | null;
    recurrenceType: ProjectStep['recurrenceType'];
    recurrenceDays: number[];
  }) => Promise<void>;
  toggleProjectStep: (stepId: string) => Promise<void>;
  reorderProjectSteps: (projectId: string, orderedIds: string[]) => Promise<void>;
  deleteProjectStep: (stepId: string) => Promise<void>;
  sendStepToToday: (stepId: string) => Promise<void>;

  // Alışkanlıklar, Uyku, Günlük
  addHabit: (params: { title: string; icon: string; daysOfWeek: number[]; roomItem: string; mayaAction: string }) => Promise<void>;
  toggleHabitForDate: (habitId: string, date: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  saveSleepLog: (date: string, bedHHMM: string, wakeHHMM: string) => Promise<void>;
  saveDayJournal: (date: string, mood: number, note: string, dayEnded: boolean) => Promise<void>;

  // Gizli Not Defteri
  addDumpItem: (content: string) => Promise<void>;
  convertDumpToTask: (id: string, category: TaskCategory, date: string) => Promise<void>;
  deleteDumpItem: (id: string) => Promise<void>;

  // Hayal Panosu
  addBoardItem: (item: Omit<BoardItem, 'id' | 'zIndex' | 'createdAt'>) => Promise<void>;
  updateBoardItem: (id: string, partial: Partial<BoardItem>) => Promise<void>;
  bringBoardForward: (id: string) => Promise<void>;
  sendBoardBackward: (id: string) => Promise<void>;
  deleteBoardItem: (id: string) => Promise<void>;

  // Hazine Sandığı (Görev Modu)
  unlockChestItem: (itemId: string, category: string, costStars: number) => Promise<boolean>;

  // Su Takipçisi & Zaman Kapsülü
  setWaterCups: (date: string, cups: number) => Promise<void>;
  addTimeCapsule: (title: string, content: string, openDate: string) => Promise<void>;
  openTimeCapsule: (id: string) => Promise<void>;
  deleteTimeCapsule: (id: string) => Promise<void>;

  // Kültür Köşesi (Kitap, Dizi/Film, Anime, Manga)
  addMediaItem: (item: {
    mediaType: MediaType;
    subtype?: string;
    title: string;
    creator?: string;
    status?: MediaStatus;
    progress?: number;
    total?: number;
    rating?: number;
    tags?: string;
    notes?: string;
  }) => Promise<void>;
  updateMediaItem: (id: string, partial: Partial<MediaItem>) => Promise<void>;
  bumpMediaProgress: (id: string, delta: number) => Promise<void>;
  deleteMediaItem: (id: string) => Promise<void>;
  sendMediaToToday: (id: string) => Promise<void>;

  // Evcil Hayvan Yuvaları (Halı, Kuş Tüneği, Cam Akvaryum)
  updatePetSlots: (partial: Partial<PetSlots>) => Promise<void>;
  toggleAquariumPet: (petId: string) => Promise<void>;

  // Tüm verileri sıfırla
  wipeAllData: () => Promise<void>;
}

let speechTimeout: number | null = null;
let undoTimeout: number | null = null;

export const usePlannerStore = create<PlannerState>((set, get) => ({
  loaded: false,
  tasks: [],
  timeBlocks: [],
  weeklyGoals: [],
  events: [],
  projects: [],
  projectSteps: [],
  habits: [],
  habitLogs: [],
  sleepLogs: [],
  dayJournals: [],
  dumpItems: [],
  boardItems: [],
  inventory: [],
  waterByDate: {},
  timeCapsules: [],
  mediaItems: [],
  petSlots: { floorPet: 'sarman', birdPet: 'none', aquariumPets: [] },

  mimState: 'idle',
  mimSpeech: null,
  confettiTick: 0,
  undoToast: null,
  quickDumpOpen: false,
  morningModalOpen: false,
  nightModalOpen: false,
  clueBoardOpen: false,
  timerExpiredBlockId: null,

  loadAll: () => {
    const tasks: Task[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM tasks ORDER BY sort_order ASC, created_at ASC'
    ).map((r) => ({
      id: String(r.id),
      title: String(r.title),
      category: String(r.category) as TaskCategory,
      durationMin: Number(r.duration_min ?? 30),
      scheduledDate: String(r.scheduled_date),
      isCompleted: Boolean(r.is_completed),
      completedAt: r.completed_at ? String(r.completed_at) : null,
      projectStepId: r.project_step_id ? String(r.project_step_id) : null,
      sortOrder: Number(r.sort_order ?? 0),
      createdAt: String(r.created_at),
    }));

    const timeBlocks: TimeBlock[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM time_blocks ORDER BY date ASC, start_minute ASC'
    ).map((r) => ({
      id: String(r.id),
      taskId: r.task_id ? String(r.task_id) : null,
      title: String(r.title),
      category: String(r.category) as TaskCategory,
      date: String(r.date),
      startMinute: Number(r.start_minute),
      durationMin: Number(r.duration_min ?? 30),
      actualSeconds: Number(r.actual_seconds ?? 0),
      status: String(r.status) as TimeBlock['status'],
      timerStartedAt: r.timer_started_at ? String(r.timer_started_at) : null,
      accumulatedSeconds: Number(r.accumulated_seconds ?? 0),
      createdAt: String(r.created_at),
    }));

    const weeklyGoals: WeeklyGoal[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM weekly_goals ORDER BY slot_index ASC'
    ).map((r) => ({
      id: String(r.id),
      weekStartDate: String(r.week_start_date),
      slotIndex: Number(r.slot_index),
      title: String(r.title ?? ''),
      isCompleted: Boolean(r.is_completed),
    }));

    const events: CalendarEvent[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM events ORDER BY date ASC'
    ).map((r) => ({
      id: String(r.id),
      title: String(r.title),
      eventType: String(r.event_type) as CalendarEvent['eventType'],
      date: String(r.date),
      monthDay: String(r.month_day),
      isYearly: Boolean(r.is_yearly),
      notes: String(r.notes ?? ''),
    }));

    const projects: Project[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM projects ORDER BY is_focus DESC, sort_order ASC, created_at ASC'
    ).map((r) => ({
      id: String(r.id),
      title: String(r.title),
      color: String(r.color),
      icon: String(r.icon),
      targetDate: r.target_date ? String(r.target_date) : null,
      isFocus: Boolean(r.is_focus),
      sortOrder: Number(r.sort_order ?? 0),
      createdAt: String(r.created_at),
    }));

    const projectSteps: ProjectStep[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM project_steps ORDER BY sort_order ASC'
    ).map((r) => ({
      id: String(r.id),
      projectId: String(r.project_id),
      title: String(r.title),
      isCompleted: Boolean(r.is_completed),
      dueDate: r.due_date ? String(r.due_date) : null,
      recurrenceType: String(r.recurrence_type ?? 'none') as ProjectStep['recurrenceType'],
      recurrenceDays: JSON.parse(String(r.recurrence_days ?? '[]')),
      linkedTaskId: r.linked_task_id ? String(r.linked_task_id) : null,
      sortOrder: Number(r.sort_order ?? 0),
    }));

    const habits: Habit[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM habits WHERE is_archived = 0 ORDER BY created_at ASC'
    ).map((r) => ({
      id: String(r.id),
      title: String(r.title),
      icon: String(r.icon),
      daysOfWeek: JSON.parse(String(r.days_of_week ?? '[1,2,3,4,5,6,7]')),
      roomItem: String(r.room_item ?? 'cup'),
      mayaAction: String(r.maya_action ?? 'rest'),
      isArchived: Boolean(r.is_archived),
      createdAt: String(r.created_at),
    }));

    const habitLogs: HabitLog[] = queryAll<Record<string, unknown>>('SELECT * FROM habit_logs').map((r) => ({
      id: String(r.id),
      habitId: String(r.habit_id),
      date: String(r.date),
      completedAt: String(r.completed_at),
    }));

    const sleepLogs: SleepLog[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM sleep_logs ORDER BY date DESC'
    ).map((r) => ({
      id: String(r.id),
      date: String(r.date),
      bedAt: String(r.bed_at),
      wakeAt: String(r.wake_at),
      durationMin: Number(r.duration_min),
    }));

    const dayJournals: DayJournal[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM day_journals ORDER BY date DESC'
    ).map((r) => ({
      date: String(r.date),
      mood: Number(r.mood ?? 3),
      note: String(r.note ?? ''),
      dayEnded: Boolean(r.day_ended),
      updatedAt: String(r.updated_at),
    }));

    const dumpItems: DumpItem[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM dump_items WHERE is_archived = 0 ORDER BY created_at DESC'
    ).map((r) => ({
      id: String(r.id),
      content: String(r.content),
      createdAt: String(r.created_at),
      convertedTaskId: r.converted_task_id ? String(r.converted_task_id) : null,
      isArchived: Boolean(r.is_archived),
    }));

    const boardItems: BoardItem[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM board_items ORDER BY z_index ASC'
    ).map((r) => ({
      id: String(r.id),
      itemType: String(r.item_type) as BoardItem['itemType'],
      content: String(r.content),
      x: Number(r.x),
      y: Number(r.y),
      width: Number(r.width),
      height: Number(r.height),
      rotation: Number(r.rotation),
      zIndex: Number(r.z_index),
      color: String(r.color),
      createdAt: String(r.created_at),
    }));

    const inventory: InventoryItem[] = queryAll<Record<string, unknown>>('SELECT * FROM inventory').map((r) => ({
      itemId: String(r.item_id),
      category: String(r.category),
      unlocked: Boolean(r.unlocked),
      unlockedAt: r.unlocked_at ? String(r.unlocked_at) : null,
    }));

    const waterByDate: Record<string, number> = {};
    queryAll<Record<string, unknown>>('SELECT * FROM water_logs').forEach((r) => {
      waterByDate[String(r.date)] = Number(r.cups ?? 0);
    });

    const timeCapsules: TimeCapsule[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM time_capsules ORDER BY open_date ASC'
    ).map((r) => ({
      id: String(r.id),
      title: String(r.title),
      content: String(r.content),
      openDate: String(r.open_date),
      isOpened: Boolean(r.is_opened),
      createdAt: String(r.created_at),
    }));

    const mediaItems: MediaItem[] = queryAll<Record<string, unknown>>(
      'SELECT * FROM media_items ORDER BY is_favorite DESC, updated_at DESC'
    ).map((r) => ({
      id: String(r.id),
      mediaType: String(r.media_type) as MediaType,
      subtype: String(r.subtype ?? ''),
      title: String(r.title),
      creator: String(r.creator ?? ''),
      status: String(r.status ?? 'planned') as MediaStatus,
      progress: Number(r.progress ?? 0),
      total: Number(r.total ?? 0),
      rating: Number(r.rating ?? 0),
      tags: String(r.tags ?? ''),
      notes: String(r.notes ?? ''),
      isFavorite: Boolean(r.is_favorite),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));

    const petRow = queryAll<Record<string, unknown>>('SELECT * FROM pet_slots WHERE id = 1')[0];
    const petSlots: PetSlots = petRow
      ? {
          floorPet: String(petRow.floor_pet ?? 'sarman'),
          birdPet: String(petRow.bird_pet ?? 'none'),
          aquariumPets: JSON.parse(String(petRow.aquarium_pets_json ?? '[]')),
        }
      : { floorPet: 'sarman', birdPet: 'none', aquariumPets: [] };

    // Başlangıç Mim durumu: aktif çalışan blok varsa onun durumu, yoksa bugünün uykusu girilmediyse sabah uyku
    const running = timeBlocks.find((b) => b.status === 'running');
    const today = todayIso();
    const todaySleep = sleepLogs.find((s) => s.date === today);
    const todayJournal = dayJournals.find((j) => j.date === today);
    const hour = new Date().getHours();

    let initialMim: MimAnimState = 'idle';
    if (running) {
      initialMim = getMimStateForBlock(running.category, running.title);
    } else if (todayJournal?.dayEnded || hour >= 23 || hour < 6) {
      initialMim = 'sleep';
    } else if (!todaySleep && hour < 12) {
      initialMim = 'sleep';
    }

    set({
      loaded: true,
      tasks,
      timeBlocks,
      weeklyGoals,
      events,
      projects,
      projectSteps,
      habits,
      habitLogs,
      sleepLogs,
      dayJournals,
      dumpItems,
      boardItems,
      inventory,
      waterByDate,
      timeCapsules,
      mediaItems,
      petSlots,
      mimState: initialMim,
    });
  },

  setMimState: (mimState) => set({ mimState }),

  sayMim: (text, durationMs = 4500) => {
    if (speechTimeout !== null) clearTimeout(speechTimeout);
    set({ mimSpeech: text });
    speechTimeout = window.setTimeout(() => {
      set({ mimSpeech: null });
    }, durationMs);
  },

  triggerConfetti: () => set((s) => ({ confettiTick: s.confettiTick + 1 })),

  showUndoToast: (label, onUndo) => {
    if (undoTimeout !== null) clearTimeout(undoTimeout);
    const id = uid();
    set({ undoToast: { id, label, onUndo } });
    undoTimeout = window.setTimeout(() => {
      set((s) => (s.undoToast?.id === id ? { undoToast: null } : s));
    }, 5000);
  },

  clearUndoToast: () => {
    if (undoTimeout !== null) clearTimeout(undoTimeout);
    set({ undoToast: null });
  },

  setQuickDumpOpen: (quickDumpOpen) => set({ quickDumpOpen }),
  setMorningModalOpen: (morningModalOpen) => set({ morningModalOpen }),
  setNightModalOpen: (nightModalOpen) => set({ nightModalOpen }),
  setClueBoardOpen: (clueBoardOpen) => set({ clueBoardOpen }),
  setTimerExpiredBlockId: (timerExpiredBlockId) => set({ timerExpiredBlockId }),

  addTask: async (title, category, durationMin, scheduledDate, projectStepId = null) => {
    const task: Task = {
      id: uid(),
      title: title.trim(),
      category,
      durationMin: Math.max(15, durationMin || 30),
      scheduledDate,
      isCompleted: false,
      completedAt: null,
      projectStepId,
      sortOrder: get().tasks.length,
      createdAt: new Date().toISOString(),
    };

    await runAndSave(
      `INSERT INTO tasks (id, title, category, duration_min, scheduled_date, is_completed, completed_at, project_step_id, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, 0, NULL, ?, ?, ?)`,
      [task.id, task.title, task.category, task.durationMin, task.scheduledDate, task.projectStepId, task.sortOrder, task.createdAt]
    );

    set((s) => ({ tasks: [...s.tasks, task] }));
    return task;
  },

  updateTask: async (id, partial) => {
    const existing = get().tasks.find((t) => t.id === id);
    if (!existing) return;
    const next = { ...existing, ...partial };
    await runAndSave(
      'UPDATE tasks SET title = ?, category = ?, duration_min = ?, scheduled_date = ? WHERE id = ?',
      [next.title, next.category, next.durationMin, next.scheduledDate, id]
    );
    set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? next : t)) }));
  },

  toggleTask: async (id) => {
    const existing = get().tasks.find((t) => t.id === id);
    if (!existing) return;
    const nextDone = !existing.isCompleted;
    const completedAt = nextDone ? new Date().toISOString() : null;

    await runAndSave('UPDATE tasks SET is_completed = ?, completed_at = ? WHERE id = ?', [
      nextDone ? 1 : 0,
      completedAt,
      id,
    ]);

    // Proje adımıyla iki yönlü eşleşme
    if (existing.projectStepId) {
      await runAndSave('UPDATE project_steps SET is_completed = ? WHERE id = ?', [
        nextDone ? 1 : 0,
        existing.projectStepId,
      ]);
    }

    const soundOn = useAppStore.getState().settings.soundEnabled;
    if (nextDone) {
      playStampSound(soundOn);
      // Görev tamamla: +10 Mim Coin!
      const appSt = useAppStore.getState();
      await appSt.updateSettings({ starsBalance: appSt.settings.starsBalance + 10 });
      set({ mimState: 'celebrate' });
      get().sayMim('Görev dosyası tamamlandı! +10 🪙 Mim Coin kazandın!');
      window.setTimeout(() => {
        const running = get().timeBlocks.find((b) => b.status === 'running');
        set({ mimState: running ? getMimStateForBlock(running.category, running.title) : 'idle' });
      }, 2400);
    }

    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, isCompleted: nextDone, completedAt } : t)),
      projectSteps: existing.projectStepId
        ? s.projectSteps.map((st) =>
            st.id === existing.projectStepId ? { ...st, isCompleted: nextDone } : st
          )
        : s.projectSteps,
    }));
  },

  deleteTask: async (id, withUndo = true) => {
    const existing = get().tasks.find((t) => t.id === id);
    if (!existing) return;
    await runAndSave('DELETE FROM tasks WHERE id = ?', [id]);
    set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));

    if (withUndo) {
      get().showUndoToast(`"${existing.title}" silindi`, async () => {
        await runAndSave(
          `INSERT INTO tasks (id, title, category, duration_min, scheduled_date, is_completed, completed_at, project_step_id, sort_order, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            existing.id,
            existing.title,
            existing.category,
            existing.durationMin,
            existing.scheduledDate,
            existing.isCompleted ? 1 : 0,
            existing.completedAt,
            existing.projectStepId,
            existing.sortOrder,
            existing.createdAt,
          ]
        );
        set((s) => ({ tasks: [...s.tasks, existing] }));
      });
    }
  },

  addTimeBlock: async (params) => {
    const block: TimeBlock = {
      id: uid(),
      taskId: params.taskId ?? null,
      title: params.title.trim(),
      category: params.category,
      date: params.date,
      startMinute: Math.max(0, Math.min(1425, params.startMinute)),
      durationMin: Math.max(15, params.durationMin || 30),
      actualSeconds: 0,
      status: 'planned',
      timerStartedAt: null,
      accumulatedSeconds: 0,
      createdAt: new Date().toISOString(),
    };

    await runAndSave(
      `INSERT INTO time_blocks (id, task_id, title, category, date, start_minute, duration_min, actual_seconds, status, timer_started_at, accumulated_seconds, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'planned', NULL, 0, ?)`,
      [block.id, block.taskId, block.title, block.category, block.date, block.startMinute, block.durationMin, block.createdAt]
    );
    set((s) => ({ timeBlocks: [...s.timeBlocks, block] }));
    return block;
  },

  updateTimeBlock: async (id, partial) => {
    const existing = get().timeBlocks.find((b) => b.id === id);
    if (!existing) return;
    const next = { ...existing, ...partial };
    await runAndSave(
      'UPDATE time_blocks SET title = ?, category = ?, date = ?, start_minute = ?, duration_min = ? WHERE id = ?',
      [next.title, next.category, next.date, next.startMinute, next.durationMin, id]
    );
    set((s) => ({ timeBlocks: s.timeBlocks.map((b) => (b.id === id ? next : b)) }));
  },

  deleteTimeBlock: async (id, withUndo = true) => {
    const existing = get().timeBlocks.find((b) => b.id === id);
    if (!existing) return;
    await runAndSave('DELETE FROM time_blocks WHERE id = ?', [id]);
    set((s) => ({ timeBlocks: s.timeBlocks.filter((b) => b.id !== id) }));

    if (withUndo) {
      get().showUndoToast(`"${existing.title}" bloğu silindi`, async () => {
        await runAndSave(
          `INSERT INTO time_blocks (id, task_id, title, category, date, start_minute, duration_min, actual_seconds, status, timer_started_at, accumulated_seconds, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            existing.id,
            existing.taskId,
            existing.title,
            existing.category,
            existing.date,
            existing.startMinute,
            existing.durationMin,
            existing.actualSeconds,
            existing.status,
            existing.timerStartedAt,
            existing.accumulatedSeconds,
            existing.createdAt,
          ]
        );
        set((s) => ({ timeBlocks: [...s.timeBlocks, existing] }));
      });
    }
  },

  duplicateTimeBlock: async (id) => {
    const existing = get().timeBlocks.find((b) => b.id === id);
    if (!existing) return;
    await get().addTimeBlock({
      taskId: existing.taskId,
      title: existing.title,
      category: existing.category,
      date: existing.date,
      startMinute: Math.min(1410, existing.startMinute + existing.durationMin),
      durationMin: existing.durationMin,
    });
  },

  moveBlockToTomorrow: async (id) => {
    const existing = get().timeBlocks.find((b) => b.id === id);
    if (!existing) return;
    const nextDate = addDaysIso(existing.date, 1);
    await get().updateTimeBlock(id, { date: nextDate });
  },

  returnBlockToList: async (id) => {
    const existing = get().timeBlocks.find((b) => b.id === id);
    if (!existing) return;
    if (!existing.taskId || !get().tasks.some((t) => t.id === existing.taskId)) {
      await get().addTask(existing.title, existing.category, existing.durationMin, existing.date);
    }
    await get().deleteTimeBlock(id, false);
  },

  startBlockTimer: async (id) => {
    // Aynı anda tek sayaç çalışır: varsa çalışan diğerini duraklat
    const currentlyRunning = get().timeBlocks.find((b) => b.status === 'running' && b.id !== id);
    if (currentlyRunning) {
      await get().pauseBlockTimer(currentlyRunning.id);
    }

    const target = get().timeBlocks.find((b) => b.id === id);
    if (!target) return;
    const nowIso = new Date().toISOString();

    await runAndSave(
      'UPDATE time_blocks SET status = ?, timer_started_at = ? WHERE id = ?',
      ['running', nowIso, id]
    );

    const mimState = getMimStateForBlock(target.category, target.title);
    set((s) => ({
      timeBlocks: s.timeBlocks.map((b) =>
        b.id === id ? { ...b, status: 'running', timerStartedAt: nowIso } : b
      ),
      mimState,
      timerExpiredBlockId: null,
    }));
    get().sayMim(`"${target.title}" görevi başladı! Ben yerime geçtim!`);
  },

  pauseBlockTimer: async (id) => {
    const b = get().timeBlocks.find((x) => x.id === id);
    if (!b || b.status !== 'running') return;
    const elapsed = b.timerStartedAt
      ? Math.max(0, Math.floor((Date.now() - new Date(b.timerStartedAt).getTime()) / 1000))
      : 0;
    const nextAcc = b.accumulatedSeconds + elapsed;

    await runAndSave(
      'UPDATE time_blocks SET status = ?, timer_started_at = NULL, accumulated_seconds = ? WHERE id = ?',
      ['paused', nextAcc, id]
    );

    set((s) => ({
      timeBlocks: s.timeBlocks.map((x) =>
        x.id === id ? { ...x, status: 'paused', timerStartedAt: null, accumulatedSeconds: nextAcc } : x
      ),
      mimState: 'idle',
    }));
  },

  resumeBlockTimer: async (id) => {
    await get().startBlockTimer(id);
  },

  extendBlockTimer: async (id, extraMin = 10) => {
    const b = get().timeBlocks.find((x) => x.id === id);
    if (!b) return;
    const nextDuration = b.durationMin + extraMin;
    const nowIso = b.timerStartedAt ?? new Date().toISOString();
    await runAndSave(
      'UPDATE time_blocks SET duration_min = ?, status = ?, timer_started_at = ? WHERE id = ?',
      [nextDuration, 'running', nowIso, id]
    );
    set((s) => ({
      timeBlocks: s.timeBlocks.map((x) =>
        x.id === id ? { ...x, durationMin: nextDuration, status: 'running', timerStartedAt: nowIso } : x
      ),
      timerExpiredBlockId: null,
      mimState: getMimStateForBlock(b.category, b.title),
    }));
  },

  finishBlockTimer: async (id) => {
    const b = get().timeBlocks.find((x) => x.id === id);
    if (!b) return;
    const extra = b.timerStartedAt
      ? Math.max(0, Math.floor((Date.now() - new Date(b.timerStartedAt).getTime()) / 1000))
      : 0;
    const actualSeconds = Math.max(60, b.accumulatedSeconds + extra);

    await runAndSave(
      'UPDATE time_blocks SET status = ?, timer_started_at = NULL, accumulated_seconds = ?, actual_seconds = ? WHERE id = ?',
      ['completed', actualSeconds, actualSeconds, id]
    );

    const updatedBlocks = get().timeBlocks.map((x) =>
      x.id === id
        ? { ...x, status: 'completed' as const, timerStartedAt: null, accumulatedSeconds: actualSeconds, actualSeconds }
        : x
    );

    // İlgili görevi de tamamla
    if (b.taskId) {
      const linkedTask = get().tasks.find((t) => t.id === b.taskId);
      if (linkedTask && !linkedTask.isCompleted) {
        await get().toggleTask(linkedTask.id);
      }
    }

    // Günün tüm blokları bitti mi? -> Konfeti +50 Coin bonus!
    const sameDayBlocks = updatedBlocks.filter((x) => x.date === b.date);
    const allDone = sameDayBlocks.length > 0 && sameDayBlocks.every((x) => x.status === 'completed');

    const appState = useAppStore.getState();
    const earnedCoins = allDone ? 75 : 25; // +25 blok + (+50 %100 gün bonusu)
    await appState.updateSettings({ starsBalance: appState.settings.starsBalance + earnedCoins });

    if (allDone) {
      playCelebrationSound(appState.settings.soundEnabled);
      get().triggerConfetti();
      get().sayMim('Günün bütün görevleri bitti! +75 🪙 Mim Coin kazandın! ✨');
    } else {
      playSoftChime(appState.settings.soundEnabled);
      get().sayMim('Blok tamamlandı! +25 🪙 Mim Coin cebinde! 🔍✨');
    }

    set({
      timeBlocks: updatedBlocks,
      mimState: 'celebrate',
      timerExpiredBlockId: null,
    });

    window.setTimeout(() => {
      const running = get().timeBlocks.find((x) => x.status === 'running');
      set({ mimState: running ? getMimStateForBlock(running.category, running.title) : 'idle' });
    }, 3500);
  },

  cancelBlockTimer: async (id) => {
    await runAndSave(
      'UPDATE time_blocks SET status = ?, timer_started_at = NULL, accumulated_seconds = 0 WHERE id = ?',
      ['planned', id]
    );
    set((s) => ({
      timeBlocks: s.timeBlocks.map((x) =>
        x.id === id ? { ...x, status: 'planned', timerStartedAt: null, accumulatedSeconds: 0 } : x
      ),
      mimState: 'idle',
      timerExpiredBlockId: null,
    }));
  },

  startQuickFocus: async (title, category, durationMin = 25) => {
    const now = new Date();
    const startMinute = Math.floor((now.getHours() * 60 + now.getMinutes()) / 15) * 15;
    const block = await get().addTimeBlock({
      title: title.trim() || 'Hızlı Odak Görevi',
      category,
      date: todayIso(),
      startMinute,
      durationMin,
    });
    await get().startBlockTimer(block.id);
  },

  saveWeeklyGoal: async (weekStartDate, slotIndex, title, isCompleted) => {
    const existing = get().weeklyGoals.find(
      (g) => g.weekStartDate === weekStartDate && g.slotIndex === slotIndex
    );
    const id = existing?.id ?? `${weekStartDate}-slot-${slotIndex}`;
    await runAndSave(
      `INSERT INTO weekly_goals (id, week_start_date, slot_index, title, is_completed)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET title = excluded.title, is_completed = excluded.is_completed`,
      [id, weekStartDate, slotIndex, title, isCompleted ? 1 : 0]
    );
    const goal: WeeklyGoal = { id, weekStartDate, slotIndex, title, isCompleted };
    set((s) => ({
      weeklyGoals: existing
        ? s.weeklyGoals.map((g) => (g.id === id ? goal : g))
        : [...s.weeklyGoals, goal],
    }));
  },

  transferUnfinishedToDate: async (taskIds, targetDate) => {
    for (const id of taskIds) {
      await runAndSave('UPDATE tasks SET scheduled_date = ? WHERE id = ?', [targetDate, id]);
    }
    set((s) => ({
      tasks: s.tasks.map((t) => (taskIds.includes(t.id) ? { ...t, scheduledDate: targetDate } : t)),
    }));
  },

  addEvent: async (ev) => {
    const monthDay = ev.date.slice(5); // MM-DD
    const item: CalendarEvent = {
      id: uid(),
      ...ev,
      monthDay,
      isYearly: ev.eventType === 'birthday' ? true : ev.isYearly,
    };
    await runAndSave(
      'INSERT INTO events (id, title, event_type, date, month_day, is_yearly, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [item.id, item.title, item.eventType, item.date, item.monthDay, item.isYearly ? 1 : 0, item.notes]
    );
    set((s) => ({ events: [...s.events, item] }));
  },

  deleteEvent: async (id) => {
    await runAndSave('DELETE FROM events WHERE id = ?', [id]);
    set((s) => ({ events: s.events.filter((e) => e.id !== id) }));
  },

  addProject: async (params) => {
    const item: Project = {
      id: uid(),
      title: params.title.trim(),
      color: params.color,
      icon: params.icon,
      targetDate: params.targetDate,
      isFocus: false,
      sortOrder: get().projects.length,
      createdAt: new Date().toISOString(),
    };
    await runAndSave(
      'INSERT INTO projects (id, title, color, icon, target_date, is_focus, sort_order, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
      [item.id, item.title, item.color, item.icon, item.targetDate, item.sortOrder, item.createdAt]
    );
    set((s) => ({ projects: [...s.projects, item] }));
  },

  toggleProjectFocus: async (id) => {
    const target = get().projects.find((p) => p.id === id);
    if (!target) return { ok: false };
    if (!target.isFocus) {
      const focusCount = get().projects.filter((p) => p.isFocus).length;
      if (focusCount >= 5) {
        return {
          ok: false,
          reason:
            'Aynı anda en fazla 5 odak projesi sabitleyebilirsin. Önce bir projenin sabitlemesini kaldırıp yenisini seçebilirsin!',
        };
      }
    }
    const nextFocus = !target.isFocus;
    await runAndSave('UPDATE projects SET is_focus = ? WHERE id = ?', [nextFocus ? 1 : 0, id]);
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, isFocus: nextFocus } : p)),
    }));
    return { ok: true };
  },

  deleteProject: async (id) => {
    await runAndSave('DELETE FROM projects WHERE id = ?', [id]);
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      projectSteps: s.projectSteps.filter((st) => st.projectId !== id),
    }));
  },

  addProjectStep: async (params) => {
    const count = get().projectSteps.filter((st) => st.projectId === params.projectId).length;
    const step: ProjectStep = {
      id: uid(),
      projectId: params.projectId,
      title: params.title.trim(),
      isCompleted: false,
      dueDate: params.dueDate,
      recurrenceType: params.recurrenceType,
      recurrenceDays: params.recurrenceDays,
      linkedTaskId: null,
      sortOrder: count,
    };
    await runAndSave(
      `INSERT INTO project_steps (id, project_id, title, is_completed, due_date, recurrence_type, recurrence_days, linked_task_id, sort_order)
       VALUES (?, ?, ?, 0, ?, ?, ?, NULL, ?)`,
      [
        step.id,
        step.projectId,
        step.title,
        step.dueDate,
        step.recurrenceType,
        JSON.stringify(step.recurrenceDays),
        step.sortOrder,
      ]
    );
    set((s) => ({ projectSteps: [...s.projectSteps, step] }));
  },

  toggleProjectStep: async (stepId) => {
    const step = get().projectSteps.find((st) => st.id === stepId);
    if (!step) return;
    const nextDone = !step.isCompleted;
    await runAndSave('UPDATE project_steps SET is_completed = ? WHERE id = ?', [nextDone ? 1 : 0, stepId]);

    // Bugün listesinde eşleşmiş görev varsa onu da eşle
    const linkedTask = get().tasks.find((t) => t.id === step.linkedTaskId || t.projectStepId === stepId);
    if (linkedTask) {
      const completedAt = nextDone ? new Date().toISOString() : null;
      await runAndSave('UPDATE tasks SET is_completed = ?, completed_at = ? WHERE id = ?', [
        nextDone ? 1 : 0,
        completedAt,
        linkedTask.id,
      ]);
    }

    if (nextDone) {
      playStampSound(useAppStore.getState().settings.soundEnabled);
    }

    set((s) => ({
      projectSteps: s.projectSteps.map((st) => (st.id === stepId ? { ...st, isCompleted: nextDone } : st)),
      tasks: linkedTask
        ? s.tasks.map((t) =>
            t.id === linkedTask.id
              ? { ...t, isCompleted: nextDone, completedAt: nextDone ? new Date().toISOString() : null }
              : t
          )
        : s.tasks,
    }));
  },

  reorderProjectSteps: async (projectId, orderedIds) => {
    const db = getDb();
    orderedIds.forEach((id, idx) => {
      db.run('UPDATE project_steps SET sort_order = ? WHERE id = ? AND project_id = ?', [idx, id, projectId]);
    });
    await persistDatabase();
    set((s) => ({
      projectSteps: s.projectSteps.map((st) => {
        const idx = orderedIds.indexOf(st.id);
        return idx >= 0 ? { ...st, sortOrder: idx } : st;
      }).sort((a, b) => a.sortOrder - b.sortOrder),
    }));
  },

  deleteProjectStep: async (stepId) => {
    await runAndSave('DELETE FROM project_steps WHERE id = ?', [stepId]);
    set((s) => ({ projectSteps: s.projectSteps.filter((st) => st.id !== stepId) }));
  },

  sendStepToToday: async (stepId) => {
    const step = get().projectSteps.find((st) => st.id === stepId);
    if (!step) return;
    const existingTask = get().tasks.find((t) => t.projectStepId === stepId && t.scheduledDate === todayIso());
    if (existingTask) return;

    const task = await get().addTask(step.title, 'work', 30, todayIso(), stepId);
    await runAndSave('UPDATE project_steps SET linked_task_id = ? WHERE id = ?', [task.id, stepId]);
    if (step.isCompleted) {
      await runAndSave('UPDATE tasks SET is_completed = 1, completed_at = ? WHERE id = ?', [
        new Date().toISOString(),
        task.id,
      ]);
    }
    set((s) => ({
      projectSteps: s.projectSteps.map((st) => (st.id === stepId ? { ...st, linkedTaskId: task.id } : st)),
      tasks: step.isCompleted
        ? s.tasks.map((t) => (t.id === task.id ? { ...t, isCompleted: true } : t))
        : s.tasks,
    }));
  },

  addHabit: async (params) => {
    const habit: Habit = {
      id: uid(),
      title: params.title.trim(),
      icon: params.icon,
      daysOfWeek: params.daysOfWeek.length ? params.daysOfWeek : [1, 2, 3, 4, 5, 6, 7],
      roomItem: params.roomItem,
      mayaAction: params.mayaAction,
      isArchived: false,
      createdAt: new Date().toISOString(),
    };
    await runAndSave(
      'INSERT INTO habits (id, title, icon, days_of_week, room_item, maya_action, is_archived, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)',
      [habit.id, habit.title, habit.icon, JSON.stringify(habit.daysOfWeek), habit.roomItem, habit.mayaAction, habit.createdAt]
    );
    set((s) => ({ habits: [...s.habits, habit] }));
  },

  toggleHabitForDate: async (habitId, date) => {
    const existing = get().habitLogs.find((l) => l.habitId === habitId && l.date === date);
    if (existing) {
      await runAndSave('DELETE FROM habit_logs WHERE id = ?', [existing.id]);
      set((s) => ({ habitLogs: s.habitLogs.filter((l) => l.id !== existing.id) }));
      return;
    }

    const log: HabitLog = {
      id: uid(),
      habitId,
      date,
      completedAt: new Date().toISOString(),
    };
    await runAndSave('INSERT INTO habit_logs (id, habit_id, date, completed_at) VALUES (?, ?, ?, ?)', [
      log.id,
      log.habitId,
      log.date,
      log.completedAt,
    ]);
    set((s) => ({ habitLogs: [...s.habitLogs, log] }));

    const habit = get().habits.find((h) => h.id === habitId);
    playStampSound(useAppStore.getState().settings.soundEnabled);
    // Alışkanlık işaretleme: +5 Mim Coin!
    const appSt = useAppStore.getState();
    await appSt.updateSettings({ starsBalance: appSt.settings.starsBalance + 5 });
    if (habit) {
      const action = (habit.mayaAction as MimAnimState) || 'celebrate';
      set({ mimState: action });
      get().sayMim(`"${habit.title}" tamamlandı! +5 🪙 Mim Coin kazandın!`);
      window.setTimeout(() => {
        const running = get().timeBlocks.find((b) => b.status === 'running');
        set({ mimState: running ? getMimStateForBlock(running.category, running.title) : 'idle' });
      }, 2800);
    }
  },

  deleteHabit: async (id) => {
    await runAndSave('DELETE FROM habits WHERE id = ?', [id]);
    set((s) => ({
      habits: s.habits.filter((h) => h.id !== id),
      habitLogs: s.habitLogs.filter((l) => l.habitId !== id),
    }));
  },

  saveSleepLog: async (date, bedHHMM, wakeHHMM) => {
    const durationMin = calculateSleepDurationMinutes(bedHHMM, wakeHHMM);
    const bedDate = bedHHMM > wakeHHMM ? addDaysIso(date, -1) : date;
    const bedAt = `${bedDate}T${bedHHMM}:00`;
    const wakeAt = `${date}T${wakeHHMM}:00`;
    const existing = get().sleepLogs.find((s) => s.date === date);
    const id = existing?.id ?? uid();

    await runAndSave(
      `INSERT INTO sleep_logs (id, date, bed_at, wake_at, duration_min)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET bed_at = excluded.bed_at, wake_at = excluded.wake_at, duration_min = excluded.duration_min`,
      [id, date, bedAt, wakeAt, durationMin]
    );

    const log: SleepLog = { id, date, bedAt, wakeAt, durationMin };
    set((s) => ({
      sleepLogs: existing ? s.sleepLogs.map((x) => (x.date === date ? log : x)) : [log, ...s.sleepLogs],
      mimState: 'wake',
      morningModalOpen: false,
    }));
    get().sayMim('Günaydın Ajan! Uyku kaydını aldım, harika bir gün olsun!');
    window.setTimeout(() => {
      set((s) => (s.mimState === 'wake' ? { mimState: 'idle' } : s));
    }, 2400);
  },

  saveDayJournal: async (date, mood, note, dayEnded) => {
    const updatedAt = new Date().toISOString();
    await runAndSave(
      `INSERT INTO day_journals (date, mood, note, day_ended, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET mood = excluded.mood, note = excluded.note, day_ended = excluded.day_ended, updated_at = excluded.updated_at`,
      [date, mood, note, dayEnded ? 1 : 0, updatedAt]
    );
    const entry: DayJournal = { date, mood, note, dayEnded, updatedAt };
    set((s) => {
      const exists = s.dayJournals.some((j) => j.date === date);
      return {
        dayJournals: exists
          ? s.dayJournals.map((j) => (j.date === date ? entry : j))
          : [entry, ...s.dayJournals],
        mimState: dayEnded ? 'sleep' : s.mimState,
      };
    });
  },

  addDumpItem: async (content) => {
    const item: DumpItem = {
      id: uid(),
      content: content.trim(),
      createdAt: new Date().toISOString(),
      convertedTaskId: null,
      isArchived: false,
    };
    await runAndSave(
      'INSERT INTO dump_items (id, content, created_at, converted_task_id, is_archived) VALUES (?, ?, ?, NULL, 0)',
      [item.id, item.content, item.createdAt]
    );
    set((s) => ({ dumpItems: [item, ...s.dumpItems] }));
  },

  convertDumpToTask: async (id, category, date) => {
    const item = get().dumpItems.find((d) => d.id === id);
    if (!item) return;
    const task = await get().addTask(item.content, category, 30, date);
    await runAndSave('UPDATE dump_items SET converted_task_id = ?, is_archived = 1 WHERE id = ?', [task.id, id]);
    set((s) => ({ dumpItems: s.dumpItems.filter((d) => d.id !== id) }));
  },

  deleteDumpItem: async (id) => {
    await runAndSave('DELETE FROM dump_items WHERE id = ?', [id]);
    set((s) => ({ dumpItems: s.dumpItems.filter((d) => d.id !== id) }));
  },

  addBoardItem: async (item) => {
    const maxZ = get().boardItems.reduce((m, b) => Math.max(m, b.zIndex), 0);
    const full: BoardItem = {
      id: uid(),
      ...item,
      zIndex: maxZ + 1,
      createdAt: new Date().toISOString(),
    };
    await runAndSave(
      `INSERT INTO board_items (id, item_type, content, x, y, width, height, rotation, z_index, color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [full.id, full.itemType, full.content, full.x, full.y, full.width, full.height, full.rotation, full.zIndex, full.color, full.createdAt]
    );
    set((s) => ({ boardItems: [...s.boardItems, full] }));
  },

  updateBoardItem: async (id, partial) => {
    const existing = get().boardItems.find((b) => b.id === id);
    if (!existing) return;
    const next = { ...existing, ...partial };
    await runAndSave(
      `UPDATE board_items SET content = ?, x = ?, y = ?, width = ?, height = ?, rotation = ?, z_index = ?, color = ? WHERE id = ?`,
      [next.content, next.x, next.y, next.width, next.height, next.rotation, next.zIndex, next.color, id]
    );
    set((s) => ({ boardItems: s.boardItems.map((b) => (b.id === id ? next : b)) }));
  },

  bringBoardForward: async (id) => {
    const maxZ = get().boardItems.reduce((m, b) => Math.max(m, b.zIndex), 0);
    await get().updateBoardItem(id, { zIndex: maxZ + 1 });
  },

  sendBoardBackward: async (id) => {
    const minZ = get().boardItems.reduce((m, b) => Math.min(m, b.zIndex), 1);
    await get().updateBoardItem(id, { zIndex: Math.max(0, minZ - 1) });
  },

  deleteBoardItem: async (id) => {
    await runAndSave('DELETE FROM board_items WHERE id = ?', [id]);
    set((s) => ({ boardItems: s.boardItems.filter((b) => b.id !== id) }));
  },

  unlockChestItem: async (itemId, category, costStars) => {
    const appState = useAppStore.getState();
    if (appState.settings.starsBalance < costStars) return false;
    const now = new Date().toISOString();
    await runAndSave(
      'INSERT OR REPLACE INTO inventory (item_id, category, unlocked, unlocked_at) VALUES (?, ?, 1, ?)',
      [itemId, category, now]
    );
    await appState.updateSettings({ starsBalance: appState.settings.starsBalance - costStars });
    set((s) => ({
      inventory: [
        ...s.inventory.filter((i) => i.itemId !== itemId),
        { itemId, category, unlocked: true, unlockedAt: now },
      ],
    }));
    playCelebrationSound(appState.settings.soundEnabled);
    return true;
  },

  setWaterCups: async (date, cups) => {
    const clamped = Math.max(0, Math.min(8, cups));
    await runAndSave(
      `INSERT INTO water_logs (date, cups) VALUES (?, ?)
       ON CONFLICT(date) DO UPDATE SET cups = excluded.cups`,
      [date, clamped]
    );
    set((s) => ({ waterByDate: { ...s.waterByDate, [date]: clamped } }));
    const soundOn = useAppStore.getState().settings.soundEnabled;
    if (clamped === 8) {
      playCelebrationSound(soundOn);
      const appSt = useAppStore.getState();
      await appSt.updateSettings({ starsBalance: appSt.settings.starsBalance + 15 });
      get().sayMim('8/8 bardak su tamamlandı! +15 🪙 Mim Coin kazandın! 💧✨');
      set({ mimState: 'celebrate' });
      window.setTimeout(() => set({ mimState: 'idle' }), 2600);
    } else if (clamped > 0) {
      playStampSound(soundOn);
    }
  },

  addTimeCapsule: async (title, content, openDate) => {
    const item: TimeCapsule = {
      id: uid(),
      title: title.trim() || 'Geleceğe Mektup',
      content: content.trim(),
      openDate,
      isOpened: false,
      createdAt: new Date().toISOString(),
    };
    await runAndSave(
      'INSERT INTO time_capsules (id, title, content, open_date, is_opened, created_at) VALUES (?, ?, ?, ?, 0, ?)',
      [item.id, item.title, item.content, item.openDate, item.createdAt]
    );
    set((s) => ({ timeCapsules: [...s.timeCapsules, item] }));
  },

  openTimeCapsule: async (id) => {
    await runAndSave('UPDATE time_capsules SET is_opened = 1 WHERE id = ?', [id]);
    set((s) => ({
      timeCapsules: s.timeCapsules.map((c) => (c.id === id ? { ...c, isOpened: true } : c)),
    }));
  },

  deleteTimeCapsule: async (id) => {
    await runAndSave('DELETE FROM time_capsules WHERE id = ?', [id]);
    set((s) => ({ timeCapsules: s.timeCapsules.filter((c) => c.id !== id) }));
  },

  addMediaItem: async (params) => {
    const now = new Date().toISOString();
    const item: MediaItem = {
      id: uid(),
      mediaType: params.mediaType,
      subtype: params.subtype ?? (params.mediaType === 'screen' ? 'Dizi' : ''),
      title: params.title.trim(),
      creator: (params.creator ?? '').trim(),
      status: params.status ?? 'planned',
      progress: Math.max(0, params.progress ?? 0),
      total: Math.max(0, params.total ?? 0),
      rating: Math.max(0, Math.min(5, params.rating ?? 0)),
      tags: (params.tags ?? '').trim(),
      notes: (params.notes ?? '').trim(),
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };
    await runAndSave(
      `INSERT INTO media_items (id, media_type, subtype, title, creator, status, progress, total, rating, tags, notes, is_favorite, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        item.id, item.mediaType, item.subtype, item.title, item.creator,
        item.status, item.progress, item.total, item.rating, item.tags,
        item.notes, item.createdAt, item.updatedAt,
      ]
    );
    set((s) => ({ mediaItems: [item, ...s.mediaItems] }));
  },

  updateMediaItem: async (id, partial) => {
    const existing = get().mediaItems.find((m) => m.id === id);
    if (!existing) return;
    const now = new Date().toISOString();
    const next: MediaItem = { ...existing, ...partial, updatedAt: now };

    await runAndSave(
      `UPDATE media_items SET subtype = ?, title = ?, creator = ?, status = ?, progress = ?, total = ?, rating = ?, tags = ?, notes = ?, is_favorite = ?, updated_at = ? WHERE id = ?`,
      [
        next.subtype, next.title, next.creator, next.status, next.progress,
        next.total, next.rating, next.tags, next.notes, next.isFavorite ? 1 : 0,
        next.updatedAt, id,
      ]
    );

    // Yeni "completed" olduysa +30 Coin ödülü!
    if (existing.status !== 'completed' && next.status === 'completed') {
      const appSt = useAppStore.getState();
      await appSt.updateSettings({ starsBalance: appSt.settings.starsBalance + 30 });
      playCelebrationSound(appSt.settings.soundEnabled);
      get().sayMim(`"${next.title}" bitti! +30 🪙 Mim Coin kazandın!`);
    }

    set((s) => ({
      mediaItems: s.mediaItems.map((m) => (m.id === id ? next : m)),
    }));
  },

  bumpMediaProgress: async (id, delta) => {
    const existing = get().mediaItems.find((m) => m.id === id);
    if (!existing) return;
    const nextProg = Math.max(0, existing.total > 0 ? Math.min(existing.total, existing.progress + delta) : existing.progress + delta);
    const finished = existing.total > 0 && nextProg >= existing.total;
    const nextStatus: MediaStatus = finished ? 'completed' : existing.status === 'planned' ? 'active' : existing.status;

    await get().updateMediaItem(id, { progress: nextProg, status: nextStatus });

    if (delta > 0 && !finished) {
      const appSt = useAppStore.getState();
      await appSt.updateSettings({ starsBalance: appSt.settings.starsBalance + 10 });
      playStampSound(appSt.settings.soundEnabled);
    }
  },

  deleteMediaItem: async (id) => {
    await runAndSave('DELETE FROM media_items WHERE id = ?', [id]);
    set((s) => ({ mediaItems: s.mediaItems.filter((m) => m.id !== id) }));
  },

  sendMediaToToday: async (id) => {
    const item = get().mediaItems.find((m) => m.id === id);
    if (!item) return;
    const prefix =
      item.mediaType === 'book'
        ? '📚 20 sayfa oku:'
        : item.mediaType === 'anime'
        ? '🌸 1 bölüm izle:'
        : item.mediaType === 'manga'
        ? '📖 1 bölüm oku:'
        : '🎬 İzle:';
    await get().addTask(`${prefix} ${item.title}`, 'rest', 30, todayIso());
    get().sayMim(`"${item.title}" bugünün görev listesine eklendi!`);
  },

  updatePetSlots: async (partial) => {
    const next: PetSlots = { ...get().petSlots, ...partial };
    set({ petSlots: next });
    await runAndSave(
      'UPDATE pet_slots SET floor_pet = ?, bird_pet = ?, aquarium_pets_json = ? WHERE id = 1',
      [next.floorPet, next.birdPet, JSON.stringify(next.aquariumPets)]
    );
  },

  toggleAquariumPet: async (petId) => {
    const cur = get().petSlots.aquariumPets;
    const next = cur.includes(petId) ? cur.filter((x) => x !== petId) : [...cur, petId];
    await get().updatePetSlots({ aquariumPets: next });
  },

  wipeAllData: async () => {
    const db = getDb();
    const tables = [
      'tasks',
      'time_blocks',
      'weekly_goals',
      'events',
      'projects',
      'project_steps',
      'habits',
      'habit_logs',
      'sleep_logs',
      'day_journals',
      'dump_items',
      'board_items',
      'inventory',
    ];
    for (const tbl of tables) {
      db.run(`DELETE FROM ${tbl}`);
    }
    db.run(
      `UPDATE settings SET user_name = '', wake_time = '08:00', sleep_time = '23:30',
       sound_enabled = 1, notifications_enabled = 1, quest_mode_enabled = 0,
       reduced_motion = 0, stars_balance = 0, last_cookie_date = NULL,
       onboarding_completed = 0, monthly_intentions_json = '{}' WHERE id = 1`
    );
    db.run(
      `UPDATE outfit SET hair_id = 'shoulder', hair_color_id = 'chestnut', face_id = 'happy',
       accessory_id = 'magnifier', top_id = 'detective_cape', bottom_id = 'pleated_skirt',
       shoe_id = 'brown_boots', room_theme_id = 'secret_hq' WHERE id = 1`
    );
    await persistDatabase();
    await useAppStore.getState().bootstrap();
    get().loadAll();
  },
}));
