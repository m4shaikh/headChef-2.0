"use client";

import { Bell, CalendarRange, Check, Flame, Sparkles, Utensils } from "lucide-react";
import {
  ALLERGY_OPTIONS,
  COMMON_DISLIKES,
  CUISINE_OPTIONS,
  DIET_TYPES,
  PLANNING_MODES,
  SAMPLE_SPLURGES,
  type ArrayDraftKey,
  type OnboardingDraft,
  type OnboardingMetrics,
  type PlanCycle,
} from "../onboardingConfig";
import {
  SelectableCard,
  StepHeader,
  TagPicker,
  ToggleRow,
} from "../OnboardingPrimitives";
import type { StepProps } from "./BodyAndRoutineSteps";

interface ListStepProps extends StepProps {
  onToggleItem: (field: ArrayDraftKey, value: string) => void;
  onAddTag: (field: ArrayDraftKey, value: string) => void;
}

export function StepDietAndStyle({ draft, onUpdate }: StepProps) {
  return (
    <div className="space-y-6">
      <StepHeader
        title="Diet & Cooking Style"
        subtitle="Choose between high-efficiency repetitive meals or tastier daily variety."
      />

      <TagPicker
        label="Dietary Preference"
        presets={DIET_TYPES}
        selected={[draft.dietType]}
        onToggle={(dietType) => onUpdate({ dietType })}
        solidActive
      />

      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase text-ink-secondary">
          Meal Plan Priority
        </p>
        {PLANNING_MODES.map((mode) => (
          <SelectableCard
            key={mode.id}
            selected={draft.planningMode === mode.id}
            onClick={() => onUpdate({ planningMode: mode.id })}
            className="w-full p-3.5 text-left"
          >
            <p className="text-sm font-extrabold text-ink">{mode.title}</p>
            <p className="mt-0.5 text-xs text-ink-secondary">{mode.desc}</p>
          </SelectableCard>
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
          onChange={(e) => onUpdate({ maxWeekdayPrepMins: Number(e.target.value) })}
          className="w-full accent-brand"
        />
      </div>
    </div>
  );
}

export function StepCuisines({
  draft,
  onToggleItem,
}: Pick<ListStepProps, "draft" | "onToggleItem">) {
  return (
    <div className="space-y-5">
      <StepHeader
        title="Cuisines You Enjoy"
        subtitle="Pick at least 2 categories so your meal plan stays interesting."
      />

      <div className="grid grid-cols-2 gap-3">
        {CUISINE_OPTIONS.map((cuisine) => {
          const selected = draft.cuisines.includes(cuisine);
          return (
            <SelectableCard
              key={cuisine}
              selected={selected}
              onClick={() => onToggleItem("cuisines", cuisine)}
              className="flex items-center justify-between px-4 py-3.5 text-left text-sm font-bold"
            >
              <span>{cuisine}</span>
              {selected && <Check className="h-4 w-4 shrink-0 text-brand" />}
            </SelectableCard>
          );
        })}
      </div>
    </div>
  );
}

export function StepExclusions({ draft, onToggleItem, onAddTag }: ListStepProps) {
  return (
    <div className="space-y-5">
      <StepHeader
        title="Anything to Skip?"
        subtitle="Allergies are hard-blocked; disliked ingredients & dishes stay out of your plans."
      />

      <TagPicker
        label="Allergies (Hard Filter)"
        presets={ALLERGY_OPTIONS}
        selected={draft.allergies}
        onToggle={(val) => onToggleItem("allergies", val)}
        tone="danger"
      />

      <TagPicker
        label="Disliked Ingredients"
        presets={COMMON_DISLIKES}
        selected={draft.dislikedIngredients}
        onToggle={(val) => onToggleItem("dislikedIngredients", val)}
        onAddCustom={(val) => onAddTag("dislikedIngredients", val)}
        placeholder="Add ingredient (e.g. Bottle gourd)"
      />

      <TagPicker
        label="Dishes You Never Want"
        selected={draft.excludedDishes}
        onToggle={(val) => onToggleItem("excludedDishes", val)}
        onAddCustom={(val) => onAddTag("excludedDishes", val)}
        placeholder="e.g. Upma, Oats Khichdi"
      />
    </div>
  );
}

export function StepCycleAndSplurges({
  draft,
  onUpdate,
  onToggleItem,
  onAddTag,
}: ListStepProps) {
  return (
    <div className="space-y-6">
      <StepHeader
        title="Cycle, Favourites & Nudges"
        subtitle="Add favourite high-calorie foods—we'll balance other meals automatically."
      />

      <div className="grid grid-cols-2 gap-3">
        {(["WEEKLY", "MONTHLY"] as PlanCycle[]).map((cycle) => (
          <SelectableCard
            key={cycle}
            selected={draft.planCycle === cycle}
            onClick={() => onUpdate({ planCycle: cycle })}
            className="flex items-center gap-2.5 p-3.5 text-left"
          >
            <CalendarRange className="h-4 w-4 shrink-0 text-brand" />
            <div>
              <p className="text-sm font-extrabold text-ink">
                {cycle === "WEEKLY" ? "Weekly Plan" : "Monthly Plan"}
              </p>
              <p className="text-xs text-ink-secondary">
                {cycle === "WEEKLY" ? "7-day calorie pool" : "30-day calorie pool"}
              </p>
            </div>
          </SelectableCard>
        ))}
      </div>

      <TagPicker
        label="Pin High-Calorie Favourites (Optional)"
        presets={SAMPLE_SPLURGES}
        selected={draft.favoriteSplurges}
        onToggle={(val) => onToggleItem("favoriteSplurges", val)}
        onAddCustom={(val) => onAddTag("favoriteSplurges", val)}
        placeholder="Add your own splurge food..."
        tone="splurge"
      />

      <div className="space-y-2.5 rounded-xl border border-border bg-surface-muted/40 p-4">
        <ToggleRow
          icon={<Bell className="h-4 w-4 text-brand" />}
          label="Daily meal & water reminders"
          checked={draft.enableReminders}
          onChange={(enableReminders) => onUpdate({ enableReminders })}
        />
        <ToggleRow
          icon={<Utensils className="h-4 w-4 text-brand" />}
          label="Night-before soak / marinate alerts"
          checked={draft.enablePrePrepAlerts}
          onChange={(enablePrePrepAlerts) => onUpdate({ enablePrePrepAlerts })}
        />
      </div>
    </div>
  );
}

export function StepBlueprintSummary({
  draft,
  metrics,
}: {
  draft: OnboardingDraft;
  metrics: OnboardingMetrics;
}) {
  const macros = [
    { label: "Protein", value: `${metrics.proteinG}g`, bg: "bg-macro-protein-soft", color: "text-macro-protein" },
    { label: "Carbs", value: `${metrics.carbsG}g`, bg: "bg-macro-carbs-soft", color: "text-macro-carbs" },
    { label: "Fat", value: `${metrics.fatG}g`, bg: "bg-macro-fat-soft", color: "text-macro-fat" },
  ];

  const summaryTags = [
    draft.dietType,
    draft.planningMode.replace("_", " "),
    `${draft.mealSlots.length} meals/day · Cooks for ${draft.householdServings}`,
    `${draft.cuisines.length} cuisines`,
  ];

  return (
    <div className="space-y-5">
      <StepHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-macro-protein-soft px-3 py-1 text-xs font-bold text-macro-protein">
            <Sparkles className="h-3.5 w-3.5" />
            Ready to Cook
          </span>
        }
        title={`${draft.name ? `${draft.name}'s` : "Your"} Fitness Blueprint`}
        subtitle="Calculated from your details—everything stays editable later."
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-brand-soft/70 p-4">
          <p className="text-xs font-bold uppercase text-ink-secondary">Daily Target</p>
          <p className="hc-nums mt-1 text-2xl font-extrabold text-ink">
            {metrics.dailyCalories} <span className="text-xs font-bold">kcal</span>
          </p>
          <p className="hc-nums mt-0.5 text-xs font-semibold text-ink-secondary">
            Safe floor: {metrics.minSafeDaily} kcal
          </p>
        </div>

        <div className="rounded-2xl bg-surface-muted p-4">
          <p className="text-xs font-bold uppercase text-ink-secondary">BMI Score</p>
          <p className="hc-nums mt-1 text-2xl font-extrabold text-ink">{metrics.bmi}</p>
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
        {macros.map((m) => (
          <div key={m.label} className={`rounded-xl p-3 ${m.bg}`}>
            <p className={`text-xs font-bold ${m.color}`}>{m.label}</p>
            <p className="hc-nums text-lg font-extrabold text-ink">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs font-bold text-ink-secondary">
        {summaryTags.map((tag) => (
          <span key={tag} className="rounded-full bg-surface-muted px-3 py-1">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}