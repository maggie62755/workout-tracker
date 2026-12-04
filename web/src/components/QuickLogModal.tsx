import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  History,
  Minus,
  Plus,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { AppSettings, Exercise, WorkoutLog } from '../types';
import {
  formatWeight,
  getAdjacentWeights,
  getDefaultWeight,
  getUnitStep,
  REPS_QUICK_OPTIONS,
  REST_TIMER_PRESETS,
  WEIGHT_UNITS,
} from '../constants';
import {
  formatFriendlyDate,
  formatShortDate,
  getTodayStr,
  shiftDateStr,
} from '../utils/date';
import { ExerciseImage } from './ExerciseImage';
import { CalendarPopover } from './CalendarPopover';

interface QuickLogModalProps {
  exercise: Exercise;
  selectedDate: string;
  allLogs: WorkoutLog[];
  settings: AppSettings;
  onChangeDate: (date: string) => void;
  onClose: () => void;
  onAddLog: (input: {
    date: string;
    exercise_id: string;
    exercise_name: string;
    weight: number;
    unit: string;
    reps: number;
    notes: string;
  }) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
  onStartTimer: (seconds: number) => void;
}

export function QuickLogModal({
  exercise,
  selectedDate,
  allLogs,
  settings,
  onChangeDate,
  onClose,
  onAddLog,
  onDeleteLog,
  onStartTimer,
}: QuickLogModalProps) {
  const exerciseLogs = useMemo(
    () => allLogs.filter((l) => l.exercise_id === exercise.exercise_id),
    [allLogs, exercise.exercise_id]
  );

  const todayLogs = useMemo(
    () =>
      exerciseLogs
        .filter((l) => l.date === selectedDate)
        .sort((a, b) => a.set_no - b.set_no),
    [exerciseLogs, selectedDate]
  );

  const lastSession = useMemo(() => {
    const past = exerciseLogs.filter((l) => l.date < selectedDate);
    if (past.length === 0) return null;
    const lastDate = past.reduce((max, l) => (l.date > max ? l.date : max), past[0].date);
    const sets = past
      .filter((l) => l.date === lastDate)
      .sort((a, b) => a.set_no - b.set_no);
    return { date: lastDate, sets };
  }, [exerciseLogs, selectedDate]);

  const latestRef =
    todayLogs[todayLogs.length - 1] || lastSession?.sets[lastSession.sets.length - 1];
  const initialUnit = latestRef?.unit || exercise.default_unit || 'kg';

  const [weight, setWeight] = useState<string>(
    latestRef
      ? String(latestRef.weight)
      : String(getDefaultWeight(initialUnit, exercise.equipment))
  );
  const [unit, setUnit] = useState<string>(initialUnit);
  const [customUnitMode, setCustomUnitMode] = useState(
    !WEIGHT_UNITS.includes(initialUnit)
  );
  const [reps, setReps] = useState<string>(latestRef ? String(latestRef.reps) : '12');
  const [notes, setNotes] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [showBigPhoto, setShowBigPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const exerciseDates = useMemo(() => {
    const set = new Set<string>();
    exerciseLogs.forEach((l) => set.add(l.date));
    return set;
  }, [exerciseLogs]);

  const step = getUnitStep(unit, exercise.equipment);
  const quickWeights = getAdjacentWeights(
    parseFloat(weight),
    unit,
    exercise.equipment
  );
  const nextSetNo = todayLogs.length + 1;

  const adjustWeight = (delta: number) => {
    const curr = parseFloat(weight) || 0;
    const next = Math.max(0, Math.round((curr + delta) * 100) / 100);
    setWeight(String(next));
  };

  const adjustReps = (delta: number) => {
    const curr = parseInt(reps, 10) || 0;
    setReps(String(Math.max(1, curr + delta)));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onAddLog({
        date: selectedDate,
        exercise_id: exercise.exercise_id,
        exercise_name: exercise.name,
        weight: parseFloat(weight) || 0,
        unit: unit.trim() || exercise.default_unit || 'kg',
        reps: parseInt(reps, 10) || 0,
        notes,
      });
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (logId: string) => {
    setDeletingId(logId);
    try {
      await onDeleteLog(logId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 pt-[max(3.25rem,calc(env(safe-area-inset-top)+0.75rem))] backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] bg-app-surface shadow-2xl sm:max-h-[88dvh] sm:rounded-[26px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. 固定頂部列：精簡橫排縮圖＋名稱＋永遠好按的 X（絕不撞動態島） */}
        <div className="shrink-0 border-b border-app-line px-4 pb-3 pt-2.5">
          <div className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-app-line-strong sm:hidden" />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowBigPhoto((v) => !v)}
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-panel bg-app-subtle shadow-ios-sm"
              aria-label="放大檢視器材照片"
              title="點擊展開／收合大圖"
            >
              <ExerciseImage exercise={exercise} settings={settings} className="h-full w-full" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="truncate text-[11px] font-medium text-app-muted">
                {exercise.muscle_group}
                {exercise.equipment ? ` · ${exercise.equipment}` : ''}
              </div>
              <h2 className="truncate text-lg font-bold tracking-tight text-app-ink">
                {exercise.name}
              </h2>
              {exercise.notes && (
                <p className="truncate text-[11px] text-app-muted">📌 {exercise.notes}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-bg text-app-ink"
              aria-label="關閉"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 點縮圖可選擇展開大圖 */}
          {showBigPhoto && (
            <div className="mt-3 overflow-hidden rounded-panel bg-app-subtle">
              <ExerciseImage
                exercise={exercise}
                settings={settings}
                className="max-h-56 w-full"
              />
            </div>
          )}

          {/* 精簡日期切換列（點擊中間展開月曆） */}
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-panel bg-app-bg px-2 py-1">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateStr(selectedDate, -1))}
              className="t-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
              aria-label="前一天"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowCalendar((v) => !v)}
              aria-expanded={showCalendar}
              className="t-btn flex flex-1 items-center justify-center gap-1.5 rounded-full py-1 text-xs font-semibold text-app-ink hover:bg-app-surface/70"
            >
              <Calendar className="h-3.5 w-3.5 text-app-accent" />
              <span className="tabular-nums">{formatFriendlyDate(selectedDate)}</span>
            </button>

            <div className="flex shrink-0 items-center gap-1">
              {selectedDate !== getTodayStr() && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeDate(getTodayStr());
                    setShowCalendar(false);
                  }}
                  className="rounded-full bg-app-accent-soft px-2 py-0.5 text-[11px] font-semibold text-app-accent"
                >
                  今天
                </button>
              )}
              <button
                type="button"
                onClick={() => onChangeDate(shiftDateStr(selectedDate, 1))}
                className="t-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
                aria-label="後一天"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showCalendar && (
            <CalendarPopover
              value={selectedDate}
              markedDates={exerciseDates}
              onSelect={(d) => onChangeDate(d)}
              onClose={() => setShowCalendar(false)}
            />
          )}
        </div>

        {/* 2. 中間可捲動輸入與紀錄區（緊湊排版，一打開即完整可見） */}
        <form
          id="quick-log-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
        >
          {/* 上次訓練參考（緊湊橫向一列） */}
          {lastSession && (
            <div className="flex items-center gap-2 rounded-panel bg-app-bg px-3 py-2">
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-app-muted">
                <History className="h-3.5 w-3.5" />
                {formatShortDate(lastSession.date)}
              </span>
              <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
                {lastSession.sets.map((s) => (
                  <button
                    key={s.log_id}
                    type="button"
                    onClick={() => {
                      setWeight(String(s.weight));
                      setUnit(s.unit);
                      setReps(String(s.reps));
                    }}
                    className="t-btn shrink-0 rounded-full bg-app-surface px-2.5 py-0.5 text-xs font-semibold text-app-ink shadow-ios-sm tabular-nums"
                  >
                    #{s.set_no} {formatWeight(s.weight, s.unit)} × {s.reps}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 單位選擇 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-app-muted">
                重量 / 阻力單位
              </label>
              <button
                type="button"
                onClick={() => setCustomUnitMode((v) => !v)}
                className="text-xs font-semibold text-app-accent hover:underline"
              >
                {customUnitMode ? '使用預設單位' : '+ 自訂單位'}
              </button>
            </div>
            {customUnitMode ? (
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="輸入自訂單位（例如：段、級、秒、圈）"
                className="h-10 w-full rounded-panel bg-app-bg px-3.5 text-sm text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
              />
            ) : (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {WEIGHT_UNITS.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      if (u !== unit) {
                        setUnit(u);
                        const sameUnitRef = exerciseLogs.find((l) => l.unit === u);
                        setWeight(
                          sameUnitRef
                            ? String(sameUnitRef.weight)
                            : String(getDefaultWeight(u, exercise.equipment))
                        );
                      }
                    }}
                    className={`t-btn inline-flex h-8 shrink-0 items-center rounded-full px-3 text-xs font-semibold ${
                      unit === u
                        ? 'bg-app-ink text-app-bg'
                        : 'bg-app-bg text-app-muted hover:text-app-ink'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 左右兩欄重量 & 次數 */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* 重量 */}
            <div className="rounded-panel bg-app-bg p-2.5">
              <div className="mb-1.5 text-center text-xs font-medium text-app-muted">
                重量（{unit || '單位'}）
              </div>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => adjustWeight(-step)}
                  className="t-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
                  aria-label="減少重量"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  aria-label="重量數值"
                  className="w-full bg-transparent text-center tabular-nums text-2xl font-bold text-app-ink outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustWeight(step)}
                  className="t-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
                  aria-label="增加重量"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1.5 flex justify-center gap-1">
                {quickWeights.map((preset) => {
                  const isSelected = Number(weight) === preset && weight !== '';
                  const label =
                    unit === '徒手'
                      ? preset === 0
                        ? '徒手'
                        : `+${preset}`
                      : String(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWeight(String(preset))}
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                        isSelected
                          ? 'bg-app-ink text-app-bg'
                          : 'bg-app-surface text-app-muted'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 次數 */}
            <div className="rounded-panel bg-app-bg p-2.5">
              <div className="mb-1.5 text-center text-xs font-medium text-app-muted">
                {unit === '分鐘' ? '組數 / 次' : '次數（Reps）'}
              </div>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => adjustReps(-1)}
                  className="t-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
                  aria-label="減少次數"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  aria-label="次數"
                  className="w-full bg-transparent text-center tabular-nums text-2xl font-bold text-app-ink outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustReps(1)}
                  className="t-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
                  aria-label="增加次數"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1.5 flex justify-center gap-1">
                {REPS_QUICK_OPTIONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReps(String(preset))}
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      reps === String(preset)
                        ? 'bg-app-ink text-app-bg'
                        : 'bg-app-surface text-app-muted'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 備註 */}
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="備註（選填，例如：最後兩下很吃力、換握把）"
            aria-label="組數備註"
            className="h-10 w-full rounded-panel bg-app-bg px-3.5 text-sm text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
          />

          {/* 組間休息快捷 */}
          <div className="flex items-center justify-between rounded-panel bg-app-bg px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-app-muted">
              <Timer className="h-4 w-4 text-app-accent" />
              組間休息計時
            </span>
            <div className="flex gap-1.5">
              {REST_TIMER_PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onStartTimer(sec)}
                  className="t-btn rounded-full bg-app-surface px-2.5 py-0.5 text-xs font-semibold text-app-ink shadow-ios-sm tabular-nums"
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* 當日已完成組數 */}
          {todayLogs.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-semibold text-app-muted">
                {formatShortDate(selectedDate)} 已完成（{todayLogs.length} 組）
              </div>
              <div className="divide-y divide-app-line rounded-panel bg-app-bg">
                {todayLogs.map((log) => (
                  <div
                    key={log.log_id}
                    className="flex items-center justify-between px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-app-success-soft tabular-nums text-[11px] font-bold text-app-success">
                        #{log.set_no}
                      </span>
                      <div className="tabular-nums text-sm font-semibold text-app-ink">
                        {formatWeight(log.weight, log.unit)}{' '}
                        <span className="text-app-muted">×</span> {log.reps}
                        {log.notes && (
                          <span className="ml-1.5 text-xs font-normal text-app-muted">
                            · {log.notes}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={deletingId === log.log_id}
                      onClick={() => handleDelete(log.log_id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted hover:bg-app-danger-soft hover:text-app-danger disabled:opacity-40"
                      aria-label="刪除此組"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* 3. 底部固定行動按鈕：完全不需要往下滑就能直接按「記下第 N 組」！ */}
        <div className="safe-bottom shrink-0 border-t border-app-line bg-app-surface px-4 pt-3">
          <button
            type="submit"
            form="quick-log-form"
            disabled={submitting}
            className="t-btn flex h-12 w-full items-center justify-center gap-2 rounded-full bg-app-accent text-[15px] font-bold text-app-accent-ink shadow-ios-sm disabled:opacity-60"
          >
            <Check className="h-5 w-5" strokeWidth={2.5} />
            {submitting ? '儲存中...' : `記下第 ${nextSetNo} 組`}
          </button>
        </div>
      </div>
    </div>
  );
}
