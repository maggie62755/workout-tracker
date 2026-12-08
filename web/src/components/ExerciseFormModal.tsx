import { useRef, useState } from 'react';
import { Camera, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import type { AppSettings, Exercise } from '../types';
import {
  getUnitStep,
  parseCustomWeightValues,
  parseWeightScale,
  serializeWeightScale,
  WEIGHT_UNITS,
  type WeightScale,
} from '../constants';
import { compressImageToDataUrl } from '../utils/image';
import { ExerciseImage } from './ExerciseImage';

/** 選項超過這個數量時先收合，點「更多」才展開全部 */
const CHIP_COLLAPSE_LIMIT = 8;

/** 收合時只顯示前幾個，但目前選取的項目一定保持可見 */
function getVisibleChips(all: string[], selected: string, expanded: boolean) {
  if (expanded || all.length <= CHIP_COLLAPSE_LIMIT) {
    return { visible: all, hiddenCount: 0 };
  }
  const visible = all.slice(0, CHIP_COLLAPSE_LIMIT);
  if (selected && all.includes(selected) && !visible.includes(selected)) {
    visible[visible.length - 1] = selected;
  }
  return { visible, hiddenCount: all.length - visible.length };
}

interface ExerciseFormModalProps {
  initial?: Exercise | null;
  muscleGroups: string[];
  equipmentTypes: string[];
  onAddMuscleGroup: (name: string) => void;
  onAddEquipment: (name: string) => void;
  settings: AppSettings;
  onClose: () => void;
  onSave: (input: {
    exercise_id?: string;
    name: string;
    muscle_group: string;
    equipment: string;
    default_unit: string;
    weight_scale: string;
    notes: string;
    photo_base64?: string;
  }) => Promise<void>;
  onDelete?: (exerciseId: string) => Promise<void>;
}

export function ExerciseFormModal({
  initial,
  muscleGroups,
  equipmentTypes,
  onAddMuscleGroup,
  onAddEquipment,
  settings,
  onClose,
  onSave,
  onDelete,
}: ExerciseFormModalProps) {
  const [name, setName] = useState(initial?.name || '');
  const [muscleGroup, setMuscleGroup] = useState(
    initial?.muscle_group || muscleGroups[0] || '胸'
  );
  const [equipment, setEquipment] = useState(
    initial?.equipment || equipmentTypes[0] || '固定式機械'
  );
  const [addingMuscle, setAddingMuscle] = useState(false);
  const [newMuscleInput, setNewMuscleInput] = useState('');
  const [addingEquipment, setAddingEquipment] = useState(false);
  const [showAllMuscles, setShowAllMuscles] = useState(false);
  const [showAllEquipment, setShowAllEquipment] = useState(false);
  const [newEquipmentInput, setNewEquipmentInput] = useState('');
  const [defaultUnit, setDefaultUnit] = useState(initial?.default_unit || 'kg');
  const [customUnitMode, setCustomUnitMode] = useState(
    Boolean(initial?.default_unit && !WEIGHT_UNITS.includes(initial.default_unit))
  );
  const initialScale = parseWeightScale(initial?.weight_scale);
  const [scaleMode, setScaleMode] = useState<WeightScale['mode']>(initialScale.mode);
  const [stepInput, setStepInput] = useState(
    initialScale.mode === 'step' ? String(initialScale.step) : ''
  );
  const [listInput, setListInput] = useState(
    initialScale.mode === 'list' ? initialScale.values.join(', ') : ''
  );
  const [notes, setNotes] = useState(initial?.notes || '');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [processingImg, setProcessingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const muscleChips = getVisibleChips(muscleGroups, muscleGroup, showAllMuscles);
  const equipmentChips = getVisibleChips(equipmentTypes, equipment, showAllEquipment);
  // 「收合」按鈕只在真的超過上限時才有意義
  const canCollapseMuscles = muscleGroups.length > CHIP_COLLAPSE_LIMIT;
  const canCollapseEquipment = equipmentTypes.length > CHIP_COLLAPSE_LIMIT;

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setProcessingImg(true);
    try {
      const compressed = await compressImageToDataUrl(file, 960, 0.78);
      setPhotoPreview(compressed);
      setPhotoBase64(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : '圖片處理失敗');
    } finally {
      setProcessingImg(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('請輸入器材或動作名稱');
      return;
    }
    let scale: WeightScale = { mode: 'auto' };
    if (scaleMode === 'step') {
      const step = Number(stepInput);
      if (!Number.isFinite(step) || step <= 0) {
        setError('請選擇或輸入每格的級距（大於 0 的數字）');
        return;
      }
      scale = { mode: 'step', step };
    } else if (scaleMode === 'list') {
      const values = parseCustomWeightValues(listInput);
      if (values.length < 2) {
        setError('自訂刻度至少需要 2 個數值，例如：9, 14, 20, 27');
        return;
      }
      scale = { mode: 'list', values };
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        exercise_id: initial?.exercise_id,
        name: name.trim(),
        muscle_group: muscleGroup,
        equipment,
        default_unit: defaultUnit.trim() || 'kg',
        weight_scale: serializeWeightScale(scale),
        notes: notes.trim(),
        photo_base64: photoBase64 || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存失敗，請稍後再試');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initial || !onDelete) return;
    const confirmed = window.confirm(
      `確定要從動作庫隱藏「${initial.name}」嗎？（過去的訓練紀錄仍會保留）`
    );
    if (!confirmed) return;
    setSaving(true);
    try {
      await onDelete(initial.exercise_id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '刪除失敗');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="modal-sheet flex w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] bg-app-surface shadow-2xl sm:rounded-[26px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-app-line px-5 pb-3 pt-2.5">
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-app-line-strong sm:hidden" />
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-app-ink">
              {initial ? '編輯器材動作' : '新增器材動作'}
            </h2>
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
          id="exercise-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4"
        >
          {/* 器材照片上傳區 */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-app-muted">
              器材 / 動作照片（上傳至你的 Google Drive）
            </label>
            <div className="relative h-44 w-full overflow-hidden rounded-card bg-app-bg">
              {photoPreview ? (
                <img src={photoPreview} alt="預覽" className="h-full w-full object-cover" />
              ) : initial ? (
                <ExerciseImage exercise={initial} settings={settings} className="h-full w-full" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-app-muted">
                  <Camera className="h-8 w-8 opacity-60" strokeWidth={1.75} />
                  <span className="mt-1.5 text-xs">拍一張器材照，下次看圖就認得</span>
                </div>
              )}
              {processingImg && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-semibold text-white">
                  正在壓縮最佳化照片...
                </div>
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="t-btn flex h-11 items-center justify-center gap-1.5 rounded-full bg-app-bg text-xs font-semibold text-app-ink"
              >
                <Camera className="h-4 w-4 text-app-accent" />
                直接拍照
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="t-btn flex h-11 items-center justify-center gap-1.5 rounded-full bg-app-bg text-xs font-semibold text-app-ink"
              >
                <ImagePlus className="h-4 w-4 text-app-ink" />
                從相簿選擇
              </button>
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* 名稱 */}
          <div>
            <label
              htmlFor="exercise-name"
              className="mb-1.5 block text-xs font-semibold text-app-muted"
            >
              自己記得住的名字 *
            </label>
            <input
              id="exercise-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：角落那台坐姿推胸、紅色划船機"
              className="h-11 w-full rounded-panel bg-app-bg px-3.5 text-sm text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
            />
          </div>

          {/* 部位（可現場自訂新增） */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-app-muted">身體部位</label>
              <button
                type="button"
                onClick={() => setAddingMuscle((v) => !v)}
                className="text-xs font-semibold text-app-accent hover:underline"
              >
                {addingMuscle ? '取消' : '+ 新增部位'}
              </button>
            </div>
            {addingMuscle && (
              <div className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  value={newMuscleInput}
                  onChange={(e) => setNewMuscleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const val = newMuscleInput.trim();
                      if (val) {
                        onAddMuscleGroup(val);
                        setMuscleGroup(val);
                        setNewMuscleInput('');
                        setAddingMuscle(false);
                      }
                    }
                  }}
                  placeholder="例如：臀、二頭、小腿"
                  className="h-9 flex-1 rounded-panel bg-app-bg px-3 text-xs text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newMuscleInput.trim();
                    if (!val) return;
                    onAddMuscleGroup(val);
                    setMuscleGroup(val);
                    setNewMuscleInput('');
                    setAddingMuscle(false);
                  }}
                  className="t-btn inline-flex h-9 items-center gap-1 rounded-full bg-app-accent px-3.5 text-xs font-semibold text-app-accent-ink"
                >
                  <Plus className="h-3.5 w-3.5" />
                  加入
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {muscleChips.visible.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setMuscleGroup(group)}
                  className={`t-btn inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold ${
                    muscleGroup === group
                      ? 'bg-app-accent text-app-accent-ink'
                      : 'bg-app-bg text-app-muted hover:text-app-ink'
                  }`}
                >
                  {group}
                </button>
              ))}
              {(muscleChips.hiddenCount > 0 || (showAllMuscles && canCollapseMuscles)) && (
                <button
                  type="button"
                  onClick={() => setShowAllMuscles((v) => !v)}
                  aria-expanded={showAllMuscles}
                  className="t-btn inline-flex h-9 items-center rounded-full border border-dashed border-app-line-strong px-3.5 text-xs font-semibold text-app-accent"
                >
                  {showAllMuscles ? '收合' : `更多 +${muscleChips.hiddenCount}`}
                </button>
              )}
            </div>
          </div>

          {/* 器材分類（可現場自訂新增） */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-app-muted">器材分類</label>
              <button
                type="button"
                onClick={() => setAddingEquipment((v) => !v)}
                className="text-xs font-semibold text-app-accent hover:underline"
              >
                {addingEquipment ? '取消' : '+ 新增器材'}
              </button>
            </div>
            {addingEquipment && (
              <div className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  value={newEquipmentInput}
                  onChange={(e) => setNewEquipmentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const val = newEquipmentInput.trim();
                      if (val) {
                        onAddEquipment(val);
                        setEquipment(val);
                        setNewEquipmentInput('');
                        setAddingEquipment(false);
                      }
                    }
                  }}
                  placeholder="例如：彈力帶、皮拉提斯床、TRX"
                  className="h-9 flex-1 rounded-panel bg-app-bg px-3 text-xs text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newEquipmentInput.trim();
                    if (!val) return;
                    onAddEquipment(val);
                    setEquipment(val);
                    setNewEquipmentInput('');
                    setAddingEquipment(false);
                  }}
                  className="t-btn inline-flex h-9 items-center gap-1 rounded-full bg-app-ink px-3.5 text-xs font-semibold text-app-bg"
                >
                  <Plus className="h-3.5 w-3.5" />
                  加入
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {equipmentChips.visible.map((eq) => (
                <button
                  key={eq}
                  type="button"
                  onClick={() => setEquipment(eq)}
                  className={`t-btn inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold ${
                    equipment === eq
                      ? 'bg-app-ink text-app-bg'
                      : 'bg-app-bg text-app-muted hover:text-app-ink'
                  }`}
                >
                  {eq}
                </button>
              ))}
              {(equipmentChips.hiddenCount > 0 || (showAllEquipment && canCollapseEquipment)) && (
                <button
                  type="button"
                  onClick={() => setShowAllEquipment((v) => !v)}
                  aria-expanded={showAllEquipment}
                  className="t-btn inline-flex h-9 items-center rounded-full border border-dashed border-app-line-strong px-3.5 text-xs font-semibold text-app-accent"
                >
                  {showAllEquipment ? '收合' : `更多 +${equipmentChips.hiddenCount}`}
                </button>
              )}
            </div>
          </div>

          {/* 預設單位 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-app-muted">
                這台器材常用的重量單位
              </label>
              <button
                type="button"
                onClick={() => setCustomUnitMode((v) => !v)}
                className="text-xs font-semibold text-app-accent hover:underline"
              >
                {customUnitMode ? '回預設選項' : '+ 自訂單位'}
              </button>
            </div>
            {customUnitMode ? (
              <input
                type="text"
                value={defaultUnit}
                onChange={(e) => setDefaultUnit(e.target.value)}
                placeholder="例如：段、級、阻力等級"
                className="h-11 w-full rounded-panel bg-app-bg px-3.5 text-sm text-app-ink outline-none focus:ring-2 focus:ring-app-accent/40"
              />
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {WEIGHT_UNITS.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setDefaultUnit(u)}
                    className={`t-btn inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold ${
                      defaultUnit === u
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

          {/* 重量級距（選填） */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-app-muted">
              重量級距（選填）
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-full bg-app-bg p-1">
              {(
                [
                  ['auto', '自動'],
                  ['step', '固定級距'],
                  ['list', '自訂刻度'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setScaleMode(mode);
                    if (mode === 'step' && !stepInput) {
                      setStepInput(String(getUnitStep(defaultUnit, equipment)));
                    }
                  }}
                  className={`t-btn h-8 rounded-full text-xs font-semibold ${
                    scaleMode === mode
                      ? 'bg-app-surface text-app-ink shadow-ios-sm'
                      : 'text-app-muted hover:text-app-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {scaleMode === 'auto' && (
              <p className="mt-1.5 px-1 text-xs text-app-muted">
                依單位與器材類型自動決定：每格{' '}
                <span className="font-semibold tabular-nums text-app-ink">
                  {getUnitStep(defaultUnit, equipment)} {defaultUnit}
                </span>
              </p>
            )}

            {scaleMode === 'step' && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {[1, 2.5, 5, 10, 15].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStepInput(String(n))}
                    className={`t-btn inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold tabular-nums ${
                      Number(stepInput) === n
                        ? 'bg-app-ink text-app-bg'
                        : 'bg-app-bg text-app-muted hover:text-app-ink'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <div className="flex h-9 items-center gap-1 rounded-full bg-app-bg pl-3.5 pr-3">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={stepInput}
                    onChange={(e) => setStepInput(e.target.value)}
                    placeholder="其他"
                    aria-label="自訂每格級距"
                    className="w-14 bg-transparent text-xs font-semibold tabular-nums text-app-ink outline-none placeholder:text-app-muted"
                  />
                  <span className="text-xs text-app-muted">{defaultUnit}</span>
                </div>
              </div>
            )}

            {scaleMode === 'list' && (
              <div className="mt-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={listInput}
                  onChange={(e) => setListInput(e.target.value)}
                  placeholder="例如：9, 14, 20, 27, 34"
                  aria-label="自訂刻度數值"
                  className="h-11 w-full rounded-panel bg-app-bg px-3.5 text-sm tabular-nums text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
                />
                <p className="mt-1.5 px-1 text-xs text-app-muted">
                  適合配重片不等距的機台，用逗號或空白分隔，會自動由小到大排序。
                </p>
                {parseCustomWeightValues(listInput).length > 0 && (
                  <div className="no-scrollbar mt-1.5 flex gap-1 overflow-x-auto">
                    {parseCustomWeightValues(listInput).map((v) => (
                      <span
                        key={v}
                        className="shrink-0 rounded-full bg-app-bg px-2.5 py-0.5 text-xs font-semibold tabular-nums text-app-ink"
                      >
                        {v}
                      </span>
                    ))}
                    <span className="shrink-0 self-center px-1 text-xs text-app-muted">
                      {defaultUnit}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 器材設定備註 */}
          <div>
            <label
              htmlFor="exercise-notes"
              className="mb-1.5 block text-xs font-semibold text-app-muted"
            >
              器材調整備註（選填）
            </label>
            <input
              id="exercise-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例如：座椅第 4 格、胸墊第 2 孔、窄握把"
              className="h-11 w-full rounded-panel bg-app-bg px-3.5 text-sm text-app-ink placeholder:text-app-muted outline-none focus:ring-2 focus:ring-app-accent/40"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-panel bg-app-danger-soft px-3.5 py-2.5 text-xs font-medium text-app-danger"
            >
              {error}
            </div>
          )}
        </form>

        <div className="safe-bottom flex shrink-0 gap-2 border-t border-app-line bg-app-surface px-5 pt-3">
          {initial && onDelete && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              className="t-btn flex h-12 items-center justify-center gap-1.5 rounded-full bg-app-danger-soft px-5 text-sm font-semibold text-app-danger"
            >
              <Trash2 className="h-4 w-4" />
              移除
            </button>
          )}
          <button
            type="submit"
            form="exercise-form"
            disabled={saving || processingImg}
            className="t-btn h-12 flex-1 rounded-full bg-app-accent text-sm font-bold text-app-accent-ink shadow-ios-sm disabled:opacity-60"
          >
            {saving ? '上傳儲存中...' : initial ? '儲存變更' : '新增到動作庫'}
          </button>
        </div>
      </div>
    </div>
  );
}
