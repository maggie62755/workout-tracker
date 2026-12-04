import type { AppSettings, Exercise, WorkoutLog } from '../types';
import { getTodayStr, shiftDateStr } from '../utils/date';
import { createDemoEquipmentSvg } from '../utils/image';

const SETTINGS_STORAGE_KEY = 'wt_settings_v1';
const LOCAL_EXERCISES_KEY = 'wt_local_exercises_v1';
const LOCAL_LOGS_KEY = 'wt_local_logs_v1';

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

/* ============================================================================
 * 本機示範資料（還沒設定 Google Apps Script 時也能立刻完整體驗）
 * ==========================================================================*/

function seedLocalDemoData(): { exercises: Exercise[]; logs: WorkoutLog[] } {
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
      exercise_name: '斜板腿推機',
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

  localStorage.setItem(LOCAL_EXERCISES_KEY, JSON.stringify(exercises));
  localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(logs));
  return { exercises, logs };
}

function getLocalData(): { exercises: Exercise[]; logs: WorkoutLog[] } {
  const rawEx = localStorage.getItem(LOCAL_EXERCISES_KEY);
  const rawLogs = localStorage.getItem(LOCAL_LOGS_KEY);
  if (!rawEx || !rawLogs) {
    return seedLocalDemoData();
  }
  try {
    const parsedExercises = (JSON.parse(rawEx) as Partial<Exercise>[]).map((ex) => {
      const id = ex.exercise_id || '';
      const isLegacyDemoSvg =
        id.startsWith('demo_ex_') && String(ex.photo_url || '').startsWith('data:image/svg+xml');
      return {
        exercise_id: id,
        name: ex.name || '',
        muscle_group: ex.muscle_group || '其他',
        equipment: ex.equipment || '固定式機械',
        default_unit: ex.default_unit || 'kg',
        photo_file_id: ex.photo_file_id || '',
        photo_url: isLegacyDemoSvg
          ? createDemoEquipmentSvg(ex.name || '', ex.muscle_group || '')
          : ex.photo_url || '',
        notes: ex.notes || '',
        created_at: ex.created_at || '',
        active: ex.active !== false,
      };
    });
    return {
      exercises: parsedExercises,
      logs: JSON.parse(rawLogs) as WorkoutLog[],
    };
  } catch {
    return seedLocalDemoData();
  }
}

function saveLocalExercises(exercises: Exercise[]) {
  localStorage.setItem(LOCAL_EXERCISES_KEY, JSON.stringify(exercises));
}

function saveLocalLogs(logs: WorkoutLog[]) {
  localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(logs));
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
  // 使用 text/plain;charset=utf-8 避開瀏覽器 CORS preflight，Apps Script 仍可用 JSON.parse 讀取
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
 * 對外統一 API（依設定自動切換 雲端 Google Sheets / 本機示範模式）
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
    const local = getLocalData();
    return { ...local, mode: 'local' };
  }
  const res = await gasGet<{ exercises: Exercise[]; logs: WorkoutLog[] }>(settings, {
    action: 'bootstrap',
  });
  return {
    exercises: res.exercises || [],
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
    notes: string;
    photo_base64?: string;
  }
): Promise<Exercise> {
  if (!isCloudConfigured(settings)) {
    const { exercises } = getLocalData();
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
    };
    saveLocalExercises([newEx, ...exercises]);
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
    notes: string;
    photo_base64?: string;
  }
): Promise<Exercise> {
  if (!isCloudConfigured(settings)) {
    const { exercises } = getLocalData();
    const updated = exercises.map((ex) => {
      if (ex.exercise_id !== input.exercise_id) return ex;
      return {
        ...ex,
        name: input.name.trim(),
        muscle_group: input.muscle_group,
        equipment: input.equipment,
        default_unit: input.default_unit,
        notes: input.notes.trim(),
        photo_url: input.photo_base64 ? input.photo_base64 : ex.photo_url,
      };
    });
    saveLocalExercises(updated);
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
    const { exercises } = getLocalData();
    saveLocalExercises(exercises.filter((e) => e.exercise_id !== exerciseId));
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
    const { logs } = getLocalData();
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
    saveLocalLogs([newLog, ...logs]);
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
    const { logs } = getLocalData();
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
    saveLocalLogs(updated);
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
    const { logs } = getLocalData();
    saveLocalLogs(logs.filter((l) => l.log_id !== logId));
    return;
  }
  await gasPost(settings, { action: 'deleteLog', log_id: logId });
}

const privatePhotoCache = new Map<string, string>();

export async function fetchPrivatePhoto(
  settings: AppSettings,
  fileId: string
): Promise<string> {
  if (privatePhotoCache.has(fileId)) {
    return privatePhotoCache.get(fileId)!;
  }
  const res = await gasGet<{ dataUrl: string }>(settings, {
    action: 'photo',
    file_id: fileId,
  });
  privatePhotoCache.set(fileId, res.dataUrl);
  return res.dataUrl;
}

export function resetLocalDemoData(): void {
  localStorage.removeItem(LOCAL_EXERCISES_KEY);
  localStorage.removeItem(LOCAL_LOGS_KEY);
  seedLocalDemoData();
}
