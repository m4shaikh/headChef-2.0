"use client";

import { Check } from "lucide-react";
import {
  ACTIVITY_OPTIONS,
  GOAL_OPTIONS,
  MEAL_PATTERNS,
  type OnboardingDraft,
  type Sex,
} from "../onboardingConfig";
import { NumberField, SelectableCard, StepHeader } from "../OnboardingPrimitives";

export interface StepProps {
  draft: OnboardingDraft;
  onUpdate: (patch: Partial<OnboardingDraft>) => void;
}

export function StepBiometrics({ draft, onUpdate }: StepProps) {
  return (
    <div className="space-y-5">
      <StepHeader
        title="Tell Us About You"
        subtitle="We'll calculate your BMI and calorie needs quietly in the background."
      />

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary">
          Full Name
        </label>
        <input
          type="text"
          placeholder="Your name"
          value={draft.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className="w-full rounded-xl border border-border bg-surface-muted/60 px-4 py-3 text-sm font-semibold text-ink focus:border-brand focus:bg-surface focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(["MALE", "FEMALE"] as Sex[]).map((sex) => (
          <SelectableCard
            key={sex}
            selected={draft.sex === sex}
            onClick={() => onUpdate({ sex })}
            className="py-3 text-sm font-bold"
          >
            {sex === "MALE" ? "Male" : "Female"}
          </SelectableCard>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <NumberField
          label="Age (years)"
          value={draft.age}
          min={14}
          max={90}
          onChange={(age) => onUpdate({ age })}
        />
        <NumberField
          label="Height (cm)"
          value={draft.heightCm}
          min={100}
          max={250}
          onChange={(heightCm) => onUpdate({ heightCm })}
        />
        <NumberField
          label="Current Weight (kg)"
          value={draft.currentWeightKg}
          min={30}
          max={300}
          onChange={(currentWeightKg) => onUpdate({ currentWeightKg })}
        />
        <NumberField
          label="Target Weight (kg)"
          value={draft.targetWeightKg}
          min={30}
          max={300}
          onChange={(targetWeightKg) => onUpdate({ targetWeightKg })}
        />
      </div>
    </div>
  );
}

export function StepGoalAndActivity({ draft, onUpdate }: StepProps) {
  return (
    <div className="space-y-5">
      <StepHeader
        title="Your Goal & Routine"
        subtitle="Sets your daily energy target and safe calorie floor."
      />

      <div className="grid grid-cols-3 gap-3">
        {GOAL_OPTIONS.map((goal) => (
          <SelectableCard
            key={goal.id}
            selected={draft.goalType === goal.id}
            onClick={() => onUpdate({ goalType: goal.id })}
            className="p-3 text-left"
          >
            <p className="text-sm font-extrabold text-ink">{goal.label}</p>
            <p className="text-xs text-ink-secondary">{goal.sub}</p>
          </SelectableCard>
        ))}
      </div>

      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase text-ink-secondary">
          Daily Activity Level
        </p>
        {ACTIVITY_OPTIONS.map((opt) => {
          const active = draft.activityMultiplier === opt.value;
          return (
            <SelectableCard
              key={opt.value}
              selected={active}
              onClick={() => onUpdate({ activityMultiplier: opt.value })}
              className="flex w-full items-center justify-between px-4 py-3 text-left"
            >
              <div>
                <p className="text-sm font-bold text-ink">{opt.label}</p>
                <p className="text-xs text-ink-secondary">{opt.desc}</p>
              </div>
              {active && <Check className="h-4 w-4 shrink-0 text-brand" />}
            </SelectableCard>
          );
        })}
      </div>
    </div>
  );
}

export function StepMealsAndPortions({ draft, onUpdate }: StepProps) {
  return (
    <div className="space-y-6">
      <StepHeader
        title="Meals & Portions"
        subtitle="Cook Mode scales ingredients for your kitchen while logging only your personal portion."
      />

      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase text-ink-secondary">Meals Per Day</p>
        <div className="grid grid-cols-2 gap-3">
          {MEAL_PATTERNS.map((pattern) => {
            const active = draft.mealSlots.join(",") === pattern.slots.join(",");
            return (
              <SelectableCard
                key={pattern.label}
                selected={active}
                onClick={() => onUpdate({ mealSlots: pattern.slots })}
                className="p-3.5 text-left"
              >
                <p className="text-sm font-bold text-ink">{pattern.label}</p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {pattern.slots.length} slots/day
                </p>
              </SelectableCard>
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
            <SelectableCard
              key={count}
              variant="solid"
              selected={draft.householdServings === count}
              onClick={() => onUpdate({ householdServings: count })}
              className="hc-nums py-3 text-sm font-extrabold"
            >
              {count === 5 ? "5+" : count}
            </SelectableCard>
          ))}
        </div>
      </div>
    </div>
  );
}