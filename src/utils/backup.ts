import { getDb, persistDatabase, queryAll } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';

const BACKUP_TABLES = [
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
  'outfit',
  'inventory',
  'water_logs',
  'time_capsules',
  'media_items',
  'pet_slots',
  'settings',
];

/**
 * Tüm veritabanını (Hayal Panosu fotoğrafları dahil) tek bir JSON yedek dosyası olarak dışa aktarır.
 */
export async function exportFullBackup(): Promise<void> {
  const payload: Record<string, unknown> = {
    app: 'MiminOdasi',
    version: 1,
    exportedAt: new Date().toISOString(),
    tables: {} as Record<string, unknown[]>,
  };

  const tablesMap: Record<string, unknown[]> = {};
  for (const tbl of BACKUP_TABLES) {
    tablesMap[tbl] = queryAll(`SELECT * FROM ${tbl}`);
  }
  payload.tables = tablesMap;

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mimin-odasi-yedek-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * JSON yedek dosyasından tüm tabloları geri yükler.
 */
export async function importFullBackup(file: File): Promise<{ ok: boolean; message: string }> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text) as { app?: string; tables?: Record<string, Record<string, unknown>[]> };
    if (!parsed.tables || typeof parsed.tables !== 'object') {
      return { ok: false, message: 'Geçersiz yedek dosyası biçimi.' };
    }

    const db = getDb();
    db.run('PRAGMA foreign_keys = OFF;');
    try {
      for (const tbl of BACKUP_TABLES) {
        const rows = parsed.tables[tbl];
        if (!Array.isArray(rows)) continue;
        db.run(`DELETE FROM ${tbl}`);
        for (const row of rows) {
          const cols = Object.keys(row);
          if (cols.length === 0) continue;
          const placeholders = cols.map(() => '?').join(', ');
          const values = cols.map((c) => row[c] as string | number | null);
          db.run(`INSERT INTO ${tbl} (${cols.join(', ')}) VALUES (${placeholders})`, values);
        }
      }
    } finally {
      db.run('PRAGMA foreign_keys = ON;');
    }

    await persistDatabase();
    await useAppStore.getState().bootstrap();
    usePlannerStore.getState().loadAll();
    return { ok: true, message: 'Yedek başarıyla geri yüklendi!' };
  } catch (err) {
    return { ok: false, message: `Yedek yüklenemedi: ${(err as Error).message}` };
  }
}
