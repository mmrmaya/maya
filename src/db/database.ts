import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { MIGRATIONS } from './migrations';

interface ElectronAPI {
  isElectron: boolean;
  loadDb: () => Promise<number[] | null>;
  saveDb: (data: number[]) => Promise<boolean>;
  saveMedia: (fileName: string, base64Data: string) => Promise<string>;
  loadMedia: (fileName: string) => Promise<string | null>;
  setMiniMode?: (enabled: boolean) => Promise<boolean>;
  windowClose?: () => Promise<void>;
  windowMinimize?: () => Promise<void>;
  windowToggleMaximize?: () => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

const IDB_NAME = 'MayaninOdasiDB';
const IDB_STORE = 'sqlite_store';
const IDB_KEY = 'main_db';

let dbInstance: Database | null = null;
let currentSchemaVersion = 0;

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const idb = req.result;
      if (!idb.objectStoreNames.contains(IDB_STORE)) {
        idb.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadFromIndexedDB(): Promise<Uint8Array | null> {
  try {
    const idb = await openIndexedDB();
    return await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        const val = req.result;
        resolve(val instanceof Uint8Array ? val : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function saveToIndexedDB(bytes: Uint8Array): Promise<void> {
  const idb = await openIndexedDB();
  await new Promise<void>((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(bytes, IDB_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

const LS_FALLBACK_KEY = 'MayaninOdasiDB_b64_v1';

function uint8ToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToUint8(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function loadRawBytes(): Promise<Uint8Array | null> {
  if (window.electronAPI?.isElectron) {
    const arr = await window.electronAPI.loadDb();
    return arr ? new Uint8Array(arr) : null;
  }
  const fromIdb = await loadFromIndexedDB();
  if (fromIdb) return fromIdb;
  try {
    const b64 = window.localStorage.getItem(LS_FALLBACK_KEY);
    return b64 ? base64ToUint8(b64) : null;
  } catch {
    return null;
  }
}

export async function persistDatabase(): Promise<void> {
  if (!dbInstance) return;
  const bytes = dbInstance.export();
  if (window.electronAPI?.isElectron) {
    await window.electronAPI.saveDb(Array.from(bytes));
  } else {
    try {
      await saveToIndexedDB(bytes);
    } catch {
      // Android WebView IndexedDB fallback -> localStorage
      try {
        window.localStorage.setItem(LS_FALLBACK_KEY, uint8ToBase64(bytes));
      } catch {
        // ignore quota errors
      }
    }
  }
}

export async function initDatabase(): Promise<{ version: number }> {
  if (dbInstance) {
    return { version: currentSchemaVersion };
  }

  let SQL;
  try {
    // Android Capacitor WebView MIME-type (application/octet-stream) engelini aşmak için
    // sql-wasm.wasm dosyasını doğrudan ArrayBuffer (wasmBinary) olarak yükle!
    const targetUrl = wasmUrl.startsWith('data:') ? wasmUrl : './sql-wasm.wasm';
    const resp = await fetch(targetUrl);
    if (!resp.ok) throw new Error(`WASM fetch failed: ${resp.status}`);
    const buf = await resp.arrayBuffer();
    SQL = await initSqlJs({
      wasmBinary: buf,
    });
  } catch {
    SQL = await initSqlJs({
      locateFile: () => wasmUrl,
    });
  }

  const existing = await loadRawBytes();
  dbInstance = existing ? new SQL.Database(existing) : new SQL.Database();
  dbInstance.run('PRAGMA foreign_keys = ON;');

  // Migration tablosunu garantiye al
  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRes = dbInstance.exec('SELECT MAX(version) as v FROM schema_migrations');
  const appliedVersion = Number(appliedRes[0]?.values[0]?.[0] ?? 0);
  let latestVersion = appliedVersion;
  let changed = false;

  for (const mig of MIGRATIONS) {
    if (mig.version > appliedVersion) {
      dbInstance.run(mig.sql);
      dbInstance.run(
        'INSERT OR REPLACE INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
        [mig.version, mig.name, new Date().toISOString()]
      );
      latestVersion = mig.version;
      changed = true;
    }
  }

  currentSchemaVersion = latestVersion;
  if (changed || !existing) {
    await persistDatabase();
  }

  return { version: currentSchemaVersion };
}

export function getDb(): Database {
  if (!dbInstance) {
    throw new Error('Veritabanı henüz başlatılmadı.');
  }
  return dbInstance;
}

export function getSchemaVersion(): number {
  return currentSchemaVersion;
}

export function queryAll<T = Record<string, SqlValue>>(
  sql: string,
  params: SqlValue[] = []
): T[] {
  const db = getDb();
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

export function queryOne<T = Record<string, SqlValue>>(
  sql: string,
  params: SqlValue[] = []
): T | null {
  const rows = queryAll<T>(sql, params);
  return rows[0] ?? null;
}

export async function runAndSave(sql: string, params: SqlValue[] = []): Promise<void> {
  const db = getDb();
  db.run(sql, params);
  await persistDatabase();
}
