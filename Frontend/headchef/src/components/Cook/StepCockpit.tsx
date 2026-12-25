"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import type { RecipeStep, StepTimerState } from "@/types/cook";
import { formatTime } from "./cookData";

interface StepCockpitProps {
  steps: RecipeStep[];
  currentStepIdx: number;
  timers: Record<number, StepTimerState>;
  onSelectStep: (idx: number) => void;
  onToggleTimer: (stepNum: number) => void;
  onAddSeconds: (stepNum: number, extra: number) => void;
  onResetTimer: (stepNum: number, defaultSec: number) => void;
  onFinish: () => void;
}

export default function StepCockpit({
  steps,
  currentStepIdx,
  timers,
  onSelectStep,
  onToggleTimer,
  onAddSeconds,
  onResetTimer,
  onFinish,
}: StepCockpitProps) {
  const currentStep = steps[currentStepIdx] ?? steps[0];
  const currentTimer = currentStep?.timerSeconds
    ? timers[currentStep.stepNumber]
    : undefined;
  const isLastStep = currentStepIdx === steps.length - 1;

  return (
    <section className="hc-card flex h-full min-h-0 flex-col overflow-hidden">
      {/* Step Navigation Rail (doubles as live background timer strip) */}
      <div className="no-scrollbar flex shrink-0 items-center gap-2 overflow-x-auto border-b border-border bg-surface-muted/35 px-4 py-3">
        {steps.map((s, idx) => {
          const active = idx === currentStepIdx;
          const done = idx < currentStepIdx;
          const t = timers[s.stepNumber];
          const isTicking = Boolean(t?.running && t.remaining > 0);

          return (
            <button
              key={s.stepNumber}
              type="button"
              onClick={() => onSelectStep(idx)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-all ${
                active
                  ? "border-brand bg-brand text-brand-foreground shadow-xs"
                  : done
                    ? "border-status-safe/40 bg-status-safe-soft text-status-safe"
                    : "border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink"
              }`}
            >
              <span>Step {s.stepNumber}</span>
              {isTicking && (
                <span
                  className={`hc-nums inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? "bg-black/15" : "bg-brand-soft text-brand"
                  }`}
                >
                  <Timer className="h-2.5 w-2.5 animate-pulse" />
                  {formatTime(t.remaining)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Step Instruction + Compact Inline Timer */}
      <div className="no-scrollbar flex flex-1 flex-col justify-between gap-5 overflow-y-auto p-5 sm:p-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="hc-nums text-xs font-extrabold tracking-wider uppercase text-brand">
              Step {currentStep.stepNumber} of {steps.length}
            </span>
            {currentStep.heatLevel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1 text-xs font-extrabold text-ink-secondary">
                <Flame className="h-3.5 w-3.5 text-brand" />
                Heat: {currentStep.heatLevel}
              </span>
            )}
          </div>

          <h2 className="hc-heading mt-2 text-3xl text-ink sm:text-4xl">
            {currentStep.title}
          </h2>

          <p className="mt-3 text-base leading-relaxed font-semibold text-ink sm:text-xl">
            {currentStep.instruction}
          </p>

          {currentStep.chefTip && (
            <div className="mt-4 rounded-xl border border-border bg-surface-muted/50 px-4 py-2.5 text-xs font-bold text-ink-secondary">
              <strong className="text-ink">Chef Tip:</strong> {currentStep.chefTip}
            </div>
          )}
        </div>

        {/* Horizontal Inline Step Timer (compact so it never overflows 1 screen) */}
        {currentStep.timerSeconds && currentTimer && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-brand/30 bg-surface-muted/45 px-5 py-4">
            <div>
              <p className="text-[11px] font-extrabold tracking-wider uppercase text-ink-secondary">
                {currentStep.timerLabel || "Step Timer"}
              </p>
              <p
                className={`hc-nums mt-0.5 font-mono text-3xl font-bold sm:text-4xl ${
                  currentTimer.remaining === 0 ? "text-status-safe" : "text-ink"
                }`}
              >
                {currentTimer.remaining === 0
                  ? "DONE!"
                  : formatTime(currentTimer.remaining)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleTimer(currentStep.stepNumber)}
                disabled={currentTimer.remaining === 0}
                className="hc-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm disabled:opacity-50"
              >
                {currentTimer.running ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Start
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onAddSeconds(currentStep.stepNumber, 30)}
                className="rounded-xl border border-border bg-surface px-3 py-2.5 text-xs font-extrabold text-ink hover:bg-surface-muted"
              >
                +30s
              </button>

              <button
                type="button"
                onClick={() =>
                  onResetTimer(currentStep.stepNumber, currentStep.timerSeconds!)
                }
                aria-label="Reset timer"
                className="rounded-xl border border-border bg-surface p-2.5 text-ink-secondary hover:text-ink"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Step Controls */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3.5">
        <button
          type="button"
          disabled={currentStepIdx === 0}
          onClick={() => onSelectStep(currentStepIdx - 1)}
          className="inline-flex h-12 items-center gap-1.5 rounded-[var(--radius-button)] border border-border-strong bg-surface px-5 text-sm font-extrabold text-ink transition-colors hover:bg-surface-muted disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" />
          Prev
        </button>

        {!isLastStep ? (
          <button
            type="button"
            onClick={() => onSelectStep(currentStepIdx + 1)}
            className="hc-btn-primary inline-flex h-12 flex-1 items-center justify-center gap-2 text-sm sm:max-w-xs sm:text-base"
          >
            Next Step
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onFinish}
            className="hc-btn-primary inline-flex h-12 flex-1 items-center justify-center gap-2 text-sm sm:max-w-xs sm:text-base"
          >
            <CheckCircle2 className="h-4 w-4" />
            Finish &amp; Log Meal
          </button>
        )}
      </div>
    </section>
  );
}