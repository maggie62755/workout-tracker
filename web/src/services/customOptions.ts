import { EQUIPMENT_TYPES, MUSCLE_GROUPS } from '../constants';
import type { Exercise } from '../types';

const CUSTOM_OPTIONS_KEY = 'wt_custom_options_v1';

export interface CustomOptions {
  muscleGroups: string[];
  equipmentTypes: string[];
  hiddenMuscleGroups: string[];
  hiddenEquipmentTypes: string[];
}

export function loadCustomOptions(): CustomOptions {
  try {
    const raw = localStorage.getItem(CUSTOM_OPTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        muscleGroups: Array.isArray(parsed.muscleGroups)
          ? parsed.muscleGroups.map((v: unknown) => String(v).trim()).filter(Boolean)
          : [],
        equipmentTypes: Array.isArray(parsed.equipmentTypes)
          ? parsed.equipmentTypes.map((v: unknown) => String(v).trim()).filter(Boolean)
          : [],
        hiddenMuscleGroups: Array.isArray(parsed.hiddenMuscleGroups)
          ? parsed.hiddenMuscleGroups.map((v: unknown) => String(v).trim()).filter(Boolean)
          : [],
        hiddenEquipmentTypes: Array.isArray(parsed.hiddenEquipmentTypes)
          ? parsed.hiddenEquipmentTypes.map((v: unknown) => String(v).trim()).filter(Boolean)
          : [],
      };
    }
  } catch {
    // ignore
  }
  return {
    muscleGroups: [],
    equipmentTypes: [],
    hiddenMuscleGroups: [],
    hiddenEquipmentTypes: [],
  };
}

export function saveCustomOptions(options: CustomOptions): void {
  localStorage.setItem(CUSTOM_OPTIONS_KEY, JSON.stringify(options));
}

/**
 * 合併「內建清單（扣除已隱藏） + 使用者本機自訂 + Google Sheet 既有動作出現過的分類」
 * 自動去重，並把「其他」固定排在最後面讓版面更整齊。
 */
export function buildMergedList(
  defaults: readonly string[],
  customs: string[],
  hidden: string[],
  fromExercises: string[]
): string[] {
  const hiddenSet = new Set(hidden);
  const seen = new Set<string>();
  const normal: string[] = [];
  let hasOther = false;

  const pushItem = (raw: string, respectHidden: boolean) => {
    const val = raw.trim();
    if (!val) return;
    if (respectHidden && hiddenSet.has(val)) return;
    if (val === '其他') {
      hasOther = true;
      return;
    }
    if (!seen.has(val)) {
      seen.add(val);
      normal.push(val);
    }
  };

  defaults.forEach((v) => pushItem(v, true));
  customs.forEach((v) => pushItem(v, false));
  fromExercises.forEach((v) => pushItem(v, true));

  if (hasOther) normal.push('其他');
  return normal;
}

export function getMergedOptions(
  customs: CustomOptions,
  exercises: Exercise[]
): { muscleGroups: string[]; equipmentTypes: string[] } {
  return {
    muscleGroups: buildMergedList(
      MUSCLE_GROUPS,
      customs.muscleGroups,
      customs.hiddenMuscleGroups,
      exercises.map((e) => e.muscle_group || '')
    ),
    equipmentTypes: buildMergedList(
      EQUIPMENT_TYPES,
      customs.equipmentTypes,
      customs.hiddenEquipmentTypes,
      exercises.map((e) => e.equipment || '')
    ),
  };
}
