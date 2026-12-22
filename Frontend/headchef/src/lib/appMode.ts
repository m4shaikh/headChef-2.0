export type AppMode = "RECIPE_ONLY" | "DIET_PLANNER";

const MODE_STORAGE_KEY = "headchef_app_mode";

export function saveAppMode(mode: AppMode): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MODE_STORAGE_KEY, mode);
}

export function getSavedAppMode(): AppMode | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(MODE_STORAGE_KEY);
  return value === "RECIPE_ONLY" || value === "DIET_PLANNER" ? value : null;
}

export function modeToQuery(mode: AppMode): "recipe" | "diet" {
  return mode === "DIET_PLANNER" ? "diet" : "recipe";
}

export function queryToMode(param: string | null): AppMode | null {
  if (param === "diet") return "DIET_PLANNER";
  if (param === "recipe") return "RECIPE_ONLY";
  return null;
}