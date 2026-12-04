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
