export type Sex = "MALE" | "FEMALE";
export type GoalType = "CUT" | "MAINTAIN" | "BULK";
export type PlanningMode = "FAST_REPETITIVE" | "TASTY_VARIED" | "HYBRID";
export type PlanCycle = "WEEKLY" | "MONTHLY";

export interface OnboardingDraft {
  name: string;
  email: string;
  sex: Sex;
  age: number;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  goalType: GoalType;
  activityMultiplier: number;
  mealSlots: string[];
  householdServings: number;
  dietType: string;
  planningMode: PlanningMode;
  maxWeekdayPrepMins: number;
  cuisines: string[];
  allergies: string[];
  dislikedIngredients: string[];
  excludedDishes: string[];
  planCycle: PlanCycle;
  favoriteSplurges: string[];
  enableReminders: boolean;
  enablePrePrepAlerts: boolean;
}

export type ArrayDraftKey =
  | "cuisines"
  | "allergies"
  | "dislikedIngredients"
  | "excludedDishes"
  | "favoriteSplurges";

export interface OnboardingMetrics {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  tdee: number;
  dailyCalories: number;
  minSafeDaily: number;
  cycleCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export const TOTAL_STEPS = 8;

export const GOAL_OPTIONS: Array<{ id: GoalType; label: string; sub: string }> = [
  { id: "CUT", label: "Fat Loss", sub: "Steady deficit" },
  { id: "MAINTAIN", label: "Maintain", sub: "Stay balanced" },
  { id: "BULK", label: "Muscle Gain", sub: "Lean surplus" },
];

export const ACTIVITY_OPTIONS = [
  { value: 1.2, label: "Desk-Bound", desc: "Mostly sitting, minimal walking" },
  { value: 1.375, label: "Lightly Active", desc: "1–3 light workouts or daily walks" },
  { value: 1.55, label: "Moderately Active", desc: "3–5 gym/sports sessions per week" },
  { value: 1.725, label: "Very Active", desc: "6–7 intense workouts or physical job" },
];

export const MEAL_PATTERNS = [
  { label: "3 Meals", slots: ["BREAKFAST", "LUNCH", "DINNER"] },
  { label: "3 Meals + Snack", slots: ["BREAKFAST", "LUNCH", "SNACK", "DINNER"] },
  { label: "IF (2 Meals + Snack)", slots: ["LUNCH", "SNACK", "DINNER"] },
  { label: "5 Mini Meals", slots: ["BREAKFAST", "MID_MORNING", "LUNCH", "SNACK", "DINNER"] },
];

export const PLANNING_MODES: Array<{ id: PlanningMode; title: string; desc: string }> = [
  {
    id: "FAST_REPETITIVE",
    title: "Fast & Repetitive (Fitness Priority)",
    desc: "Repeat 2–3 high-protein meals across the week. Minimum prep time.",
  },
  {
    id: "TASTY_VARIED",
    title: "Tastier & Varied (Foodie Mode)",
    desc: "Fresh, flavour-rich recipes daily within the same calorie range.",
  },
  {
    id: "HYBRID",
    title: "Hybrid / Batch-Cook",
    desc: "Cook longer on weekends, quick 15-minute assembly on weekdays.",
  },
];

export const DIET_TYPES = ["Vegetarian", "Eggetarian", "Non-Veg", "Vegan", "Jain"];

export const CUISINE_OPTIONS = [
  "North Indian",
  "South Indian",
  "Gujarati / Home-Style",
  "Asian / Indo-Chinese",
  "Italian",
  "Continental & Bowls",
  "Mediterranean",
  "Mexican",
];

export const ALLERGY_OPTIONS = [
  "Peanuts",
  "Tree Nuts",
  "Dairy / Lactose",
  "Gluten",
  "Soy",
  "Eggs",
  "Shellfish",
];

export const COMMON_DISLIKES = [
  "Mushrooms",
  "Brinjal",
  "Karela",
  "Broccoli",
  "Olives",
  "Tofu",
  "Paneer",
  "Coriander",
];

export const SAMPLE_SPLURGES = [
  "Chicken Biryani (~950 kcal)",
  "Cheese Burst Pizza (~1100 kcal)",
  "Chole Bhature (~850 kcal)",
  "Butter Pav Bhaji (~780 kcal)",
  "Paneer Butter Masala + Naan (~920 kcal)",
  "Brownie with Ice Cream (~650 kcal)",
];

export const DEFAULT_DRAFT: OnboardingDraft = {
  name: "",
  email: "",
  sex: "MALE",
  age: 24,
  heightCm: 173,
  currentWeightKg: 74,
  targetWeightKg: 68,
  goalType: "CUT",
  activityMultiplier: 1.375,
  mealSlots: ["BREAKFAST", "LUNCH", "SNACK", "DINNER"],
  householdServings: 1,
  dietType: "Vegetarian",
  planningMode: "FAST_REPETITIVE",
  maxWeekdayPrepMins: 25,
  cuisines: ["North Indian", "South Indian", "Asian / Indo-Chinese"],
  allergies: [],
  dislikedIngredients: [],
  excludedDishes: [],
  planCycle: "WEEKLY",
  favoriteSplurges: [],
  enableReminders: true,
  enablePrePrepAlerts: true,
};

export function computeMetrics(draft: OnboardingDraft): OnboardingMetrics {
  const safeHeight = Math.max(draft.heightCm || 170, 100);
  const safeWeight = Math.max(draft.currentWeightKg || 70, 30);
  const safeAge = Math.max(draft.age || 24, 14);

  const heightM = safeHeight / 100;
  const bmi = Number((safeWeight / (heightM * heightM)).toFixed(1));
  const bmiCategory =
    bmi < 18.5
      ? "Underweight"
      : bmi < 25
        ? "Healthy Range"
        : bmi < 30
          ? "Overweight"
          : "Obese";

  const baseBmr = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge;
  const bmr = Math.round(draft.sex === "MALE" ? baseBmr + 5 : baseBmr - 161);
  const tdee = Math.round(bmr * draft.activityMultiplier);

  const goalAdjustment =
    draft.goalType === "CUT" ? -400 : draft.goalType === "BULK" ? 300 : 0;
  const minSafe = draft.sex === "MALE" ? 1500 : 1200;
  const dailyCalories = Math.max(
    minSafe,
    Math.round((tdee + goalAdjustment) / 50) * 50
  );

  const proteinG = Math.round((dailyCalories * 0.28) / 4);
  const fatG = Math.round((dailyCalories * 0.25) / 9);
  const carbsG = Math.round((dailyCalories - proteinG * 4 - fatG * 9) / 4);

  return {
    bmi,
    bmiCategory,
    bmr,
    tdee,
    dailyCalories,
    minSafeDaily: minSafe,
    cycleCalories: dailyCalories * (draft.planCycle === "WEEKLY" ? 7 : 30),
    proteinG,
    carbsG,
    fatG,
  };
}

export function validateStep(step: number, draft: OnboardingDraft): string | null {
  if (step === 1) {
    if (draft.name.trim().length < 2) return "Please enter your name.";
    if (draft.age < 14 || draft.age > 90) return "Age should be between 14 and 90.";
    if (draft.heightCm < 100 || draft.heightCm > 250) {
      return "Height should be between 100 cm and 250 cm.";
    }
    if (draft.currentWeightKg < 30 || draft.currentWeightKg > 300) {
      return "Current weight should be between 30 kg and 300 kg.";
    }
    if (draft.targetWeightKg < 30 || draft.targetWeightKg > 300) {
      return "Target weight should be between 30 kg and 300 kg.";
    }
  }
  if (step === 5 && draft.cuisines.length === 0) {
    return "Pick at least one cuisine category to build your plan.";
  }
  return null;
}

export function toApiPayload(draft: OnboardingDraft, step: number) {
  return {
    step,
    name: draft.name.trim(),
    sex: draft.sex,
    age: draft.age,
    height_cm: draft.heightCm,
    current_weight_kg: draft.currentWeightKg,
    target_weight_kg: draft.targetWeightKg,
    goal_type: draft.goalType,
    activity_multiplier: draft.activityMultiplier,
    meal_slots: draft.mealSlots,
    household_servings: draft.householdServings,
    diet_type: draft.dietType,
    planning_mode: draft.planningMode,
    max_weekday_prep_mins: draft.maxWeekdayPrepMins,
    cuisines: draft.cuisines,
    allergies: draft.allergies,
    disliked_ingredients: draft.dislikedIngredients,
    excluded_dishes: draft.excludedDishes,
    plan_cycle: draft.planCycle,
    favorite_splurges: draft.favoriteSplurges,
    enable_reminders: draft.enableReminders,
    enable_pre_prep_alerts: draft.enablePrePrepAlerts,
  };
}