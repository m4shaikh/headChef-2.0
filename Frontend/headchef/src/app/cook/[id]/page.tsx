"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Users,
} from "lucide-react";

type MacroRole = "PROTEIN" | "CARB" | "FAT" | "SEASONING";

interface RecipeIngredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  macroRole: MacroRole;
  isDiscrete?: boolean; // e.g., whole chillies/eggs don't scale to 0.83
}

interface RecipeStep {
  stepNumber: number;
  title: string;
  instruction: string;
  heatLevel?: "LOW" | "MEDIUM" | "HIGH" | "OFF";
  timerSeconds?: number;
  timerLabel?: string;
  chefTip?: string;
}

interface CookRecipe {
  id: string;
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

const MOCK_RECIPES: Record<string, CookRecipe> = {
  "rec-dal-rice": {
    id: "rec-dal-rice",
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
      { id: "i6", name: "Garlic Cloves (finely chopped)", quantity: 3, unit: "pcs", macroRole: "SEASONING", isDiscrete: true },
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
  "rec-besan-chilla": {
    id: "rec-besan-chilla",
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

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatQty(val: number): string {
  if (Number.isInteger(val)) return String(val);
  return String(Number(val.toFixed(1)));
}

function CookModeContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const recipe = MOCK_RECIPES[params.id] ?? MOCK_RECIPES["rec-dal-rice"];
  const slotId = searchParams.get("slot");
  const initialPlanScale = Number(searchParams.get("scale") || "1") || 1;
  const initialServings = Number(searchParams.get("servings") || "1") || 1;

  const [phase, setPhase] = useState<"PREP" | "COOK" | "COMPLETE">("PREP");
  const [householdServings, setHouseholdServings] = useState(
    Math.min(6, Math.max(1, initialServings))
  );
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [eatenFraction, setEatenFraction] = useState(1.0);

  // Per-step countdown timer state (allows running a timer while peeking at next steps)
  const [timers, setTimers] = useState<Record<number, { remaining: number; running: boolean }>>(
    () => {
      const init: Record<number, { remaining: number; running: boolean }> = {};
      recipe.steps.forEach((s) => {
        if (s.timerSeconds) {
          init[s.stepNumber] = { remaining: s.timerSeconds, running: false };
        }
      });
      return init;
    }
  );

  // Tick any active timers every second
  useEffect(() => {
    const hasRunning = Object.values(timers).some((t) => t.running && t.remaining > 0);
    if (!hasRunning) return;

    const interval = setInterval(() => {
      setTimers((prev) => {
        const next = { ...prev };
        let changed = false;
        Object.keys(next).forEach((key) => {
          const stepNum = Number(key);
          const item = next[stepNum];
          if (item.running && item.remaining > 0) {
            next[stepNum] = {
              remaining: item.remaining - 1,
              running: item.remaining - 1 > 0,
            };
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timers]);

  // Smart ingredient scaling: if calorie-banked (< 1.0), trim CARB/FAT while keeping PROTEIN anchored at 1.0
  const scaledIngredients = useMemo(() => {
    return recipe.ingredients.map((ing) => {
      const personalFactor =
        initialPlanScale < 1 && (ing.macroRole === "CARB" || ing.macroRole === "FAT")
          ? initialPlanScale
          : 1;
      const raw = ing.quantity * personalFactor * householdServings;
      const finalQty = ing.isDiscrete ? Math.max(1, Math.round(raw)) : raw;
      return {
        ...ing,
        scaledQty: finalQty,
        wasTrimmed: personalFactor < 1,
      };
    });
  }, [recipe.ingredients, initialPlanScale, householdServings]);

  // Personal logged macros (never multiplied by householdServings)
  const personalNutrition = useMemo(() => {
    const carbFatFactor = initialPlanScale < 1 ? initialPlanScale : 1;
    const proteinG = Math.round(recipe.baseProteinG * eatenFraction);
    const carbsG = Math.round(recipe.baseCarbsG * carbFatFactor * eatenFraction);
    const fatG = Math.round(recipe.baseFatG * carbFatFactor * eatenFraction);
    const calories = Math.round(
      (proteinG * 4 + carbsG * 4 + fatG * 9) || recipe.baseCalories * eatenFraction
    );
    return { calories, proteinG, carbsG, fatG };
  }, [recipe, initialPlanScale, eatenFraction]);

  const currentStep = recipe.steps[currentStepIdx];
  const currentTimer = currentStep.timerSeconds ? timers[currentStep.stepNumber] : undefined;

  // Detect any running timer on a DIFFERENT step so we can pin a floating bar
  const backgroundTimerStep = recipe.steps.find(
    (s) =>
      s.stepNumber !== currentStep.stepNumber &&
      timers[s.stepNumber]?.running &&
      timers[s.stepNumber]?.remaining > 0
  );

  const toggleIngredient = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleTimer = (stepNum: number) => {
    setTimers((prev) => ({
      ...prev,
      [stepNum]: { ...prev[stepNum], running: !prev[stepNum].running },
    }));
  };

  const resetTimer = (stepNum: number, defaultSec: number) => {
    setTimers((prev) => ({
      ...prev,
      [stepNum]: { remaining: defaultSec, running: false },
    }));
  };

  const addSeconds = (stepNum: number, extra: number) => {
    setTimers((prev) => ({
      ...prev,
      [stepNum]: { ...prev[stepNum], remaining: prev[stepNum].remaining + extra },
    }));
  };

  return (
    <main className="min-h-screen bg-canvas px-4 py-6 pb-28 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Compact Back Header (No Navbar) */}
        <header className="flex items-center justify-between gap-3">
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 rounded-xl bg-surface px-3.5 py-2 text-xs font-bold text-ink-secondary shadow-sm hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Exit Cook Mode
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-extrabold text-brand-soft-foreground">
            <Clock className="h-3.5 w-3.5 text-brand" />
            {recipe.prepMins + recipe.cookMins} mins total
          </span>
        </header>

        {/* Floating Background Timer Strip (if cooking another step simultaneously) */}
        {phase === "COOK" && backgroundTimerStep && (
          <button
            type="button"
            onClick={() => setCurrentStepIdx(backgroundTimerStep.stepNumber - 1)}
            className="flex w-full items-center justify-between rounded-2xl border border-brand bg-brand-soft px-4 py-3 text-left shadow-card"
          >
            <span className="inline-flex items-center gap-2 text-xs font-extrabold text-ink">
              <Timer className="h-4 w-4 animate-pulse text-brand" />
              Step {backgroundTimerStep.stepNumber}: {backgroundTimerStep.timerLabel}
            </span>
            <span className="hc-nums font-mono text-base font-bold text-brand">
              {formatTime(timers[backgroundTimerStep.stepNumber].remaining)}
            </span>
          </button>
        )}

        {/* ================================================================
            PHASE 1: SCALED PREP & INGREDIENTS CHECKLIST
           ================================================================ */}
        {phase === "PREP" && (
          <section className="space-y-5">
            <div className="hc-card p-6">
              <p className="text-xs font-extrabold uppercase tracking-wider text-brand">
                {recipe.cuisine} · {slotId ? "Planned Meal Slot" : "Standalone Recipe"}
              </p>
              <h1 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">
                {recipe.title}
              </h1>

              {/* Per-Portion Macros */}
              <div className="hc-nums mt-4 flex flex-wrap items-center gap-3 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2.5 py-1 text-ink">
                  <Flame className="h-3.5 w-3.5 text-brand" />
                  {personalNutrition.calories} kcal / your portion
                </span>
                <span className="rounded-lg bg-macro-protein-soft px-2.5 py-1 text-macro-protein">
                  {personalNutrition.proteinG}g P
                </span>
                <span className="rounded-lg bg-macro-carbs-soft px-2.5 py-1 text-macro-carbs">
                  {personalNutrition.carbsG}g C
                </span>
                <span className="rounded-lg bg-macro-fat-soft px-2.5 py-1 text-macro-fat">
                  {personalNutrition.fatG}g F
                </span>
              </div>

              {/* Calorie Banking Info Pill */}
              {initialPlanScale < 1 && (
                <div className="mt-4 rounded-xl bg-status-balanced-soft px-3.5 py-2.5 text-xs font-bold text-status-balanced">
                  Calorie Banking active: Carbs &amp; fats auto-scaled to {initialPlanScale}x while
                  protein stays anchored at 1.0x.
                </div>
              )}

              {/* Household Servings Scaler */}
              <div className="mt-5 flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-brand" />
                  <div>
                    <p className="text-xs font-extrabold text-ink">Cooking For</p>
                    <p className="text-[11px] font-semibold text-ink-secondary">
                      Scales pan quantities only
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setHouseholdServings((s) => Math.max(1, s - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="hc-nums w-6 text-center text-sm font-extrabold text-ink">
                    {householdServings}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHouseholdServings((s) => Math.min(6, s + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Checkable Ingredients List */}
            <div className="hc-card p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="hc-heading text-2xl text-ink">Prep Checklist</h2>
                <span className="hc-nums text-xs font-bold text-ink-secondary">
                  {checkedIds.length}/{scaledIngredients.length} ready
                </span>
              </div>

              <ul className="space-y-2.5">
                {scaledIngredients.map((ing) => {
                  const checked = checkedIds.includes(ing.id);
                  return (
                    <li key={ing.id}>
                      <button
                        type="button"
                        onClick={() => toggleIngredient(ing.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                          checked
                            ? "border-status-safe bg-status-safe-soft/50 opacity-75"
                            : "border-border bg-surface-muted/30 hover:border-border-strong"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                              checked
                                ? "border-status-safe bg-status-safe text-white"
                                : "border-border-strong bg-surface"
                            }`}
                          >
                            {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <span
                            className={`text-sm font-bold ${
                              checked ? "text-ink-secondary line-through" : "text-ink"
                            }`}
                          >
                            {ing.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {ing.wasTrimmed && (
                            <span className="rounded bg-status-balanced-soft px-1.5 py-0.5 text-[10px] font-extrabold text-status-balanced">
                              {initialPlanScale}x
                            </span>
                          )}
                          <span className="hc-nums text-sm font-extrabold text-ink">
                            {formatQty(ing.scaledQty)} {ing.unit}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Sticky Bottom Start CTA */}
            <div className="fixed right-0 bottom-0 left-0 border-t border-border bg-surface/95 p-4 backdrop-blur-sm">
              <div className="mx-auto max-w-2xl">
                <button
                  type="button"
                  onClick={() => setPhase("COOK")}
                  className="hc-btn-primary flex h-14 w-full items-center justify-center gap-2 text-base"
                >
                  <ChefHat className="h-5 w-5" />
                  Start Guided Cooking ({recipe.steps.length} Steps)
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            PHASE 2: GUIDED STEP-BY-STEP COOK MODE + TIMERS
           ================================================================ */}
        {phase === "COOK" && (
          <section className="space-y-5">
            {/* Step Progress Dots */}
            <div className="flex items-center gap-2">
              {recipe.steps.map((s, idx) => (
                <button
                  key={s.stepNumber}
                  type="button"
                  onClick={() => setCurrentStepIdx(idx)}
                  aria-label={`Go to step ${s.stepNumber}`}
                  className={`h-2.5 flex-1 rounded-full transition-all ${
                    idx < currentStepIdx
                      ? "bg-status-safe"
                      : idx === currentStepIdx
                        ? "bg-brand"
                        : "bg-surface-muted"
                  }`}
                />
              ))}
            </div>

            {/* Active Step Card */}
            <div className="hc-card p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="hc-nums rounded-full bg-brand-soft px-3 py-1 text-xs font-extrabold text-brand-soft-foreground">
                  Step {currentStep.stepNumber} of {recipe.steps.length}
                </span>
                {currentStep.heatLevel && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1 text-xs font-extrabold text-ink-secondary">
                    <Flame className="h-3.5 w-3.5 text-brand" />
                    Heat: {currentStep.heatLevel}
                  </span>
                )}
              </div>

              <h1 className="hc-heading mt-4 text-3xl text-ink sm:text-4xl">
                {currentStep.title}
              </h1>

              <p className="mt-4 text-lg leading-relaxed font-semibold text-ink sm:text-xl">
                {currentStep.instruction}
              </p>

              {currentStep.chefTip && (
                <div className="mt-5 rounded-2xl border border-border bg-surface-muted/50 px-4 py-3 text-xs font-bold text-ink-secondary">
                  Chef Tip: {currentStep.chefTip}
                </div>
              )}

              {/* Built-in Step Timer Block */}
              {currentStep.timerSeconds && currentTimer && (
                <div className="mt-6 rounded-2xl border-2 border-brand/30 bg-surface-muted/40 p-5 text-center">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-ink-secondary">
                    {currentStep.timerLabel || "Step Timer"}
                  </p>

                  <p
                    className={`hc-nums mt-2 font-mono text-5xl font-bold ${
                      currentTimer.remaining === 0 ? "text-status-safe" : "text-ink"
                    }`}
                  >
                    {currentTimer.remaining === 0 ? "DONE!" : formatTime(currentTimer.remaining)}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleTimer(currentStep.stepNumber)}
                      disabled={currentTimer.remaining === 0}
                      className="hc-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
                    >
                      {currentTimer.running ? (
                        <>
                          <Pause className="h-4 w-4" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          Start Timer
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => addSeconds(currentStep.stepNumber, 30)}
                      className="rounded-xl border border-border bg-surface px-3.5 py-3 text-xs font-extrabold text-ink hover:bg-surface-muted"
                    >
                      +30s
                    </button>

                    <button
                      type="button"
                      onClick={() => resetTimer(currentStep.stepNumber, currentStep.timerSeconds!)}
                      className="rounded-xl border border-border bg-surface p-3 text-ink-secondary hover:text-ink"
                      aria-label="Reset timer"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Oversized Thumb-Friendly Bottom Controls */}
            <div className="fixed right-0 bottom-0 left-0 border-t border-border bg-surface/95 p-4 backdrop-blur-sm">
              <div className="mx-auto flex max-w-2xl items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    currentStepIdx === 0
                      ? setPhase("PREP")
                      : setCurrentStepIdx((i) => i - 1)
                  }
                  className="flex h-14 items-center justify-center gap-1.5 rounded-[var(--radius-button)] border border-border-strong bg-surface px-5 text-sm font-extrabold text-ink"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {currentStepIdx === 0 ? "Prep" : "Prev"}
                </button>

                {currentStepIdx < recipe.steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentStepIdx((i) => i + 1)}
                    className="hc-btn-primary flex h-14 flex-1 items-center justify-center gap-2 text-base"
                  >
                    Next Step
                    <ArrowRight className="h-5 w-5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhase("COMPLETE")}
                    className="hc-btn-primary flex h-14 flex-1 items-center justify-center gap-2 text-base"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    Finish Cooking
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            PHASE 3: COOK-TO-LOG COMPLETION
           ================================================================ */}
        {phase === "COMPLETE" && (
          <section className="hc-card p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-status-safe-soft text-status-safe">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <h1 className="hc-heading mt-4 text-4xl text-ink">Meal Ready!</h1>
            <p className="mt-1 text-sm font-semibold text-ink-secondary">
              {slotId
                ? "Confirm how much of your personal portion you ate to update your calorie pool."
                : "Great cook! Want to log this meal to today's nutrition tracker?"}
            </p>

            {/* Portion Eaten Selector */}
            <div className="mt-6">
              <p className="mb-2 text-xs font-bold uppercase text-ink-secondary">
                Portion You Ate
              </p>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: "Half (0.5x)", value: 0.5 },
                  { label: "Most (0.75x)", value: 0.75 },
                  { label: "All (1x)", value: 1.0 },
                  { label: "Extra (1.25x)", value: 1.25 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setEatenFraction(opt.value)}
                    className={`rounded-xl border py-2.5 text-xs font-extrabold transition-all ${
                      eatenFraction === opt.value
                        ? "border-brand bg-brand-soft text-ink"
                        : "border-border bg-surface-muted/40 text-ink-secondary"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Exact Logged Summary */}
            <div className="hc-nums mt-5 grid grid-cols-4 gap-2 rounded-2xl bg-surface-muted/50 p-4">
              <div>
                <p className="text-[11px] font-bold text-ink-secondary">Calories</p>
                <p className="text-lg font-extrabold text-ink">{personalNutrition.calories}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-macro-protein">Protein</p>
                <p className="text-lg font-extrabold text-ink">{personalNutrition.proteinG}g</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-macro-carbs">Carbs</p>
                <p className="text-lg font-extrabold text-ink">{personalNutrition.carbsG}g</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-macro-fat">Fat</p>
                <p className="text-lg font-extrabold text-ink">{personalNutrition.fatG}g</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => router.push("/home")}
                className="hc-btn-primary flex-1 py-3.5 text-sm"
              >
                {slotId ? "Log Meal & Back to Home" : "Log to Today's Budget"}
              </button>
              {!slotId && (
                <button
                  type="button"
                  onClick={() => router.push("/home")}
                  className="rounded-[var(--radius-button)] border border-border px-5 py-3.5 text-sm font-bold text-ink-secondary hover:bg-surface-muted"
                >
                  Skip Logging
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default function CookModePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-bold text-ink-secondary">
          Loading Cook Mode...
        </div>
      }
    >
      <CookModeContent />
    </Suspense>
  );
}