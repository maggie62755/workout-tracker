import type { Exercise, WorkoutLog } from '../types';

const DB_NAME = 'workout_tracker_local_db';
const DB_VERSION = 1;
const STORE_KV = 'kv';

const KEY_EXERCISES = 'exercises';
const KEY_LOGS = 'logs';
const KEY_INITIALIZED = 'initialized';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('此瀏覽器不支援 IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('無法開啟本機資料庫'));
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, 'readonly');
    const req = tx.objectStore(STORE_KV).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, 'readwrite');
    tx.objectStore(STORE_KV).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbIsInitialized(): Promise<boolean> {
  const flag = await idbGet<boolean>(KEY_INITIALIZED);
  return Boolean(flag);
}

export async function idbReadAll(): Promise<{
  initialized: boolean;
  exercises: Exercise[];
  logs: WorkoutLog[];
}> {
  const [initialized, exercises, logs] = await Promise.all([
    idbGet<boolean>(KEY_INITIALIZED),
    idbGet<Exercise[]>(KEY_EXERCISES),
    idbGet<WorkoutLog[]>(KEY_LOGS),
  ]);
  return {
    initialized: Boolean(initialized),
    exercises: Array.isArray(exercises) ? exercises : [],
    logs: Array.isArray(logs) ? logs : [],
  };
}

export async function idbWriteExercises(exercises: Exercise[]): Promise<void> {
  await idbSet(KEY_EXERCISES, exercises);
  await idbSet(KEY_INITIALIZED, true);
}

export async function idbWriteLogs(logs: WorkoutLog[]): Promise<void> {
  await idbSet(KEY_LOGS, logs);
  await idbSet(KEY_INITIALIZED, true);
}

export async function idbWriteAll(
  exercises: Exercise[],
  logs: WorkoutLog[]
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, 'readwrite');
    const store = tx.objectStore(STORE_KV);
    store.put(exercises, KEY_EXERCISES);
    store.put(logs, KEY_LOGS);
    store.put(true, KEY_INITIALIZED);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
