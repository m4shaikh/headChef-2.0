export type GoalType = "CUT" | "MAINTAIN" | "BULK";

export interface FitnessProfileData {
  sex: "MALE" | "FEMALE";
  age: number;
  height_cm: number;
  baseline_weight_kg: number;
  current_weight_kg: number;
  target_weight_kg: number;
  goal_type: GoalType;
  activity_multiplier: number;
  daily_calorie_target: number;
  min_safe_daily_calories: number;
  protein_target_g: number;
  carbs_target_g: number;
  fat_target_g: number;
  bmi: number;
  bmi_category: string;
  weight_shift_kg: number;
  needs_recalibration: boolean;
  fresh_daily_calories: number;
}

export interface FoodPreferencesData {
  diet_type: string;
  cuisines: string[];
  allergies: string[];
  disliked_ingredients: string[];
}

export interface FavoriteFoodItem {
  id: string;
  name: string;
  calories: number;
  protein_g: number;
}

export interface ReminderSettingsData {
  push_enabled: boolean;
  night_before_soak_alerts: boolean;
  meal_windows: {
    BREAKFAST: string;
    LUNCH: string;
    SNACK: string;
    DINNER: string;
  };
  water_interval_mins: number;
}