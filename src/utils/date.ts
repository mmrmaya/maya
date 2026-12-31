/**
 * Türkçe tarih ve saat yardımcıları:
 * - Tarih biçimi: gg.aa.yyyy
 * - Saat: 24 saatlik
 * - Hafta başlangıcı: Pazartesi
 * - Gece 00.00'ı geçen uyku ve blok hesaplamaları
 */

const TR_DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const TR_DAYS_LONG = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
];
const TR_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** gg.aa.yyyy biçimi */
export function formatDateTR(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

/** Örn: 28 Aralık 2026, Pazartesi */
export function formatDateLongTR(iso: string): string {
  const d = parseIsoDate(iso);
  const dayIdx = (d.getDay() + 6) % 7; // Pazartesi = 0
  return `${d.getDate()} ${TR_MONTHS[d.getMonth()]} ${d.getFullYear()}, ${TR_DAYS_LONG[dayIdx]}`;
}

export function getDayShortTR(mondayBasedIndex: number): string {
  return TR_DAYS_SHORT[mondayBasedIndex % 7];
}

/** Pazartesi = 1 .. Pazar = 7 */
export function getIsoWeekday(iso: string): number {
  const d = parseIsoDate(iso);
  return ((d.getDay() + 6) % 7) + 1;
}

/** Haftanın Pazartesi tarihini döndürür */
export function getWeekStartIso(iso: string): string {
  const d = parseIsoDate(iso);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return toIsoDate(d);
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

/** Dakikayı 24 saatlik HH:mm biçimine çevirir (00.00'ı geçerse mod 1440 alır) */
export function minutesToTimeStr(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function timeStrToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Gece 00.00'ı geçen uyku süresini dakika cinsinden doğru hesaplar.
 * Örn: 23:30 yatış, 07:15 kalkış => 465 dk (7 sa 45 dk)
 */
export function calculateSleepDurationMinutes(bedHHMM: string, wakeHHMM: string): number {
  const bedMin = timeStrToMinutes(bedHHMM);
  const wakeMin = timeStrToMinutes(wakeHHMM);
  if (wakeMin >= bedMin) {
    return wakeMin - bedMin;
  }
  return 1440 - bedMin + wakeMin;
}

export function getTimeOfDay(): 'morning' | 'day' | 'sunset' | 'night' {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
}
