export interface Exercise {
  exercise_id: string;
  name: string;
  muscle_group: string;
  equipment: string;
  default_unit: string;
  photo_file_id: string;
  photo_url: string;
  notes: string;
  created_at: string;
  active: boolean;
  /**
   * 重量級距設定（選填）：
   * ''            -> 自動（依單位與器材類型）
   * 'step:5'      -> 固定每格 5
   * 'list:9,14,20'-> 自訂數值清單（例如插銷機的配重片）
   */
  weight_scale?: string;
}

export interface WorkoutLog {
  log_id: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  exercise_id: string;
  exercise_name: string;
  set_no: number;
  weight: number;
  unit: string;
  reps: number;
  notes: string;
}

export interface AppSettings {
  apiUrl: string;
  apiKey: string;
  usePrivatePhotoProxy: boolean;
}

export type TabId = 'workout' | 'library' | 'progress' | 'settings';
