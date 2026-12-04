/**
 * ============================================================================
 * 🏋️ 健身紀錄自訂設定檔（想改單位級距、預設值、分類，直接改這裡就好！）
 * ============================================================================
 */

/**
 * 0. （選填）一鍵複製 Google Sheet 範本連結
 *    若你建好了一份「已貼入最新 Code.gs 的空白公開範本試算表」，
 *    把它的網址結尾從 /edit 改成 /copy 貼在這裡，網頁設定頁就會直接顯示「一鍵建立試算表副本」按鈕！
 *    範例：'https://docs.google.com/spreadsheets/d/你的範本ID/copy'
 */
export const GOOGLE_SHEET_TEMPLATE_COPY_URL = '';

/** 1. 身體部位選項（顯示於快篩與新增動作） */
export const MUSCLE_GROUPS = [
  '胸',
  '背',
  '腿',
  '肩',
  '手臂',
  '核心',
  '有氧',
  '其他',
] as const;

/** 2. 器材分類選項（顯示於第二排快篩與新增動作） */
export const EQUIPMENT_TYPES = [
  '固定式機械',
  '啞鈴',
  '槓鈴',
  '史密斯機',
  '滑輪機',
  '壺鈴',
  '徒手',
  '其他',
] as const;

/** 3. 次數（Reps）快速選擇按鈕 */
export const REPS_QUICK_OPTIONS = [8, 10, 12, 15] as const;

/** 4. 組間休息計時快捷按鈕（單位：秒） */
export const REST_TIMER_PRESETS = [60, 90, 120] as const;

/** 5. 今日雙色進度圓環的每日目標（達成即滿圈） */
export const DAILY_RING_GOALS = {
  sets: 12,      // 外圈（橘紅）：目標組數
  exercises: 4,  // 內圈（蘋果綠）：目標動作項數
} as const;

export interface EquipmentWeightOverride {
  defaultWeight?: number; // 首次記錄預設重量
  step?: number;          // 按 - / + 微調一次跳多少
  quickStep?: number;     // 下方 3 顆快選鈕一格跳多少
}

export interface UnitRule {
  defaultWeight: number;  // 該單位的預設起始重量
  step: number;           // 按 - / + 微調一次跳多少
  quickStep: number;      // 下方「前 / 中 / 後」3 顆快選鈕一格跳多少
  minValue?: number;      // 快選下限（預設等同 quickStep）
  byEquipment?: Record<string, EquipmentWeightOverride>; // 特定器材覆蓋值（選填）
}

/**
 * 6. 各重量單位的「預設值」與「級距」設定
 *    想新增單位（例如 '段'）或改每格跳多少，直接改下面數字即可！
 */
export const UNIT_CONFIG: Record<string, UnitRule> = {
  kg: {
    defaultWeight: 15,  // 一般固定式機械／滑輪預設 15 kg
    step: 2.5,          // - / + 微調 ±2.5 kg
    quickStep: 5,       // 前中後快選每格跳 5 kg
    byEquipment: {
      啞鈴: { defaultWeight: 5, step: 1, quickStep: 2.5 },
      壺鈴: { defaultWeight: 6, step: 2, quickStep: 2 },
      槓鈴: { defaultWeight: 20, step: 2.5, quickStep: 5 },
      史密斯機: { defaultWeight: 20, step: 2.5, quickStep: 5 },
    },
  },
  lb: {
    defaultWeight: 30,  // 美規插銷機械預設 30 lb
    step: 5,            // - / + 微調 ±5 lb
    quickStep: 10,      // 前中後快選每格跳 10 lb（如遇 15 lb 機台可改這裡）
    byEquipment: {
      啞鈴: { defaultWeight: 10, step: 2.5, quickStep: 5 },
      壺鈴: { defaultWeight: 10, step: 5, quickStep: 5 },
      槓鈴: { defaultWeight: 45, step: 5, quickStep: 10 },
      史密斯機: { defaultWeight: 45, step: 5, quickStep: 10 },
    },
  },
  格: {
    defaultWeight: 3,
    step: 1,
    quickStep: 1,
    minValue: 1,
  },
  片: {
    defaultWeight: 2,
    step: 1,
    quickStep: 1,
    minValue: 1,
  },
  徒手: {
    defaultWeight: 0,
    step: 5,
    quickStep: 5,
    minValue: 0,
  },
  分鐘: {
    defaultWeight: 15,
    step: 5,
    quickStep: 5,
    minValue: 5,
  },
};

/** 使用「+ 自訂單位」時（不在上方 UNIT_CONFIG 內）的備用設定 */
export const FALLBACK_UNIT_RULE: UnitRule = {
  defaultWeight: 10,
  step: 1,
  quickStep: 5,
  minValue: 1,
};
