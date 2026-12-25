"use client";

import { Check, Minus, Plus, Users } from "lucide-react";
import type { ScaledIngredient } from "@/types/cook";
import { formatQty } from "./cookData";

interface IngredientsPanelProps {
  ingredients: ScaledIngredient[];
  checkedIds: string[];
  householdServings: number;
  planScale: number;
  onServingsChange: (next: number) => void;
  onToggleIngredient: (id: string) => void;
}

export default function IngredientsPanel({
  ingredients,
  checkedIds,
  householdServings,
  planScale,
  onServingsChange,
  onToggleIngredient,
}: IngredientsPanelProps) {
  return (
    <aside className="hc-card flex h-full min-h-0 flex-col overflow-hidden">
      {/* Panel Header + Servings Scaler */}
      <div className="shrink-0 space-y-3 border-b border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="hc-heading text-2xl text-ink">Ingredients</h2>
            <p className="hc-nums text-[11px] font-bold text-ink-secondary">
              {checkedIds.length} of {ingredients.length} prepped
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-muted/50 px-2.5 py-1.5">
            <Users className="h-3.5 w-3.5 text-brand" />
            <button
              type="button"
              onClick={() => onServingsChange(Math.max(1, householdServings - 1))}
              aria-label="Decrease servings"
              className="flex h-6 w-6 items-center justify-center rounded-md bg-surface text-ink shadow-xs hover:bg-brand-soft"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="hc-nums w-4 text-center text-xs font-extrabold text-ink">
              {householdServings}
            </span>
            <button
              type="button"
              onClick={() => onServingsChange(Math.min(6, householdServings + 1))}
              aria-label="Increase servings"
              className="flex h-6 w-6 items-center justify-center rounded-md bg-surface text-ink shadow-xs hover:bg-brand-soft"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>

        {planScale < 1 && (
          <p className="rounded-xl bg-status-balanced-soft px-3 py-2 text-[11px] font-bold text-status-balanced">
            Calorie Banking: Carbs &amp; fats scaled to {planScale}x; protein stays at 1.0x.
          </p>
        )}
      </div>

      {/* Scrollable Ingredient Checklist */}
      <ul className="no-scrollbar flex-1 space-y-2 overflow-y-auto p-3.5">
        {ingredients.map((ing) => {
          const checked = checkedIds.includes(ing.id);
          return (
            <li key={ing.id}>
              <button
                type="button"
                onClick={() => onToggleIngredient(ing.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                  checked
                    ? "border-status-safe bg-status-safe-soft/50 opacity-70"
                    : "border-border bg-surface-muted/30 hover:border-border-strong"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? "border-status-safe bg-status-safe text-white"
                        : "border-border-strong bg-surface"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <span
                    className={`truncate text-xs font-bold sm:text-sm ${
                      checked ? "text-ink-secondary line-through" : "text-ink"
                    }`}
                  >
                    {ing.name}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {ing.wasTrimmed && (
                    <span className="rounded bg-status-balanced-soft px-1.5 py-0.5 text-[10px] font-extrabold text-status-balanced">
                      {planScale}x
                    </span>
                  )}
                  <span className="hc-nums text-xs font-extrabold text-ink sm:text-sm">
                    {formatQty(ing.scaledQty)} {ing.unit}
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}