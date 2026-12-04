import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Cloud,
  CloudOff,
  Code2,
  Download,
  ExternalLink,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Shield,
  Smartphone,
  Sun,
} from 'lucide-react';
import type { AppSettings, Exercise, WorkoutLog } from '../types';
import type { ThemeMode } from '../hooks/useTheme';
import { isCloudConfigured, pingCloud, resetLocalDemoData } from '../services/api';

interface SettingsViewProps {
  settings: AppSettings;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  exercises: Exercise[];
  logs: WorkoutLog[];
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onReload: () => Promise<void>;
}

export function SettingsView({
  settings,
  themeMode,
  onChangeTheme,
  exercises,
  logs,
  onSaveSettings,
  onReload,
}: SettingsViewProps) {
  const [apiUrl, setApiUrl] = useState(settings.apiUrl);
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [usePrivatePhotoProxy, setUsePrivatePhotoProxy] = useState(
    settings.usePrivatePhotoProxy
  );
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const cloudActive = isCloudConfigured(settings);
  const [showGuide, setShowGuide] = useState(!cloudActive);

  const GITHUB_REPO_URL = 'https://github.com/maggie62755/workout-tracker';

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

      {/* Google Apps Script 新手建立教學（未連線預設展開，已連線可手動展開） */}
      <section className="overflow-hidden rounded-card bg-app-surface shadow-ios">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          aria-expanded={showGuide}
          className="flex w-full items-center justify-between gap-3 p-4 text-left"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-accent-soft text-app-accent">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-app-ink">
                如何建立自己的 Google 資料庫？
              </div>
              <div className="text-xs text-app-muted">
                免費 3 步驟設定 Apps Script · 資料 100% 存在自己帳號
              </div>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-app-muted transition-transform duration-200 ${
              showGuide ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showGuide && (
          <div className="space-y-3 border-t border-app-line px-4 pb-4 pt-3.5">
            <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-app-muted">
              <li>
                用電腦瀏覽器開一份空白{' '}
                <a
                  href="https://sheets.google.com"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-app-accent underline underline-offset-2"
                >
                  Google Sheets
                </a>
                ，點上方「擴充功能 → Apps Script」，貼上本專案的{' '}
                <code className="rounded bg-app-bg px-1 py-0.5 font-mono text-[11px] text-app-ink">
                  Code.gs
                </code>
                。
              </li>
              <li>
                把程式碼最上方的{' '}
                <code className="rounded bg-app-bg px-1 py-0.5 font-mono text-[11px] text-app-ink">
                  API_KEY
                </code>{' '}
                改成自己設定的密碼，存檔後執行一次{' '}
                <code className="rounded bg-app-bg px-1 py-0.5 font-mono text-[11px] text-app-ink">
                  setupProject
                </code>{' '}
                並完成授權（會自動建立試算表分頁與 Drive 照片資料夾）。
              </li>
              <li>
                點右上角「部署 → 新增部署作業 → 網頁應用程式」（執行身分選「我」、存取權限選「所有人」），複製產生的{' '}
                <code className="rounded bg-app-bg px-1 py-0.5 font-mono text-[11px] text-app-ink">
                  /exec
                </code>{' '}
                網址貼回上方即可連線！
              </li>
            </ol>

            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <a
                href={`${GITHUB_REPO_URL}#readme`}
                target="_blank"
                rel="noreferrer"
                className="t-btn flex h-10 items-center justify-center gap-1.5 rounded-full bg-app-accent px-4 text-xs font-semibold text-app-accent-ink shadow-ios-sm"
              >
                <BookOpen className="h-3.5 w-3.5" />
                完整圖文教學 (GitHub)
                <ExternalLink className="h-3 w-3 opacity-80" />
              </a>
              <a
                href={`${GITHUB_REPO_URL}/blob/main/gas/Code.gs`}
                target="_blank"
                rel="noreferrer"
                className="t-btn flex h-10 items-center justify-center gap-1.5 rounded-full bg-app-bg px-4 text-xs font-semibold text-app-ink"
              >
                <Code2 className="h-3.5 w-3.5 text-app-accent" />
                複製 Code.gs 程式碼
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
            </div>

            <a
              href={`${GITHUB_REPO_URL}/blob/main/docs/IPHONE_SHORTCUTS.md`}
              target="_blank"
              rel="noreferrer"
              className="t-btn flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-app-bg px-4 text-xs font-medium text-app-muted hover:text-app-ink"
            >
              <Smartphone className="h-3.5 w-3.5" />
              選配：iPhone 捷徑設定指南
              <ExternalLink className="h-3 w-3 opacity-60" />
            </a>
          </div>
        )}
      </section>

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
