"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ReminderAlert {
  id: string;
  message: string;
}

const FALLBACK_ALERT: ReminderAlert = {
  id: "fallback-preprep",
  message: "Night-before prep: Soak 80g Rajma by 9:30 PM for tomorrow's lunch.",
};

export default function PrePrepBanner({ enabled = true }: { enabled?: boolean }) {
  const [alert, setAlert] = useState<ReminderAlert | null>(FALLBACK_ALERT);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    apiFetch<{ alerts?: ReminderAlert[] }>("/reminders/upcoming/")
      .then((res) => {
        if (!active) return;
        setAlert(res.alerts?.[0] ?? null);
      })
      .catch(() => {
        // Keep fallback while reminders endpoint is stubbed
      });

    return () => {
      active = false;
    };
  }, [enabled]);

  if (!enabled || dismissed || !alert) return null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-brand-soft/60 px-4 py-3">
      <div className="flex items-center gap-3">
        <Bell className="h-4 w-4 shrink-0 text-brand" />
        <p className="text-xs font-bold text-ink sm:text-sm">{alert.message}</p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="shrink-0 rounded-lg bg-surface px-3 py-1.5 text-xs font-extrabold text-ink shadow-sm transition-colors hover:bg-brand hover:text-brand-foreground"
      >
        Done
      </button>
    </div>
  );
}