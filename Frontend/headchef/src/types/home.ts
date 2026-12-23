export type BudgetView = "TODAY" | "WEEK" | "MONTH";
export type SlotStatus = "PLANNED" | "COOKED" | "SKIPPED";
export type MealType = "BREAKFAST" | "LUNCH" | "SNACK" | "DINNER";
export type EffortTier = "MINIMAL" | "MODERATE" | "GOURMET";

export interface NutritionTargets {
  bmi: number;
  bmiCategory: string;
  dailyCalories: number;
  minSafeDaily: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface MealSlot {
  id: string;
  mealType: MealType;
  scheduledTime: string;
  recipeId: string;
  title: string;
  cuisine: string;
  prepMins: number;
  effortTier: EffortTier;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  servingMultiplier: number;
  isLocked: boolean;
  isSplurge: boolean;
  balanceNote?: string;
  status: SlotStatus;
}

export interface SplurgePreset {
  id?: string;
  name: string;
  calories: number;
  proteinG: number;
}

export interface RecipeCardItem {
  id: string;
  slug: string;
  title: string;
  cuisine: string;
  prepMins: number;
  calories: number;
  proteinG: number;
  effortTier: EffortTier;
  tags: string[];
}