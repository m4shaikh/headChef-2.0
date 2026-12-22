"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Bell,
  Check,
  ChefHat,
  Flame,
  Plus,
  RefreshCw,
  Scale,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";

type ProfileTab = "BIOMETRICS" | "FAVORITES" | "PREFERENCES" | "REMINDERS";
type AppMode = "DIET_PLANNER" | "RECIPE_ONLY";
type GoalType = "CUT" | "MAINTAIN" | "BULK";

interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
  bmi: number;
}

interface FavoriteFood {
  id: string;
  name: string;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

interface ReminderSettings {
  timezone: string;
  mealWindows: {
    BREAKFAST: string;
    LUNCH: string;
    SNACK: string;
    DINNER: string;
  };
  prePrepLeadMins: number;
  nightBeforeSoakAlerts: boolean;
  waterIntervalMins: number; // 0 = off
  weighInDay: string;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DIET_TYPES = ["Vegetarian", "Eggetarian", "Non-Veg", "Vegan", "Jain"];
const CUISINE_LIST = [
  "North Indian",
  "South Indian",
  "Gujarati / Home-Style",
  "Asian / Indo-Chinese",
  "Italian",
  "Continental & Bowls",
  "Mediterranean",
  "Mexican",
];
const ALLERGY_LIST = [
  "Peanuts",
  "Tree Nuts",
  "Dairy / Lactose",
  "Gluten",
  "Soy",
  "Eggs",
  "Shellfish",
];

function calcTargets(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: "MALE" | "FEMALE",
  activityMultiplier: number,
  goalType: GoalType
) {
  const heightM = Math.max(heightCm, 100) / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  const bmiCategory =
    bmi < 18.5
      ? "Underweight"
      : bmi < 25
        ? "Healthy Range"
        : bmi < 30
          ? "Overweight"
          : "Obese";

  const baseBmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = Math.round(sex === "MALE" ? baseBmr + 5 : baseBmr - 161);
  const tdee = Math.round(bmr * activityMultiplier);
  const delta = goalType === "CUT" ? -400 : goalType === "BULK" ? 300 : 0;
  const minSafeDaily = sex === "MALE" ? 1500 : 1200;
  const dailyCalories = Math.max(minSafeDaily, Math.round((tdee + delta) / 50) * 50);

  const proteinG = Math.round((dailyCalories * 0.28) / 4);
  const fatG = Math.round((dailyCalories * 0.25) / 9);
  const carbsG = Math.round((dailyCalories - proteinG * 4 - fatG * 9) / 4);

  return { bmi, bmiCategory, bmr, tdee, dailyCalories, minSafeDaily, proteinG, carbsG, fatG };
}

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState<ProfileTab>("BIOMETRICS");
  const [savedToast, setSavedToast] = useState(false);

  // Core account & biometrics state
  const [name, setName] = useState("Chef");
  const [email] = useState("chef@headchef.app");
  const [appMode, setAppMode] = useState<AppMode>("DIET_PLANNER");
  const [sex, setSex] = useState<"MALE" | "FEMALE">("MALE");
  const [age, setAge] = useState(24);
  const [heightCm, setHeightCm] = useState(173);
  const [baselineWeightKg, setBaselineWeightKg] = useState(74);
  const [currentWeightKg, setCurrentWeightKg] = useState(74);
  const [targetWeightKg, setTargetWeightKg] = useState(68);
  const [goalType, setGoalType] = useState<GoalType>("CUT");
  const [activityMultiplier, setActivityMultiplier] = useState(1.375);
  const [householdServings, setHouseholdServings] = useState(1);

  // Weight logs
  const [newWeightInput, setNewWeightInput] = useState("71.0");
  const [weightLogs, setWeightLogs] = useState<WeightEntry[]>([
    { id: "w1", date: "Nov 01", weightKg: 75.6, bmi: 25.3 },
    { id: "w2", date: "Nov 15", weightKg: 74.8, bmi: 25.0 },
    { id: "w3", date: "Nov 29", weightKg: 74.0, bmi: 24.7 },
  ]);

  // Saved High-Calorie Favourites
  const [favorites, setFavorites] = useState<FavoriteFood[]>([
    {
      id: "fav-1",
      name: "Hyderabadi Dum Biryani",
      servingLabel: "1 full plate",
      calories: 980,
      proteinG: 32,
      carbsG: 112,
      fatG: 42,
    },
    {
      id: "fav-2",
      name: "Paneer Butter Masala + 2 Naan",
      servingLabel: "1 restaurant combo",
      calories: 920,
      proteinG: 28,
      carbsG: 94,
      fatG: 46,
    },
    {
      id: "fav-3",
      name: "Cheese Burst Pizza",
      servingLabel: "3 medium slices",
      calories: 1080,
      proteinG: 36,
      carbsG: 118,
      fatG: 50,
    },
  ]);
  const [favForm, setFavForm] = useState({
    name: "",
    servingLabel: "1 serving",
    calories: "850",
    proteinG: "20",
  });

  // Dietary preferences & exclusions
  const [dietType, setDietType] = useState("Vegetarian");
  const [cuisines, setCuisines] = useState<string[]>([
    "North Indian",
    "South Indian",
    "Asian / Indo-Chinese",
  ]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [dislikedIngredients, setDislikedIngredients] = useState<string[]>(["Karela", "Mushrooms"]);
  const [excludedDishes, setExcludedDishes] = useState<string[]>(["Upma"]);
  const [newDislike, setNewDislike] = useState("");
  const [newDish, setNewDish] = useState("");

  // Reminders
  const [reminders, setReminders] = useState<ReminderSettings>({
    timezone: "Asia/Kolkata",
    mealWindows: {
      BREAKFAST: "08:30",
      LUNCH: "13:15",
      SNACK: "17:30",
      DINNER: "20:30",
    },
    prePrepLeadMins: 30,
    nightBeforeSoakAlerts: true,
    waterIntervalMins: 90,
    weighInDay: "Sunday",
  });

  // Hydrate from onboarding draft
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("headchef_onboarding_data");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.name) setName(parsed.name);
      if (parsed.appMode) setAppMode(parsed.appMode);
      if (parsed.sex) setSex(parsed.sex);
      if (parsed.age) setAge(parsed.age);
      if (parsed.heightCm) setHeightCm(parsed.heightCm);
      if (parsed.currentWeightKg) {
        setCurrentWeightKg(parsed.currentWeightKg);
        setBaselineWeightKg(parsed.currentWeightKg);
        setNewWeightInput(String(Math.max(40, parsed.currentWeightKg - 3)));
      }
      if (parsed.targetWeightKg) setTargetWeightKg(parsed.targetWeightKg);
      if (parsed.goalType) setGoalType(parsed.goalType);
      if (parsed.activityMultiplier) setActivityMultiplier(parsed.activityMultiplier);
      if (parsed.householdServings) setHouseholdServings(parsed.householdServings);
      if (parsed.dietType) setDietType(parsed.dietType);
      if (Array.isArray(parsed.cuisines)) setCuisines(parsed.cuisines);
      if (Array.isArray(parsed.allergies)) setAllergies(parsed.allergies);
      if (Array.isArray(parsed.dislikedIngredients))
        setDislikedIngredients(parsed.dislikedIngredients);
      if (Array.isArray(parsed.excludedDishes)) setExcludedDishes(parsed.excludedDishes);
    } catch {
      // keep defaults
    }
  }, []);

  // Active targets calculated from baseline weight (until user approves recalibration)
  const activeTargets = useMemo(
    () => calcTargets(baselineWeightKg, heightCm, age, sex, activityMultiplier, goalType),
    [baselineWeightKg, heightCm, age, sex, activityMultiplier, goalType]
  );

  // Live preview targets from latest logged weight
  const freshTargets = useMemo(
    () => calcTargets(currentWeightKg, heightCm, age, sex, activityMultiplier, goalType),
    [currentWeightKg, heightCm, age, sex, activityMultiplier, goalType]
  );

  const weightShiftKg = Math.abs(Number((currentWeightKg - baselineWeightKg).toFixed(1)));
  const needsRecalibration = weightShiftKg >= 3;

  const triggerSavedFeedback = () => {
    const payload = {
      appMode,
      name,
      sex,
      age,
      heightCm,
      currentWeightKg,
      targetWeightKg,
      goalType,
      activityMultiplier,
      householdServings,
      dietType,
      cuisines,
      allergies,
      dislikedIngredients,
      excludedDishes,
      enablePrePrepAlerts: reminders.nightBeforeSoakAlerts,
      computed: {
        ...activeTargets,
        cycleCalories: activeTargets.dailyCalories * 7,
      },
    };
    window.localStorage.setItem("headchef_onboarding_data", JSON.stringify(payload));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newWeightInput);
    if (!val || val < 30 || val > 250) return;

    const heightM = heightCm / 100;
    const bmi = Number((val / (heightM * heightM)).toFixed(1));
    const entry: WeightEntry = {
      id: `w-${Date.now()}`,
      date: "Today",
      weightKg: val,
      bmi,
    };
    setWeightLogs((prev) => [...prev, entry]);
    setCurrentWeightKg(val);
  };

  const handleRecalibrate = () => {
    setBaselineWeightKg(currentWeightKg);
    triggerSavedFeedback();
  };

  const handleAddFavorite = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = favForm.name.trim();
    const cal = Number(favForm.calories);
    const prot = Number(favForm.proteinG) || 0;
    if (!cleanName || !cal) return;

    const remainingCal = Math.max(0, cal - prot * 4);
    const item: FavoriteFood = {
      id: `fav-${Date.now()}`,
      name: cleanName,
      servingLabel: favForm.servingLabel.trim() || "1 serving",
      calories: cal,
      proteinG: prot,
      carbsG: Math.round((remainingCal * 0.55) / 4),
      fatG: Math.round((remainingCal * 0.45) / 9),
    };
    setFavorites((prev) => [item, ...prev]);
    setFavForm({ name: "", servingLabel: "1 serving", calories: "850", proteinG: "20" });
  };

  const toggleListItem = (list: string[], setter: (v: string[]) => void, item: string) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const addTag = (
    list: string[],
    setter: (v: string[]) => void,
    raw: string,
    clear: () => void
  ) => {
    const clean = raw.trim();
    if (!clean || list.includes(clean)) return;
    setter([...list, clean]);
    clear();
  };

  return (
    <main className="min-h-screen bg-canvas px-4 py-6 pb-20 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-5">
        {/* Compact Back Header (No Navbar) */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/home"
              className="inline-flex items-center gap-1.5 rounded-xl bg-surface px-3.5 py-2 text-xs font-bold text-ink-secondary shadow-sm hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
            <div>
              <h1 className="hc-heading text-2xl text-ink sm:text-3xl">{name}&apos;s Profile</h1>
              <p className="text-xs font-semibold text-ink-secondary">{email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={triggerSavedFeedback}
            className="hc-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
          >
            {savedToast ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Draft Saved
              </>
            ) : (
              "Save Changes"
            )}
          </button>
        </header>

        {/* App Mode & Kitchen Scale Strip */}
        <section className="hc-card flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAppMode("DIET_PLANNER")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold ${
                appMode === "DIET_PLANNER"
                  ? "border-brand bg-brand-soft text-ink"
                  : "border-border bg-surface-muted/40 text-ink-secondary"
              }`}
            >
              <Scale className="h-3.5 w-3.5 text-brand" />
              Diet Planner
            </button>
            <button
              type="button"
              onClick={() => setAppMode("RECIPE_ONLY")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold ${
                appMode === "RECIPE_ONLY"
                  ? "border-brand bg-brand-soft text-ink"
                  : "border-border bg-surface-muted/40 text-ink-secondary"
              }`}
            >
              <ChefHat className="h-3.5 w-3.5 text-brand" />
              Recipe Only
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-ink-secondary">
            <span>Cooks for:</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setHouseholdServings(n)}
                className={`hc-nums h-8 w-8 rounded-lg border text-xs font-extrabold ${
                  householdServings === n
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-surface-muted/40 text-ink"
                }`}
              >
                {n === 5 ? "5+" : n}
              </button>
            ))}
          </div>
        </section>

        {/* Section Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface-muted p-1.5 sm:grid-cols-4">
          {(
            [
              { id: "BIOMETRICS", label: "Biometrics & BMI", icon: Scale },
              { id: "FAVORITES", label: "Splurge Foods", icon: Sparkles },
              { id: "PREFERENCES", label: "Food Rules", icon: UtensilsCrossed },
              { id: "REMINDERS", label: "Reminders", icon: Bell },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all ${
                activeTab === id
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-brand" />
              {label}
            </button>
          ))}
        </div>

        {/* ================================================================
            TAB 1: BIOMETRICS, WEIGHT LOG & AUTO RECALIBRATION
           ================================================================ */}
        {activeTab === "BIOMETRICS" && (
          <section className="space-y-4">
            {/* Automatic 3 kg Weight-Shift Recalibration Banner */}
            {needsRecalibration && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand bg-brand-soft p-4">
                <div>
                  <p className="text-xs font-extrabold uppercase text-brand">
                    Recalibration Recommended
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-ink">
                    Your weight shifted by {weightShiftKg} kg. Refreshing updates your daily target
                    from {activeTargets.dailyCalories} kcal to {freshTargets.dailyCalories} kcal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRecalibrate}
                  className="hc-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Recalculate Now
                </button>
              </div>
            )}

            {/* Current BMI / BMR / Daily Calorie Summary */}
            <div className="hc-card p-5 sm:p-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-surface-muted/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase text-ink-secondary">BMI</p>
                  <p className="hc-nums mt-0.5 text-2xl font-extrabold text-ink">
                    {freshTargets.bmi}
                  </p>
                  <p className="text-[11px] font-bold text-macro-protein">
                    {freshTargets.bmiCategory}
                  </p>
                </div>
                <div className="rounded-xl bg-brand-soft/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase text-ink-secondary">Daily Target</p>
                  <p className="hc-nums mt-0.5 text-2xl font-extrabold text-ink">
                    {activeTargets.dailyCalories}
                  </p>
                  <p className="hc-nums text-[11px] font-bold text-ink-secondary">
                    Floor: {activeTargets.minSafeDaily} kcal
                  </p>
                </div>
                <div className="rounded-xl bg-surface-muted/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase text-ink-secondary">BMR / TDEE</p>
                  <p className="hc-nums mt-0.5 text-lg font-extrabold text-ink">
                    {activeTargets.bmr} / {activeTargets.tdee}
                  </p>
                  <p className="text-[11px] font-bold text-ink-secondary">Mifflin–St Jeor</p>
                </div>
                <div className="rounded-xl bg-macro-protein-soft p-3.5">
                  <p className="text-[11px] font-bold uppercase text-macro-protein">Protein Goal</p>
                  <p className="hc-nums mt-0.5 text-2xl font-extrabold text-ink">
                    {activeTargets.proteinG}g
                  </p>
                  <p className="hc-nums text-[11px] font-bold text-ink-secondary">
                    {activeTargets.carbsG}g C · {activeTargets.fatG}g F
                  </p>
                </div>
              </div>

              {/* Editable Core Inputs */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="hc-nums w-full rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
                    Age
                  </label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="hc-nums w-full rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
                    Target Weight (kg)
                  </label>
                  <input
                    type="number"
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                    className="hc-nums w-full rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
                    Goal
                  </label>
                  <select
                    value={goalType}
                    onChange={(e) => setGoalType(e.target.value as GoalType)}
                    className="w-full rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="CUT">Fat Loss</option>
                    <option value="MAINTAIN">Maintain</option>
                    <option value="BULK">Muscle Gain</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Log New Weigh-In + History */}
            <div className="hc-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="hc-heading text-2xl text-ink">Weight Check-In</h2>
                  <p className="text-xs font-semibold text-ink-secondary">
                    Try logging a 3 kg change to test the automatic TDEE recalibration prompt.
                  </p>
                </div>

                <form onSubmit={handleLogWeight} className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={newWeightInput}
                    onChange={(e) => setNewWeightInput(e.target.value)}
                    className="hc-nums w-24 rounded-xl border border-border bg-surface-muted/60 px-3 py-2 text-sm font-extrabold text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="hc-btn-secondary inline-flex items-center gap-1 px-4 py-2 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Log kg
                  </button>
                </form>
              </div>

              <div className="mt-4 space-y-2">
                {weightLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/30 px-4 py-2.5 text-xs font-bold"
                  >
                    <span className="text-ink-secondary">{log.date}</span>
                    <div className="hc-nums flex items-center gap-4">
                      <span className="text-ink">{log.weightKg} kg</span>
                      <span className="rounded bg-surface px-2 py-0.5 text-ink-secondary">
                        BMI {log.bmi}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            TAB 2: HIGH-CALORIE FAVOURITE SPLURGE FOODS MANAGER
           ================================================================ */}
        {activeTab === "FAVORITES" && (
          <section className="space-y-4">
            <form onSubmit={handleAddFavorite} className="hc-card space-y-4 p-5 sm:p-6">
              <div>
                <h2 className="hc-heading text-2xl text-ink">Add High-Calorie Favourite</h2>
                <p className="text-xs font-semibold text-ink-secondary">
                  Saved here so you can pin them onto any weekly/monthly slot in one tap.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Food name (e.g. Chole Bhature)"
                  value={favForm.name}
                  onChange={(e) => setFavForm({ ...favForm, name: e.target.value })}
                  className="rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Serving label (e.g. 2 bhature + bowl)"
                  value={favForm.servingLabel}
                  onChange={(e) => setFavForm({ ...favForm, servingLabel: e.target.value })}
                  className="rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Calories (kcal)"
                  value={favForm.calories}
                  onChange={(e) => setFavForm({ ...favForm, calories: e.target.value })}
                  className="hc-nums rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-bold text-ink focus:border-brand focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Approx Protein (g)"
                  value={favForm.proteinG}
                  onChange={(e) => setFavForm({ ...favForm, proteinG: e.target.value })}
                  className="hc-nums rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-bold text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="hc-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Save to Calorie Bank Library
              </button>
            </form>

            <div className="space-y-2.5">
              {favorites.map((fav) => (
                <article
                  key={fav.id}
                  className="hc-card flex items-center justify-between gap-3 p-4"
                >
                  <div>
                    <h3 className="text-sm font-extrabold text-ink">{fav.name}</h3>
                    <p className="hc-nums mt-0.5 text-xs font-bold text-ink-secondary">
                      {fav.servingLabel} ·{" "}
                      <span className="inline-flex items-center gap-0.5 text-status-splurge">
                        <Flame className="h-3 w-3" />
                        {fav.calories} kcal
                      </span>{" "}
                      · {fav.proteinG}g P · {fav.carbsG}g C · {fav.fatG}g F
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFavorites((prev) => prev.filter((x) => x.id !== fav.id))}
                    className="rounded-xl p-2 text-ink-muted hover:bg-status-overflow-soft hover:text-status-overflow"
                    aria-label={`Remove ${fav.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ================================================================
            TAB 3: FOOD PREFERENCES, ALLERGIES & DISLIKES
           ================================================================ */}
        {activeTab === "PREFERENCES" && (
          <section className="hc-card space-y-6 p-5 sm:p-6">
            <div>
              <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">Diet Type</p>
              <div className="flex flex-wrap gap-2">
                {DIET_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDietType(type)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-bold ${
                      dietType === type
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-border bg-surface-muted/50 text-ink"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">
                Preferred Cuisines
              </p>
              <div className="flex flex-wrap gap-2">
                {CUISINE_LIST.map((c) => {
                  const active = cuisines.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleListItem(cuisines, setCuisines, c)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                        active
                          ? "border-brand bg-brand-soft text-ink"
                          : "border-border bg-surface-muted/40 text-ink-secondary"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase text-status-overflow">
                Allergies (Hard Filter)
              </p>
              <div className="flex flex-wrap gap-2">
                {ALLERGY_LIST.map((a) => {
                  const active = allergies.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleListItem(allergies, setAllergies, a)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                        active
                          ? "border-status-overflow bg-status-overflow-soft text-status-overflow"
                          : "border-border bg-surface-muted/40 text-ink"
                      }`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">
                  Disliked Ingredients
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add ingredient..."
                    value={newDislike}
                    onChange={(e) => setNewDislike(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      (e.preventDefault(),
                      addTag(dislikedIngredients, setDislikedIngredients, newDislike, () =>
                        setNewDislike("")
                      ))
                    }
                    className="flex-1 rounded-xl border border-border bg-surface-muted/60 px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addTag(dislikedIngredients, setDislikedIngredients, newDislike, () =>
                        setNewDislike("")
                      )
                    }
                    className="rounded-xl bg-surface-muted px-3 text-ink hover:bg-brand-soft"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {dislikedIngredients.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1 text-xs font-bold text-ink"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => toggleListItem(dislikedIngredients, setDislikedIngredients, item)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">
                  Excluded Dishes
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add dish to blacklist..."
                    value={newDish}
                    onChange={(e) => setNewDish(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      (e.preventDefault(),
                      addTag(excludedDishes, setExcludedDishes, newDish, () => setNewDish("")))
                    }
                    className="flex-1 rounded-xl border border-border bg-surface-muted/60 px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addTag(excludedDishes, setExcludedDishes, newDish, () => setNewDish(""))
                    }
                    className="rounded-xl bg-surface-muted px-3 text-ink hover:bg-brand-soft"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {excludedDishes.map((dish) => (
                    <span
                      key={dish}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-ink"
                    >
                      {dish}
                      <button
                        type="button"
                        onClick={() => toggleListItem(excludedDishes, setExcludedDishes, dish)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            TAB 4: DAILY MEAL, PRE-PREP & HYDRATION REMINDERS
           ================================================================ */}
        {activeTab === "REMINDERS" && (
          <section className="hc-card space-y-6 p-5 sm:p-6">
            <div>
              <h2 className="hc-heading text-2xl text-ink">Meal Windows</h2>
              <p className="text-xs font-semibold text-ink-secondary">
                Pre-prep nudges fire automatically before each window based on recipe prep time.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(Object.keys(reminders.mealWindows) as Array<keyof ReminderSettings["mealWindows"]>).map(
                  (slot) => (
                    <div key={slot}>
                      <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
                        {slot}
                      </label>
                      <input
                        type="time"
                        value={reminders.mealWindows[slot]}
                        onChange={(e) =>
                          setReminders({
                            ...reminders,
                            mealWindows: { ...reminders.mealWindows, [slot]: e.target.value },
                          })
                        }
                        className="hc-nums w-full rounded-xl border border-border bg-surface-muted/60 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-ink-secondary">
                  Pre-Prep Lead Time
                </label>
                <select
                  value={reminders.prePrepLeadMins}
                  onChange={(e) =>
                    setReminders({ ...reminders, prePrepLeadMins: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-border bg-surface-muted/60 px-3 py-2.5 text-xs font-bold text-ink focus:border-brand focus:outline-none"
                >
                  <option value={15}>15 mins before</option>
                  <option value={30}>30 mins before</option>
                  <option value={45}>45 mins before</option>
                  <option value={60}>1 hour before</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-ink-secondary">
                  Water Nudge Interval
                </label>
                <select
                  value={reminders.waterIntervalMins}
                  onChange={(e) =>
                    setReminders({ ...reminders, waterIntervalMins: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-border bg-surface-muted/60 px-3 py-2.5 text-xs font-bold text-ink focus:border-brand focus:outline-none"
                >
                  <option value={0}>Off</option>
                  <option value={60}>Every 60 mins</option>
                  <option value={90}>Every 90 mins</option>
                  <option value={120}>Every 2 hours</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-ink-secondary">
                  Weekly Weigh-In Day
                </label>
                <select
                  value={reminders.weighInDay}
                  onChange={(e) => setReminders({ ...reminders, weighInDay: e.target.value })}
                  className="w-full rounded-xl border border-border bg-surface-muted/60 px-3 py-2.5 text-xs font-bold text-ink focus:border-brand focus:outline-none"
                >
                  {WEEKDAYS.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 px-4 py-3.5 text-xs font-bold text-ink">
              <span>Night-before alerts for recipes needing soaking, marinating, or thawing</span>
              <input
                type="checkbox"
                checked={reminders.nightBeforeSoakAlerts}
                onChange={(e) =>
                  setReminders({ ...reminders, nightBeforeSoakAlerts: e.target.checked })
                }
                className="h-4 w-4 accent-brand"
              />
            </label>
          </section>
        )}
      </div>
    </main>
  );
}