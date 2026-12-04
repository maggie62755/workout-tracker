import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import type { AppSettings, Exercise, WorkoutLog } from '../types';
import type { ThemeMode } from '../hooks/useTheme';
import type { CustomOptions } from '../services/customOptions';
import { isCloudConfigured, pingCloud, resetLocalDemoData } from '../services/api';

interface SettingsViewProps {
  settings: AppSettings;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  exercises: Exercise[];
  logs: WorkoutLog[];
  muscleGroups: string[];
  equipmentTypes: string[];
  customOptions: CustomOptions;
  onAddMuscleGroup: (name: string) => void;
  onRemoveMuscleGroup: (name: string) => void;
  onAddEquipment: (name: string) => void;
  onRemoveEquipment: (name: string) => void;
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onReload: () => Promise<void>;
}

export function SettingsView({
  settings,
  themeMode,
  onChangeTheme,
  exercises,
  logs,
  muscleGroups,
  equipmentTypes,
  customOptions,
  onAddMuscleGroup,
  onRemoveMuscleGroup,
  onAddEquipment,
  onRemoveEquipment,
  onSaveSettings,
  onReload,
}: SettingsViewProps) {
  const [apiUrl, setApiUrl] = useState(settings.apiUrl);
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [usePrivatePhotoProxy, setUsePrivatePhotoProxy] = useState(
    settings.usePrivatePhotoProxy
  );
  const [newMuscle, setNewMuscle] = useState('');
  const [newEquipment, setNewEquipment] = useState('');
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const cloudActive = isCloudConfigured(settings);

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const next: AppSettings = {
      apiUrl: apiUrl.trim(),
      apiKey: apiKey.trim(),
      usePrivatePhotoProxy,
    };

    if (!next.apiUrl || !next.apiKey) {
      await onSaveSettings(next);
      setStatusMsg({ type: 'ok', text: '已切換回「本機示範模式」' });
      return;
    }

    setTesting(true);
    try {
      const info = await pingCloud(next);
      await onSaveSettings(next);
      setStatusMsg({
        type: 'ok',
        text: `連線成功！試算表：「${info.sheetName}」，照片資料夾：「${info.folderName}」`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : '連線失敗，請檢查網址與 API Key',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), exercises, logs }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workout-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetDemo = async () => {
    if (!window.confirm('確定要重設本機示範資料嗎？（不影響 Google Sheets 雲端資料）'))
      return;
    resetLocalDemoData();
    await onReload();
    setStatusMsg({ type: 'ok', text: '已重設本機示範資料' });
  };

  const themeOptions: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: '淺色', icon: <Sun className="h-4 w-4" /> },
    { id: 'dark', label: '深色', icon: <Moon className="h-4 w-4" /> },
    { id: 'system', label: '跟隨系統', icon: <Monitor className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-4 pb-28">
      {/* 外觀主題 */}
      <section className="rounded-card bg-app-surface p-4 shadow-ios">
        <h3 className="text-sm font-bold text-app-ink">外觀主題</h3>
        <p className="mt-0.5 text-xs text-app-muted">
          選擇淺色、OLED 深色，或跟隨 iPhone 系統外觀
        </p>
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-app-bg p-1">
          {themeOptions.map((opt) => {
            const active = themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTheme(opt.id)}
                className={`t-btn flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
                  active
                    ? 'bg-app-surface text-app-ink shadow-ios-sm'
                    : 'text-app-muted hover:text-app-ink'
                }`}
              >
                {opt.icon}
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 自訂部位與器材清單管理 */}
      <section className="space-y-4 rounded-card bg-app-surface p-4 shadow-ios">
        <div>
          <h3 className="text-sm font-bold text-app-ink">自訂部位與器材分類</h3>
          <p className="mt-0.5 text-xs text-app-muted">
            新增的項目會立刻出現在快篩列與新增動作選單中
          </p>
        </div>

        {/* 身體部位 */}
        <div>
          <div className="mb-2 text-xs font-semibold text-app-muted">身體部位</div>
          <div className="flex flex-wrap gap-1.5">
            {muscleGroups.map((g) => {
              const isCustom = customOptions.muscleGroups.includes(g);
              return (
                <span
                  key={g}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold ${
                    isCustom
                      ? 'bg-app-accent-soft text-app-accent'
                      : 'bg-app-bg text-app-ink'
                  }`}
                >
                  {g}
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => onRemoveMuscleGroup(g)}
                      aria-label={`移除自訂部位 ${g}`}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-app-accent/15"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newMuscle.trim()) return;
              onAddMuscleGroup(newMuscle);
              setNewMuscle('');
            }}
            className="mt-2.5 flex gap-2"
          >
            <input
              type="text"
              value={newMuscle}
              onChange={(e) => setNewMuscle(e.target.value)}
              placeholder="新增部位（例如：臀、二頭、小腿）"
              className="h-10 flex-1 rounded-panel bg-app-bg px-3 text-xs text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
            />
            <button
              type="submit"
              className="t-btn inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-app-accent px-4 text-xs font-semibold text-app-accent-ink"
            >
              <Plus className="h-3.5 w-3.5" />
              新增
            </button>
          </form>
        </div>

        {/* 器材分類 */}
        <div className="border-t border-app-line pt-3.5">
          <div className="mb-2 text-xs font-semibold text-app-muted">器材分類</div>
          <div className="flex flex-wrap gap-1.5">
            {equipmentTypes.map((eq) => {
              const isCustom = customOptions.equipmentTypes.includes(eq);
              return (
                <span
                  key={eq}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold ${
                    isCustom
                      ? 'bg-app-accent-soft text-app-accent'
                      : 'bg-app-bg text-app-ink'
                  }`}
                >
                  {eq}
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => onRemoveEquipment(eq)}
                      aria-label={`移除自訂器材 ${eq}`}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-app-accent/15"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newEquipment.trim()) return;
              onAddEquipment(newEquipment);
              setNewEquipment('');
            }}
            className="mt-2.5 flex gap-2"
          >
            <input
              type="text"
              value={newEquipment}
              onChange={(e) => setNewEquipment(e.target.value)}
              placeholder="新增器材（例如：彈力帶、皮拉提斯床、TRX）"
              className="h-10 flex-1 rounded-panel bg-app-bg px-3 text-xs text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
            />
            <button
              type="submit"
              className="t-btn inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-app-ink px-4 text-xs font-semibold text-app-bg"
            >
              <Plus className="h-3.5 w-3.5" />
              新增
            </button>
          </form>
        </div>
      </section>

      {/* 目前狀態 */}
      <div className="flex items-start gap-3 rounded-card bg-app-surface p-4 shadow-ios">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            cloudActive
              ? 'bg-app-success-soft text-app-success'
              : 'bg-app-warn-soft text-app-warn'
          }`}
        >
          {cloudActive ? <Cloud className="h-5 w-5" /> : <CloudOff className="h-5 w-5" />}
        </div>
        <div>
          <div className="text-sm font-bold text-app-ink">
            {cloudActive ? '已連線至 Google Sheets + Drive' : '目前為本機示範模式'}
          </div>
          <div className="mt-0.5 text-xs text-app-muted">
            {cloudActive
              ? '所有動作照片與訓練紀錄皆同步至你自己的 Google 帳號。'
              : '填入下方 Google Apps Script 網址與密鑰後，即可切換成雲端同步。'}
          </div>
        </div>
      </div>

      {/* Apps Script 連線設定 */}
      <form
        onSubmit={handleSaveAndTest}
        className="space-y-4 rounded-card bg-app-surface p-4 shadow-ios"
      >
        <h3 className="text-sm font-bold text-app-ink">Google Apps Script 連線設定</h3>

        <div>
          <label
            htmlFor="gas-url"
            className="mb-1.5 block text-xs font-semibold text-app-muted"
          >
            網頁應用程式 URL（以 /exec 結尾）
          </label>
          <input
            id="gas-url"
            type="url"
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="h-11 w-full rounded-panel bg-app-bg px-3.5 font-mono text-xs text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
          />
        </div>

        <div>
          <label
            htmlFor="gas-key"
            className="mb-1.5 block text-xs font-semibold text-app-muted"
          >
            API Key（與 Code.gs 裡的 CONFIG.API_KEY 一致）
          </label>
          <input
            id="gas-key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="輸入你設定的密鑰"
            className="h-11 w-full rounded-panel bg-app-bg px-3.5 font-mono text-xs text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-panel bg-app-bg p-3">
          <input
            type="checkbox"
            checked={usePrivatePhotoProxy}
            onChange={(e) => setUsePrivatePhotoProxy(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--c-accent)]"
          />
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-app-ink">
              <Shield className="h-3.5 w-3.5 text-app-success" />
              完全私密照片代理模式
            </div>
            <p className="mt-0.5 text-xs text-app-muted">
              配合 Code.gs 預設 PHOTO_PUBLIC: false，透過白名單代理讀取私人照片。
            </p>
          </div>
        </label>

        {statusMsg && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-panel px-3.5 py-2.5 text-xs font-medium ${
              statusMsg.type === 'ok'
                ? 'bg-app-success-soft text-app-success'
                : 'bg-app-danger-soft text-app-danger'
            }`}
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{statusMsg.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={testing}
          className="t-btn flex h-12 w-full items-center justify-center gap-2 rounded-full bg-app-accent text-sm font-bold text-app-accent-ink shadow-ios-sm disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
          {testing ? '測試連線中...' : '儲存並測試連線'}
        </button>
      </form>

      {/* iPhone PWA 提示 */}
      <div className="rounded-card bg-app-surface p-4 shadow-ios">
        <div className="flex items-center gap-2 text-sm font-bold text-app-ink">
          <Smartphone className="h-4 w-4 text-app-accent" />
          加到 iPhone 主畫面當 App 用
        </div>
        <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-app-muted">
          <li>在 iPhone 用 Safari 打開部署好的網頁網址。</li>
          <li>點選底部中間的「分享」按鈕 → 選擇「加入主畫面」。</li>
          <li>從主畫面圖示打開並填入上方設定一次，之後就會永久記住。</li>
        </ol>
      </div>

      {/* 資料工具 */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleExportJson}
          className="t-btn flex h-11 items-center justify-center gap-1.5 rounded-full bg-app-surface text-xs font-semibold text-app-ink shadow-ios-sm"
        >
          <Download className="h-4 w-4" />
          匯出 JSON 備份
        </button>
        {!cloudActive && (
          <button
            type="button"
            onClick={handleResetDemo}
            className="t-btn flex h-11 items-center justify-center gap-1.5 rounded-full bg-app-surface text-xs font-semibold text-app-ink shadow-ios-sm"
          >
            <RotateCcw className="h-4 w-4" />
            重設示範資料
          </button>
        )}
      </div>
    </div>
  );
}
