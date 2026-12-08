import {
  DAILY_RING_GOALS,
  EQUIPMENT_TYPES,
  FALLBACK_UNIT_RULE,
  MUSCLE_GROUPS,
  REPS_QUICK_OPTIONS,
  REST_TIMER_PRESETS,
  UNIT_CONFIG,
  type UnitRule,
} from './config/workoutConfig';

export {
  DAILY_RING_GOALS,
  EQUIPMENT_TYPES,
  MUSCLE_GROUPS,
  REPS_QUICK_OPTIONS,
  REST_TIMER_PRESETS,
  UNIT_CONFIG,
};

export const WEIGHT_UNITS = Object.keys(UNIT_CONFIG);

/**
 * 取得指定單位 + 器材合併後的規則（優先套用 byEquipment 覆蓋值）
 */
export function resolveUnitRule(unit: string, equipment = ''): Required<Omit<UnitRule, 'byEquipment'>> {
  const base = UNIT_CONFIG[unit] || FALLBACK_UNIT_RULE;
  const override = equipment && base.byEquipment ? base.byEquipment[equipment] : undefined;

  const quickStep = override?.quickStep ?? base.quickStep;
  const step = override?.step ?? base.step;
  const defaultWeight = override?.defaultWeight ?? base.defaultWeight;
  const minValue = base.minValue ?? quickStep;

  return { defaultWeight, step, quickStep, minValue };
}

export function getUnitStep(unit: string, equipment = ''): number {
  return resolveUnitRule(unit, equipment).step;
}

export function getQuickSelectStep(unit: string, equipment = ''): number {
  return resolveUnitRule(unit, equipment).quickStep;
}

export function getDefaultWeight(unit: string, equipment = ''): number {
  return resolveUnitRule(unit, equipment).defaultWeight;
}

/**
 * 產生「前 / 中 / 後」三個動態快選數值
 */
export function getAdjacentWeights(
  currentWeight: number,
  unit: string,
  equipment = ''
): number[] {
  const { defaultWeight, quickStep, minValue } = resolveUnitRule(unit, equipment);
  const safeCurrent =
    Number.isFinite(currentWeight) && currentWeight >= 0
      ? roundClean(currentWeight)
      : defaultWeight;

  if (safeCurrent <= minValue) {
    return [
      minValue,
      roundClean(minValue + quickStep),
      roundClean(minValue + quickStep * 2),
    ];
  }

  const prev = Math.max(0, roundClean(safeCurrent - quickStep));
  return [prev, safeCurrent, roundClean(safeCurrent + quickStep)];
}

function roundClean(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatWeight(weight: number, unit: string): string {
  if (unit === '徒手' && weight === 0) return '徒手';
  return `${weight} ${unit}`;
}

/* ============================================================================
 * 器材自訂重量級距（weight_scale）
 * ==========================================================================*/

export type WeightScale =
  | { mode: 'auto' }
  | { mode: 'step'; step: number }
  | { mode: 'list'; values: number[] };

function parseNumberList(raw: string): number[] {
  const nums = raw
    .split(/[^0-9.]+/)
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n >= 0)
    .map(roundClean);
  return Array.from(new Set(nums)).sort((a, b) => a - b);
}

/** 解析使用者輸入的自訂數值（逗號、空白、頓號皆可分隔） */
export function parseCustomWeightValues(raw: string): number[] {
  return parseNumberList(raw);
}

export function parseWeightScale(raw: string | undefined | null): WeightScale {
  const str = String(raw ?? '').trim();
  if (!str) return { mode: 'auto' };
  if (str.startsWith('list:')) {
    const values = parseNumberList(str.slice(5));
    return values.length >= 2 ? { mode: 'list', values } : { mode: 'auto' };
  }
  const stepRaw = str.startsWith('step:') ? str.slice(5) : str;
  const step = Number(stepRaw);
  return Number.isFinite(step) && step > 0 ? { mode: 'step', step } : { mode: 'auto' };
}

export function serializeWeightScale(scale: WeightScale): string {
  if (scale.mode === 'step') return `step:${roundClean(scale.step)}`;
  if (scale.mode === 'list') return `list:${scale.values.join(',')}`;
  return '';
}

/** 自訂級距只套用在器材的預設單位上；臨時換單位時回到自動規則 */
export function getEffectiveScale(
  exercise: { default_unit: string; weight_scale?: string },
  unit: string
): WeightScale {
  if (unit !== exercise.default_unit) return { mode: 'auto' };
  return parseWeightScale(exercise.weight_scale);
}

export function getScaleStep(scale: WeightScale, unit: string, equipment = ''): number {
  if (scale.mode === 'step') return scale.step;
  return getUnitStep(unit, equipment);
}

export function getScaleDefaultWeight(scale: WeightScale, unit: string, equipment = ''): number {
  if (scale.mode === 'list') return scale.values[0];
  const def = getDefaultWeight(unit, equipment);
  if (scale.mode === 'step') return roundClean(Math.round(def / scale.step) * scale.step);
  return def;
}

/** 產生左右滑動選擇器要顯示的所有刻度 */
export function buildWeightValues(
  scale: WeightScale,
  unit: string,
  equipment: string,
  current: number
): number[] {
  if (scale.mode === 'list') return scale.values;
  const step = getScaleStep(scale, unit, equipment);
  const start = UNIT_CONFIG[unit]?.minValue ?? 0;
  const safeCurrent = Number.isFinite(current) ? current : 0;
  const end = Math.max(start + step * 80, safeCurrent + step * 20);
  const values: number[] = [];
  for (let v = start; v <= end + 1e-9 && values.length < 1000; v += step) {
    values.push(roundClean(v));
  }
  return values;
}

/** 依目前數值往上 / 往下跳一格（自訂清單時跳到相鄰的清單值） */
export function stepWeight(
  scale: WeightScale,
  unit: string,
  equipment: string,
  current: number,
  direction: 1 | -1
): number {
  const safe = Number.isFinite(current) ? current : 0;
  if (scale.mode === 'list') {
    const vals = scale.values;
    if (direction > 0) return vals.find((v) => v > safe + 1e-9) ?? vals[vals.length - 1];
    for (let i = vals.length - 1; i >= 0; i--) {
      if (vals[i] < safe - 1e-9) return vals[i];
    }
    return vals[0];
  }
  const step = getScaleStep(scale, unit, equipment);
  return Math.max(0, roundClean(safe + step * direction));
}

export function buildRepsValues(current: number): number[] {
  const max = Math.max(50, Number.isFinite(current) ? current + 10 : 0);
  return Array.from({ length: max }, (_, i) => i + 1);
}
