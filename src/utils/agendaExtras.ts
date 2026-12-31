import type { TaskCategory } from '../types/models';

export interface TimetableSlot {
  id: string;
  dayIndex: number; // 0 = Pzt ... 6 = Paz
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  title: string;
  color: string;
  category: TaskCategory;
}

export interface CountdownItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  icon: string;
  color: string;
}

export interface SubTaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskExtraMeta {
  important?: boolean;
  tags?: string[];
  subtasks?: SubTaskItem[];
}

export interface RoutinePack {
  id: string;
  name: string;
  icon: string;
  items: { title: string; category: TaskCategory; durationMin: number }[];
}

export interface DailyWellbeing {
  gratitude: [string, string, string];
  caffeine: number;
  steps: number;
  pomodoros: number;
}

export const DEFAULT_ROUTINES: RoutinePack[] = [
  {
    id: 'morning_pack',
    name: 'Sabah Rutini',
    icon: '🌅',
    items: [
      { title: 'Yatağı topla & odayı havalandır', category: 'home', durationMin: 15 },
      { title: '1 büyük bardak su iç', category: 'personal', durationMin: 15 },
      { title: '10 dk hafif esneme', category: 'sport', durationMin: 15 },
      { title: 'Günün 3 önceliğini belirle', category: 'work', durationMin: 15 },
    ],
  },
  {
    id: 'exam_pack',
    name: 'Sınav Haftası',
    icon: '📚',
    items: [
      { title: 'Konu özeti çıkar #okul', category: 'study', durationMin: 45 },
      { title: '25 soru çöz & yanlışları incele #okul', category: 'study', durationMin: 45 },
      { title: 'Kısa nefes & göz dinlendirme molası', category: 'rest', durationMin: 15 },
      { title: 'Tekrar kartlarını gözden geçir #okul', category: 'study', durationMin: 30 },
    ],
  },
  {
    id: 'clean_pack',
    name: 'Temizlik & Düzen',
    icon: '🧹',
    items: [
      { title: 'Çalışma masasını düzenle', category: 'home', durationMin: 15 },
      { title: 'Kıyafetleri katla & dolaba koy', category: 'home', durationMin: 20 },
      { title: 'Çöp & bardakları mutfağa götür', category: 'home', durationMin: 15 },
      { title: 'Kendine sıcak çay yap & dinlen', category: 'rest', durationMin: 20 },
    ],
  },
];

export const TIMETABLE_COLORS = [
  '#F5A9C4',
  '#C9B6E8',
  '#AFD4F0',
  '#B8E2C8',
  '#F9E2A0',
  '#FAD2B8',
];

export function readJsonSetting<T>(
  monthlyIntentions: Record<string, string>,
  key: string,
  fallback: T,
): T {
  try {
    const raw = monthlyIntentions[key];
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function daysUntilDate(targetIso: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = targetIso.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return 0;
  const target = new Date(y, m - 1, d);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#[a-zA-ZçğıöşüÇĞİÖŞÜ0-9_]+/g);
  return matches ? Array.from(new Set(matches.map((t) => t.toLowerCase()))) : [];
}
