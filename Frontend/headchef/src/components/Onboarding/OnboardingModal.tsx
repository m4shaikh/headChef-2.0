"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, X } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import type { AuthUser } from "@/context/AuthContext";
import {
    computeMetrics,
    DEFAULT_DRAFT,
    toApiPayload,
    TOTAL_STEPS,
    validateStep,
    type ArrayDraftKey,
    type OnboardingDraft,
} from "./onboardingConfig";
import {
    StepBiometrics,
    StepGoalAndActivity,
    StepMealsAndPortions,
} from "./steps/BodyAndRoutineSteps";
import {
    StepBlueprintSummary,
    StepCuisines,
    StepCycleAndSplurges,
    StepDietAndStyle,
    StepExclusions,
} from "./steps/DietAndPlanSteps";

interface OnboardingModalProps {
    isOpen: boolean;
    user: AuthUser | null;
    onClose: () => void;
    onCompleted: (updatedUser: AuthUser) => void;
}

export default function OnboardingModal({
    isOpen,
    user,
    onClose,
    onCompleted,
}: OnboardingModalProps) {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [stepError, setStepError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [draft, setDraft] = useState<OnboardingDraft>(DEFAULT_DRAFT);

    useEffect(() => {
        if (!isOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKey);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", handleKey);
        };
    }, [isOpen, onClose]);

    useEffect(() => {
        if (!isOpen) return;
        let active = true;
        setStepError(null);

        setDraft((prev) => ({
            ...prev,
            name: prev.name || user?.name || "",
            email: prev.email || user?.email || "",
            householdServings: user?.household_servings || prev.householdServings,
        }));

        apiFetch<{
            onboarding_step: number;
            onboarding_completed: boolean;
            draft: Partial<OnboardingDraft>;
        }>("/auth/onboarding/status/")
            .then((res) => {
                if (!active) return;
                setDraft((prev) => ({ ...prev, ...res.draft }));
                setStep(
                    res.onboarding_step > 0 && res.onboarding_step < TOTAL_STEPS
                        ? res.onboarding_step + 1
                        : 1
                );
            })
            .catch(() => {
                // Keep local draft when offline
            });

        return () => {
            active = false;
        };
    }, [isOpen, user?.id, user?.name, user?.email, user?.household_servings]);

    const metrics = useMemo(() => computeMetrics(draft), [draft]);

    if (!isOpen) return null;

    const updateDraft = (patch: Partial<OnboardingDraft>) => {
        setStepError(null);
        setDraft((prev) => ({ ...prev, ...patch }));
    };

    const toggleItem = (field: ArrayDraftKey, value: string) => {
        setStepError(null);
        setDraft((prev) => ({
            ...prev,
            [field]: prev[field].includes(value)
                ? prev[field].filter((item) => item !== value)
                : [...prev[field], value],
        }));
    };

    const addTag = (field: ArrayDraftKey, value: string) => {
        setStepError(null);
        setDraft((prev) =>
            prev[field].includes(value) ? prev : { ...prev, [field]: [...prev[field], value] }
        );
    };

    const handleNext = async () => {
        const error = validateStep(step, draft);
        if (error) {
            setStepError(error);
            return;
        }

        setStepError(null);
        setSaving(true);
        try {
            await apiFetch("/auth/onboarding/step/", {
                method: "PATCH",
                body: JSON.stringify(toApiPayload(draft, step)),
            });
            setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
        } catch (err) {
            setStepError(
                err instanceof ApiError ? err.message : "Could not save progress. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleFinish = async () => {
        setStepError(null);
        setSaving(true);
        try {
            const res = await apiFetch<{ user: AuthUser }>("/auth/onboarding/complete/", {
                method: "POST",
                body: JSON.stringify(toApiPayload(draft, TOTAL_STEPS)),
            });

            window.localStorage.setItem(
                "headchef_onboarding_data",
                JSON.stringify({ ...draft, computed: metrics })
            );

            onCompleted(res.user);
            onClose();
            router.push("/home");
        } catch (err) {
            setStepError(
                err instanceof ApiError ? err.message : "Failed to complete setup. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const progressPct = Math.round((step / TOTAL_STEPS) * 100);
    const isFinalStep = step === TOTAL_STEPS;

    const renderStep = () => {
        switch (step) {
            case 1:
                return <StepBiometrics draft={draft} onUpdate={updateDraft} />;
            case 2:
                return <StepGoalAndActivity draft={draft} onUpdate={updateDraft} />;
            case 3:
                return <StepMealsAndPortions draft={draft} onUpdate={updateDraft} />;
            case 4:
                return <StepDietAndStyle draft={draft} onUpdate={updateDraft} />;
            case 5:
                return <StepCuisines draft={draft} onToggleItem={toggleItem} />;
            case 6:
                return (
                    <StepExclusions
                        draft={draft}
                        onUpdate={updateDraft}
                        onToggleItem={toggleItem}
                        onAddTag={addTag}
                    />
                );
            case 7:
                return (
                    <StepCycleAndSplurges
                        draft={draft}
                        onUpdate={updateDraft}
                        onToggleItem={toggleItem}
                        onAddTag={addTag}
                    />
                );
            case 8:
                return <StepBlueprintSummary draft={draft} metrics={metrics} />;
            default:
                return null;
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="onboarding-modal-title"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
        >
            <section className="hc-card flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden">
                {/* Header & Progress Bar */}
                <div className="shrink-0 border-b border-border bg-surface px-5 pt-4 pb-4 sm:px-7">
                    <div className="flex items-center justify-between gap-3">
                        <span className="hc-nums text-xs font-extrabold tracking-wider uppercase text-ink-secondary">
                            Step {step} of {TOTAL_STEPS}
                        </span>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close setup modal"
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                            className="h-full rounded-full bg-brand transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                        />
                    </div>
                </div>

                {/* Scrollable Step Body */}
                <div className="flex-1 no-scrollbar overflow-y-auto px-5 py-6 sm:px-7">
                    {renderStep()}
                    {stepError && (
                        <p className="mt-4 rounded-xl bg-status-overflow-soft px-3.5 py-2.5 text-xs font-bold text-status-overflow">
                            {stepError}
                        </p>
                    )}
                </div>

                {/* Sticky Footer Controls */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-surface px-5 py-4 sm:px-7">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                            setStepError(null);
                            if (step === 1) onClose();
                            else setStep((prev) => prev - 1);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold text-ink-secondary hover:bg-surface-muted hover:text-ink disabled:opacity-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        {step === 1 ? "Later" : "Back"}
                    </button>

                    <button
                        type="button"
                        disabled={saving}
                        onClick={isFinalStep ? handleFinish : handleNext}
                        className="hc-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm disabled:opacity-60"
                    >
                        {saving ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                {isFinalStep ? "Building Plan..." : "Saving..."}
                            </>
                        ) : (
                            <>
                                {isFinalStep ? "Build Plan & Go Home" : "Continue"}
                                <ArrowRight className="h-4 w-4" />
                            </>
                        )}
                    </button>
                </div>
            </section>
        </div>
    );
}