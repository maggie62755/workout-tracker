import { useMemo, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import type { AppSettings, Exercise } from '../types';
import { ExerciseImage } from './ExerciseImage';

interface LibraryViewProps {
  exercises: Exercise[];
  muscleGroups: string[];
  equipmentTypes: string[];
  settings: AppSettings;
  onAddNew: () => void;
  onEdit: (exercise: Exercise) => void;
}

export function LibraryView({
  exercises,
  muscleGroups,
  equipmentTypes,
  settings,
  onAddNew,
  onEdit,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('全部');
  const [equipmentFilter, setEquipmentFilter] = useState('全部器材');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (groupFilter !== '全部' && ex.muscle_group !== groupFilter) return false;
      if (
        equipmentFilter !== '全部器材' &&
        (ex.equipment || '其他') !== equipmentFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${ex.name} ${ex.muscle_group} ${ex.equipment} ${ex.notes} ${ex.default_unit}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exercises, query, groupFilter, equipmentFilter]);

  return (
    <div className="space-y-4 pb-28">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-app-muted">
          共 {exercises.length} 項器材 · 點選可換照片或修改備註
        </p>
        <button
          type="button"
          onClick={onAddNew}
          className="t-btn inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-app-accent px-4 text-sm font-semibold text-app-accent-ink shadow-ios-sm"
        >
          <Plus className="h-4 w-4" />
          新增器材
        </button>
      </div>

      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋動作庫"
            aria-label="搜尋動作庫"
            className="h-11 w-full rounded-full bg-app-surface pl-10 pr-4 text-sm text-app-ink placeholder:text-app-muted shadow-ios-sm outline-none focus:ring-2 focus:ring-app-accent/40"
          />
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          {['全部', ...muscleGroups].map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setGroupFilter(group)}
              className={`t-btn inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold shadow-ios-sm ${
                groupFilter === group
                  ? 'bg-app-accent text-app-accent-ink'
                  : 'bg-app-surface text-app-ink'
              }`}
            >
              {group}
            </button>
          ))}
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          {['全部器材', ...equipmentTypes].map((eq) => (
            <button
              key={eq}
              type="button"
              onClick={() => setEquipmentFilter(eq)}
              className={`t-btn inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold shadow-ios-sm ${
                equipmentFilter === eq
                  ? 'bg-app-ink text-app-bg'
                  : 'bg-app-surface text-app-muted hover:text-app-ink'
              }`}
            >
              {eq}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.map((ex) => (
          <button
            key={ex.exercise_id}
            type="button"
            onClick={() => onEdit(ex)}
            className="t-card flex w-full items-center gap-3.5 rounded-card bg-app-surface p-2.5 text-left shadow-ios"
          >
            <div className="h-20 w-24 shrink-0 overflow-hidden rounded-panel bg-app-subtle">
              <ExerciseImage
                exercise={ex}
                settings={settings}
                className="t-photo h-full w-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-semibold text-app-ink">
                {ex.name}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-app-muted">
                <span>{ex.muscle_group}</span>
                {ex.equipment && (
                  <>
                    <span>·</span>
                    <span>{ex.equipment}</span>
                  </>
                )}
                <span>·</span>
                <span className="tabular-nums font-medium">{ex.default_unit}</span>
              </div>
              <div className="mt-1 truncate text-xs text-app-muted/90">
                {ex.notes || '尚未填寫器材調整備註'}
              </div>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-app-bg text-app-muted">
              <Pencil className="h-4 w-4" />
            </div>
          </button>
        ))}

        {filtered.length === 0 && (
          <div className="rounded-card bg-app-surface py-10 text-center text-sm text-app-muted shadow-ios">
            目前沒有符合的器材動作
          </div>
        )}
      </div>
    </div>
  );
}
