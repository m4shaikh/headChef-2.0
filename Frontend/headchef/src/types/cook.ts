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
  baseCalories: number;
  baseProteinG: number;
  baseCarbsG: number;
  baseFatG: number;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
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