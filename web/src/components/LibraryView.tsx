import { useMemo, useState } from 'react';
import { Pencil, Plus, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import type { AppSettings, Exercise } from '../types';
import { ExerciseImage } from './ExerciseImage';

interface LibraryViewProps {
  exercises: Exercise[];
  muscleGroups: string[];
  equipmentTypes: string[];
  onAddMuscleGroup: (name: string) => void;
  onRemoveMuscleGroup: (name: string) => void;
  onAddEquipment: (name: string) => void;
  onRemoveEquipment: (name: string) => void;
  onResetCategories: () => void;
  settings: AppSettings;
  onAddNew: () => void;
  onEdit: (exercise: Exercise) => void;
}

export function LibraryView({
  exercises,
  muscleGroups,
  equipmentTypes,
  onAddMuscleGroup,
  onRemoveMuscleGroup,
  onAddEquipment,
  onRemoveEquipment,
  onResetCategories,
  settings,
  onAddNew,
  onEdit,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('全部');
  const [equipmentFilter, setEquipmentFilter] = useState('全部器材');
  const [managingCategories, setManagingCategories] = useState(false);
  const [newMuscle, setNewMuscle] = useState('');
  const [newEquipment, setNewEquipment] = useState('');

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
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs font-medium text-app-muted">
          共 {exercises.length} 項器材
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setManagingCategories((v) => !v)}
            aria-expanded={managingCategories}
            className={`t-btn inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold shadow-ios-sm ${
              managingCategories
                ? 'bg-app-ink text-app-bg'
                : 'bg-app-surface text-app-ink'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {managingCategories ? '完成分類' : '管理分類'}
          </button>
          <button
            type="button"
            onClick={onAddNew}
            className="t-btn inline-flex h-10 items-center gap-1.5 rounded-full bg-app-accent px-4 text-xs font-semibold text-app-accent-ink shadow-ios-sm"
          >
            <Plus className="h-4 w-4" />
            新增器材
          </button>
        </div>
      </div>

      {/* 部位與器材分類管理卡片（可新增與刪除） */}
      {managingCategories && (
        <section className="space-y-4 rounded-card bg-app-surface p-4 shadow-ios">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-app-ink">編輯部位與器材分類</h3>
              <p className="text-[11px] text-app-muted">
                點標籤上的 × 可移除，或在下方輸入新增項目
              </p>
            </div>
            <button
              type="button"
              onClick={onResetCategories}
              className="t-btn inline-flex items-center gap-1 rounded-full bg-app-bg px-2.5 py-1 text-[11px] font-semibold text-app-muted hover:text-app-ink"
              title="恢復預設部位與器材列表"
            >
              <RotateCcw className="h-3 w-3" />
              恢復預設
            </button>
          </div>

          {/* 身體部位 */}
          <div>
            <div className="mb-2 text-xs font-semibold text-app-muted">身體部位</div>
            <div className="flex flex-wrap gap-1.5">
              {muscleGroups.map((g) => (
                <span
                  key={g}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-app-bg pl-3 pr-1.5 text-xs font-semibold text-app-ink"
                >
                  {g}
                  {muscleGroups.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveMuscleGroup(g);
                        if (groupFilter === g) setGroupFilter('全部');
                      }}
                      aria-label={`刪除部位 ${g}`}
                      className="flex h-5 w-5 items-center justify-center rounded-full text-app-muted hover:bg-app-danger-soft hover:text-app-danger"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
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
              {equipmentTypes.map((eq) => (
                <span
                  key={eq}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-app-bg pl-3 pr-1.5 text-xs font-semibold text-app-ink"
                >
                  {eq}
                  {equipmentTypes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveEquipment(eq);
                        if (equipmentFilter === eq) setEquipmentFilter('全部器材');
                      }}
                      aria-label={`刪除器材 ${eq}`}
                      className="flex h-5 w-5 items-center justify-center rounded-full text-app-muted hover:bg-app-danger-soft hover:text-app-danger"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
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
      )}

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
