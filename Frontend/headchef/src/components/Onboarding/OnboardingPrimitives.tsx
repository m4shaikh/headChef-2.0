"use client";

import { useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";

type Tone = "brand" | "danger" | "splurge";

const TONE_STYLES: Record<Tone, { label: string; active: string; customPill: string }> = {
  brand: {
    label: "text-ink-secondary",
    active: "border-brand bg-brand-soft text-ink",
    customPill: "bg-brand-soft text-ink",
  },
  danger: {
    label: "text-status-overflow",
    active: "border-status-overflow bg-status-overflow-soft text-status-overflow",
    customPill: "bg-status-overflow-soft text-status-overflow",
  },
  splurge: {
    label: "text-status-splurge",
    active: "border-status-splurge bg-status-splurge-soft text-status-splurge",
    customPill: "bg-status-splurge-soft text-status-splurge",
  },
};

export function StepHeader({
  title,
  subtitle,
  badge,
}: {
  title: string;
  subtitle: string;
  badge?: ReactNode;
}) {
  return (
    <div>
      {badge}
      <h2
        id="onboarding-modal-title"
        className={`hc-heading text-3xl text-ink ${badge ? "mt-2" : ""}`}
      >
        {title}
      </h2>
      <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>
    </div>
  );
}

export function SelectableCard({
  selected,
  onClick,
  variant = "soft",
  className = "",
  children,
}: {
  selected: boolean;
  onClick: () => void;
  variant?: "soft" | "solid";
  className?: string;
  children: ReactNode;
}) {
  const activeClass =
    variant === "solid"
      ? "border-brand bg-brand text-brand-foreground"
      : "border-brand bg-brand-soft text-ink";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border transition-all ${
        selected
          ? activeClass
          : "border-border bg-surface-muted/40 text-ink-secondary hover:border-border-strong"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary">
        {label}
      </label>
      <input
        type="number"
        min={min}
        max={max}
        value={value || ""}
        onChange={(e) => onChange(Number(e.target.value))}
        className="hc-nums w-full rounded-xl border border-border bg-surface-muted/60 px-4 py-3 text-sm font-bold text-ink focus:border-brand focus:bg-surface focus:outline-none"
      />
    </div>
  );
}

export function TagPicker({
  label,
  presets = [],
  selected,
  onToggle,
  onAddCustom,
  placeholder,
  tone = "brand",
  solidActive = false,
}: {
  label: string;
  presets?: readonly string[];
  selected: string[];
  onToggle: (value: string) => void;
  onAddCustom?: (value: string) => void;
  placeholder?: string;
  tone?: Tone;
  solidActive?: boolean;
}) {
  const [inputValue, setInputValue] = useState("");
  const styles = TONE_STYLES[tone];
  const customSelected = selected.filter((item) => !presets.includes(item));

  const submitCustom = () => {
    const clean = inputValue.trim();
    if (!clean || !onAddCustom) return;
    onAddCustom(clean);
    setInputValue("");
  };

  return (
    <div>
      <p className={`mb-2 text-xs font-bold uppercase ${styles.label}`}>{label}</p>

      {presets.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-2">
          {presets.map((item) => {
            const active = selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => onToggle(item)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? solidActive
                      ? "border-brand bg-brand text-brand-foreground"
                      : styles.active
                    : "border-border bg-surface-muted/50 text-ink-secondary hover:text-ink"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      )}

      {onAddCustom && (
        <div className="flex gap-2">
          <input
            type="text"
            placeholder={placeholder}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submitCustom();
              }
            }}
            className="flex-1 rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-semibold text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            onClick={submitCustom}
            aria-label={`Add ${label}`}
            className="rounded-xl bg-surface-muted px-3 text-ink transition-colors hover:bg-brand-soft"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      )}

      {customSelected.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {customSelected.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${styles.customPill}`}
            >
              {tag}
              <button
                type="button"
                onClick={() => onToggle(tag)}
                aria-label={`Remove ${tag}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ToggleRow({
  icon,
  label,
  checked,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-sm font-bold text-ink">
      <span className="inline-flex items-center gap-2">
        {icon}
        {label}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-brand"
      />
    </label>
  );
}