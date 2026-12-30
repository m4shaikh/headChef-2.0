"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, X } from "lucide-react";
import type { PersonalNutrition } from "@/types/cook";

const PORTION_OPTIONS = [
  { label: "Half (0.5x)", value: 0.5 },
  { label: "Most (0.75x)", value: 0.75 },
  { label: "All (1x)", value: 1.0 },
  { label: "Extra (1.25x)", value: 1.25 },
];

interface FinishCookModalProps {
  isOpen: boolean;
  recipeTitle: string;
  slotId: string | null;
  eatenFraction: number;
  nutrition: PersonalNutrition;
  nutritionCoverage?: { matched: number; total: number } | null;
  onChangeFraction: (val: number) => void;
  onConfirmLog: () => Promise<void>;
  onSkip: () => void;
  onClose: () => void;
}

export default function FinishCookModal({
  isOpen,
  recipeTitle,
  slotId,
  eatenFraction,
  nutrition,
  nutritionCoverage,
  onChangeFraction,
  onConfirmLog,
  onSkip,
  onClose,
}: FinishCookModalProps) {
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const hasNutrition = nutrition.calories > 0;
  const isPartial = Boolean(
    nutritionCoverage && nutritionCoverage.matched < nutritionCoverage.total
  );

  const handleLog = async () => {
    setSubmitting(true);
    try {
      await onConfirmLog();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <section className="hc-card relative w-full max-w-md p-6 text-center sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 rounded-xl p-1.5 text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-status-safe-soft text-status-safe">
          <CheckCircle2 className="h-7 w-7" />
        </div>

        <h2 className="hc-heading mt-3 text-3xl text-ink">Meal Ready!</h2>
        <p className="mt-1 text-xs font-semibold text-ink-secondary sm:text-sm">
          {slotId
            ? `Confirm your eaten portion of ${recipeTitle}${
                hasNutrition ? " to update today's calorie pool." : "."
              }`
            : hasNutrition
              ? `Great cook! Log ${recipeTitle} to today's nutrition tracker?`
              : `Great cook! You've finished ${recipeTitle}. Nutrition values aren't available for this dish yet.`}
        </p>

        {(hasNutrition || slotId) && (
          <div className="mt-5">
            <p className="mb-2 text-[11px] font-extrabold uppercase text-ink-secondary">
              Portion You Ate
            </p>
            <div className="grid grid-cols-4 gap-2">
              {PORTION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeFraction(opt.value)}
                  className={`rounded-xl border py-2 text-xs font-extrabold transition-all ${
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
        )}

        {hasNutrition ? (
          <div className="mt-4 space-y-2">
            <div className="hc-nums grid grid-cols-4 gap-2 rounded-2xl bg-surface-muted/50 p-3.5">
              <div>
                <p className="text-[11px] font-bold text-ink-secondary">Calories</p>
                <p className="text-base font-extrabold text-ink">{nutrition.calories}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-macro-protein">Protein</p>
                <p className="text-base font-extrabold text-ink">{nutrition.proteinG}g</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-macro-carbs">Carbs</p>
                <p className="text-base font-extrabold text-ink">{nutrition.carbsG}g</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-macro-fat">Fat</p>
                <p className="text-base font-extrabold text-ink">{nutrition.fatG}g</p>
              </div>
            </div>

            {isPartial && nutritionCoverage && (
              <p className="hc-nums text-[11px] font-bold text-ink-muted">
                Estimated from {nutritionCoverage.matched} of {nutritionCoverage.total} ingredients
              </p>
            )}
          </div>
        ) : (
          slotId && (
            <p className="mt-4 rounded-xl bg-surface-muted/50 px-3.5 py-2.5 text-xs font-bold text-ink-muted">
              Nutrition values aren&apos;t available for this dish yet.
            </p>
          )
        )}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={submitting}
            onClick={handleLog}
            className="hc-btn-primary inline-flex flex-1 items-center justify-center gap-2 py-3 text-sm disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : slotId ? (
              hasNutrition ? "Log Meal & Back" : "Mark Cooked & Back"
            ) : hasNutrition ? (
              "Log to Today's Budget"
            ) : (
              "Done Cooking"
            )}
          </button>

          {!slotId && hasNutrition && (
            <button
              type="button"
              onClick={onSkip}
              className="rounded-[var(--radius-button)] border border-border px-4 py-3 text-sm font-bold text-ink-secondary hover:bg-surface-muted"
            >
              Skip
            </button>
          )}
        </div>
      </section>
    </div>
  );
}