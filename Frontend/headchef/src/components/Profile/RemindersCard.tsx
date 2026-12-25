"use client";

import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { ReminderSettingsData } from "@/types/profile";

const DEFAULT_REMINDERS: ReminderSettingsData = {
  push_enabled: true,
  night_before_soak_alerts: true,
  meal_windows: {
    BREAKFAST: "08:30",
    LUNCH: "13:15",
    SNACK: "17:30",
    DINNER: "20:30",
  },
  water_interval_mins: 90,
};

export default function RemindersCard() {
  const [settings, setSettings] = useState<ReminderSettingsData>(DEFAULT_REMINDERS);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<ReminderSettingsData>("/reminders/preferences/")
      .then((data) => {
        if (active && data) setSettings({ ...DEFAULT_REMINDERS, ...data });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiFetch("/reminders/preferences/", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
    } catch {}
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <section className="hc-card space-y-4 p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-brand" />
          <h2 className="hc-heading text-2xl text-ink">Reminders</h2>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-soft px-3.5 py-1.5 text-xs font-extrabold text-brand-soft-foreground hover:bg-brand-soft-hover disabled:opacity-60"
        >
          {saved ? <Check className="h-3.5 w-3.5 text-brand" /> : null}
          {saved ? "Saved" : saving ? "Saving..." : "Save"}
        </button>
      </div>

      {/* 4 Meal Window Inputs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(Object.keys(settings.meal_windows) as Array<keyof ReminderSettingsData["meal_windows"]>).map(
          (slot) => (
            <div key={slot}>
              <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
                {slot}
              </label>
              <input
                type="time"
                value={settings.meal_windows[slot]}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    meal_windows: { ...settings.meal_windows, [slot]: e.target.value },
                  })
                }
                className="hc-nums w-full rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
              />
            </div>
          )
        )}
      </div>

      {/* Water Interval + Soak Alert */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/35 px-3.5 py-2.5">
          <span className="text-xs font-bold text-ink">Water Nudge</span>
          <select
            value={settings.water_interval_mins}
            onChange={(e) =>
              setSettings({ ...settings, water_interval_mins: Number(e.target.value) })
            }
            className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-bold text-ink focus:border-brand focus:outline-none"
          >
            <option value={0}>Off</option>
            <option value={60}>Every 60m</option>
            <option value={90}>Every 90m</option>
            <option value={120}>Every 2h</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-surface-muted/35 px-3.5 py-2.5 text-xs font-bold text-ink">
          <span>Night-before soak alerts</span>
          <input
            type="checkbox"
            checked={settings.night_before_soak_alerts}
            onChange={(e) =>
              setSettings({ ...settings, night_before_soak_alerts: e.target.checked })
            }
            className="h-4 w-4 accent-brand"
          />
        </label>
      </div>
    </section>
  );
}