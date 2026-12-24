"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarRange,
  Check,
  Flame,
  Loader2,
  Plus,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import type { AuthUser } from "@/context/AuthContext";

type Sex = "MALE" | "FEMALE";
type GoalType = "CUT" | "MAINTAIN" | "BULK";
type PlanningMode = "FAST_REPETITIVE" | "TASTY_VARIED" | "HYBRID";
type PlanCycle = "WEEKLY" | "MONTHLY";

interface OnboardingDraft {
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

interface OnboardingModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onCompleted: (updatedUser: AuthUser) => void;
}

const TOTAL_STEPS = 8;

const ACTIVITY_OPTIONS = [
  { value: 1.2, label: "Desk-Bound", desc: "Mostly sitting, minimal walking" },
  { value: 1.375, label: "Lightly Active", desc: "1–3 light workouts or daily walks" },
  { value: 1.55, label: "Moderately Active", desc: "3–5 gym/sports sessions per week" },
  { value: 1.725, label: "Very Active", desc: "6–7 intense workouts or physical job" },
];

const MEAL_PATTERNS = [
  { label: "3 Meals", slots: ["BREAKFAST", "LUNCH", "DINNER"] },
  { label: "3 Meals + Snack", slots: ["BREAKFAST", "LUNCH", "SNACK", "DINNER"] },
  { label: "IF (2 Meals + Snack)", slots: ["LUNCH", "SNACK", "DINNER"] },
  { label: "5 Mini Meals", slots: ["BREAKFAST", "MID_MORNING", "LUNCH", "SNACK", "DINNER"] },
];

const DIET_TYPES = ["Vegetarian", "Eggetarian", "Non-Veg", "Vegan", "Jain"];

const CUISINE_OPTIONS = [
  "North Indian",
  "South Indian",
  "Gujarati / Home-Style",
  "Asian / Indo-Chinese",
  "Italian",
  "Continental & Bowls",
  "Mediterranean",
  "Mexican",
];

const ALLERGY_OPTIONS = [
  "Peanuts",
  "Tree Nuts",
  "Dairy / Lactose",
  "Gluten",
  "Soy",
  "Eggs",
  "Shellfish",
];

const COMMON_DISLIKES = [
  "Mushrooms",
  "Brinjal",
  "Karela",
  "Broccoli",
  "Olives",
  "Tofu",
  "Paneer",
  "Coriander",
];

const SAMPLE_SPLURGES = [
  "Chicken Biryani (~950 kcal)",
  "Cheese Burst Pizza (~1100 kcal)",
  "Chole Bhature (~850 kcal)",
  "Butter Pav Bhaji (~780 kcal)",
  "Paneer Butter Masala + Naan (~920 kcal)",
  "Brownie with Ice Cream (~650 kcal)",
];

const DEFAULT_DRAFT: OnboardingDraft = {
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

function computeMetrics(draft: OnboardingDraft) {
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

function toApiPayload(draft: OnboardingDraft, step: number) {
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

export default function OnboardingModal({
  isOpen,
  user,
  onClose,
  onCompleted,
}: OnboardingModalProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [stepError, setStepError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [customIngredient, setCustomIngredient] = useState("");
  const [customDish, setCustomDish] = useState("");
  const [customSplurge, setCustomSplurge] = useState("");
  const [draft, setDraft] = useState<OnboardingDraft>(DEFAULT_DRAFT);

  // Lock body scroll & Escape key when open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  // Hydrate saved step & draft from Django on open
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setStepError(null);

    setDraft((prev) => ({
      ...prev,
      name: prev.name || user?.name || "",
      email: prev.email || user?.email || "",
      householdServings: user?.household_servings || prev.householdServings,
    }));

    apiFetch<{
      onboarding_step: number;
      onboarding_completed: boolean;
      draft: Partial<OnboardingDraft>;
    }>("/auth/onboarding/status/")
      .then((res) => {
        if (!active) return;
        setDraft((prev) => ({ ...prev, ...res.draft }));
        if (res.onboarding_step > 0 && res.onboarding_step < TOTAL_STEPS) {
          setStep(res.onboarding_step + 1);
        } else {
          setStep(1);
        }
      })
      .catch(() => {
        // Fallback silently if offline
      });

    return () => {
      active = false;
    };
  }, [isOpen, user?.id, user?.name, user?.email, user?.household_servings]);

  const metrics = useMemo(() => computeMetrics(draft), [draft]);

  if (!isOpen) return null;

  const toggleItem = (
    field:
      | "cuisines"
      | "allergies"
      | "dislikedIngredients"
      | "excludedDishes"
      | "favoriteSplurges",
    value: string
  ) => {
    setStepError(null);
    setDraft((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((item) => item !== value)
          : [...prev[field], value],
      };
    });
  };

  const addCustomTag = (
    field: "dislikedIngredients" | "excludedDishes" | "favoriteSplurges",
    value: string,
    clear: () => void
  ) => {
    const clean = value.trim();
    if (!clean) return;
    if (!draft[field].includes(clean)) {
      setDraft((prev) => ({ ...prev, [field]: [...prev[field], clean] }));
    }
    clear();
  };

  const handleNext = async () => {
    setStepError(null);

    if (step === 1) {
      if (draft.name.trim().length < 2) {
        setStepError("Please enter your name.");
        return;
      }
      if (draft.age < 14 || draft.age > 90) {
        setStepError("Age should be between 14 and 90.");
        return;
      }
      if (draft.heightCm < 100 || draft.heightCm > 250) {
        setStepError("Height should be between 100 cm and 250 cm.");
        return;
      }
      if (draft.currentWeightKg < 30 || draft.currentWeightKg > 300) {
        setStepError("Current weight should be between 30 kg and 300 kg.");
        return;
      }
      if (draft.targetWeightKg < 30 || draft.targetWeightKg > 300) {
        setStepError("Target weight should be between 30 kg and 300 kg.");
        return;
      }
    }

    if (step === 5 && draft.cuisines.length === 0) {
      setStepError("Pick at least one cuisine category to build your plan.");
      return;
    }

    setSaving(true);
    try {
      await apiFetch("/auth/onboarding/step/", {
        method: "PATCH",
        body: JSON.stringify(toApiPayload(draft, step)),
      });
      setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
    } catch (err) {
      setStepError(
        err instanceof ApiError ? err.message : "Could not save progress. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleFinish = async () => {
    setStepError(null);
    setSaving(true);

    try {
      const res = await apiFetch<{ user: AuthUser }>("/auth/onboarding/complete/", {
        method: "POST",
        body: JSON.stringify(toApiPayload(draft, TOTAL_STEPS)),
      });

      window.localStorage.setItem(
        "headchef_onboarding_data",
        JSON.stringify({ ...draft, computed: metrics })
      );

      onCompleted(res.user);
      onClose();
      router.push("/home");
    } catch (err) {
      setStepError(
        err instanceof ApiError ? err.message : "Failed to complete setup. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
    >
      <section className="hc-card flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden">
        {/* Sticky Modal Header & Progress Bar */}
        <div className="shrink-0 border-b border-border bg-surface px-5 pt-4 pb-4 sm:px-7">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-xl bg-logo-pill px-2.5 py-1 shadow-pill">
              <Image
                src="/logo.png"
                alt="HeadChef"
                width={84}
                height={36}
                className="h-auto w-20 object-contain"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="hc-nums text-xs font-extrabold tracking-wider uppercase text-ink-secondary">
                Step {step} of {TOTAL_STEPS}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close setup modal"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-brand transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Scrollable Step Content */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          {/* STEP 1: Basic Details & Biometrics */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 id="onboarding-modal-title" className="hc-heading text-3xl text-ink">
                  Tell Us About You
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  We&apos;ll calculate your BMI and calorie needs quietly in the background.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Your name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full rounded-xl border border-border bg-surface-muted/60 px-4 py-3 text-sm font-semibold text-ink focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(["MALE", "FEMALE"] as Sex[]).map((sex) => (
                  <button
                    key={sex}
                    type="button"
                    onClick={() => setDraft({ ...draft, sex })}
                    className={`rounded-xl border py-3 text-sm font-bold transition-all ${
                      draft.sex === sex
                        ? "border-brand bg-brand-soft text-brand-soft-foreground"
                        : "border-border bg-surface-muted/40 text-ink-secondary"
                    }`}
                  >
                    {sex === "MALE" ? "Male" : "Female"}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary">
                    Age (years)
                  </label>
                  <input
                    type="number"
                    min={14}
                    max={90}
                    value={draft.age || ""}
                    onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) })}
                    className="hc-nums w-full rounded-xl border border-border bg-surface-muted/60 px-4 py-3 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={250}
                    value={draft.heightCm || ""}
                    onChange={(e) => setDraft({ ...draft, heightCm: Number(e.target.value) })}
                    className="hc-nums w-full rounded-xl border border-border bg-surface-muted/60 px-4 py-3 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary">
                    Current Weight (kg)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={300}
                    value={draft.currentWeightKg || ""}
                    onChange={(e) =>
                      setDraft({ ...draft, currentWeightKg: Number(e.target.value) })
                    }
                    className="hc-nums w-full rounded-xl border border-border bg-surface-muted/60 px-4 py-3 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary">
                    Target Weight (kg)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={300}
                    value={draft.targetWeightKg || ""}
                    onChange={(e) =>
                      setDraft({ ...draft, targetWeightKg: Number(e.target.value) })
                    }
                    className="hc-nums w-full rounded-xl border border-border bg-surface-muted/60 px-4 py-3 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Goal & Activity Level */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 id="onboarding-modal-title" className="hc-heading text-3xl text-ink">
                  Your Goal &amp; Routine
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Sets your daily energy target and safe calorie floor.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: "CUT", label: "Fat Loss", sub: "Steady deficit" },
                  { id: "MAINTAIN", label: "Maintain", sub: "Stay balanced" },
                  { id: "BULK", label: "Muscle Gain", sub: "Lean surplus" },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, goalType: g.id as GoalType })}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      draft.goalType === g.id
                        ? "border-brand bg-brand-soft"
                        : "border-border bg-surface-muted/40"
                    }`}
                  >
                    <p className="text-sm font-extrabold text-ink">{g.label}</p>
                    <p className="text-xs text-ink-secondary">{g.sub}</p>
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase text-ink-secondary">
                  Daily Activity Level
                </p>
                {ACTIVITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft({ ...draft, activityMultiplier: opt.value })}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                      draft.activityMultiplier === opt.value
                        ? "border-brand bg-brand-soft/70"
                        : "border-border bg-surface-muted/40"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-ink">{opt.label}</p>
                      <p className="text-xs text-ink-secondary">{opt.desc}</p>
                    </div>
                    {draft.activityMultiplier === opt.value && (
                      <Check className="h-4 w-4 text-brand" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: Meal Structure & Portions */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 id="onboarding-modal-title" className="hc-heading text-3xl text-ink">
                  Meals &amp; Portions
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Cook Mode scales ingredients for your kitchen while logging only your personal
                  portion.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase text-ink-secondary">Meals Per Day</p>
                <div className="grid grid-cols-2 gap-3">
                  {MEAL_PATTERNS.map((pattern) => {
                    const active = draft.mealSlots.join(",") === pattern.slots.join(",");
                    return (
                      <button
                        key={pattern.label}
                        type="button"
                        onClick={() => setDraft({ ...draft, mealSlots: pattern.slots })}
                        className={`rounded-xl border p-3.5 text-left transition-all ${
                          active
                            ? "border-brand bg-brand-soft"
                            : "border-border bg-surface-muted/40"
                        }`}
                      >
                        <p className="text-sm font-bold text-ink">{pattern.label}</p>
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          {pattern.slots.length} slots/day
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">
                  How many people do you usually cook for?
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setDraft({ ...draft, householdServings: count })}
                      className={`hc-nums rounded-xl border py-3 text-sm font-extrabold transition-all ${
                        draft.householdServings === count
                          ? "border-brand bg-brand text-brand-foreground"
                          : "border-border bg-surface-muted/40 text-ink"
                      }`}
                    >
                      {count === 5 ? "5+" : count}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Diet Type & Cooking Priority */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 id="onboarding-modal-title" className="hc-heading text-3xl text-ink">
                  Diet &amp; Cooking Style
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Choose between high-efficiency repetitive meals or tastier daily variety.
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">
                  Dietary Preference
                </p>
                <div className="flex flex-wrap gap-2">
                  {DIET_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDraft({ ...draft, dietType: type })}
                      className={`rounded-full border px-4 py-2 text-xs font-bold transition-all ${
                        draft.dietType === type
                          ? "border-brand bg-brand text-brand-foreground"
                          : "border-border bg-surface-muted/50 text-ink"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase text-ink-secondary">
                  Meal Plan Priority
                </p>
                {[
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
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, planningMode: mode.id as PlanningMode })
                    }
                    className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                      draft.planningMode === mode.id
                        ? "border-brand bg-brand-soft/80"
                        : "border-border bg-surface-muted/40"
                    }`}
                  >
                    <p className="text-sm font-extrabold text-ink">{mode.title}</p>
                    <p className="mt-0.5 text-xs text-ink-secondary">{mode.desc}</p>
                  </button>
                ))}
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span className="uppercase text-ink-secondary">Max Weekday Prep Time</span>
                  <span className="hc-nums text-brand">{draft.maxWeekdayPrepMins} mins</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={draft.maxWeekdayPrepMins}
                  onChange={(e) =>
                    setDraft({ ...draft, maxWeekdayPrepMins: Number(e.target.value) })
                  }
                  className="w-full accent-brand"
                />
              </div>
            </div>
          )}

          {/* STEP 5: Cuisine Categories */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 id="onboarding-modal-title" className="hc-heading text-3xl text-ink">
                  Cuisines You Enjoy
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Pick at least 2 categories so your meal plan stays interesting.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {CUISINE_OPTIONS.map((cuisine) => {
                  const selected = draft.cuisines.includes(cuisine);
                  return (
                    <button
                      key={cuisine}
                      type="button"
                      onClick={() => toggleItem("cuisines", cuisine)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm font-bold transition-all ${
                        selected
                          ? "border-brand bg-brand-soft text-ink"
                          : "border-border bg-surface-muted/40 text-ink-secondary"
                      }`}
                    >
                      <span>{cuisine}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-brand" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 6: Allergies, Disliked Ingredients & Excluded Dishes */}
          {step === 6 && (
            <div className="space-y-5">
              <div>
                <h2 id="onboarding-modal-title" className="hc-heading text-3xl text-ink">
                  Anything to Skip?
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Allergies are hard-blocked; disliked ingredients &amp; dishes stay out of your
                  plans.
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase text-status-overflow">
                  Allergies (Hard Filter)
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALLERGY_OPTIONS.map((item) => {
                    const active = draft.allergies.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem("allergies", item)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                          active
                            ? "border-status-overflow bg-status-overflow-soft text-status-overflow"
                            : "border-border bg-surface-muted/50 text-ink"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">
                  Disliked Ingredients
                </p>
                <div className="mb-2.5 flex flex-wrap gap-2">
                  {COMMON_DISLIKES.map((item) => {
                    const active = draft.dislikedIngredients.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem("dislikedIngredients", item)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                          active
                            ? "border-brand bg-brand-soft text-ink"
                            : "border-border bg-surface-muted/50 text-ink-secondary"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add ingredient (e.g. Bottle gourd)"
                    value={customIngredient}
                    onChange={(e) => setCustomIngredient(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      (e.preventDefault(),
                      addCustomTag("dislikedIngredients", customIngredient, () =>
                        setCustomIngredient("")
                      ))
                    }
                    className="flex-1 rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustomTag("dislikedIngredients", customIngredient, () =>
                        setCustomIngredient("")
                      )
                    }
                    className="rounded-xl bg-surface-muted px-3 text-ink hover:bg-brand-soft"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">
                  Dishes You Never Want
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Upma, Oats Khichdi"
                    value={customDish}
                    onChange={(e) => setCustomDish(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      (e.preventDefault(),
                      addCustomTag("excludedDishes", customDish, () => setCustomDish("")))
                    }
                    className="flex-1 rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustomTag("excludedDishes", customDish, () => setCustomDish(""))
                    }
                    className="rounded-xl bg-surface-muted px-3 text-ink hover:bg-brand-soft"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {draft.excludedDishes.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {draft.excludedDishes.map((dish) => (
                      <span
                        key={dish}
                        className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-ink"
                      >
                        {dish}
                        <button
                          type="button"
                          onClick={() => toggleItem("excludedDishes", dish)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 7: Plan Cycle, High-Calorie Favourites & Reminders */}
          {step === 7 && (
            <div className="space-y-6">
              <div>
                <h2 id="onboarding-modal-title" className="hc-heading text-3xl text-ink">
                  Cycle, Favourites &amp; Nudges
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Add favourite high-calorie foods—we&apos;ll balance other meals automatically.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(["WEEKLY", "MONTHLY"] as PlanCycle[]).map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setDraft({ ...draft, planCycle: cycle })}
                    className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left ${
                      draft.planCycle === cycle
                        ? "border-brand bg-brand-soft"
                        : "border-border bg-surface-muted/40"
                    }`}
                  >
                    <CalendarRange className="h-4 w-4 text-brand" />
                    <div>
                      <p className="text-sm font-extrabold text-ink">
                        {cycle === "WEEKLY" ? "Weekly Plan" : "Monthly Plan"}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {cycle === "WEEKLY" ? "7-day calorie pool" : "30-day calorie pool"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase text-status-splurge">
                  Pin High-Calorie Favourites (Optional)
                </p>
                <div className="mb-2.5 flex flex-wrap gap-2">
                  {SAMPLE_SPLURGES.map((food) => {
                    const active = draft.favoriteSplurges.includes(food);
                    return (
                      <button
                        key={food}
                        type="button"
                        onClick={() => toggleItem("favoriteSplurges", food)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                          active
                            ? "border-status-splurge bg-status-splurge-soft text-status-splurge"
                            : "border-border bg-surface-muted/50 text-ink-secondary"
                        }`}
                      >
                        {food}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add your own splurge food..."
                    value={customSplurge}
                    onChange={(e) => setCustomSplurge(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      (e.preventDefault(),
                      addCustomTag("favoriteSplurges", customSplurge, () =>
                        setCustomSplurge("")
                      ))
                    }
                    className="flex-1 rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustomTag("favoriteSplurges", customSplurge, () =>
                        setCustomSplurge("")
                      )
                    }
                    className="rounded-xl bg-surface-muted px-3 text-ink hover:bg-brand-soft"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-border bg-surface-muted/40 p-4">
                <label className="flex items-center justify-between text-sm font-bold text-ink">
                  <span className="inline-flex items-center gap-2">
                    <Bell className="h-4 w-4 text-brand" />
                    Daily meal &amp; water reminders
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.enableReminders}
                    onChange={(e) =>
                      setDraft({ ...draft, enableReminders: e.target.checked })
                    }
                    className="h-4 w-4 accent-brand"
                  />
                </label>
                <label className="flex items-center justify-between text-sm font-bold text-ink">
                  <span className="inline-flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-brand" />
                    Night-before soak / marinate alerts
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.enablePrePrepAlerts}
                    onChange={(e) =>
                      setDraft({ ...draft, enablePrePrepAlerts: e.target.checked })
                    }
                    className="h-4 w-4 accent-brand"
                  />
                </label>
              </div>
            </div>
          )}

          {/* STEP 8: Calculated Blueprint Summary */}
          {step === 8 && (
            <div className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-macro-protein-soft px-3 py-1 text-xs font-bold text-macro-protein">
                  <Sparkles className="h-3.5 w-3.5" />
                  Ready to Cook
                </span>
                <h2 id="onboarding-modal-title" className="hc-heading mt-2 text-3xl text-ink">
                  {draft.name ? `${draft.name}'s` : "Your"} Fitness Blueprint
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Calculated from your details—everything stays editable later.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-brand-soft/70 p-4">
                  <p className="text-xs font-bold uppercase text-ink-secondary">
                    Daily Target
                  </p>
                  <p className="hc-nums mt-1 text-2xl font-extrabold text-ink">
                    {metrics.dailyCalories}{" "}
                    <span className="text-xs font-bold">kcal</span>
                  </p>
                  <p className="hc-nums mt-0.5 text-xs font-semibold text-ink-secondary">
                    Safe floor: {metrics.minSafeDaily} kcal
                  </p>
                </div>

                <div className="rounded-2xl bg-surface-muted p-4">
                  <p className="text-xs font-bold uppercase text-ink-secondary">BMI Score</p>
                  <p className="hc-nums mt-1 text-2xl font-extrabold text-ink">
                    {metrics.bmi}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-macro-protein">
                    {metrics.bmiCategory}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-border bg-surface-muted/40 px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <Flame className="h-5 w-5 text-brand" />
                  <div>
                    <p className="text-xs font-bold uppercase text-ink-secondary">
                      {draft.planCycle === "WEEKLY" ? "7-Day" : "30-Day"} Calorie Pool
                    </p>
                    <p className="hc-nums text-base font-extrabold text-ink">
                      {metrics.cycleCalories.toLocaleString("en-IN")} kcal total
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-status-splurge-soft px-3 py-1 text-xs font-bold text-status-splurge">
                  {draft.favoriteSplurges.length} splurges saved
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-macro-protein-soft p-3">
                  <p className="text-xs font-bold text-macro-protein">Protein</p>
                  <p className="hc-nums text-lg font-extrabold text-ink">
                    {metrics.proteinG}g
                  </p>
                </div>
                <div className="rounded-xl bg-macro-carbs-soft p-3">
                  <p className="text-xs font-bold text-macro-carbs">Carbs</p>
                  <p className="hc-nums text-lg font-extrabold text-ink">
                    {metrics.carbsG}g
                  </p>
                </div>
                <div className="rounded-xl bg-macro-fat-soft p-3">
                  <p className="text-xs font-bold text-macro-fat">Fat</p>
                  <p className="hc-nums text-lg font-extrabold text-ink">
                    {metrics.fatG}g
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs font-bold text-ink-secondary">
                <span className="rounded-full bg-surface-muted px-3 py-1">
                  {draft.dietType}
                </span>
                <span className="rounded-full bg-surface-muted px-3 py-1">
                  {draft.planningMode.replace("_", " ")}
                </span>
                <span className="rounded-full bg-surface-muted px-3 py-1">
                  {draft.mealSlots.length} meals/day &middot; Cooks for {draft.householdServings}
                </span>
                <span className="rounded-full bg-surface-muted px-3 py-1">
                  {draft.cuisines.length} cuisines
                </span>
              </div>
            </div>
          )}

          {stepError && (
            <p className="mt-4 rounded-xl bg-status-overflow-soft px-3.5 py-2.5 text-xs font-bold text-status-overflow">
              {stepError}
            </p>
          )}
        </div>

        {/* Sticky Modal Footer Navigation */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-surface px-5 py-4 sm:px-7">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setStepError(null);
              if (step === 1) {
                onClose();
              } else {
                setStep((prev) => prev - 1);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold text-ink-secondary hover:bg-surface-muted hover:text-ink disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4" />
            {step === 1 ? "Later" : "Back"}
          </button>

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              disabled={saving}
              onClick={handleNext}
              className="hc-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="hc-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Building Plan...
                </>
              ) : (
                <>
                  Build Plan &amp; Go Home
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}   