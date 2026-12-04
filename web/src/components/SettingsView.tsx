import { useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Code2,
  Copy,
  Download,
  ExternalLink,
  HardDrive,
  Link2,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppSettings, Exercise, WorkoutLog } from '../types';
import type { ThemeMode } from '../hooks/useTheme';
import { GOOGLE_SHEET_TEMPLATE_COPY_URL } from '../config/workoutConfig';
import {
  clearLocalData,
  encodeSetupPayload,
  importLocalBackup,
  isCloudConfigured,
  pingCloud,
  resetLocalDemoData,
} from '../services/api';

interface SettingsViewProps {
  settings: AppSettings;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  exercises: Exercise[];
  logs: WorkoutLog[];
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onReload: () => Promise<void>;
}

const GITHUB_REPO_URL = 'https://github.com/maggie62755/workout-tracker';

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
  const [dataMsg, setDataMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const cloudActive = isCloudConfigured(settings);
  const [showGuide, setShowGuide] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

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
      setStatusMsg({ type: 'ok', text: '已切換為「本機單機模式」' });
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

  const handleCopyMagicLink = async () => {
    if (!cloudActive) return;
    const encoded = encodeSetupPayload(settings);
    const base = `${window.location.origin}${window.location.pathname}`;
    const magicUrl = `${base}#setup=${encoded}`;
    try {
      await navigator.clipboard.writeText(magicUrl);
      setStatusMsg({
        type: 'ok',
        text: '已複製「手機一鍵連線連結」！傳到另一台裝置點開即可自動連線（請勿公開分享）。',
      });
    } catch {
      window.prompt('請複製以下一鍵連線連結（請勿公開分享）：', magicUrl);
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
    setDataMsg({ type: 'ok', text: '已下載 JSON 備份檔，可存到 iCloud / Google Drive 保存。' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDataMsg(null);

    if (cloudActive) {
      setDataMsg({
        type: 'err',
        text: '目前為 Google 雲端同步模式；匯入 JSON 備份僅適用於本機單機模式。',
      });
      return;
    }

    const confirmed = window.confirm(
      '匯入備份將會覆蓋目前的本機器材與訓練紀錄，確定要繼續嗎？'
    );
    if (!confirmed) return;

    try {
      const text = await file.text();
      const res = await importLocalBackup(text);
      await onReload();
      setDataMsg({
        type: 'ok',
        text: `匯入成功！共還原 ${res.exercisesCount} 項器材、${res.logsCount} 筆訓練紀錄。`,
      });
    } catch (err) {
      setDataMsg({
        type: 'err',
        text: err instanceof Error ? err.message : '匯入失敗，請確認檔案格式',
      });
    }
  };

  const handleClearLocal = async () => {
    if (
      !window.confirm(
        '確定要清空所有本機資料（包含示範卡片）並從空白開始嗎？（不會影響 Google Sheets 雲端資料）'
      )
    )
      return;
    await clearLocalData();
    await onReload();
    setDataMsg({
      type: 'ok',
      text: '已清空本機資料，現在可以去動作庫拍下你的第一台器材！',
    });
  };

  const handleResetDemo = async () => {
    if (!window.confirm('確定要恢復本機示範資料嗎？（不會影響 Google Sheets 雲端資料）'))
      return;
    await resetLocalDemoData();
    await onReload();
    setDataMsg({ type: 'ok', text: '已恢復本機示範資料' });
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

      {/* 目前儲存模式 */}
      <div className="flex items-start gap-3 rounded-card bg-app-surface p-4 shadow-ios">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            cloudActive
              ? 'bg-app-success-soft text-app-success'
              : 'bg-app-accent-soft text-app-accent'
          }`}
        >
          {cloudActive ? <Cloud className="h-5 w-5" /> : <HardDrive className="h-5 w-5" />}
        </div>
        <div>
          <div className="text-sm font-bold text-app-ink">
            {cloudActive
              ? '已連線至 Google Sheets + Drive'
              : '本機單機模式（可直接使用）'}
          </div>
          <div className="mt-0.5 text-xs leading-relaxed text-app-muted">
            {cloudActive
              ? '所有動作照片與訓練紀錄皆自動同步至你自己的 Google 帳號。'
              : '資料與器材照片直接存在這支手機裡（可存數百張照、離線秒開）。想跨裝置自動同步時，再到下方連接 Google 即可。'}
          </div>
        </div>
      </div>

      {/* 本機資料與備份工具 */}
      <section className="space-y-3 rounded-card bg-app-surface p-4 shadow-ios">
        <div>
          <h3 className="text-sm font-bold text-app-ink">資料備份與管理</h3>
          <p className="mt-0.5 text-xs text-app-muted">
            {cloudActive
              ? '可隨時匯出一份 JSON 備份留存。'
              : '本機模式建議偶爾匯出 JSON 存到 iCloud，換手機時可一鍵匯入還原。'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="t-btn flex h-10 items-center justify-center gap-1.5 rounded-full bg-app-bg text-xs font-semibold text-app-ink"
          >
            <Download className="h-4 w-4 text-app-accent" />
            匯出 JSON 備份
          </button>

          {!cloudActive && (
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="t-btn flex h-10 items-center justify-center gap-1.5 rounded-full bg-app-bg text-xs font-semibold text-app-ink"
            >
              <Upload className="h-4 w-4 text-app-ink" />
              匯入備份檔
            </button>
          )}
        </div>

        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
          className="hidden"
        />

        {!cloudActive && (
          <div className="grid grid-cols-2 gap-2 border-t border-app-line pt-3">
            <button
              type="button"
              onClick={handleClearLocal}
              className="t-btn flex h-10 items-center justify-center gap-1.5 rounded-full bg-app-danger-soft text-xs font-semibold text-app-danger"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空開始空白紀錄
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="t-btn flex h-10 items-center justify-center gap-1.5 rounded-full bg-app-bg text-xs font-semibold text-app-muted hover:text-app-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              恢復示範資料
            </button>
          </div>
        )}

        {dataMsg && (
          <div
            role="status"
            className={`rounded-panel px-3 py-2 text-xs font-medium ${
              dataMsg.type === 'ok'
                ? 'bg-app-success-soft text-app-success'
                : 'bg-app-danger-soft text-app-danger'
            }`}
          >
            {dataMsg.text}
          </div>
        )}
      </section>

      {/* Google Apps Script 新手建立教學（放在連線表單正上方，先看步驟再填設定） */}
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
                如何串接自己的 Google Sheets 雲端？
              </div>
              <div className="text-xs text-app-muted">
                免改程式碼 3 步驟 · 支援一鍵連線連結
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
            {GOOGLE_SHEET_TEMPLATE_COPY_URL ? (
              <>
                <a
                  href={GOOGLE_SHEET_TEMPLATE_COPY_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="t-btn flex h-11 w-full items-center justify-center gap-2 rounded-full bg-app-accent px-4 text-xs font-bold text-app-accent-ink shadow-ios-sm"
                >
                  <Copy className="h-4 w-4" />
                  點此一鍵建立 Google Sheet 範本副本
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                </a>
                <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-app-muted">
                  <li>點上方按鈕建立副本後，點試算表上方選單「健身設定 → 1. 一鍵初始化並產生專屬密鑰」。</li>
                  <li>點「擴充功能 → Apps Script」→ 右上角「部署 → 新增部署作業 → 網頁應用程式」（執行身分：我、存取權限：所有人），複製 `/exec` 網址。</li>
                  <li>回到試算表點「健身設定 → 2. 產生手機一鍵連線連結」，傳到手機點開即自動連線！</li>
                </ol>
              </>
            ) : (
              <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-app-muted">
                <li>
                  用電腦開一份空白{' '}
                  <a
                    href="https://sheets.google.com"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-app-accent underline underline-offset-2"
                  >
                    Google Sheets
                  </a>
                  ，點「擴充功能 → Apps Script」，貼上最新版{' '}
                  <code className="rounded bg-app-bg px-1 py-0.5 font-mono text-[11px] text-app-ink">
                    Code.gs
                  </code>{' '}
                  並存檔（不用改任何程式碼！）。
                </li>
                <li>
                  重新整理試算表，點上方新出現的「健身設定 → 1. 一鍵初始化並產生專屬密鑰」完成授權。
                </li>
                <li>
                  回 Apps Script 點「部署 → 新增部署作業 → 網頁應用程式」取得 `/exec` 網址，再點「健身設定 → 2. 產生手機一鍵連線連結」傳到手機點開就搞定！
                </li>
              </ol>
            )}

            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <a
                href={`${GITHUB_REPO_URL}#readme`}
                target="_blank"
                rel="noreferrer"
                className="t-btn flex h-10 items-center justify-center gap-1.5 rounded-full bg-app-bg px-4 text-xs font-semibold text-app-ink"
              >
                <BookOpen className="h-3.5 w-3.5 text-app-accent" />
                完整圖文教學 (GitHub)
                <ExternalLink className="h-3 w-3 opacity-60" />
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
              <ExternalLink className="h-3.5 w-3.5 opacity-60" />
            </a>
          </div>
        )}
      </section>

      {/* Apps Script 連線設定 */}
      <form
        onSubmit={handleSaveAndTest}
        className="space-y-4 rounded-card bg-app-surface p-4 shadow-ios"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-app-ink">
            Google 雲端同步設定（選配）
          </h3>
          {cloudActive && (
            <button
              type="button"
              onClick={handleCopyMagicLink}
              className="t-btn inline-flex items-center gap-1 rounded-full bg-app-accent-soft px-3 py-1 text-[11px] font-semibold text-app-accent"
            >
              <Link2 className="h-3 w-3" />
              複製一鍵連線連結
            </button>
          )}
        </div>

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
            API Key（由「健身設定」自動產生或自行設定）
          </label>
          <input
            id="gas-key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="輸入你的 API Key"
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
          <li>在 iPhone 用 Safari 打開本網頁。</li>
          <li>點選底部中間的「分享」按鈕 → 選擇「加入主畫面」。</li>
          <li>本機模式可立即開始使用；若要雲端同步，再從主畫面圖示打開並連上 Google 即可。</li>
        </ol>
      </div>
    </div>
  );
}
