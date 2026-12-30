export type MacroRole = "PROTEIN" | "CARB" | "FAT" | "SEASONING";

export interface RecipeIngredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  macroRole: MacroRole;
  isDiscrete?: boolean;
}

export interface ScaledIngredient extends RecipeIngredient {
  scaledQty: number;
  wasTrimmed: boolean;
}

export interface RecipeStep {
  stepNumber: number;
  title: string;
  instruction: string;
  heatLevel?: "LOW" | "MEDIUM" | "HIGH" | "OFF";
  timerSeconds?: number;
  timerLabel?: string;
  chefTip?: string;
}

export interface CookRecipe {
  id: string;
  slug: string;
  title: string;
  cuisine: string;
  prepMins: number;
  cookMins: number;
  baseServings?: number;
  baseCalories: number | null;
  baseProteinG: number | null;
  baseCarbsG: number | null;
  baseFatG: number | null;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  nutritionCoverage?: { matched: number; total: number } | null;
}

export interface StepTimerState {
  remaining: number;
  running: boolean;
}

export interface PersonalNutrition {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}   

export interface StepTimerState {
  remaining: number;
  running: boolean;
  endsAt: number | null;
}