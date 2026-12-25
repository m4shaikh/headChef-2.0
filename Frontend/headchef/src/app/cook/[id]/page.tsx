"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock, Flame } from "lucide-react";
import IngredientsPanel from "@/components/Cook/IngredientsPanel";
import StepCockpit from "@/components/Cook/StepCockpit";
import FinishCookModal from "@/components/Cook/FinishCookModal";
import {
  buildInitialTimers,
  clearPersistedTimers,
  getTimerStorageKey,
  loadPersistedTimers,
  resolveFallbackRecipe,
  savePersistedTimers,
} from "@/components/Cook/cookData";
import { apiFetch } from "@/lib/api";
import type { CookRecipe, StepTimerState } from "@/types/cook";

function CookModeContent() {
  const params = useParams<{ slug?: string; id?: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const recipeKey = params.slug ?? params.id ?? "";
  const slotId = searchParams.get("slot");
  const initialPlanScale = Number(searchParams.get("scale") || "1") || 1;
  const initialServings = Number(searchParams.get("servings") || "1") || 1;

  const [recipe, setRecipe] = useState<CookRecipe>(() =>
    resolveFallbackRecipe(recipeKey)
  );
  const [householdServings, setHouseholdServings] = useState(
    Math.min(6, Math.max(1, initialServings))
  );
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [mobileTab, setMobileTab] = useState<"STEPS" | "INGREDIENTS">("STEPS");
  const [finishOpen, setFinishOpen] = useState(false);
  const [eatenFraction, setEatenFraction] = useState(1.0);

  const storageKey = useMemo(
    () => getTimerStorageKey(recipeKey || recipe.slug, slotId),
    [recipeKey, recipe.slug, slotId]
  );

  // SSR-safe defaults; hydrated from localStorage right after mount
  const [timers, setTimers] = useState<Record<number, StepTimerState>>(() =>
    buildInitialTimers(resolveFallbackRecipe(recipeKey))
  );

  useEffect(() => {
    setTimers(loadPersistedTimers(storageKey, recipe));
  }, [storageKey, recipe]);

  // Hydrate recipe from Django when available without wiping persisted timers
  useEffect(() => {
    if (!recipeKey) return;
    let active = true;

    apiFetch<CookRecipe>(`/recipes/${recipeKey}/`)
      .then((live) => {
        if (!active || !live?.steps?.length) return;
        setRecipe(live);
        setTimers(loadPersistedTimers(storageKey, live));
        setCurrentStepIdx(0);
      })
      .catch(() => {
        // Keep local fallback until recipes are seeded in Postgres
      });

    return () => {
      active = false;
    };
  }, [recipeKey, storageKey]);

  const updateTimers = useCallback(
    (
      updater: (
        prev: Record<number, StepTimerState>
      ) => Record<number, StepTimerState>
    ) => {
      setTimers((prev) => {
        const next = updater(prev);
        savePersistedTimers(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const hasRunningTimers = useMemo(
    () => Object.values(timers).some((t) => t.running && t.endsAt !== null),
    [timers]
  );

  // Recompute remaining seconds from endsAt so reloads & background tabs stay accurate
  useEffect(() => {
    if (!hasRunningTimers) return;

    const interval = setInterval(() => {
      const now = Date.now();
      setTimers((prev) => {
        const next = { ...prev };
        let changed = false;
        let finishedAny = false;

        Object.keys(next).forEach((key) => {
          const stepNum = Number(key);
          const item = next[stepNum];
          if (item.running && item.endsAt) {
            const remaining = Math.max(0, Math.ceil((item.endsAt - now) / 1000));
            if (remaining !== item.remaining || remaining === 0) {
              next[stepNum] = {
                remaining,
                running: remaining > 0,
                endsAt: remaining > 0 ? item.endsAt : null,
              };
              changed = true;
              if (remaining === 0) finishedAny = true;
            }
          }
        });

        if (finishedAny) savePersistedTimers(storageKey, next);
        return changed ? next : prev;
      });
    }, 500);

    return () => clearInterval(interval);
  }, [hasRunningTimers, storageKey]);

  const scaledIngredients = useMemo(() => {
    return recipe.ingredients.map((ing) => {
      const personalFactor =
        initialPlanScale < 1 &&
        (ing.macroRole === "CARB" || ing.macroRole === "FAT")
          ? initialPlanScale
          : 1;
      const raw = ing.quantity * personalFactor * householdServings;
      const finalQty = ing.isDiscrete ? Math.max(1, Math.round(raw)) : raw;
      return { ...ing, scaledQty: finalQty, wasTrimmed: personalFactor < 1 };
    });
  }, [recipe.ingredients, initialPlanScale, householdServings]);

  const personalNutrition = useMemo(() => {
    const carbFatFactor = initialPlanScale < 1 ? initialPlanScale : 1;
    const proteinG = Math.round(recipe.baseProteinG * eatenFraction);
    const carbsG = Math.round(recipe.baseCarbsG * carbFatFactor * eatenFraction);
    const fatG = Math.round(recipe.baseFatG * carbFatFactor * eatenFraction);
    const calories = Math.round(
      proteinG * 4 + carbsG * 4 + fatG * 9 || recipe.baseCalories * eatenFraction
    );
    return { calories, proteinG, carbsG, fatG };
  }, [recipe, initialPlanScale, eatenFraction]);

  const toggleIngredient = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleTimer = (stepNum: number) => {
    updateTimers((prev) => {
      const current = prev[stepNum];
      if (!current) return prev;

      if (current.running) {
        const remaining = current.endsAt
          ? Math.max(0, Math.ceil((current.endsAt - Date.now()) / 1000))
          : current.remaining;
        return {
          ...prev,
          [stepNum]: { remaining, running: false, endsAt: null },
        };
      }

      if (current.remaining <= 0) return prev;
      return {
        ...prev,
        [stepNum]: {
          remaining: current.remaining,
          running: true,
          endsAt: Date.now() + current.remaining * 1000,
        },
      };
    });
  };

  const resetTimer = (stepNum: number, defaultSec: number) => {
    updateTimers((prev) => ({
      ...prev,
      [stepNum]: { remaining: defaultSec, running: false, endsAt: null },
    }));
  };

  const addSeconds = (stepNum: number, extra: number) => {
    updateTimers((prev) => {
      const current = prev[stepNum];
      if (!current) return prev;

      if (current.running && current.endsAt) {
        const nextEndsAt = current.endsAt + extra * 1000;
        const remaining = Math.max(0, Math.ceil((nextEndsAt - Date.now()) / 1000));
        return {
          ...prev,
          [stepNum]: { remaining, running: true, endsAt: nextEndsAt },
        };
      }

      return {
        ...prev,
        [stepNum]: {
          remaining: current.remaining + extra,
          running: false,
          endsAt: null,
        },
      };
    });
  };

  const handleConfirmLog = async () => {
    if (slotId) {
      await apiFetch(`/planner/slots/${slotId}/complete/`, {
        method: "POST",
        body: JSON.stringify({
          status: "COOKED",
          actual_eaten_fraction: eatenFraction,
        }),
      }).catch(() => {
        // Fallback if planner slot endpoint isn't wired yet
      });
    }
    clearPersistedTimers(storageKey);
    router.push(slotId ? "/planner" : "/home");
  };

  const handleSkipLog = () => {
    clearPersistedTimers(storageKey);
    router.push("/home");
  };

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink">
      {/* Compact Single-Row Kitchen Top Bar */}
      <header className="shrink-0 border-b border-border bg-surface px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={slotId ? "/planner" : "/home"}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-surface-muted/60 px-3 py-2 text-xs font-extrabold text-ink-secondary hover:border-brand hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" />
              Exit
            </Link>

            <div className="min-w-0">
              <h1 className="hc-heading truncate text-2xl text-ink sm:text-3xl">
                {recipe.title}
              </h1>
              <div className="hc-nums flex flex-wrap items-center gap-2 text-[11px] font-bold text-ink-secondary">
                <span className="text-brand">{recipe.cuisine}</span>
                <span>&middot;</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-brand" />
                  {recipe.prepMins + recipe.cookMins}m
                </span>
                <span>&middot;</span>
                <span className="inline-flex items-center gap-1 text-ink">
                  <Flame className="h-3 w-3 text-brand" />
                  {personalNutrition.calories} kcal
                </span>
                <span className="hidden text-macro-protein sm:inline">
                  {personalNutrition.proteinG}g P
                </span>
                <span className="hidden sm:inline">
                  {personalNutrition.carbsG}g C &middot; {personalNutrition.fatG}g F
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFinishOpen(true)}
            className="hc-btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
            Finish &amp; Log
          </button>
        </div>
      </header>

      {/* Mobile Panel Switcher */}
      <div className="shrink-0 border-b border-border bg-surface px-4 py-2 lg:hidden">
        <div className="grid grid-cols-2 rounded-xl bg-surface-muted p-1">
          <button
            type="button"
            onClick={() => setMobileTab("STEPS")}
            className={`rounded-lg py-1.5 text-xs font-extrabold ${
              mobileTab === "STEPS"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-secondary"
            }`}
          >
            Steps ({currentStepIdx + 1}/{recipe.steps.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("INGREDIENTS")}
            className={`rounded-lg py-1.5 text-xs font-extrabold ${
              mobileTab === "INGREDIENTS"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-secondary"
            }`}
          >
            Ingredients ({checkedIds.length}/{scaledIngredients.length})
          </button>
        </div>
      </div>

      {/* Main Split Workspace — Fills Remaining Viewport Height */}
      <div className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 grid-cols-1 gap-4 p-4 sm:px-6 lg:grid-cols-12">
        <div
          className={`min-h-0 lg:col-span-4 lg:block ${
            mobileTab === "INGREDIENTS" ? "block h-full" : "hidden"
          }`}
        >
          <IngredientsPanel
            ingredients={scaledIngredients}
            checkedIds={checkedIds}
            householdServings={householdServings}
            planScale={initialPlanScale}
            onServingsChange={setHouseholdServings}
            onToggleIngredient={toggleIngredient}
          />
        </div>

        <div
          className={`min-h-0 lg:col-span-8 lg:block ${
            mobileTab === "STEPS" ? "block h-full" : "hidden"
          }`}
        >
          <StepCockpit
            steps={recipe.steps}
            currentStepIdx={currentStepIdx}
            timers={timers}
            onSelectStep={setCurrentStepIdx}
            onToggleTimer={toggleTimer}
            onAddSeconds={addSeconds}
            onResetTimer={resetTimer}
            onFinish={() => setFinishOpen(true)}
          />
        </div>
      </div>

      <FinishCookModal
        isOpen={finishOpen}
        recipeTitle={recipe.title}
        slotId={slotId}
        eatenFraction={eatenFraction}
        nutrition={personalNutrition}
        onChangeFraction={setEatenFraction}
        onConfirmLog={handleConfirmLog}
        onSkip={handleSkipLog}
        onClose={() => setFinishOpen(false)}
      />
    </main>
  );
}

export default function CookModePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center bg-canvas text-sm font-bold text-ink-secondary">
          Loading Cook Mode...
        </div>
      }
    >
      <CookModeContent />
    </Suspense>
  );
}