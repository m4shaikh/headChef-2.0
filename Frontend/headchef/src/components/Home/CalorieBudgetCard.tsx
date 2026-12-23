"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import type { BudgetView, MealSlot, NutritionTargets } from "@/types/home";

interface CalorieBudgetCardProps {
  targets: NutritionTargets;
  slots: MealSlot[];
  splurgeApplied: boolean;
  onOpenSplurge: () => void;
}

export default function CalorieBudgetCard({
  targets,
  slots,
  splurgeApplied,
  onOpenSplurge,
}: CalorieBudgetCardProps) {
  const [budgetView, setBudgetView] = useState<BudgetView>("TODAY");

  const todayStats = useMemo(() => {
    const consumed = slots
      .filter((s) => s.status === "COOKED")
      .reduce(
        (acc, s) => ({
          calories: acc.calories + s.calories,
          protein: acc.protein + s.proteinG,
          carbs: acc.carbs + s.carbsG,
          fat: acc.fat + s.fatG,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );
    const plannedTotal = slots.reduce((sum, s) => sum + s.calories, 0);
    return { consumed, plannedTotal };
  }, [slots]);

  const budgetMetrics = useMemo(() => {
    if (budgetView === "TODAY") {
      const total = targets.dailyCalories;
      const used = todayStats.consumed.calories;
      return {
        label: "Today's Remaining",
        total,
        used,
        remaining: Math.max(0, total - used),
        subtext: `${todayStats.plannedTotal} kcal scheduled across ${slots.length} meals`,
      };
    }
    if (budgetView === "WEEK") {
      const total = targets.dailyCalories * 7;
      const used = targets.dailyCalories * 3 - 120 + todayStats.consumed.calories;
      return {
        label: "7-Day Rolling Pool Left",
        total,
        used,
        remaining: Math.max(0, total - used),
        subtext: splurgeApplied
          ? "1 splurge meal pinned · trimmed smoothly across remaining days"
          : "4 days left in cycle · +120 kcal buffer banked",
      };
    }
    const total = targets.dailyCalories * 30;
    const used = targets.dailyCalories * 11 + todayStats.consumed.calories;
    return {
      label: "30-Day Monthly Pool Left",
      total,
      used,
      remaining: Math.max(0, total - used),
      subtext: "19 days remaining · on track with monthly calorie average",
    };
  }, [budgetView, targets.dailyCalories, todayStats, slots.length, splurgeApplied]);

  const progressPct = Math.min(
    100,
    Math.round((budgetMetrics.used / budgetMetrics.total) * 100)
  );

  return (
    <section className="hc-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-surface-muted p-1">
          {(["TODAY", "WEEK", "MONTH"] as BudgetView[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setBudgetView(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                budgetView === tab
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              {tab === "TODAY" ? "Today" : tab === "WEEK" ? "Weekly" : "Monthly"}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenSplurge}
          className="inline-flex items-center gap-1.5 rounded-xl bg-status-splurge-soft px-3.5 py-2 text-xs font-extrabold text-status-splurge transition-opacity hover:opacity-90"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Pin Favourite Food
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wide uppercase text-ink-secondary">
            {budgetMetrics.label}
          </p>
          <p className="hc-nums mt-1 text-4xl font-extrabold text-ink">
            {budgetMetrics.remaining.toLocaleString("en-IN")}{" "}
            <span className="text-base font-bold text-ink-secondary">
              / {budgetMetrics.total.toLocaleString("en-IN")} kcal
            </span>
          </p>
          <p className="mt-1 text-xs font-semibold text-ink-secondary">
            {budgetMetrics.subtext}
          </p>
        </div>

        <span className="hc-nums rounded-full bg-status-safe-soft px-3 py-1 text-xs font-bold text-status-safe">
          Safe floor: {targets.minSafeDaily} kcal/day
        </span>
      </div>

      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-full bg-brand transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-macro-protein-soft p-3">
          <p className="text-xs font-bold text-macro-protein">Protein</p>
          <p className="hc-nums mt-0.5 text-sm font-extrabold text-ink">
            {todayStats.consumed.protein}g{" "}
            <span className="text-xs font-semibold text-ink-secondary">
              / {targets.proteinG}g
            </span>
          </p>
        </div>
        <div className="rounded-xl bg-macro-carbs-soft p-3">
          <p className="text-xs font-bold text-macro-carbs">Carbs</p>
          <p className="hc-nums mt-0.5 text-sm font-extrabold text-ink">
            {todayStats.consumed.carbs}g{" "}
            <span className="text-xs font-semibold text-ink-secondary">
              / {targets.carbsG}g
            </span>
          </p>
        </div>
        <div className="rounded-xl bg-macro-fat-soft p-3">
          <p className="text-xs font-bold text-macro-fat">Fat</p>
          <p className="hc-nums mt-0.5 text-sm font-extrabold text-ink">
            {todayStats.consumed.fat}g{" "}
            <span className="text-xs font-semibold text-ink-secondary">
              / {targets.fatG}g
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}