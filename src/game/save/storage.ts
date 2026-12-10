/**
 * Minimal IndexedDB wrapper with a localStorage fallback.
 * Two slots are kept: "main" and "backup" (the previous save).
 */
const DB_NAME = 'jade-dynasties';
const DB_VERSION = 1;
const STORE = 'saves';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return dbPromise;
}

async function put(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      localStorage.setItem(`${DB_NAME}:${key}`, JSON.stringify(value));
    } catch {
      /* ignore */
    }
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
}

async function get<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(`${DB_NAME}:${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  return await new Promise<T | null>((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).get(key);
    request.onsuccess = () => resolve((request.result as T) ?? null);
    request.onerror = () => resolve(null);
  });
}

export async function saveSlot(key: 'main' | 'backup', value: unknown): Promise<void> {
  if (key === 'main') {
    const previous = await get<unknown>('main');
    if (previous) await put('backup', previous);
  }
  await put(key, value);
}

export async function loadSlot<T>(key: 'main' | 'backup'): Promise<T | null> {
  return await get<T>(key);
}

export async function hasSave(): Promise<boolean> {
  const main = await get<unknown>('main');
  return !!main;
}

export async function clearSaves(): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      localStorage.removeItem(`${DB_NAME}:main`);
      localStorage.removeItem(`${DB_NAME}:backup`);
    } catch {
      /* ignore */
    }
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
}
