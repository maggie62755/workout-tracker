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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-app-surface shadow-2xl sm:rounded-[26px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 乾淨照片頂部 */}
        <div className="relative h-48 w-full overflow-hidden bg-app-subtle">
          <ExerciseImage exercise={exercise} settings={settings} className="h-full w-full" />
          <button
            type="button"
            onClick={onClose}
            className="t-btn absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-app-surface/90 text-app-ink shadow-md backdrop-blur-md"
            aria-label="關閉"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-app-line px-5 py-3.5">
          <div className="text-xs font-medium text-app-muted">
            {exercise.muscle_group}
            {exercise.equipment ? ` · ${exercise.equipment}` : ''}
          </div>
          <h2 className="mt-0.5 text-xl font-bold tracking-tight text-app-ink">
            {exercise.name}
          </h2>
          {exercise.notes && (
            <p className="mt-1 text-xs text-app-muted">備註：{exercise.notes}</p>
          )}

          {/* 彈窗內直接檢視與切換記錄日期（點擊展開月曆） */}
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2 rounded-panel bg-app-bg px-2.5 py-1.5">
              <button
                type="button"
                onClick={() => onChangeDate(shiftDateStr(selectedDate, -1))}
                className="t-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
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

              <div className="flex shrink-0 items-center gap-1.5">
                {selectedDate !== getTodayStr() && (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeDate(getTodayStr());
                      setShowCalendar(false);
                    }}
                    className="rounded-full bg-app-accent-soft px-2.5 py-1 text-[11px] font-semibold text-app-accent"
                  >
                    今天
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onChangeDate(shiftDateStr(selectedDate, 1))}
                  className="t-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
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
        </div>

        <div className="space-y-4 p-5 safe-bottom">
          {/* 上次訓練參考 */}
          {lastSession && (
            <div className="rounded-panel bg-app-bg p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-app-muted">
                <History className="h-3.5 w-3.5" />
                上次訓練（{formatShortDate(lastSession.date)}）· 點擊快速帶入
              </div>
              <div className="flex flex-wrap gap-1.5">
                {lastSession.sets.map((s) => (
                  <button
                    key={s.log_id}
                    type="button"
                    onClick={() => {
                      setWeight(String(s.weight));
                      setUnit(s.unit);
                      setReps(String(s.reps));
                    }}
                    className="t-btn rounded-full bg-app-surface px-3 py-1 text-xs font-semibold text-app-ink shadow-ios-sm tabular-nums"
                  >
                    #{s.set_no} {formatWeight(s.weight, s.unit)} × {s.reps}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 記錄表單 */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 單位選擇 */}
            <div>
              <div className="mb-2 flex items-center justify-between">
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
                  className="h-11 w-full rounded-panel bg-app-bg px-3.5 text-sm text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
                />
              ) : (
                <div className="flex flex-wrap gap-1.5">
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
                      className={`t-btn inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold ${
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

            {/* 維持左右兩欄重量 & 次數排版 */}
            <div className="grid grid-cols-2 gap-3">
              {/* 重量 */}
              <div className="rounded-panel bg-app-bg p-3">
                <div className="mb-2 text-center text-xs font-medium text-app-muted">
                  重量（{unit || '單位'}）
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustWeight(-step)}
                    className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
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
                    className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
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
              <div className="rounded-panel bg-app-bg p-3">
                <div className="mb-2 text-center text-xs font-medium text-app-muted">
                  {unit === '分鐘' ? '組數 / 次' : '次數（Reps）'}
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustReps(-1)}
                    className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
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
                    className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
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
              className="h-11 w-full rounded-panel bg-app-bg px-3.5 text-sm text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
            />

            {/* 主要行動按鈕 */}
            <button
              type="submit"
              disabled={submitting}
              className="t-btn flex h-12 w-full items-center justify-center gap-2 rounded-full bg-app-accent text-[15px] font-bold text-app-accent-ink shadow-ios-sm disabled:opacity-60"
            >
              <Check className="h-5 w-5" strokeWidth={2.5} />
              {submitting ? '儲存中...' : `記下第 ${nextSetNo} 組`}
            </button>

            {/* 快捷組間計時 */}
            <div className="flex items-center justify-between rounded-panel bg-app-bg px-3.5 py-2.5">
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
                    className="t-btn rounded-full bg-app-surface px-3 py-1 text-xs font-semibold text-app-ink shadow-ios-sm tabular-nums"
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* 今日已記錄組數 */}
          <div>
            <div className="mb-2 text-xs font-semibold text-app-muted">
              {formatShortDate(selectedDate)} 已完成（{todayLogs.length} 組）
            </div>

            {todayLogs.length === 0 ? (
              <div className="rounded-panel bg-app-bg py-5 text-center text-xs text-app-muted">
                今天尚未記錄這個動作，填好重量與次數後按上方按鈕即可開始。
              </div>
            ) : (
              <div className="divide-y divide-app-line rounded-panel bg-app-bg">
                {todayLogs.map((log) => (
                  <div
                    key={log.log_id}
                    className="flex items-center justify-between px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-app-success-soft tabular-nums text-xs font-bold text-app-success">
                        #{log.set_no}
                      </span>
                      <div>
                        <div className="tabular-nums text-sm font-semibold text-app-ink">
                          {formatWeight(log.weight, log.unit)}{' '}
                          <span className="text-app-muted">×</span> {log.reps}{' '}
                          <span className="text-xs font-normal text-app-muted">次</span>
                        </div>
                        {log.notes && (
                          <div className="text-xs text-app-muted">{log.notes}</div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={deletingId === log.log_id}
                      onClick={() => handleDelete(log.log_id)}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-app-muted hover:bg-app-danger-soft hover:text-app-danger disabled:opacity-40"
                      aria-label="刪除此組"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
