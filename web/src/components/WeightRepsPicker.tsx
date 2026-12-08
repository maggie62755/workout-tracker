import { useMemo } from 'react';
import { Minus, Plus } from 'lucide-react';
import {
  buildRepsValues,
  buildWeightValues,
  stepWeight,
  type WeightScale,
} from '../constants';
import { SwipePicker } from './SwipePicker';

interface WeightRepsPickerProps {
  weight: string;
  onWeightChange: (value: string) => void;
  reps: string;
  onRepsChange: (value: string) => void;
  unit: string;
  equipment: string;
  scale: WeightScale;
}

/**
 * 重量 & 次數輸入：左右滑動刻度、− / + 微調、或點大數字直接輸入
 * （記錄彈窗與訓練進度編輯彈窗共用）
 */
export function WeightRepsPicker({
  weight,
  onWeightChange: setWeight,
  reps,
  onRepsChange: setReps,
  unit,
  equipment,
  scale,
}: WeightRepsPickerProps) {
  const weightNum = parseFloat(weight);
  const repsNum = parseInt(reps, 10);
  const scaleKey = JSON.stringify(scale);
  const weightValues = useMemo(
    () => buildWeightValues(scale, unit, equipment, weightNum),
    // scale 以 scaleKey 代表內容是否改變
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scaleKey, unit, equipment, weightNum]
  );
  const repsValues = useMemo(() => buildRepsValues(repsNum), [repsNum]);
  const formatWeightLabel = (v: number) =>
    unit === '徒手' ? (v === 0 ? '徒手' : `+${v}`) : String(v);

  const adjustWeight = (direction: 1 | -1) => {
    setWeight(String(stepWeight(scale, unit, equipment, weightNum, direction)));
  };

  const adjustReps = (delta: number) => {
    const curr = parseInt(reps, 10) || 0;
    setReps(String(Math.max(1, curr + delta)));
  };

  return (
    <div className="space-y-2">
      <div className="rounded-panel bg-app-bg px-2.5 pb-2.5 pt-2">
        <div className="-mb-1 text-center text-xs font-semibold tracking-wide text-app-muted">
          重量
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => adjustWeight(-1)}
            className="t-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
            aria-label="減少重量"
          >
            <Minus className="h-4 w-4" />
          </button>
          <SwipePicker
            values={weightValues}
            value={weightNum}
            onChange={(v) => setWeight(String(v))}
            formatLabel={formatWeightLabel}
            ariaLabel="重量"
            itemWidth={84}
            activeSuffix={unit === '徒手' ? '' : unit}
          />
          <button
            type="button"
            onClick={() => adjustWeight(1)}
            className="t-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
            aria-label="增加重量"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="rounded-panel bg-app-bg px-2.5 pb-2.5 pt-2">
        <div className="-mb-1 text-center text-xs font-semibold tracking-wide text-app-muted">
          {unit === '分鐘' ? '組數' : '次數'}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => adjustReps(-1)}
            className="t-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
            aria-label="減少次數"
          >
            <Minus className="h-4 w-4" />
          </button>
          <SwipePicker
            values={repsValues}
            value={repsNum}
            onChange={(v) => setReps(String(v))}
            ariaLabel="次數"
            itemWidth={60}
            integer
            activeSuffix={unit === '分鐘' ? '組' : '下'}
          />
          <button
            type="button"
            onClick={() => adjustReps(1)}
            className="t-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-app-surface text-app-ink shadow-ios-sm"
            aria-label="增加次數"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
