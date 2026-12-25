"use client";

import { useEffect, useState } from "react";
import { Check, Plus, RefreshCw, Scale } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { FitnessProfileData, GoalType } from "@/types/profile";

const FALLBACK_PROFILE: FitnessProfileData = {
  sex: "MALE",
  age: 24,
  height_cm: 173,
  baseline_weight_kg: 74,
  current_weight_kg: 74,
  target_weight_kg: 68,
  goal_type: "CUT",
  activity_multiplier: 1.375,
  daily_calorie_target: 1850,
  min_safe_daily_calories: 1500,
  protein_target_g: 130,
  carbs_target_g: 195,
  fat_target_g: 52,
  bmi: 24.7,
  bmi_category: "Healthy Range",
  weight_shift_kg: 0,
  needs_recalibration: false,
  fresh_daily_calories: 1850,
};

export default function BodyGoalCard() {
  const [profile, setProfile] = useState<FitnessProfileData>(FALLBACK_PROFILE);
  const [weightInput, setWeightInput] = useState("74");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<FitnessProfileData>("/fitness/profile/")
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setWeightInput(String(data.current_weight_kg));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const flashSaved = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const handleSaveGoals = async () => {
    setSaving(true);
    try {
      const updated = await apiFetch<FitnessProfileData>("/fitness/profile/", {
        method: "PATCH",
        body: JSON.stringify({
          height_cm: profile.height_cm,
          target_weight_kg: profile.target_weight_kg,
          goal_type: profile.goal_type,
        }),
      });
      setProfile(updated);
      flashSaved();
    } catch {
      flashSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!val || val < 30 || val > 250) return;

    try {
      const res = await apiFetch<{ profile: FitnessProfileData }>(
        "/fitness/biometrics/",
        {
          method: "POST",
          body: JSON.stringify({ weight_kg: val }),
        }
      );
      setProfile(res.profile);
    } catch {
      const hM = Math.max(profile.height_cm, 100) / 100;
      const shift = Math.abs(Number((val - profile.baseline_weight_kg).toFixed(1)));
      setProfile((prev) => ({
        ...prev,
        current_weight_kg: val,
        bmi: Number((val / (hM * hM)).toFixed(1)),
        weight_shift_kg: shift,
        needs_recalibration: shift >= 3,
      }));
    }
  };

  const handleRecalibrate = async () => {
    try {
      const updated = await apiFetch<FitnessProfileData>("/fitness/profile/", {
        method: "PATCH",
        body: JSON.stringify({ recalibrate: true }),
      });
      setProfile(updated);
      flashSaved();
    } catch {
      setProfile((prev) => ({
        ...prev,
        baseline_weight_kg: prev.current_weight_kg,
        daily_calorie_target: prev.fresh_daily_calories,
        weight_shift_kg: 0,
        needs_recalibration: false,
      }));
      flashSaved();
    }
  };

  return (
    <section className="hc-card space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-brand" />
          <h2 className="hc-heading text-2xl text-ink">Body &amp; Goal</h2>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSaveGoals}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-soft px-3.5 py-1.5 text-xs font-extrabold text-brand-soft-foreground hover:bg-brand-soft-hover disabled:opacity-60"
        >
          {saved ? <Check className="h-3.5 w-3.5 text-brand" /> : null}
          {saved ? "Saved" : saving ? "Saving..." : "Save"}
        </button>
      </div>

      {/* Compact 3-Stat Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-surface-muted/60 p-3">
          <p className="text-[11px] font-bold uppercase text-ink-secondary">BMI</p>
          <p className="hc-nums text-xl font-extrabold text-ink">{profile.bmi}</p>
          <p className="text-[11px] font-bold text-macro-protein">{profile.bmi_category}</p>
        </div>
        <div className="rounded-xl bg-brand-soft/60 p-3">
          <p className="text-[11px] font-bold uppercase text-ink-secondary">Daily Target</p>
          <p className="hc-nums text-xl font-extrabold text-ink">
            {profile.daily_calorie_target}
          </p>
          <p className="hc-nums text-[11px] font-bold text-ink-secondary">
            {profile.protein_target_g}g protein
          </p>
        </div>
        <div className="rounded-xl bg-surface-muted/60 p-3">
          <p className="text-[11px] font-bold uppercase text-ink-secondary">Weight</p>
          <p className="hc-nums text-xl font-extrabold text-ink">
            {profile.current_weight_kg} kg
          </p>
          <p className="hc-nums text-[11px] font-bold text-ink-secondary">
            Goal {profile.target_weight_kg} kg
          </p>
        </div>
      </div>

      {/* 3 kg Weight-Shift Recalibration Prompt */}
      {profile.needs_recalibration && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand bg-brand-soft/70 px-4 py-3">
          <p className="text-xs font-bold text-ink">
            Weight shifted by {profile.weight_shift_kg} kg &mdash; update target to{" "}
            <span className="hc-nums">{profile.fresh_daily_calories} kcal</span>?
          </p>
          <button
            type="button"
            onClick={handleRecalibrate}
            className="hc-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Recalculate
          </button>
        </div>
      )}

      {/* Editable Core Fields + Quick Weigh-In */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
            Height (cm)
          </label>
          <input
            type="number"
            value={profile.height_cm}
            onChange={(e) =>
              setProfile({ ...profile, height_cm: Number(e.target.value) })
            }
            className="hc-nums w-full rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
            Target (kg)
          </label>
          <input
            type="number"
            value={profile.target_weight_kg}
            onChange={(e) =>
              setProfile({ ...profile, target_weight_kg: Number(e.target.value) })
            }
            className="hc-nums w-full rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
            Goal
          </label>
          <select
            value={profile.goal_type}
            onChange={(e) =>
              setProfile({ ...profile, goal_type: e.target.value as GoalType })
            }
            className="w-full rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
          >
            <option value="CUT">Fat Loss</option>
            <option value="MAINTAIN">Maintain</option>
            <option value="BULK">Muscle Gain</option>
          </select>
        </div>

        <form onSubmit={handleLogWeight}>
          <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
            Log Weight
          </label>
          <div className="flex gap-1.5">
            <input
              type="number"
              step="0.1"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="hc-nums w-full min-w-0 rounded-xl border border-border bg-surface-muted/50 px-2.5 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Log weight"
              className="rounded-xl bg-brand px-2.5 text-brand-foreground hover:bg-brand-hover"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}