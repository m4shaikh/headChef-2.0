"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { NutritionTargets, SplurgePreset } from "@/types/home";

const DEFAULT_SPLURGES: SplurgePreset[] = [
  { name: "Hyderabadi Biryani", calories: 980, proteinG: 32 },
  { name: "Cheese Burst Pizza (3 slices)", calories: 1080, proteinG: 36 },
  { name: "Paneer Butter Masala + 2 Naan", calories: 920, proteinG: 28 },
  { name: "Butter Pav Bhaji", calories: 790, proteinG: 16 },
];

interface PinFavouriteModalProps {
  isOpen: boolean;
  dinnerCalories: number;
  targets: NutritionTargets;
  onClose: () => void;
  onApply: (splurge: SplurgePreset, lunchTrim: number) => Promise<void> | void;
}

export default function PinFavouriteModal({
  isOpen,
  dinnerCalories,
  targets,
  onClose,
  onApply,
}: PinFavouriteModalProps) {
  const [presets, setPresets] = useState<SplurgePreset[]>(DEFAULT_SPLURGES);
  const [selected, setSelected] = useState<SplurgePreset>(DEFAULT_SPLURGES[0]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    apiFetch<SplurgePreset[]>("/fitness/favorites/")
      .then((items) => {
        if (!active || !items?.length) return;
        setPresets(items);
        setSelected(items[0]);
      })
      .catch(() => {
        // Keep defaults until /fitness/favorites/ is wired
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const surplus = Math.max(0, selected.calories - dinnerCalories);
  const lunchTrim = Math.round(surplus * 0.35);
  const futureDaysDailyTrim = Math.round((surplus - lunchTrim) / 3);
  const minProjectedDay = targets.dailyCalories - futureDaysDailyTrim;
  const withinSafetyFloor = minProjectedDay >= targets.minSafeDaily;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onApply(selected, lunchTrim);
      onClose();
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-xs sm:items-center"
    >
      <div className="hc-card w-full max-w-lg p-6">
        <div className="flex items-center justify-between">
          <h2 className="hc-heading text-2xl text-ink">Pin High-Calorie Favourite</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 text-xs font-semibold text-ink-secondary">
          Replacing Tonight&apos;s Dinner &mdash; other meals auto-adjust to keep your
          weekly pool on track.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {presets.map((item) => {
            const active = selected.name === item.name;
            return (
              <button
                key={item.id ?? item.name}
                type="button"
                onClick={() => setSelected(item)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active
                    ? "border-status-splurge bg-status-splurge-soft"
                    : "border-border bg-surface-muted/40"
                }`}
              >
                <p className="text-xs font-extrabold text-ink">{item.name}</p>
                <p className="hc-nums mt-0.5 text-xs font-bold text-ink-secondary">
                  {item.calories} kcal &middot; {item.proteinG}g P
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 space-y-2 rounded-2xl border border-border bg-surface-muted/40 p-4">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-ink-secondary">Surplus to Balance</span>
            <span className="hc-nums text-status-splurge">+{surplus} kcal</span>
          </div>
          <ul className="space-y-1.5 text-xs font-semibold text-ink">
            <li>
              &bull; Today&apos;s Lunch carbs scaled to <strong>0.8x</strong> (
              <span className="text-status-balanced">-{lunchTrim} kcal</span>)
            </li>
            <li>
              &bull; Next 3 unlocked days trimmed by{" "}
              <strong className="hc-nums">-{futureDaysDailyTrim} kcal/day</strong>
            </li>
          </ul>

          <div
            className={`mt-2 rounded-xl px-3 py-2 text-xs font-bold ${
              withinSafetyFloor
                ? "bg-status-safe-soft text-status-safe"
                : "bg-status-overflow-soft text-status-overflow"
            }`}
          >
            {withinSafetyFloor
              ? `Safe: Lowest adjusted day stays at ${minProjectedDay} kcal (above your ${targets.minSafeDaily} kcal floor).`
              : `Overflow: Spread across a 14-day window to stay above ${targets.minSafeDaily} kcal/day.`}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || !withinSafetyFloor}
            onClick={handleConfirm}
            className="hc-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {submitting ? "Rebalancing..." : "Apply & Rebalance Week"}
          </button>
        </div>
      </div>
    </div>
  );
}