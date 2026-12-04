import { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CalendarDays,
  Check,
  Minus,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import type { AppSettings, Exercise, WorkoutLog } from '../types';
import {
  formatWeight,
  getAdjacentWeights,
  getUnitStep,
  REPS_QUICK_OPTIONS,
  WEIGHT_UNITS,
} from '../constants';
import { formatShortDate, getTodayStr, shiftDateStr } from '../utils/date';
import { ExerciseImage } from './ExerciseImage';
import { CalendarPopover } from './CalendarPopover';

interface ProgressViewProps {
  exercises: Exercise[];
  logs: WorkoutLog[];
  settings: AppSettings;
  onUpdateLog: (input: {
    log_id: string;
    date?: string;
    weight: number;
    unit: string;
    reps: number;
    notes: string;
  }) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
  onAddForDate: (date: string, exercise?: Exercise) => void;
}

function formatJournalHeader(dateStr: string): { title: string; sub: string } {
  const today = getTodayStr();
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return { title: dateStr, sub: '' };

  const weekdays = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const year = d.getFullYear();
  const currentYear = new Date().getFullYear();

  const dateLabel =
    year === currentYear ? `${month}月${day}日` : `${year}年${month}月${day}日`;

  if (dateStr === today) {
    return { title: '今天', sub: `${dateLabel} ${weekdays[d.getDay()]}` };
  }
  return { title: dateLabel, sub: weekdays[d.getDay()] };
}

export function ProgressView({
  exercises,
  logs,
  settings,
  onUpdateLog,
  onDeleteLog,
  onAddForDate,
}: ProgressViewProps) {
  const [subTab, setSubTab] = useState<'chart' | 'history'>('chart');
  const [selectedExId, setSelectedExId] = useState<string>(exercises[0]?.exercise_id || '');
  const [selectedUnit, setSelectedUnit] = useState<string>('');
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [editingLog, setEditingLog] = useState<WorkoutLog | null>(null);

  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    exercises.forEach((e) => map.set(e.exercise_id, e));
    return map;
  }, [exercises]);

  const activeExId = exercises.some((e) => e.exercise_id === selectedExId)
    ? selectedExId
    : exercises[0]?.exercise_id || '';

  const activeExercise = exercises.find((e) => e.exercise_id === activeExId) || null;

  const exLogs = useMemo(
    () => logs.filter((l) => l.exercise_id === activeExId),
    [logs, activeExId]
  );

  const availableUnits = useMemo(() => {
    const set = new Set<string>();
    exLogs.forEach((l) => set.add(l.unit || 'kg'));
    return Array.from(set);
  }, [exLogs]);

  const currentUnit = availableUnits.includes(selectedUnit)
    ? selectedUnit
    : availableUnits[0] || activeExercise?.default_unit || 'kg';

  const chartPoints = useMemo(() => {
    const filtered = exLogs.filter((l) => (l.unit || 'kg') === currentUnit);
    const byDate = new Map<
      string,
      { date: string; maxWeight: number; bestReps: number; sets: number }
    >();

    filtered.forEach((l) => {
      const existing = byDate.get(l.date);
      if (!existing) {
        byDate.set(l.date, {
          date: l.date,
          maxWeight: l.weight,
          bestReps: l.reps,
          sets: 1,
        });
      } else {
        existing.sets += 1;
        if (
          l.weight > existing.maxWeight ||
          (l.weight === existing.maxWeight && l.reps > existing.bestReps)
        ) {
          existing.maxWeight = l.weight;
          existing.bestReps = l.reps;
        }
      }
    });

    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [exLogs, currentUnit]);

  const bestRecord = useMemo(() => {
    if (chartPoints.length === 0) return null;
    return chartPoints.reduce(
      (best, p) => (p.maxWeight > best.maxWeight ? p : best),
      chartPoints[0]
    );
  }, [chartPoints]);

  const historyByDate = useMemo(() => {
    const map = new Map<string, WorkoutLog[]>();
    logs.forEach((l) => {
      const arr = map.get(l.date) || [];
      arr.push(l);
      map.set(l.date, arr);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, dayLogs]) => {
        const grouped = new Map<
          string,
          { exerciseId: string; exerciseName: string; sets: WorkoutLog[] }
        >();
        dayLogs
          .slice()
          .sort((a, b) => a.set_no - b.set_no)
          .forEach((l) => {
            const key = l.exercise_id || l.exercise_name;
            const entry = grouped.get(key) || {
              exerciseId: l.exercise_id,
              exerciseName: l.exercise_name,
              sets: [],
            };
            entry.sets.push(l);
            grouped.set(key, entry);
          });
        return {
          date,
          totalSets: dayLogs.length,
          entries: Array.from(grouped.values()),
        };
      });
  }, [logs]);

  const uniqueDays = historyByDate.length;
  const latestDate = historyByDate[0]?.date || '';

  const setsCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    logs.forEach((l) => {
      map.set(l.date, (map.get(l.date) || 0) + 1);
    });
    return map;
  }, [logs]);

  const filteredHistoryDays = useMemo(() => {
    if (!selectedCalendarDate) return historyByDate;
    return historyByDate.filter((d) => d.date === selectedCalendarDate);
  }, [historyByDate, selectedCalendarDate]);

  return (
    <div className="space-y-4 pb-28">
      {/* 單一精簡摘要條 */}
      <div className="grid grid-cols-3 divide-x divide-app-line rounded-card bg-app-surface px-2 py-3.5 shadow-ios">
        <div className="px-2 text-center">
          <div className="tabular-nums text-xl font-bold tracking-tight text-app-ink">
            {uniqueDays}
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-app-muted">訓練天數</div>
        </div>
        <div className="px-2 text-center">
          <div className="tabular-nums text-xl font-bold tracking-tight text-app-accent">
            {logs.length}
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-app-muted">累計組數</div>
        </div>
        <div className="px-2 text-center">
          <div className="tabular-nums text-xl font-bold tracking-tight text-app-ink">
            {latestDate ? formatShortDate(latestDate) : '—'}
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-app-muted">最近一次</div>
        </div>
      </div>

      {/* iOS 分段控制器 */}
      <div className="grid grid-cols-2 gap-1 rounded-full bg-app-subtle p-1">
        <button
          type="button"
          onClick={() => setSubTab('chart')}
          className={`t-btn flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
            subTab === 'chart'
              ? 'bg-app-surface text-app-ink shadow-ios-sm'
              : 'text-app-muted hover:text-app-ink'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          器材重量進步
        </button>
        <button
          type="button"
          onClick={() => setSubTab('history')}
          className={`t-btn flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold ${
            subTab === 'history'
              ? 'bg-app-surface text-app-ink shadow-ios-sm'
              : 'text-app-muted hover:text-app-ink'
          }`}
        >
          <CalendarDays className="h-4 w-4" />
          訓練日誌
        </button>
      </div>

      {subTab === 'chart' ? (
        <div className="space-y-4">
          {/* 橫向看圖選器材 */}
          <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 py-1.5">
            {exercises.map((ex) => {
              const selected = ex.exercise_id === activeExId;
              return (
                <button
                  key={ex.exercise_id}
                  type="button"
                  onClick={() => setSelectedExId(ex.exercise_id)}
                  className={`t-card w-[116px] shrink-0 overflow-hidden rounded-panel border-2 bg-app-surface text-left shadow-ios-sm ${
                    selected
                      ? 'border-app-accent'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-app-subtle">
                    <ExerciseImage
                      exercise={ex}
                      settings={settings}
                      className="t-photo h-full w-full"
                    />
                  </div>
                  <div className="truncate px-2.5 py-2 text-xs font-semibold text-app-ink">
                    {ex.name}
                  </div>
                </button>
              );
            })}
          </div>

          {activeExercise && (
            <div className="rounded-card bg-app-surface p-4 shadow-ios">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold tracking-tight text-app-ink">
                    {activeExercise.name}
                  </h3>
                  <p className="text-xs text-app-muted">各訓練日最高重量趨勢</p>
                </div>

                {availableUnits.length > 1 && (
                  <div className="flex gap-1">
                    {availableUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setSelectedUnit(u)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          currentUnit === u
                            ? 'bg-app-accent text-app-accent-ink'
                            : 'bg-app-bg text-app-muted'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {bestRecord && (
                <div className="mt-3 flex items-center gap-2 rounded-panel bg-app-bg px-3.5 py-2.5 text-xs text-app-ink">
                  <Award className="h-4 w-4 shrink-0 text-app-accent" />
                  <span>
                    最高紀錄：
                    <strong className="tabular-nums font-bold">
                      {formatWeight(bestRecord.maxWeight, currentUnit)}
                    </strong>{' '}
                    × {bestRecord.bestReps} 次（{formatShortDate(bestRecord.date)}）
                  </span>
                </div>
              )}

              {chartPoints.length === 0 ? (
                <div className="py-10 text-center text-sm text-app-muted">
                  這個動作還沒有紀錄，去訓練分頁記下第一組吧。
                </div>
              ) : (
                <div className="mt-4">
                  <SimpleTrendChart points={chartPoints} unit={currentUnit} />
                </div>
              )}

              {chartPoints.length > 0 && (
                <div className="mt-4 divide-y divide-app-line border-t border-app-line">
                  {chartPoints
                    .slice()
                    .reverse()
                    .map((p) => (
                      <div
                        key={p.date}
                        className="grid grid-cols-[1fr_auto_auto] items-center gap-3 py-2.5 text-sm"
                      >
                        <span className="tabular-nums text-xs text-app-muted">
                          {p.date}
                        </span>
                        <span className="tabular-nums text-right font-semibold text-app-ink">
                          最高 {formatWeight(p.maxWeight, currentUnit)} × {p.bestReps}
                        </span>
                        <span className="w-14 rounded-full bg-app-bg px-2 py-0.5 text-center tabular-nums text-xs font-medium text-app-muted">
                          {p.sets} 組
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* 近 30 天打卡小月曆 */}
          <Last30DaysCalendar
            setsCountByDate={setsCountByDate}
            selectedDate={selectedCalendarDate}
            onSelectDate={(date) =>
              setSelectedCalendarDate((prev) => (prev === date ? null : date))
            }
          />

          {selectedCalendarDate && filteredHistoryDays.length === 0 ? (
            <div className="rounded-card bg-app-surface px-5 py-7 text-center shadow-ios">
              <div className="text-[15px] font-bold text-app-ink">
                {formatJournalHeader(selectedCalendarDate).title}{' '}
                <span className="text-xs font-medium text-app-muted">
                  {formatJournalHeader(selectedCalendarDate).sub}
                </span>
              </div>
              <p className="mt-1 text-xs text-app-muted">這天還沒有訓練紀錄。</p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddForDate(selectedCalendarDate)}
                  className="t-btn inline-flex h-10 items-center gap-1.5 rounded-full bg-app-accent px-5 text-xs font-bold text-app-accent-ink shadow-ios-sm"
                >
                  <Plus className="h-4 w-4" />
                  補記這天的訓練
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCalendarDate(null)}
                  className="t-btn inline-flex h-10 items-center rounded-full bg-app-bg px-4 text-xs font-semibold text-app-ink"
                >
                  顯示全部
                </button>
              </div>
            </div>
          ) : filteredHistoryDays.length === 0 ? (
            <div className="rounded-card bg-app-surface py-12 text-center text-sm text-app-muted shadow-ios">
              <p>目前還沒有任何訓練紀錄</p>
              <button
                type="button"
                onClick={() => onAddForDate(getTodayStr())}
                className="t-btn mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-app-accent px-5 text-xs font-bold text-app-accent-ink"
              >
                <Plus className="h-4 w-4" />
                開始記下第一筆
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {selectedCalendarDate && (
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-app-muted">
                    正在檢視單日紀錄
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCalendarDate(null)}
                    className="text-xs font-semibold text-app-accent"
                  >
                    顯示全部日誌
                  </button>
                </div>
              )}

              {filteredHistoryDays.map((day) => {
                const header = formatJournalHeader(day.date);
                const isEditing = editingDate === day.date;

                return (
                  <section key={day.date} className="space-y-2">
                    {/* iOS 原生分組日期標頭 */}
                    <div className="flex items-baseline justify-between px-1">
                      <div className="flex items-baseline gap-1.5">
                        <h3 className="text-[15px] font-bold tracking-tight text-app-ink">
                          {header.title}
                        </h3>
                        <span className="text-xs font-medium text-app-muted">
                          {header.sub}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-medium text-app-muted tabular-nums">
                          {day.entries.length} 項 · {day.totalSets} 組
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingDate(isEditing ? null : day.date)}
                          className="text-xs font-semibold text-app-accent"
                        >
                          {isEditing ? '完成' : '編輯'}
                        </button>
                      </div>
                    </div>

                    {/* 單日訓練分組卡片 */}
                    <div className="divide-y divide-app-line overflow-hidden rounded-card bg-app-surface shadow-ios">
                      {day.entries.map((entry) => {
                        const ex = exerciseMap.get(entry.exerciseId);
                        const bestSet = entry.sets.reduce(
                          (best, s) => (s.weight > best.weight ? s : best),
                          entry.sets[0]
                        );

                        return (
                          <div key={entry.exerciseId || entry.exerciseName} className="p-3.5">
                            <div className="flex items-start gap-3">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-control bg-app-subtle">
                                {ex ? (
                                  <ExerciseImage
                                    exercise={ex}
                                    settings={settings}
                                    className="h-full w-full"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-xs font-bold text-app-muted">
                                    {entry.exerciseName.slice(0, 1)}
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline justify-between gap-2">
                                  <div className="truncate text-[15px] font-semibold text-app-ink">
                                    {entry.exerciseName}
                                  </div>
                                  <span className="shrink-0 tabular-nums text-xs font-semibold text-app-muted">
                                    {formatWeight(bestSet.weight, bestSet.unit)}
                                  </span>
                                </div>

                                {ex && (
                                  <div className="text-[11px] text-app-muted">
                                    {ex.muscle_group}
                                    {ex.equipment ? ` · ${ex.equipment}` : ''}
                                  </div>
                                )}

                                {/* 組數清單：編輯模式下可點膠囊直接改數值、點垃圾桶刪除、點「+ 補一組」新增 */}
                                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                  {entry.sets.map((s) =>
                                    isEditing ? (
                                      <div
                                        key={s.log_id}
                                        className="inline-flex items-center overflow-hidden rounded-lg border border-app-line bg-app-bg text-xs"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => setEditingLog(s)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 text-app-ink hover:bg-app-subtle"
                                          title="點擊修改這組重量或次數"
                                        >
                                          <Pencil className="h-3 w-3 text-app-accent" />
                                          <span className="tabular-nums font-semibold">
                                            {formatWeight(s.weight, s.unit)} × {s.reps}
                                          </span>
                                          {s.notes && (
                                            <span className="text-[11px] text-app-muted">
                                              · {s.notes}
                                            </span>
                                          )}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => onDeleteLog(s.log_id)}
                                          className="flex h-7 w-7 items-center justify-center border-l border-app-line bg-app-danger-soft text-app-danger"
                                          aria-label="刪除此組"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    ) : (
                                      <div
                                        key={s.log_id}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-app-bg px-2.5 py-1 text-xs"
                                      >
                                        <span className="tabular-nums font-semibold text-app-ink">
                                          {formatWeight(s.weight, s.unit)} × {s.reps}
                                        </span>
                                        {s.notes && (
                                          <span className="text-[11px] text-app-muted">
                                            · {s.notes}
                                          </span>
                                        )}
                                      </div>
                                    )
                                  )}

                                  {isEditing && ex && (
                                    <button
                                      type="button"
                                      onClick={() => onAddForDate(day.date, ex)}
                                      className="t-btn inline-flex h-7 items-center gap-1 rounded-lg bg-app-accent-soft px-2.5 text-xs font-semibold text-app-accent"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                      補一組
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {/* 編輯模式底部：可補記其他器材動作到這一天 */}
                      {isEditing && (
                        <button
                          type="button"
                          onClick={() => onAddForDate(day.date)}
                          className="t-btn flex w-full items-center justify-center gap-1.5 bg-app-bg/50 py-3 text-xs font-semibold text-app-accent hover:bg-app-bg"
                        >
                          <Plus className="h-4 w-4" />
                          新增其他器材到這天
                        </button>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 單組修改彈窗 */}
      {editingLog && (
        <EditLogModal
          log={editingLog}
          equipment={exerciseMap.get(editingLog.exercise_id)?.equipment || ''}
          onClose={() => setEditingLog(null)}
          onSave={async (input) => {
            await onUpdateLog(input);
            setEditingLog(null);
          }}
          onDelete={async (logId) => {
            await onDeleteLog(logId);
            setEditingLog(null);
          }}
        />
      )}
    </div>
  );
}

function EditLogModal({
  log,
  equipment,
  onClose,
  onSave,
  onDelete,
}: {
  log: WorkoutLog;
  equipment: string;
  onClose: () => void;
  onSave: (input: {
    log_id: string;
    date?: string;
    weight: number;
    unit: string;
    reps: number;
    notes: string;
  }) => Promise<void>;
  onDelete: (logId: string) => Promise<void>;
}) {
  const [date, setDate] = useState(log.date);
  const [showCalendar, setShowCalendar] = useState(false);
  const [weight, setWeight] = useState(String(log.weight));
  const [unit, setUnit] = useState(log.unit || 'kg');
  const [customUnitMode, setCustomUnitMode] = useState(!WEIGHT_UNITS.includes(log.unit));
  const [reps, setReps] = useState(String(log.reps));
  const [notes, setNotes] = useState(log.notes || '');
  const [saving, setSaving] = useState(false);

  const step = getUnitStep(unit, equipment);
  const quickWeights = getAdjacentWeights(parseFloat(weight), unit, equipment);

  const adjustWeight = (delta: number) => {
    const curr = parseFloat(weight) || 0;
    setWeight(String(Math.max(0, Math.round((curr + delta) * 100) / 100)));
  };

  const adjustReps = (delta: number) => {
    const curr = parseInt(reps, 10) || 0;
    setReps(String(Math.max(1, curr + delta)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({
        log_id: log.log_id,
        date,
        weight: parseFloat(weight) || 0,
        unit: unit.trim() || log.unit,
        reps: parseInt(reps, 10) || 0,
        notes,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 pt-[max(3.25rem,calc(env(safe-area-inset-top)+0.75rem))] backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-t-[26px] bg-app-surface shadow-2xl sm:max-h-[88dvh] sm:rounded-[26px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-app-line px-5 pb-3 pt-2.5">
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-app-line-strong sm:hidden" />
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-app-muted tabular-nums">
                {log.date} · 第 {log.set_no} 組
              </div>
              <h3 className="text-lg font-bold text-app-ink">{log.exercise_name}</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="t-btn flex h-10 w-10 items-center justify-center rounded-full bg-app-bg text-app-ink"
              aria-label="關閉"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form
          id="edit-log-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {/* 訓練日期（點擊展開月曆） */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-app-muted">
              訓練日期
            </label>
            <button
              type="button"
              onClick={() => setShowCalendar((v) => !v)}
              aria-expanded={showCalendar}
              className="t-btn flex h-10 w-full items-center justify-between rounded-panel bg-app-bg px-3.5 text-sm font-semibold text-app-ink tabular-nums"
            >
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-app-accent" />
                {date}
              </span>
              <span className="text-xs font-medium text-app-accent">
                {showCalendar ? '收合月曆' : '選擇日期'}
              </span>
            </button>
            {showCalendar && (
              <CalendarPopover
                value={date}
                onSelect={(d) => setDate(d)}
                onClose={() => setShowCalendar(false)}
              />
            )}
          </div>

          {/* 單位選擇 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-app-muted">重量單位</label>
              <button
                type="button"
                onClick={() => setCustomUnitMode((v) => !v)}
                className="text-xs font-semibold text-app-accent"
              >
                {customUnitMode ? '回預設選項' : '+ 自訂單位'}
              </button>
            </div>
            {customUnitMode ? (
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="h-10 w-full rounded-panel bg-app-bg px-3 text-sm text-app-ink outline-none focus:ring-2 focus:ring-app-accent/40"
              />
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {WEIGHT_UNITS.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`t-btn inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold ${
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
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-panel bg-app-bg p-3">
              <div className="mb-2 text-center text-xs font-medium text-app-muted">
                重量（{unit}）
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustWeight(-step)}
                  className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full bg-transparent text-center tabular-nums text-2xl font-bold text-app-ink outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustWeight(step)}
                  className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-1.5 flex justify-center gap-1">
                {quickWeights.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWeight(String(preset))}
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      Number(weight) === preset && weight !== ''
                        ? 'bg-app-ink text-app-bg'
                        : 'bg-app-surface text-app-muted'
                    }`}
                  >
                    {unit === '徒手' ? (preset === 0 ? '徒手' : `+${preset}`) : preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-panel bg-app-bg p-3">
              <div className="mb-2 text-center text-xs font-medium text-app-muted">
                次數（Reps）
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustReps(-1)}
                  className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  className="w-full bg-transparent text-center tabular-nums text-2xl font-bold text-app-ink outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustReps(1)}
                  className="t-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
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

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="備註（選填）"
            className="h-11 w-full rounded-panel bg-app-bg px-3.5 text-sm text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
          />
        </form>

        <div className="safe-bottom flex shrink-0 gap-2 border-t border-app-line bg-app-surface px-5 pt-3">
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onDelete(log.log_id);
              } finally {
                setSaving(false);
              }
            }}
            className="t-btn flex h-12 items-center justify-center gap-1.5 rounded-full bg-app-danger-soft px-4 text-sm font-semibold text-app-danger"
          >
            <Trash2 className="h-4 w-4" />
            刪除
          </button>
          <button
            type="submit"
            form="edit-log-form"
            disabled={saving}
            className="t-btn flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-app-accent text-sm font-bold text-app-accent-ink shadow-ios-sm disabled:opacity-60"
          >
            <Check className="h-4 w-4" strokeWidth={2.5} />
            {saving ? '儲存中...' : '儲存修改'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Last30DaysCalendar({
  setsCountByDate,
  selectedDate,
  onSelectDate,
}: {
  setsCountByDate: Map<string, number>;
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}) {
  const today = getTodayStr();
  const startDate = shiftDateStr(today, -29);

  const { cells, trainedDaysCount } = useMemo(() => {
    const startObj = new Date(`${startDate}T00:00:00`);
    const leadingBlanks = isNaN(startObj.getTime()) ? 0 : startObj.getDay();

    const list: (
      | { date: string; dayNum: number; monthNum: number; isFirstOfMonth: boolean }
      | null
    )[] = Array.from({ length: leadingBlanks }, () => null);

    let trained = 0;
    for (let i = 29; i >= 0; i--) {
      const dStr = shiftDateStr(today, -i);
      const parts = dStr.split('-');
      const monthNum = Number(parts[1]);
      const dayNum = Number(parts[2]);
      if ((setsCountByDate.get(dStr) || 0) > 0) trained += 1;
      list.push({
        date: dStr,
        dayNum,
        monthNum,
        isFirstOfMonth: dayNum === 1,
      });
    }

    return { cells: list, trainedDaysCount: trained };
  }, [today, startDate, setsCountByDate]);

  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <section className="rounded-card bg-app-surface p-4 shadow-ios">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-app-ink">
            近 30 天訓練月曆
          </h3>
          <p className="text-[11px] text-app-muted tabular-nums">
            {formatShortDate(startDate)} – {formatShortDate(today)} · 點日期查看或補記
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-app-success-soft px-2.5 py-1 text-xs font-bold text-app-success tabular-nums">
            <span className="h-2 w-2 rounded-full bg-app-success" />
            練了 {trainedDaysCount} 天
          </span>
        </div>
      </div>

      {/* 星期標頭 */}
      <div className="mb-1.5 grid grid-cols-7 text-center text-[11px] font-medium text-app-muted">
        {weekdays.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>

      {/* 30 天日期格 */}
      <div className="grid grid-cols-7 gap-y-1.5">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`blank_${idx}`} />;

          const setsCount = setsCountByDate.get(cell.date) || 0;
          const hasWorkout = setsCount > 0;
          const isSelected = selectedDate === cell.date;
          const isToday = cell.date === today;

          let circleStyle = 'text-app-muted hover:bg-app-bg';
          if (isSelected) {
            circleStyle =
              'bg-app-accent text-app-accent-ink font-bold shadow-ios-sm ring-2 ring-app-accent/35';
          } else if (hasWorkout) {
            circleStyle =
              'bg-app-success text-app-success-ink font-bold shadow-ios-sm';
          } else if (isToday) {
            circleStyle =
              'bg-app-bg text-app-ink font-bold ring-1 ring-app-line-strong';
          }

          return (
            <div key={cell.date} className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => onSelectDate(cell.date)}
                aria-label={`${cell.date}${hasWorkout ? `，完成 ${setsCount} 組` : '，休息日'}`}
                aria-pressed={isSelected}
                className={`t-btn relative flex h-9 w-9 flex-col items-center justify-center rounded-full text-xs tabular-nums ${circleStyle}`}
              >
                {cell.isFirstOfMonth ? (
                  <span className="text-[10px] font-bold leading-none">
                    {cell.monthNum}/1
                  </span>
                ) : (
                  <span>{cell.dayNum}</span>
                )}
                {isToday && !isSelected && (
                  <span
                    className={`absolute bottom-1 h-1 w-1 rounded-full ${
                      hasWorkout ? 'bg-app-success-ink' : 'bg-app-accent'
                    }`}
                  />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SimpleTrendChart({
  points,
  unit,
}: {
  points: { date: string; maxWeight: number }[];
  unit: string;
}) {
  const width = 340;
  const height = 176;
  const padX = 36;
  const padTop = 34;
  const padBottom = 26;
  const plotHeight = height - padTop - padBottom;

  const weights = points.map((p) => p.maxWeight);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const range = maxW - minW || Math.max(maxW * 0.2, 5);
  const yMin = Math.max(0, minW - range * 0.25);
  const yMax = maxW + range * 0.25;

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (i / (points.length - 1)) * (width - padX * 2);
    const y =
      padTop + plotHeight - ((p.maxWeight - yMin) / (yMax - yMin || 1)) * plotHeight;
    return { x, y, ...p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padBottom} L ${coords[0].x} ${height - padBottom} Z`
      : '';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-44 w-full"
      role="img"
      aria-label="重量變化趨勢圖"
    >
      <line
        x1={padX - 12}
        y1={padTop}
        x2={width - padX + 12}
        y2={padTop}
        stroke="var(--c-line)"
        strokeDasharray="3 3"
      />
      <line
        x1={padX - 12}
        y1={padTop + plotHeight / 2}
        x2={width - padX + 12}
        y2={padTop + plotHeight / 2}
        stroke="var(--c-line)"
        strokeDasharray="3 3"
      />
      <line
        x1={padX - 12}
        y1={height - padBottom}
        x2={width - padX + 12}
        y2={height - padBottom}
        stroke="var(--c-line)"
      />

      {areaPath && <path d={areaPath} fill="var(--c-accent-soft)" />}
      {coords.length > 1 && (
        <path
          d={linePath}
          fill="none"
          stroke="var(--c-accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {coords.map((c) => (
        <g key={c.date}>
          <circle
            cx={c.x}
            cy={c.y}
            r="4.5"
            fill="var(--c-surface)"
            stroke="var(--c-accent)"
            strokeWidth="2.5"
          />
          <text
            x={c.x}
            y={c.y - 12}
            textAnchor="middle"
            fill="var(--c-ink)"
            fontSize="11"
            fontWeight="700"
          >
            {c.maxWeight} {unit}
          </text>
          <text
            x={c.x}
            y={height - 6}
            textAnchor="middle"
            fill="var(--c-muted)"
            fontSize="10"
          >
            {formatShortDate(c.date)}
          </text>
        </g>
      ))}
    </svg>
  );
}
