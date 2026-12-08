import type { AppSettings, Exercise, WorkoutLog } from '../types';
import { getTodayStr, shiftDateStr } from '../utils/date';
import { createDemoEquipmentSvg } from '../utils/image';
import {
  idbGetValue,
  idbReadAll,
  idbSetValue,
  idbWriteAll,
  idbWriteExercises,
  idbWriteLogs,
} from './localDb';

const SETTINGS_STORAGE_KEY = 'wt_settings_v1';
const LEGACY_LOCAL_EXERCISES_KEY = 'wt_local_exercises_v1';
const LEGACY_LOCAL_LOGS_KEY = 'wt_local_logs_v1';

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        apiUrl: String(parsed.apiUrl || ''),
        apiKey: String(parsed.apiKey || ''),
        usePrivatePhotoProxy: Boolean(parsed.usePrivatePhotoProxy),
      };
    }
  } catch {
    // ignore
  }
  return {
    apiUrl: '',
    apiKey: '',
    usePrivatePhotoProxy: true,
  };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function isCloudConfigured(settings: AppSettings): boolean {
  return Boolean(settings.apiUrl.trim() && settings.apiKey.trim());
}

/**
 * 編碼／解碼「一鍵連線專屬連結」用的設定物件（#setup=...）
 */
export function encodeSetupPayload(settings: AppSettings): string {
  const json = JSON.stringify({
    u: settings.apiUrl.trim(),
    k: settings.apiKey.trim(),
    p: settings.usePrivatePhotoProxy ? 1 : 0,
  });
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeSetupPayload(encoded: string): AppSettings | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    const apiUrl = String(parsed.u || parsed.apiUrl || '').trim();
    const apiKey = String(parsed.k || parsed.apiKey || '').trim();
    if (!apiUrl || !apiKey) return null;
    return {
      apiUrl,
      apiKey,
      usePrivatePhotoProxy: parsed.p !== undefined ? Boolean(parsed.p) : true,
    };
  } catch {
    return null;
  }
}

/* ============================================================================
 * 本機資料庫（IndexedDB，支援數百張器材照片；自動搬移舊版 localStorage 資料）
 * ==========================================================================*/

function normalizeExercises(rawList: Partial<Exercise>[]): Exercise[] {
  return rawList.map((ex) => {
    const id = String(ex.exercise_id || `local_ex_${Date.now()}`);
    const isLegacyDemoSvg =
      id.startsWith('demo_ex_') &&
      String(ex.photo_url || '').startsWith('data:image/svg+xml');
    return {
      exercise_id: id,
      name: String(ex.name || '').trim(),
      muscle_group: String(ex.muscle_group || '其他').trim(),
      equipment: String(ex.equipment || '固定式機械').trim(),
      default_unit: String(ex.default_unit || 'kg').trim(),
      photo_file_id: String(ex.photo_file_id || ''),
      photo_url: isLegacyDemoSvg
        ? createDemoEquipmentSvg(String(ex.name || ''), String(ex.muscle_group || ''))
        : String(ex.photo_url || ''),
      notes: String(ex.notes || ''),
      created_at: String(ex.created_at || new Date().toISOString()),
      active: ex.active !== false,
      weight_scale: String(ex.weight_scale || ''),
    };
  });
}

function buildDemoSeed(): { exercises: Exercise[]; logs: WorkoutLog[] } {
  const today = getTodayStr();
  const d1 = shiftDateStr(today, -6);
  const d2 = shiftDateStr(today, -3);
  const d3 = shiftDateStr(today, -1);

  const exercises: Exercise[] = [
    {
      exercise_id: 'demo_ex_1',
      name: '紅色坐姿推胸機',
      muscle_group: '胸',
      equipment: '固定式機械',
      default_unit: 'kg',
      photo_file_id: '',
      photo_url: createDemoEquipmentSvg('紅色坐姿推胸機', '胸 · 固定式機械'),
      notes: '座椅調第 4 格，手把對齊胸線',
      created_at: `${d1}T09:00:00`,
      active: true,
    },
    {
      exercise_id: 'demo_ex_2',
      name: '滑輪高位下拉機',
      muscle_group: '背',
      equipment: '滑輪機',
      default_unit: 'lb',
      photo_file_id: '',
      photo_url: createDemoEquipmentSvg('滑輪高位下拉機', '背 · 滑輪機'),
      notes: '腿墊壓緊，挺胸往下拉到鎖骨',
      created_at: `${d1}T09:05:00`,
      active: true,
    },
    {
      exercise_id: 'demo_ex_3',
      name: '史密斯深蹲',
      muscle_group: '腿',
      equipment: '史密斯機',
      default_unit: 'kg',
      photo_file_id: '',
      photo_url: createDemoEquipmentSvg('史密斯深蹲', '腿 · 史密斯機'),
      notes: '雙腳略往前站，記單邊或總重量皆可',
      created_at: `${d1}T09:10:00`,
      active: true,
    },
    {
      exercise_id: 'demo_ex_4',
      name: '角落插銷划船機',
      muscle_group: '背',
      equipment: '固定式機械',
      default_unit: '格',
      photo_file_id: '',
      photo_url: createDemoEquipmentSvg('角落插銷划船機', '背 · 固定式機械'),
      notes: '胸墊調到 3 號孔，用下方窄握把',
      created_at: `${d2}T10:00:00`,
      active: true,
    },
  ];

  const logs: WorkoutLog[] = [
    {
      log_id: 'demo_log_1',
      date: d1,
      timestamp: `${d1}T18:10:00`,
      exercise_id: 'demo_ex_1',
      exercise_name: '紅色坐姿推胸機',
      set_no: 1,
      weight: 25,
      unit: 'kg',
      reps: 12,
      notes: '',
    },
    {
      log_id: 'demo_log_2',
      date: d1,
      timestamp: `${d1}T18:14:00`,
      exercise_id: 'demo_ex_1',
      exercise_name: '紅色坐姿推胸機',
      set_no: 2,
      weight: 30,
      unit: 'kg',
      reps: 10,
      notes: '',
    },
    {
      log_id: 'demo_log_3',
      date: d2,
      timestamp: `${d2}T19:05:00`,
      exercise_id: 'demo_ex_1',
      exercise_name: '紅色坐姿推胸機',
      set_no: 1,
      weight: 30,
      unit: 'kg',
      reps: 12,
      notes: '比上次穩',
    },
    {
      log_id: 'demo_log_4',
      date: d2,
      timestamp: `${d2}T19:10:00`,
      exercise_id: 'demo_ex_1',
      exercise_name: '紅色坐姿推胸機',
      set_no: 2,
      weight: 35,
      unit: 'kg',
      reps: 10,
      notes: '',
    },
    {
      log_id: 'demo_log_5',
      date: d2,
      timestamp: `${d2}T19:20:00`,
      exercise_id: 'demo_ex_2',
      exercise_name: '滑輪高位下拉機',
      set_no: 1,
      weight: 60,
      unit: 'lb',
      reps: 12,
      notes: '',
    },
    {
      log_id: 'demo_log_6',
      date: d3,
      timestamp: `${d3}T18:30:00`,
      exercise_id: 'demo_ex_3',
      exercise_name: '史密斯深蹲',
      set_no: 1,
      weight: 60,
      unit: 'kg',
      reps: 12,
      notes: '',
    },
    {
      log_id: 'demo_log_7',
      date: d3,
      timestamp: `${d3}T18:36:00`,
      exercise_id: 'demo_ex_4',
      exercise_name: '角落插銷划船機',
      set_no: 1,
      weight: 6,
      unit: '格',
      reps: 12,
      notes: '',
    },
  ];

  return { exercises, logs };
}

async function getLocalData(): Promise<{ exercises: Exercise[]; logs: WorkoutLog[] }> {
  try {
    const stored = await idbReadAll();
    if (stored.initialized) {
      return {
        exercises: normalizeExercises(stored.exercises),
        logs: stored.logs,
      };
    }

    // 首次開啟 IndexedDB：若舊版 localStorage 有資料，自動無痛遷移過來
    const legacyExRaw = localStorage.getItem(LEGACY_LOCAL_EXERCISES_KEY);
    const legacyLogsRaw = localStorage.getItem(LEGACY_LOCAL_LOGS_KEY);
    if (legacyExRaw || legacyLogsRaw) {
      const migratedEx = legacyExRaw
        ? normalizeExercises(JSON.parse(legacyExRaw) as Partial<Exercise>[])
        : [];
      const migratedLogs = legacyLogsRaw ? (JSON.parse(legacyLogsRaw) as WorkoutLog[]) : [];
      await idbWriteAll(migratedEx, migratedLogs);
      localStorage.removeItem(LEGACY_LOCAL_EXERCISES_KEY);
      localStorage.removeItem(LEGACY_LOCAL_LOGS_KEY);
      return { exercises: migratedEx, logs: migratedLogs };
    }

    // 全新使用者：先塞入 4 筆示範資料方便上手
    const seed = buildDemoSeed();
    await idbWriteAll(seed.exercises, seed.logs);
    return seed;
  } catch {
    // 萬一極少數私密瀏覽模式禁用 IndexedDB，降級回示範資料
    return buildDemoSeed();
  }
}

/* ============================================================================
 * Google Apps Script HTTP 工具
 * ==========================================================================*/

async function gasGet<T>(settings: AppSettings, params: Record<string, string>): Promise<T> {
  const url = new URL(settings.apiUrl.trim());
  url.searchParams.set('key', settings.apiKey.trim());
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') url.searchParams.set(k, v);
  });

  const res = await fetch(url.toString(), {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`連線失敗 (HTTP ${res.status})`);
  }
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || 'Apps Script 回傳錯誤');
  }
  return data as T;
}

async function gasPost<T>(settings: AppSettings, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(settings.apiUrl.trim(), {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      ...payload,
      key: settings.apiKey.trim(),
    }),
  });
  if (!res.ok) {
    throw new Error(`寫入失敗 (HTTP ${res.status})`);
  }
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || 'Apps Script 寫入錯誤');
  }
  return data as T;
}

/* ============================================================================
 * 對外統一 API（自動切換 雲端 Google Sheets / 本機 IndexedDB 模式）
 * ==========================================================================*/

export async function pingCloud(settings: AppSettings): Promise<{
  sheetName: string;
  folderName: string;
  photoPublic: boolean;
}> {
  return gasGet(settings, { action: 'ping' });
}

export async function fetchBootstrap(settings: AppSettings): Promise<{
  exercises: Exercise[];
  logs: WorkoutLog[];
  mode: 'cloud' | 'local';
}> {
  if (!isCloudConfigured(settings)) {
    const local = await getLocalData();
    return { ...local, mode: 'local' };
  }
  const res = await gasGet<{ exercises: Exercise[]; logs: WorkoutLog[] }>(settings, {
    action: 'bootstrap',
  });
  return {
    exercises: (res.exercises || []).map((ex) => ({
      ...ex,
      weight_scale: String(ex.weight_scale ?? ''),
    })),
    logs: res.logs || [],
    mode: 'cloud',
  };
}

export async function createExercise(
  settings: AppSettings,
  input: {
    name: string;
    muscle_group: string;
    equipment: string;
    default_unit: string;
    weight_scale?: string;
    notes: string;
    photo_base64?: string;
  }
): Promise<Exercise> {
  if (!isCloudConfigured(settings)) {
    const { exercises } = await getLocalData();
    const newEx: Exercise = {
      exercise_id: `local_ex_${Date.now()}`,
      name: input.name.trim(),
      muscle_group: input.muscle_group,
      equipment: input.equipment,
      default_unit: input.default_unit,
      photo_file_id: '',
      photo_url: input.photo_base64 || '',
      notes: input.notes.trim(),
      created_at: new Date().toISOString(),
      active: true,
      weight_scale: input.weight_scale || '',
    };
    await idbWriteExercises([newEx, ...exercises]);
    return newEx;
  }

  const res = await gasPost<{ exercise: Exercise }>(settings, {
    action: 'addExercise',
    ...input,
  });
  return res.exercise;
}

export async function updateExercise(
  settings: AppSettings,
  input: {
    exercise_id: string;
    name: string;
    muscle_group: string;
    equipment: string;
    default_unit: string;
    weight_scale?: string;
    notes: string;
    photo_base64?: string;
  }
): Promise<Exercise> {
  if (!isCloudConfigured(settings)) {
    const { exercises } = await getLocalData();
    const updated = exercises.map((ex) => {
      if (ex.exercise_id !== input.exercise_id) return ex;
      return {
        ...ex,
        name: input.name.trim(),
        muscle_group: input.muscle_group,
        equipment: input.equipment,
        default_unit: input.default_unit,
        notes: input.notes.trim(),
        weight_scale:
          input.weight_scale !== undefined ? input.weight_scale : ex.weight_scale || '',
        photo_url: input.photo_base64 ? input.photo_base64 : ex.photo_url,
      };
    });
    await idbWriteExercises(updated);
    const found = updated.find((e) => e.exercise_id === input.exercise_id);
    if (!found) throw new Error('找不到該動作');
    return found;
  }

  const res = await gasPost<{ exercise: Exercise }>(settings, {
    action: 'updateExercise',
    ...input,
  });
  return res.exercise;
}

export async function removeExercise(settings: AppSettings, exerciseId: string): Promise<void> {
  if (!isCloudConfigured(settings)) {
    const { exercises } = await getLocalData();
    await idbWriteExercises(exercises.filter((e) => e.exercise_id !== exerciseId));
    return;
  }
  await gasPost(settings, { action: 'deleteExercise', exercise_id: exerciseId });
}

export async function createLog(
  settings: AppSettings,
  input: {
    date: string;
    exercise_id: string;
    exercise_name: string;
    set_no?: number;
    weight: number;
    unit: string;
    reps: number;
    notes: string;
  }
): Promise<WorkoutLog> {
  if (!isCloudConfigured(settings)) {
    const { logs } = await getLocalData();
    const sameDayCount = logs.filter(
      (l) => l.date === input.date && l.exercise_id === input.exercise_id
    ).length;
    const newLog: WorkoutLog = {
      log_id: `local_log_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      date: input.date,
      timestamp: new Date().toISOString(),
      exercise_id: input.exercise_id,
      exercise_name: input.exercise_name,
      set_no: input.set_no || sameDayCount + 1,
      weight: input.weight,
      unit: input.unit,
      reps: input.reps,
      notes: input.notes.trim(),
    };
    await idbWriteLogs([newLog, ...logs]);
    return newLog;
  }

  const res = await gasPost<{ log: WorkoutLog }>(settings, {
    action: 'addLog',
    ...input,
  });
  return res.log;
}

export async function updateLog(
  settings: AppSettings,
  input: {
    log_id: string;
    date?: string;
    weight: number;
    unit: string;
    reps: number;
    notes: string;
  }
): Promise<WorkoutLog> {
  if (!isCloudConfigured(settings)) {
    const { logs } = await getLocalData();
    const updated = logs.map((l) => {
      if (l.log_id !== input.log_id) return l;
      return {
        ...l,
        date: input.date ? input.date : l.date,
        weight: input.weight,
        unit: input.unit.trim() || l.unit,
        reps: input.reps,
        notes: input.notes.trim(),
      };
    });
    await idbWriteLogs(updated);
    const found = updated.find((l) => l.log_id === input.log_id);
    if (!found) throw new Error('找不到該筆紀錄');
    return found;
  }

  const res = await gasPost<{ log: WorkoutLog }>(settings, {
    action: 'updateLog',
    ...input,
  });
  return res.log;
}

export async function removeLog(settings: AppSettings, logId: string): Promise<void> {
  if (!isCloudConfigured(settings)) {
    const { logs } = await getLocalData();
    await idbWriteLogs(logs.filter((l) => l.log_id !== logId));
    return;
  }
  await gasPost(settings, { action: 'deleteLog', log_id: logId });
}

/* ============================================================================
 * 雲端資料快取：開啟 App 時先秒開上次的資料，背景再跟 Google Sheets 同步
 * ==========================================================================*/

const CLOUD_CACHE_KEY = 'cloud_cache_v1';

interface CloudCache {
  apiUrl: string;
  exercises: Exercise[];
  logs: WorkoutLog[];
  savedAt: string;
}

export async function readCloudCache(
  settings: AppSettings
): Promise<{ exercises: Exercise[]; logs: WorkoutLog[] } | null> {
  const cache = await idbGetValue<CloudCache>(CLOUD_CACHE_KEY);
  if (!cache || cache.apiUrl !== settings.apiUrl.trim()) return null;
  if (!Array.isArray(cache.exercises) || !Array.isArray(cache.logs)) return null;
  return { exercises: cache.exercises, logs: cache.logs };
}

export async function writeCloudCache(
  settings: AppSettings,
  exercises: Exercise[],
  logs: WorkoutLog[]
): Promise<void> {
  await idbSetValue<CloudCache>(CLOUD_CACHE_KEY, {
    apiUrl: settings.apiUrl.trim(),
    exercises,
    logs,
    savedAt: new Date().toISOString(),
  });
}

/* ============================================================================
 * 私人照片快取：記憶體 + IndexedDB，同一張照片只下載一次
 * ==========================================================================*/

const PHOTO_CACHE_PREFIX = 'photo:';
const privatePhotoCache = new Map<string, string>();
const privatePhotoInflight = new Map<string, Promise<string>>();

export async function cachePrivatePhoto(fileId: string, dataUrl: string): Promise<void> {
  if (!fileId || !dataUrl) return;
  privatePhotoCache.set(fileId, dataUrl);
  await idbSetValue(PHOTO_CACHE_PREFIX + fileId, dataUrl);
}

export function getCachedPrivatePhotoSync(fileId: string): string {
  return privatePhotoCache.get(fileId) || '';
}

export async function fetchPrivatePhoto(
  settings: AppSettings,
  fileId: string
): Promise<string> {
  const mem = privatePhotoCache.get(fileId);
  if (mem) return mem;

  const inflight = privatePhotoInflight.get(fileId);
  if (inflight) return inflight;

  const task = (async () => {
    const stored = await idbGetValue<string>(PHOTO_CACHE_PREFIX + fileId);
    if (stored) {
      privatePhotoCache.set(fileId, stored);
      return stored;
    }
    const res = await gasGet<{ dataUrl: string }>(settings, {
      action: 'photo',
      file_id: fileId,
    });
    await cachePrivatePhoto(fileId, res.dataUrl);
    return res.dataUrl;
  })();

  privatePhotoInflight.set(fileId, task);
  try {
    return await task;
  } finally {
    privatePhotoInflight.delete(fileId);
  }
}

export async function resetLocalDemoData(): Promise<void> {
  const seed = buildDemoSeed();
  await idbWriteAll(seed.exercises, seed.logs);
}

export async function clearLocalData(): Promise<void> {
  await idbWriteAll([], []);
}

export async function importLocalBackup(rawJson: string): Promise<{
  exercisesCount: number;
  logsCount: number;
}> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('備份檔不是合法的 JSON 格式');
  }
  const obj = parsed as { exercises?: Partial<Exercise>[]; logs?: WorkoutLog[] };
  if (!Array.isArray(obj.exercises) || !Array.isArray(obj.logs)) {
    throw new Error('備份檔缺少 exercises 或 logs 欄位');
  }
  const cleanExercises = normalizeExercises(obj.exercises);
  const cleanLogs = obj.logs.map((l) => ({
    log_id: String(l.log_id || `local_log_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
    date: String(l.date || getTodayStr()).slice(0, 10),
    timestamp: String(l.timestamp || new Date().toISOString()),
    exercise_id: String(l.exercise_id || ''),
    exercise_name: String(l.exercise_name || ''),
    set_no: Number(l.set_no) || 1,
    weight: Number(l.weight) || 0,
    unit: String(l.unit || 'kg'),
    reps: Number(l.reps) || 0,
    notes: String(l.notes || ''),
  }));
  await idbWriteAll(cleanExercises, cleanLogs);
  return { exercisesCount: cleanExercises.length, logsCount: cleanLogs.length };
}
