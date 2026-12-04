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
