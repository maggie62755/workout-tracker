import { useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
import type { AppSettings, Exercise } from '../types';
import { EQUIPMENT_TYPES, MUSCLE_GROUPS, WEIGHT_UNITS } from '../constants';
import { compressImageToDataUrl } from '../utils/image';
import { ExerciseImage } from './ExerciseImage';

interface ExerciseFormModalProps {
  initial?: Exercise | null;
  settings: AppSettings;
  onClose: () => void;
  onSave: (input: {
    exercise_id?: string;
    name: string;
    muscle_group: string;
    equipment: string;
    default_unit: string;
    notes: string;
    photo_base64?: string;
  }) => Promise<void>;
  onDelete?: (exerciseId: string) => Promise<void>;
}

export function ExerciseFormModal({
  initial,
  settings,
  onClose,
  onSave,
  onDelete,
}: ExerciseFormModalProps) {
  const [name, setName] = useState(initial?.name || '');
  const [muscleGroup, setMuscleGroup] = useState(initial?.muscle_group || '胸');
  const [equipment, setEquipment] = useState(initial?.equipment || '固定式機械');
  const [defaultUnit, setDefaultUnit] = useState(initial?.default_unit || 'kg');
  const [customUnitMode, setCustomUnitMode] = useState(
    Boolean(initial?.default_unit && !WEIGHT_UNITS.includes(initial.default_unit))
  );
  const [notes, setNotes] = useState(initial?.notes || '');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [processingImg, setProcessingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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
    setError('');
    setSaving(true);
    try {
      await onSave({
        exercise_id: initial?.exercise_id,
        name: name.trim(),
        muscle_group: muscleGroup,
        equipment,
        default_unit: defaultUnit.trim() || 'kg',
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 pt-[max(3.25rem,calc(env(safe-area-inset-top)+0.75rem))] backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] bg-app-surface shadow-2xl sm:max-h-[88dvh] sm:rounded-[26px]"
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
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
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

          {/* 部位 */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-app-muted">
              身體部位
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MUSCLE_GROUPS.map((group) => (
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
            </div>
          </div>

          {/* 器材分類 */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-app-muted">
              器材分類
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_TYPES.map((eq) => (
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
