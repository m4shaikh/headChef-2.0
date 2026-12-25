import type { CookRecipe, StepTimerState } from "@/types/cook";

export function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatQty(val: number): string {
  return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(1)));
}

export const FALLBACK_COOK_RECIPES: Record<string, CookRecipe> = {
  "moong-dal-tadka-jeera-rice": {
    id: "rec-dal-rice",
    slug: "moong-dal-tadka-jeera-rice",
    title: "Moong Dal Tadka, Jeera Rice & Curd",
    cuisine: "North Indian",
    prepMins: 8,
    cookMins: 14,
    baseCalories: 560,
    baseProteinG: 32,
    baseCarbsG: 76,
    baseFatG: 12,
    ingredients: [
      { id: "i1", name: "Yellow Moong Dal (washed)", quantity: 75, unit: "g", macroRole: "PROTEIN" },
      { id: "i2", name: "Basmati Rice (soaked 15m)", quantity: 65, unit: "g", macroRole: "CARB" },
      { id: "i3", name: "Low-Fat Curd (side bowl)", quantity: 100, unit: "g", macroRole: "PROTEIN" },
      { id: "i4", name: "Desi Ghee", quantity: 1.5, unit: "tsp", macroRole: "FAT" },
      { id: "i5", name: "Cumin Seeds (Jeera)", quantity: 1, unit: "tsp", macroRole: "SEASONING" },
      { id: "i6", name: "Garlic Cloves (chopped)", quantity: 3, unit: "pcs", macroRole: "SEASONING", isDiscrete: true },
      { id: "i7", name: "Green Chilli (slit)", quantity: 1, unit: "pc", macroRole: "SEASONING", isDiscrete: true },
      { id: "i8", name: "Turmeric & Salt", quantity: 0.5, unit: "tsp", macroRole: "SEASONING" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Pressure Cook Dal",
        instruction:
          "Add washed moong dal, 1.5 cups water, turmeric, and salt to the pressure cooker. Cook on medium flame for 2 whistles.",
        heatLevel: "MEDIUM",
        timerSeconds: 360,
        timerLabel: "Pressure cook dal",
        chefTip: "Soaking dal for 10 mins earlier cuts cooking time and makes it lighter on digestion.",
      },
      {
        stepNumber: 2,
        title: "Simmer Jeera Rice",
        instruction:
          "Heat half the ghee in a small pot, crackle half the cumin seeds, add drained rice with 2x water, cover, and simmer on low.",
        heatLevel: "LOW",
        timerSeconds: 480,
        timerLabel: "Simmer rice covered",
      },
      {
        stepNumber: 3,
        title: "Prepare Aromatic Tadka",
        instruction:
          "In a small tadka pan, heat remaining ghee. Add cumin seeds, chopped garlic, and slit green chilli until garlic turns golden.",
        heatLevel: "MEDIUM",
        timerSeconds: 90,
        timerLabel: "Temper garlic tadka",
        chefTip: "Turn off flame right as garlic turns light gold—residual heat finishes browning it.",
      },
      {
        stepNumber: 4,
        title: "Combine, Rest & Plate",
        instruction:
          "Pour the sizzling tadka over the cooked dal, stir gently, and let the rice fluff off-heat for 2 minutes. Serve with chilled curd.",
        heatLevel: "OFF",
        timerSeconds: 120,
        timerLabel: "Rest & fluff rice",
      },
    ],
  },
  "paneer-besan-chilla": {
    id: "rec-besan-chilla",
    slug: "paneer-besan-chilla",
    title: "High-Protein Paneer Besan Chilla",
    cuisine: "North Indian",
    prepMins: 5,
    cookMins: 7,
    baseCalories: 410,
    baseProteinG: 28,
    baseCarbsG: 38,
    baseFatG: 14,
    ingredients: [
      { id: "b1", name: "Low-Fat Paneer (grated)", quantity: 80, unit: "g", macroRole: "PROTEIN" },
      { id: "b2", name: "Besan (Gram Flour)", quantity: 55, unit: "g", macroRole: "CARB" },
      { id: "b3", name: "Cold-Pressed Oil", quantity: 1, unit: "tsp", macroRole: "FAT" },
      { id: "b4", name: "Chopped Onion & Tomato", quantity: 50, unit: "g", macroRole: "SEASONING" },
      { id: "b5", name: "Ajwain, Turmeric & Salt", quantity: 0.5, unit: "tsp", macroRole: "SEASONING" },
    ],
    steps: [
      {
        stepNumber: 1,
        title: "Whisk Smooth Batter",
        instruction:
          "Whisk besan, ajwain, turmeric, salt, and water into a pourable dosa-like batter with zero lumps. Fold in chopped onion and tomato.",
        heatLevel: "OFF",
      },
      {
        stepNumber: 2,
        title: "Crisp First Side",
        instruction:
          "Brush oil on a hot non-stick tawa, pour batter, spread thinly, and cook covered on medium heat until edges lift cleanly.",
        heatLevel: "MEDIUM",
        timerSeconds: 150,
        timerLabel: "Cook first side",
      },
      {
        stepNumber: 3,
        title: "Stuff Paneer & Fold",
        instruction:
          "Flip for 60 seconds, scatter spiced grated paneer down the centre, fold into a crisp half-moon, and serve hot.",
        heatLevel: "LOW",
        timerSeconds: 60,
        timerLabel: "Flip & warm paneer",
      },
    ],
  },
};

export function resolveFallbackRecipe(key?: string): CookRecipe {
  if (!key) return FALLBACK_COOK_RECIPES["moong-dal-tadka-jeera-rice"];
  if (FALLBACK_COOK_RECIPES[key]) return FALLBACK_COOK_RECIPES[key];
  const byId = Object.values(FALLBACK_COOK_RECIPES).find((r) => r.id === key);
  return byId ?? FALLBACK_COOK_RECIPES["moong-dal-tadka-jeera-rice"];
}


export function getTimerStorageKey(recipeKey: string, slotId: string | null): string {
  return `headchef_timers:${recipeKey}:${slotId ?? "standalone"}`;
}

export function buildInitialTimers(recipe: CookRecipe): Record<number, StepTimerState> {
  const init: Record<number, StepTimerState> = {};
  recipe.steps.forEach((s) => {
    if (s.timerSeconds) {
      init[s.stepNumber] = {
        remaining: s.timerSeconds,
        running: false,
        endsAt: null,
      };
    }
  });
  return init;
}

export function loadPersistedTimers(
  storageKey: string,
  recipe: CookRecipe
): Record<number, StepTimerState> {
  const defaults = buildInitialTimers(recipe);
  if (typeof window === "undefined") return defaults;

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return defaults;
    const saved = JSON.parse(raw) as Record<string, StepTimerState>;
    const now = Date.now();
    const merged: Record<number, StepTimerState> = { ...defaults };

    Object.keys(defaults).forEach((key) => {
      const stepNum = Number(key);
      const entry = saved[key];
      if (!entry) return;

      if (entry.running && entry.endsAt) {
        const remaining = Math.max(0, Math.ceil((entry.endsAt - now) / 1000));
        merged[stepNum] = {
          remaining,
          running: remaining > 0,
          endsAt: remaining > 0 ? entry.endsAt : null,
        };
      } else if (typeof entry.remaining === "number") {
        merged[stepNum] = {
          remaining: Math.max(0, entry.remaining),
          running: false,
          endsAt: null,
        };
      }
    });

    return merged;
  } catch {
    return defaults;
  }
}

export function savePersistedTimers(
  storageKey: string,
  timers: Record<number, StepTimerState>
) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(timers));
  } catch {
    // ignore quota errors
  }
}

export function clearPersistedTimers(storageKey: string) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(storageKey);
}

