export type NavScreen =
  | 'today'
  | 'week'
  | 'month'
  | 'projects'
  | 'habits'
  | 'stats'
  | 'board'
  | 'wardrobe'
  | 'culture'
  | 'settings';

export type TaskCategory =
  | 'work'
  | 'study'
  | 'home'
  | 'sport'
  | 'rest'
  | 'personal';

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  durationMin: number;
  scheduledDate: string; // YYYY-MM-DD
  isCompleted: boolean;
  completedAt: string | null;
  projectStepId: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface TimeBlock {
  id: string;
  taskId: string | null;
  title: string;
  category: TaskCategory;
  date: string; // YYYY-MM-DD
  startMinute: number; // 0..1439
  durationMin: number; // can cross midnight (> 1440 - startMinute)
  actualSeconds: number;
  status: 'planned' | 'running' | 'paused' | 'completed';
  timerStartedAt: string | null;
  accumulatedSeconds: number;
  createdAt: string;
}

export interface WeeklyGoal {
  id: string;
  weekStartDate: string; // Monday YYYY-MM-DD
  slotIndex: number; // 1..3
  title: string;
  isCompleted: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  eventType: 'appointment' | 'birthday' | 'exam' | 'holiday';
  date: string; // YYYY-MM-DD
  monthDay: string; // MM-DD
  isYearly: boolean;
  notes: string;
}

export interface Project {
  id: string;
  title: string;
  color: string;
  icon: string;
  targetDate: string | null;
  isFocus: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface ProjectStep {
  id: string;
  projectId: string;
  title: string;
  isCompleted: boolean;
  dueDate: string | null;
  recurrenceType: 'none' | 'daily' | 'weekdays' | 'monthly';
  recurrenceDays: number[];
  linkedTaskId: string | null;
  sortOrder: number;
}

export interface Habit {
  id: string;
  title: string;
  icon: string;
  daysOfWeek: number[]; // 1=Mon .. 7=Sun
  roomItem: string;
  mayaAction: string;
  isArchived: boolean;
  createdAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completedAt: string;
}

export interface SleepLog {
  id: string;
  date: string; // Wake-up date YYYY-MM-DD
  bedAt: string; // ISO
  wakeAt: string; // ISO
  durationMin: number;
}

export interface DayJournal {
  date: string; // YYYY-MM-DD
  mood: number; // 1..5
  note: string;
  dayEnded: boolean;
  updatedAt: string;
}

export interface DumpItem {
  id: string;
  content: string;
  createdAt: string;
  convertedTaskId: string | null;
  isArchived: boolean;
}

export interface BoardItem {
  id: string;
  itemType: 'photo' | 'note';
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  color: string;
  createdAt: string;
}

export interface Outfit {
  hairId: string;
  hairColorId: string;
  faceId: string;
  accessoryId: string;
  topId: string;
  bottomId: string;
  shoeId: string;
  roomThemeId: string;
  skinToneId?: string;
  catBreedId?: string;
  dressId?: string;
}

export type MediaType = 'book' | 'screen' | 'anime' | 'manga';
export type MediaStatus = 'planned' | 'active' | 'completed' | 'paused';

export interface MediaItem {
  id: string;
  mediaType: MediaType;
  subtype: string; // screen: 'Dizi' | 'Film'
  title: string;
  creator: string; // Yazar / Stüdyo / Yönetmen
  status: MediaStatus;
  progress: number; // sayfa veya bölüm
  total: number;
  rating: number; // 0..5
  tags: string;
  notes: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PetSlots {
  floorPet: string; // sarman | siyam | tekir | scottish | van | golden | none
  birdPet: string; // none | budgie_blue | budgie_mint | parrot_sun
  aquariumPets: string[]; // clownfish | angelfish | caretta
}

export interface PinnedTaskTemplate {
  id: string;
  title: string;
  category: TaskCategory;
  durationMin: number;
}

export interface InventoryItem {
  itemId: string;
  category: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface AppSettings {
  userName: string;
  wakeTime: string; // HH:mm
  sleepTime: string; // HH:mm
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  questModeEnabled: boolean;
  reducedMotion: boolean;
  starsBalance: number;
  lastCookieDate: string | null;
  onboardingCompleted: boolean;
  monthlyIntentions: Record<string, string>;
}
