import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Cloud,
  CloudOff,
  Dumbbell,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  TrendingUp,
} from 'lucide-react';
import type { AppSettings, Exercise, TabId, WorkoutLog } from './types';
import {
  cachePrivatePhoto,
  createExercise,
  createLog,
  decodeSetupPayload,
  fetchBootstrap,
  isCloudConfigured,
  loadSettings,
  pingCloud,
  readCloudCache,
  removeExercise,
  removeLog,
  saveSettings,
  updateExercise,
  updateLog,
  writeCloudCache,
} from './services/api';
import {
  getMergedOptions,
  loadCustomOptions,
  saveCustomOptions,
  type CustomOptions,
} from './services/customOptions';
import { formatShortDate, getTodayStr } from './utils/date';
import { useTheme } from './hooks/useTheme';
import { WorkoutView } from './components/WorkoutView';
import { LibraryView } from './components/LibraryView';
import { ProgressView } from './components/ProgressView';
import { SettingsView } from './components/SettingsView';
import { QuickLogModal } from './components/QuickLogModal';
import { ExerciseFormModal } from './components/ExerciseFormModal';
import { RestTimerBar } from './components/RestTimerBar';

const TAB_TITLES: Record<TabId, string> = {
  workout: '健身紀錄',
  library: '動作庫',
  progress: '訓練進度',
  settings: '設定',
};

export default function App() {
  const { themeMode, resolvedDark, setThemeMode, toggleLightDark } = useTheme();
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [customOptions, setCustomOptions] = useState<CustomOptions>(() =>
    loadCustomOptions()
  );
  const [activeTab, setActiveTab] = useState<TabId>('workout');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayStr());

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState('');
  const [toast, setToast] = useState('');

  const [loggingExercise, setLoggingExercise] = useState<Exercise | null>(null);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [showExerciseForm, setShowExerciseForm] = useState(false);

  const [timerVisible, setTimerVisible] = useState(false);
  const [timerTotal, setTimerTotal] = useState(90);
  const [timerLeft, setTimerLeft] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 2600);
  }, []);

  // 雲端模式下「已送出、尚未收到伺服器回應」的紀錄：暫時 ID -> 上傳中的 Promise
  const pendingLogsRef = useRef(new Map<string, Promise<WorkoutLog>>());
  const loadSeqRef = useRef(0);
  const cloudCacheReadyRef = useRef(false);

  const loadData = useCallback(async (targetSettings: AppSettings) => {
    const seq = ++loadSeqRef.current;
    setLoading(true);
    setSyncError('');
    cloudCacheReadyRef.current = false;
    const cloud = isCloudConfigured(targetSettings);

    // 1. 雲端模式：先秒開上次快取的資料，不必等 Google 回應
    if (cloud) {
      const cached = await readCloudCache(targetSettings);
      if (cached && seq === loadSeqRef.current) {
        setExercises(cached.exercises);
        setLogs((prev) => [
          ...prev.filter((l) => pendingLogsRef.current.has(l.log_id)),
          ...cached.logs,
        ]);
        cloudCacheReadyRef.current = true;
      }
    }

    // 2. 背景向 Google Sheets 取得最新資料
    try {
      const res = await fetchBootstrap(targetSettings);
      if (seq !== loadSeqRef.current) return;
      setExercises(res.exercises);
      setLogs((prev) => [
        ...prev.filter((l) => pendingLogsRef.current.has(l.log_id)),
        ...res.logs,
      ]);
      if (cloud) cloudCacheReadyRef.current = true;
    } catch (err) {
      if (seq !== loadSeqRef.current) return;
      setSyncError(err instanceof Error ? err.message : '資料讀取失敗');
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(settings);
  }, [loadData, settings]);

  // 雲端資料一有變動就寫回本機快取（排除尚未上傳完成的暫時紀錄）
  useEffect(() => {
    if (!isCloudConfigured(settings) || !cloudCacheReadyRef.current) return;
    const timer = window.setTimeout(() => {
      if (!cloudCacheReadyRef.current) return;
      writeCloudCache(
        settings,
        exercises,
        logs.filter((l) => !pendingLogsRef.current.has(l.log_id))
      );
    }, 400);
    return () => window.clearTimeout(timer);
  }, [settings, exercises, logs]);

  // 偵測網址中的 #setup=... 一鍵連線連結，自動套用設定並清除網址列避免密鑰殘留
  useEffect(() => {
    const hash = window.location.hash || '';
    const match = hash.match(/setup=([A-Za-z0-9\-_]+)/);
    if (!match) return;

    const decoded = decodeSetupPayload(match[1]);
    // 立刻清除網址列 hash，避免密鑰留在瀏覽紀錄中
    window.history.replaceState(
      null,
      '',
      window.location.pathname + window.location.search
    );

    if (!decoded) {
      showToast('一鍵連線連結格式無效，請重新產生');
      return;
    }

    pingCloud(decoded)
      .then(() => {
        saveSettings(decoded);
        setSettings(decoded);
        showToast('✅ 已透過專屬連結完成 Google 雲端連線！');
      })
      .catch((err) => {
        saveSettings(decoded);
        setSettings(decoded);
        setActiveTab('settings');
        showToast(
          err instanceof Error
            ? `已帶入設定，但連線測試失敗：${err.message}`
            : '已帶入設定，請在設定頁確認連線'
        );
      });
  }, [showToast]);

  const { muscleGroups, equipmentTypes } = useMemo(
    () => getMergedOptions(customOptions, exercises),
    [customOptions, exercises]
  );

  const handleAddCustomMuscleGroup = useCallback(
    (raw: string) => {
      const val = raw.trim();
      if (!val) return;
      setCustomOptions((prev) => {
        const nextHidden = prev.hiddenMuscleGroups.filter((item) => item !== val);
        const nextCustom = prev.muscleGroups.includes(val)
          ? prev.muscleGroups
          : [...prev.muscleGroups, val];
        const next = {
          ...prev,
          muscleGroups: nextCustom,
          hiddenMuscleGroups: nextHidden,
        };
        saveCustomOptions(next);
        return next;
      });
      showToast(`已新增部位「${val}」`);
    },
    [showToast]
  );

  const handleRemoveCustomMuscleGroup = useCallback(
    (val: string) => {
      setCustomOptions((prev) => {
        const nextCustom = prev.muscleGroups.filter((item) => item !== val);
        const nextHidden = prev.hiddenMuscleGroups.includes(val)
          ? prev.hiddenMuscleGroups
          : [...prev.hiddenMuscleGroups, val];
        const next = {
          ...prev,
          muscleGroups: nextCustom,
          hiddenMuscleGroups: nextHidden,
        };
        saveCustomOptions(next);
        return next;
      });
      showToast(`已移除部位「${val}」`);
    },
    [showToast]
  );

  const handleAddCustomEquipment = useCallback(
    (raw: string) => {
      const val = raw.trim();
      if (!val) return;
      setCustomOptions((prev) => {
        const nextHidden = prev.hiddenEquipmentTypes.filter((item) => item !== val);
        const nextCustom = prev.equipmentTypes.includes(val)
          ? prev.equipmentTypes
          : [...prev.equipmentTypes, val];
        const next = {
          ...prev,
          equipmentTypes: nextCustom,
          hiddenEquipmentTypes: nextHidden,
        };
        saveCustomOptions(next);
        return next;
      });
      showToast(`已新增器材「${val}」`);
    },
    [showToast]
  );

  const handleRemoveCustomEquipment = useCallback(
    (val: string) => {
      setCustomOptions((prev) => {
        const nextCustom = prev.equipmentTypes.filter((item) => item !== val);
        const nextHidden = prev.hiddenEquipmentTypes.includes(val)
          ? prev.hiddenEquipmentTypes
          : [...prev.hiddenEquipmentTypes, val];
        const next = {
          ...prev,
          equipmentTypes: nextCustom,
          hiddenEquipmentTypes: nextHidden,
        };
        saveCustomOptions(next);
        return next;
      });
      showToast(`已移除器材「${val}」`);
    },
    [showToast]
  );

  const handleResetCustomOptions = useCallback(() => {
    const empty: CustomOptions = {
      muscleGroups: [],
      equipmentTypes: [],
      hiddenMuscleGroups: [],
      hiddenEquipmentTypes: [],
    };
    saveCustomOptions(empty);
    setCustomOptions(empty);
    showToast('已恢復預設部位與器材清單');
  }, [showToast]);

  const handleSaveSettings = async (next: AppSettings) => {
    saveSettings(next);
    setSettings(next);
    await loadData(next);
  };

  const handleSaveExercise = async (input: {
    exercise_id?: string;
    name: string;
    muscle_group: string;
    equipment: string;
    default_unit: string;
    weight_scale: string;
    notes: string;
    photo_base64?: string;
  }) => {
    if (input.exercise_id) {
      const updated = await updateExercise(settings, {
        exercise_id: input.exercise_id,
        name: input.name,
        muscle_group: input.muscle_group,
        equipment: input.equipment,
        default_unit: input.default_unit,
        weight_scale: input.weight_scale,
        notes: input.notes,
        photo_base64: input.photo_base64,
      });
      if (input.photo_base64 && updated.photo_file_id) {
        await cachePrivatePhoto(updated.photo_file_id, input.photo_base64);
      }
      setExercises((prev) =>
        prev.map((e) => (e.exercise_id === updated.exercise_id ? updated : e))
      );
      showToast(`已更新「${updated.name}」`);
    } else {
      const created = await createExercise(settings, input);
      if (input.photo_base64 && created.photo_file_id) {
        await cachePrivatePhoto(created.photo_file_id, input.photo_base64);
      }
      setExercises((prev) => [created, ...prev]);
      showToast(`已新增「${created.name}」到動作庫`);
    }
  };

  const handleDeleteExercise = async (exerciseId: string) => {
    await removeExercise(settings, exerciseId);
    setExercises((prev) => prev.filter((e) => e.exercise_id !== exerciseId));
    showToast('已從動作庫移除');
  };

  const handleAddLog = async (input: {
    date: string;
    exercise_id: string;
    exercise_name: string;
    weight: number;
    unit: string;
    reps: number;
    notes: string;
  }) => {
    if (!isCloudConfigured(settings)) {
      const created = await createLog(settings, input);
      setLogs((prev) => [created, ...prev]);
      showToast(`已記下：${created.exercise_name} #${created.set_no}`);
      return;
    }

    // 雲端模式：先立刻顯示在畫面上，背景再上傳 Google Sheets
    const sameDayCount = logs.filter(
      (l) => l.date === input.date && l.exercise_id === input.exercise_id
    ).length;
    const tempId = `pending_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const tempLog: WorkoutLog = {
      log_id: tempId,
      date: input.date,
      timestamp: new Date().toISOString(),
      exercise_id: input.exercise_id,
      exercise_name: input.exercise_name,
      set_no: sameDayCount + 1,
      weight: input.weight,
      unit: input.unit,
      reps: input.reps,
      notes: input.notes.trim(),
    };
    setLogs((prev) => [tempLog, ...prev]);
    showToast(`已記下：${tempLog.exercise_name} #${tempLog.set_no}`);

    const task = createLog(settings, input);
    pendingLogsRef.current.set(tempId, task);
    task
      .then((created) => {
        setLogs((prev) => prev.map((l) => (l.log_id === tempId ? created : l)));
      })
      .catch((err) => {
        setLogs((prev) => prev.filter((l) => l.log_id !== tempId));
        showToast(
          `⚠️ 上傳失敗，已移除「${tempLog.exercise_name} #${tempLog.set_no}」：${
            err instanceof Error ? err.message : '連線錯誤'
          }`
        );
      })
      .finally(() => {
        pendingLogsRef.current.delete(tempId);
      });
  };

  // 若紀錄還在上傳中，等它完成取得正式 ID
  const resolveLogId = async (logId: string): Promise<string> => {
    const pending = pendingLogsRef.current.get(logId);
    if (!pending) return logId;
    const created = await pending;
    return created.log_id;
  };

  const handleUpdateLog = async (input: {
    log_id: string;
    date?: string;
    weight: number;
    unit: string;
    reps: number;
    notes: string;
  }) => {
    const prevLog = logs.find((l) => l.log_id === input.log_id);
    if (!isCloudConfigured(settings) || !prevLog) {
      const updated = await updateLog(settings, input);
      setLogs((prev) => prev.map((l) => (l.log_id === updated.log_id ? updated : l)));
      showToast(`已更新：${updated.exercise_name} #${updated.set_no}`);
      return;
    }

    // 雲端模式：先更新畫面，背景同步；失敗則還原
    const optimistic: WorkoutLog = {
      ...prevLog,
      date: input.date ? input.date : prevLog.date,
      weight: input.weight,
      unit: input.unit.trim() || prevLog.unit,
      reps: input.reps,
      notes: input.notes.trim(),
    };
    setLogs((prev) => prev.map((l) => (l.log_id === input.log_id ? optimistic : l)));
    showToast(`已更新：${optimistic.exercise_name} #${optimistic.set_no}`);

    void (async () => {
      let realId: string;
      try {
        realId = await resolveLogId(input.log_id);
      } catch {
        return; // 新增本身就失敗了，已在新增流程提示並移除
      }
      try {
        const updated = await updateLog(settings, { ...input, log_id: realId });
        setLogs((prev) => prev.map((l) => (l.log_id === realId ? updated : l)));
      } catch (err) {
        setLogs((prev) =>
          prev.map((l) =>
            l.log_id === realId || l.log_id === input.log_id ? prevLog : l
          )
        );
        showToast(
          `⚠️ 更新失敗，已還原：${err instanceof Error ? err.message : '連線錯誤'}`
        );
      }
    })();
  };

  const handleDeleteLog = async (logId: string) => {
    const prevLog = logs.find((l) => l.log_id === logId);
    if (!isCloudConfigured(settings) || !prevLog) {
      await removeLog(settings, logId);
      setLogs((prev) => prev.filter((l) => l.log_id !== logId));
      showToast('已刪除該筆紀錄');
      return;
    }

    // 雲端模式：先從畫面移除，背景同步；失敗則放回
    setLogs((prev) => prev.filter((l) => l.log_id !== logId));
    showToast('已刪除該筆紀錄');

    void (async () => {
      let realId: string;
      try {
        realId = await resolveLogId(logId);
      } catch {
        return; // 新增本身就失敗了，伺服器上沒有這筆，不需再刪除
      }
      try {
        await removeLog(settings, realId);
      } catch (err) {
        setLogs((prev) => [prevLog, ...prev]);
        showToast(
          `⚠️ 刪除失敗，已還原：${err instanceof Error ? err.message : '連線錯誤'}`
        );
      }
    })();
  };

  const handleAddForDate = (date: string, exercise?: Exercise) => {
    setSelectedDate(date);
    if (exercise) {
      setLoggingExercise(exercise);
    } else {
      setActiveTab('workout');
      showToast(`已切換到 ${formatShortDate(date)}，點選器材即可補記`);
    }
  };

  const handleStartTimer = (seconds: number) => {
    setTimerTotal(seconds);
    setTimerLeft(seconds);
    setTimerRunning(true);
    setTimerVisible(true);
  };

  const handleTimerTick = useCallback(() => {
    setTimerLeft((prev) => {
      if (prev <= 1) {
        setTimerRunning(false);
        return 0;
      }
      return prev - 1;
    });
  }, []);

  const cloudActive = isCloudConfigured(settings);

  return (
    <div className="min-h-screen bg-app-bg text-app-ink">
      {/* iOS 大標題風格頂部列 */}
      <header className="safe-top sticky top-0 z-30 bg-app-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 pb-2.5 pt-1">
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-app-ink">
              {TAB_TITLES[activeTab]}
            </h1>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-app-muted hover:text-app-ink"
            >
              {cloudActive ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-app-success" />
                  <span>Google 雲端同步</span>
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5 text-app-muted" />
                  <span>本機模式 · 可直接使用或連線 Google</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadData(settings)}
              disabled={loading}
              className="t-btn flex h-10 w-10 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm disabled:opacity-50"
              aria-label="重新同步"
              title="重新同步"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={toggleLightDark}
              className="t-btn flex h-10 w-10 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
              aria-label={resolvedDark ? '切換為淺色模式' : '切換為深色模式'}
              title={resolvedDark ? '切換為淺色模式' : '切換為深色模式'}
            >
              {resolvedDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* 主內容 */}
      <main id="top" className="mx-auto max-w-lg px-4 pt-2">
        {syncError && (
          <div
            role="alert"
            className="mb-4 rounded-panel bg-app-danger-soft px-4 py-3 text-sm font-medium text-app-danger"
          >
            同步發生錯誤：{syncError}
          </div>
        )}

        {activeTab === 'workout' && (
          <WorkoutView
            exercises={exercises}
            logs={logs}
            muscleGroups={muscleGroups}
            equipmentTypes={equipmentTypes}
            selectedDate={selectedDate}
            settings={settings}
            onChangeDate={setSelectedDate}
            onSelectExercise={(ex) => setLoggingExercise(ex)}
            onOpenNewExercise={() => {
              setEditingExercise(null);
              setShowExerciseForm(true);
            }}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            exercises={exercises}
            muscleGroups={muscleGroups}
            equipmentTypes={equipmentTypes}
            onAddMuscleGroup={handleAddCustomMuscleGroup}
            onRemoveMuscleGroup={handleRemoveCustomMuscleGroup}
            onAddEquipment={handleAddCustomEquipment}
            onRemoveEquipment={handleRemoveCustomEquipment}
            onResetCategories={handleResetCustomOptions}
            settings={settings}
            onAddNew={() => {
              setEditingExercise(null);
              setShowExerciseForm(true);
            }}
            onEdit={(ex) => {
              setEditingExercise(ex);
              setShowExerciseForm(true);
            }}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            exercises={exercises}
            logs={logs}
            settings={settings}
            onUpdateLog={handleUpdateLog}
            onDeleteLog={handleDeleteLog}
            onAddForDate={handleAddForDate}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            themeMode={themeMode}
            onChangeTheme={setThemeMode}
            exercises={exercises}
            logs={logs}
            onSaveSettings={handleSaveSettings}
            onReload={() => loadData(settings)}
          />
        )}
      </main>

      {/* Toast 提示 */}
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full bg-app-ink px-4 py-2 text-xs font-semibold text-app-bg shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* 浮動組間計時器 */}
      {timerVisible && (
        <RestTimerBar
          secondsLeft={timerLeft}
          totalSeconds={timerTotal}
          running={timerRunning}
          onTick={handleTimerTick}
          onToggle={() => setTimerRunning((r) => !r)}
          onAddSeconds={(delta) => {
            setTimerLeft((s) => s + delta);
            setTimerTotal((t) => Math.max(t, timerLeft + delta));
          }}
          onReset={() => {
            setTimerLeft(timerTotal);
            setTimerRunning(true);
          }}
          onClose={() => {
            setTimerRunning(false);
            setTimerVisible(false);
          }}
        />
      )}

      {/* iOS 毛玻璃底部導覽列 */}
      <nav
        aria-label="主導覽"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-app-line bg-app-surface/85 backdrop-blur-xl"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2 pt-1.5">
          <NavButton
            active={activeTab === 'workout'}
            icon={<Dumbbell className="h-[22px] w-[22px]" />}
            label="訓練"
            onClick={() => setActiveTab('workout')}
          />
          <NavButton
            active={activeTab === 'library'}
            icon={<Camera className="h-[22px] w-[22px]" />}
            label="動作庫"
            onClick={() => setActiveTab('library')}
          />
          <NavButton
            active={activeTab === 'progress'}
            icon={<TrendingUp className="h-[22px] w-[22px]" />}
            label="進度"
            onClick={() => setActiveTab('progress')}
          />
          <NavButton
            active={activeTab === 'settings'}
            icon={<Settings className="h-[22px] w-[22px]" />}
            label="設定"
            onClick={() => setActiveTab('settings')}
          />
        </div>
      </nav>

      {loggingExercise && (
        <QuickLogModal
          exercise={loggingExercise}
          selectedDate={selectedDate}
          allLogs={logs}
          settings={settings}
          onChangeDate={setSelectedDate}
          onClose={() => setLoggingExercise(null)}
          onAddLog={handleAddLog}
          onDeleteLog={handleDeleteLog}
          onStartTimer={handleStartTimer}
        />
      )}

      {showExerciseForm && (
        <ExerciseFormModal
          initial={editingExercise}
          muscleGroups={muscleGroups}
          equipmentTypes={equipmentTypes}
          onAddMuscleGroup={handleAddCustomMuscleGroup}
          onAddEquipment={handleAddCustomEquipment}
          settings={settings}
          onClose={() => {
            setShowExerciseForm(false);
            setEditingExercise(null);
          }}
          onSave={handleSaveExercise}
          onDelete={editingExercise ? handleDeleteExercise : undefined}
        />
      )}
    </div>
  );
}

function NavButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`t-btn flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-control py-1 ${
        active ? 'text-app-accent' : 'text-app-muted'
      }`}
    >
      {icon}
      <span className={`text-[11px] ${active ? 'font-semibold' : 'font-medium'}`}>
        {label}
      </span>
    </button>
  );
}
