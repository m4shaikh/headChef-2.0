"use client";

import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Lock,
  RefreshCw,
} from "lucide-react";
import type { MealSlot } from "@/types/home";

interface TodayMealsSectionProps {
  slots: MealSlot[];
  householdServings: number;
  busySlotId: string | null;
  onToggleCooked: (slot: MealSlot) => void;
  onSwapSlot: (slot: MealSlot) => void;
}

export default function TodayMealsSection({
  slots,
  householdServings,
  busySlotId,
  onToggleCooked,
  onSwapSlot,
}: TodayMealsSectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="hc-heading text-2xl text-ink">Today&apos;s Meals</h2>
        <span className="text-xs font-bold text-ink-secondary">
          Cook Mode scales for {householdServings} &middot; Logs 1 portion
        </span>
      </div>

      <div className="space-y-3">
        {slots.map((slot) => {
          const isCooked = slot.status === "COOKED";
          const isBusy = busySlotId === slot.id;

          return (
            <article
              key={slot.id}
              className={`hc-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${
                slot.isSplurge ? "border-status-splurge" : ""
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-extrabold uppercase text-ink-secondary">
                    {slot.mealType} &middot; {slot.scheduledTime}
                  </span>
                  {slot.prepMins > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-muted">
                      <Clock className="h-3.5 w-3.5" />
                      {slot.prepMins}m
                    </span>
                  )}
                  {slot.isSplurge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-status-splurge-soft px-2.5 py-0.5 text-[11px] font-extrabold text-status-splurge">
                      <Lock className="h-3 w-3" />
                      Splurge Locked
                    </span>
                  )}
                  {isCooked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-status-safe-soft px-2.5 py-0.5 text-[11px] font-extrabold text-status-safe">
                      <Check className="h-3 w-3 stroke-[3]" />
                      Logged
                    </span>
                  )}
                </div>

                <h3 className="text-base font-extrabold text-ink">{slot.title}</h3>

                <div className="hc-nums flex flex-wrap items-center gap-3 text-xs font-bold text-ink-secondary">
                  <span className="inline-flex items-center gap-1 text-ink">
                    <Flame className="h-3.5 w-3.5 text-brand" />
                    {slot.calories} kcal
                  </span>
                  <span className="text-macro-protein">{slot.proteinG}g P</span>
                  <span>{slot.carbsG}g C</span>
                  <span>{slot.fatG}g F</span>
                  {slot.servingMultiplier !== 1 && (
                    <span className="rounded bg-status-balanced-soft px-2 py-0.5 text-status-balanced">
                      {slot.servingMultiplier}x portion
                    </span>
                  )}
                </div>

                {slot.balanceNote && (
                  <p className="text-xs font-bold text-status-balanced">
                    {slot.balanceNote}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!slot.isLocked && !isCooked && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onSwapSlot(slot)}
                    title="Swap dish"
                    className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-xs font-bold text-ink-secondary hover:border-brand hover:text-ink disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Swap
                  </button>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onToggleCooked(slot)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${
                    isCooked
                      ? "bg-status-safe-soft text-status-safe"
                      : "border border-border bg-surface text-ink hover:bg-surface-muted"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isCooked ? "Eaten" : "Mark Eaten"}
                </button>

                {!slot.isSplurge && (
                  <Link
                    href={`/cook/${slot.recipeId}?slot=${slot.id}&scale=${slot.servingMultiplier}&servings=${householdServings}`}
                    className="hc-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                  >
                    <ChefHat className="h-3.5 w-3.5" />
                    Cook Now
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}