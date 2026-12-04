import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from 'lucide-react';
import type { AppSettings, Exercise, WorkoutLog } from '../types';
import { DAILY_RING_GOALS, formatWeight } from '../constants';
import { formatFriendlyDate, getTodayStr, shiftDateStr } from '../utils/date';
import { ExerciseImage } from './ExerciseImage';
import { CalendarPopover } from './CalendarPopover';

interface WorkoutViewProps {
  exercises: Exercise[];
  logs: WorkoutLog[];
  muscleGroups: string[];
  equipmentTypes: string[];
  selectedDate: string;
  settings: AppSettings;
  onChangeDate: (date: string) => void;
  onSelectExercise: (exercise: Exercise) => void;
  onOpenNewExercise: () => void;
}

export function WorkoutView({
  exercises,
  logs,
  muscleGroups,
  equipmentTypes,
  selectedDate,
  settings,
  onChangeDate,
  onSelectExercise,
  onOpenNewExercise,
}: WorkoutViewProps) {
  const [selectedGroup, setSelectedGroup] = useState<string>('全部');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('全部器材');
  const [query, setQuery] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);

  const trainedDates = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => set.add(l.date));
    return set;
  }, [logs]);

  const todayLogs = useMemo(
    () => logs.filter((l) => l.date === selectedDate),
    [logs, selectedDate]
  );

  const todayCountMap = useMemo(() => {
    const map = new Map<string, number>();
    todayLogs.forEach((l) => {
      map.set(l.exercise_id, (map.get(l.exercise_id) || 0) + 1);
    });
    return map;
  }, [todayLogs]);

  const latestLogMap = useMemo(() => {
    const map = new Map<string, WorkoutLog>();
    logs.forEach((l) => {
      const existing = map.get(l.exercise_id);
      if (!existing || l.timestamp > existing.timestamp) {
        map.set(l.exercise_id, l);
      }
    });
    return map;
  }, [logs]);

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises
      .filter((ex) => {
        if (selectedGroup !== '全部' && ex.muscle_group !== selectedGroup) return false;
        if (
          selectedEquipment !== '全部器材' &&
          (ex.equipment || '其他') !== selectedEquipment
        ) {
          return false;
        }
        if (q) {
          const hay = `${ex.name} ${ex.muscle_group} ${ex.equipment} ${ex.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aToday = todayCountMap.get(a.exercise_id) || 0;
        const bToday = todayCountMap.get(b.exercise_id) || 0;
        if (aToday > 0 && bToday === 0) return -1;
        if (bToday > 0 && aToday === 0) return 1;
        return 0;
      });
  }, [exercises, selectedGroup, selectedEquipment, query, todayCountMap]);

  const todayExerciseCount = todayCountMap.size;
  const isToday = selectedDate === getTodayStr();

  return (
    <div className="space-y-4 pb-28">
      {/* Apple Fitness 雙色圓環摘要卡 */}
      <section className="rounded-card bg-app-surface p-4 shadow-ios">
        <div className="flex items-center gap-4">
          <ActivityDualRing
            setsCount={todayLogs.length}
            exerciseCount={todayExerciseCount}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => setShowCalendar((v) => !v)}
                aria-expanded={showCalendar}
                className="inline-flex min-w-0 items-center gap-1 truncate rounded-full py-0.5 text-xs font-medium text-app-muted hover:text-app-ink tabular-nums"
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-app-accent" />
                <span className="truncate">
                  {formatFriendlyDate(selectedDate)} · {isToday ? '今日訓練' : '歷史紀錄'}
                </span>
              </button>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onChangeDate(shiftDateStr(selectedDate, -1))}
                  className="t-btn flex h-7 w-7 items-center justify-center rounded-full bg-app-bg text-app-ink"
                  aria-label="前一天"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDate(shiftDateStr(selectedDate, 1))}
                  className="t-btn flex h-7 w-7 items-center justify-center rounded-full bg-app-bg text-app-ink"
                  aria-label="後一天"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-[22px] font-bold tracking-tight text-app-ink">
                {todayExerciseCount} 項 · {todayLogs.length} 組
              </span>
              {!isToday && (
                <button
                  type="button"
                  onClick={() => onChangeDate(getTodayStr())}
                  className="text-xs font-semibold text-app-accent hover:underline"
                >
                  回今天
                </button>
              )}
            </div>

            <div className="mt-1 flex items-center gap-3 text-[11px] font-medium text-app-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-app-accent" />
                組數進度
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-app-success" />
                動作項目
              </span>
            </div>
          </div>
        </div>

        {showCalendar && (
          <CalendarPopover
            value={selectedDate}
            markedDates={trainedDates}
            onSelect={(d) => onChangeDate(d)}
            onClose={() => setShowCalendar(false)}
          />
        )}
      </section>

      {/* 搜尋欄 + 兩排完全等高膠囊快篩（h-9 rounded-full） */}
      <section className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋器材名稱、部位或備註"
            aria-label="搜尋器材動作"
            className="h-11 w-full rounded-full bg-app-surface pl-10 pr-4 text-sm text-app-ink placeholder:text-app-muted shadow-ios-sm outline-none focus:ring-2 focus:ring-app-accent/40"
          />
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          {['全部', ...muscleGroups].map((group) => {
            const active = selectedGroup === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setSelectedGroup(group)}
                className={`t-btn inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold shadow-ios-sm ${
                  active
                    ? 'bg-app-accent text-app-accent-ink'
                    : 'bg-app-surface text-app-ink'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          {['全部器材', ...equipmentTypes].map((eq) => {
            const active = selectedEquipment === eq;
            return (
              <button
                key={eq}
                type="button"
                onClick={() => setSelectedEquipment(eq)}
                className={`t-btn inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold shadow-ios-sm ${
                  active
                    ? 'bg-app-ink text-app-bg'
                    : 'bg-app-surface text-app-muted hover:text-app-ink'
                }`}
              >
                {eq}
              </button>
            );
          })}
        </div>
      </section>

      {/* 方案 3 滿版照片卡片（高對比粗體名稱 + 實心重量膠囊 + 方案 1 蘋果綠完成標記） */}
      {filteredExercises.length === 0 ? (
        <div className="rounded-card bg-app-surface px-5 py-10 text-center shadow-ios">
          <p className="text-[15px] font-semibold text-app-ink">找不到符合的器材</p>
          <p className="mt-1 text-sm text-app-muted">
            拍一張新器材的照片加進動作庫，下次看圖就能立刻找到。
          </p>
          <button
            type="button"
            onClick={onOpenNewExercise}
            className="t-btn mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-app-accent px-6 text-sm font-semibold text-app-accent-ink"
          >
            <Plus className="h-4 w-4" />
            新增器材動作
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredExercises.map((ex) => {
            const todaySets = todayCountMap.get(ex.exercise_id) || 0;
            const lastLog = latestLogMap.get(ex.exercise_id);

            return (
              <button
                key={ex.exercise_id}
                type="button"
                onClick={() => onSelectExercise(ex)}
                className="t-card relative aspect-[4/4.3] w-full overflow-hidden rounded-card bg-neutral-900 text-left shadow-ios"
              >
                {/* 滿版器材照片 */}
                <ExerciseImage
                  exercise={ex}
                  settings={settings}
                  className="t-photo absolute inset-0 h-full w-full"
                />

                {/* 底部對比漸層（確保白字在任何亮暗器材照上都銳利清晰） */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/15" />

                {/* 頂部標籤列：左部位器材、右今日完成蘋果綠勾勾 */}
                <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
                  <span className="truncate rounded-full bg-black/50 px-2.5 py-0.5 text-[11px] font-semibold text-white/90 backdrop-blur-md">
                    {ex.muscle_group}
                    {ex.equipment ? ` · ${ex.equipment}` : ''}
                  </span>

                  {todaySets > 0 && (
                    <span
                      className="inline-flex h-6 min-w-[24px] shrink-0 items-center justify-center gap-0.5 rounded-full bg-app-success px-2 text-[11px] font-bold text-app-success-ink shadow"
                      title={`今日已完成 ${todaySets} 組`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      {todaySets > 1 ? todaySets : null}
                    </span>
                  )}
                </div>

                {/* 底部方案 3 核心區：大粗體白字名稱 + 實心高對比重量膠囊 */}
                <div className="absolute inset-x-3 bottom-3 space-y-1.5">
                  <div className="line-clamp-2 text-[17px] font-bold leading-snug tracking-tight text-white drop-shadow-sm">
                    {ex.name}
                  </div>
                  {lastLog ? (
                    <span className="inline-flex items-center rounded-full bg-app-accent px-2.5 py-1 text-xs font-extrabold tracking-wide text-app-accent-ink shadow-sm tabular-nums">
                      {formatWeight(lastLog.weight, lastLog.unit).toUpperCase()} × {lastLog.reps}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md tabular-nums">
                      開始記錄 · {ex.default_unit}
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenNewExercise}
            className="t-card flex aspect-[4/4.3] flex-col items-center justify-center rounded-card border border-dashed border-app-line-strong bg-app-surface/75 p-4 text-app-muted hover:text-app-ink"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-app-bg text-app-accent shadow-ios-sm">
              <Plus className="h-6 w-6" />
            </div>
            <span className="mt-2.5 text-sm font-semibold">新增器材</span>
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Apple Activity 風格雙色進度圓環（外圈：組數，內圈：動作數）
 */
function ActivityDualRing({
  setsCount,
  exerciseCount,
}: {
  setsCount: number;
  exerciseCount: number;
}) {
  const outerR = 24;
  const innerR = 16;
  const outerC = 2 * Math.PI * outerR;
  const innerC = 2 * Math.PI * innerR;

  const setsProgress =
    setsCount === 0 ? 0.08 : Math.min(1, setsCount / DAILY_RING_GOALS.sets);
  const exProgress =
    exerciseCount === 0
      ? 0.08
      : Math.min(1, exerciseCount / DAILY_RING_GOALS.exercises);

  return (
    <svg
      width="60"
      height="60"
      viewBox="0 0 60 60"
      className="shrink-0"
      role="img"
      aria-label={`今日已完成 ${exerciseCount} 項動作、${setsCount} 組`}
    >
      {/* 外圈底軌 */}
      <circle
        cx="30"
        cy="30"
        r={outerR}
        fill="none"
        stroke="var(--c-accent-soft)"
        strokeWidth="6"
      />
      {/* 外圈進度（活力橘紅） */}
      <circle
        cx="30"
        cy="30"
        r={outerR}
        fill="none"
        stroke="var(--c-accent)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={outerC}
        strokeDashoffset={outerC * (1 - setsProgress)}
        transform="rotate(-90 30 30)"
        style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.2, 0.8, 0.2, 1)' }}
      />
      {/* 內圈底軌 */}
      <circle
        cx="30"
        cy="30"
        r={innerR}
        fill="none"
        stroke="var(--c-success-soft)"
        strokeWidth="5.5"
      />
      {/* 內圈進度（蘋果綠） */}
      <circle
        cx="30"
        cy="30"
        r={innerR}
        fill="none"
        stroke="var(--c-success)"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray={innerC}
        strokeDashoffset={innerC * (1 - exProgress)}
        transform="rotate(-90 30 30)"
        style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.2, 0.8, 0.2, 1)' }}
      />
    </svg>
  );
}
