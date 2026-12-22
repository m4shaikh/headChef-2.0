"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  CalendarRange,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import Navbar from "@/components/Navbar/Navbar";

type AppMode = "DIET_PLANNER" | "RECIPE_ONLY";
type BudgetView = "TODAY" | "WEEK" | "MONTH";
type SlotStatus = "PLANNED" | "COOKED" | "SKIPPED";

interface SavedOnboarding {
  appMode: AppMode;
  name?: string;
  dietType?: string;
  planningMode?: "FAST_REPETITIVE" | "TASTY_VARIED" | "HYBRID";
  householdServings?: number;
  cuisines?: string[];
  favoriteSplurges?: string[];
  enablePrePrepAlerts?: boolean;
  computed?: {
    bmi: number;
    bmiCategory: string;
    dailyCalories: number;
    minSafeDaily: number;
    cycleCalories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

interface MealSlot {
  id: string;
  mealType: "BREAKFAST" | "LUNCH" | "SNACK" | "DINNER";
  scheduledTime: string;
  recipeId: string;
  title: string;
  cuisine: string;
  prepMins: number;
  effortTier: "MINIMAL" | "MODERATE" | "GOURMET";
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  servingMultiplier: number;
  isLocked: boolean;
  isSplurge: boolean;
  balanceNote?: string;
  status: SlotStatus;
}

interface RecipeCardItem {
  id: string;
  title: string;
  cuisine: string;
  prepMins: number;
  calories: number;
  proteinG: number;
  effortTier: "MINIMAL" | "MODERATE" | "GOURMET";
  tags: string[];
}

const DEFAULT_PROFILE: SavedOnboarding = {
  appMode: "DIET_PLANNER",
  name: "Chef",
  dietType: "Vegetarian",
  planningMode: "FAST_REPETITIVE",
  householdServings: 1,
  cuisines: ["North Indian", "South Indian", "Asian / Indo-Chinese"],
  favoriteSplurges: ["Paneer Butter Masala + Naan (~920 kcal)", "Cheese Burst Pizza (~1100 kcal)"],
  enablePrePrepAlerts: true,
  computed: {
    bmi: 24.7,
    bmiCategory: "Healthy Range",
    dailyCalories: 1850,
    minSafeDaily: 1500,
    cycleCalories: 12950,
    proteinG: 130,
    carbsG: 195,
    fatG: 52,
  },
};

const INITIAL_SLOTS: MealSlot[] = [
  {
    id: "slot-bf-1",
    mealType: "BREAKFAST",
    scheduledTime: "08:30 AM",
    recipeId: "rec-besan-chilla",
    title: "High-Protein Paneer Besan Chilla",
    cuisine: "North Indian",
    prepMins: 12,
    effortTier: "MINIMAL",
    calories: 410,
    proteinG: 28,
    carbsG: 38,
    fatG: 14,
    servingMultiplier: 1.0,
    isLocked: false,
    isSplurge: false,
    status: "COOKED",
  },
  {
    id: "slot-ln-1",
    mealType: "LUNCH",
    scheduledTime: "01:15 PM",
    recipeId: "rec-dal-rice",
    title: "Moong Dal Tadka, Jeera Rice & Curd",
    cuisine: "North Indian",
    prepMins: 22,
    effortTier: "MINIMAL",
    calories: 560,
    proteinG: 32,
    carbsG: 76,
    fatG: 12,
    servingMultiplier: 1.0,
    isLocked: false,
    isSplurge: false,
    status: "PLANNED",
  },
  {
    id: "slot-sn-1",
    mealType: "SNACK",
    scheduledTime: "05:30 PM",
    recipeId: "rec-chana-chaat",
    title: "Roasted Chana & Sprouts Bowl",
    cuisine: "Gujarati / Home-Style",
    prepMins: 8,
    effortTier: "MINIMAL",
    calories: 240,
    proteinG: 16,
    carbsG: 34,
    fatG: 4,
    servingMultiplier: 1.0,
    isLocked: false,
    isSplurge: false,
    status: "PLANNED",
  },
  {
    id: "slot-dn-1",
    mealType: "DINNER",
    scheduledTime: "08:30 PM",
    recipeId: "rec-tofu-stirfry",
    title: "Garlic Soy Paneer & Veggie Stir-Fry",
    cuisine: "Asian / Indo-Chinese",
    prepMins: 18,
    effortTier: "MODERATE",
    calories: 590,
    proteinG: 42,
    carbsG: 42,
    fatG: 20,
    servingMultiplier: 1.0,
    isLocked: false,
    isSplurge: false,
    status: "PLANNED",
  },
];

const SWAP_ALTERNATIVES: Record<MealSlot["mealType"], Omit<MealSlot, "id" | "scheduledTime" | "status" | "isLocked" | "isSplurge">> = {
  BREAKFAST: {
    mealType: "BREAKFAST",
    recipeId: "rec-moong-dosa",
    title: "Crispy Pesarattu Dosa & Chutney",
    cuisine: "South Indian",
    prepMins: 15,
    effortTier: "MINIMAL",
    calories: 400,
    proteinG: 24,
    carbsG: 50,
    fatG: 10,
    servingMultiplier: 1.0,
  },
  LUNCH: {
    mealType: "LUNCH",
    recipeId: "rec-soya-pulao",
    title: "One-Pot Soya Chunk Matar Pulao",
    cuisine: "North Indian",
    prepMins: 25,
    effortTier: "MODERATE",
    calories: 550,
    proteinG: 38,
    carbsG: 68,
    fatG: 11,
    servingMultiplier: 1.0,
  },
  SNACK: {
    mealType: "SNACK",
    recipeId: "rec-greek-bowl",
    title: "Spiced Hung Curd Dip & Cucumber Sticks",
    cuisine: "Continental & Bowls",
    prepMins: 5,
    effortTier: "MINIMAL",
    calories: 220,
    proteinG: 18,
    carbsG: 18,
    fatG: 7,
    servingMultiplier: 1.0,
  },
  DINNER: {
    mealType: "DINNER",
    recipeId: "rec-pesto-pasta",
    title: "High-Protein Chickpea Pasta Arrabbiata",
    cuisine: "Italian",
    prepMins: 28,
    effortTier: "GOURMET",
    calories: 580,
    proteinG: 34,
    carbsG: 66,
    fatG: 16,
    servingMultiplier: 1.0,
  },
};

const DISCOVERY_RECIPES: RecipeCardItem[] = [
  {
    id: "rec-besan-chilla",
    title: "High-Protein Paneer Besan Chilla",
    cuisine: "North Indian",
    prepMins: 12,
    calories: 410,
    proteinG: 28,
    effortTier: "MINIMAL",
    tags: ["Under 15m", "High Protein"],
  },
  {
    id: "rec-tofu-stirfry",
    title: "Garlic Soy Paneer & Veggie Stir-Fry",
    cuisine: "Asian / Indo-Chinese",
    prepMins: 18,
    calories: 590,
    proteinG: 42,
    effortTier: "MODERATE",
    tags: ["High Protein", "Batch Friendly"],
  },
  {
    id: "rec-pesto-pasta",
    title: "Chickpea Pasta Arrabbiata",
    cuisine: "Italian",
    prepMins: 28,
    calories: 580,
    proteinG: 34,
    effortTier: "GOURMET",
    tags: ["Tasty & Varied"],
  },
  {
    id: "rec-moong-dosa",
    title: "Crispy Pesarattu Dosa & Chutney",
    cuisine: "South Indian",
    prepMins: 15,
    calories: 400,
    proteinG: 24,
    effortTier: "MINIMAL",
    tags: ["Under 15m", "Vegetarian"],
  },
];

const SPLURGE_PRESETS = [
  { name: "Hyderabadi Biryani", calories: 980, proteinG: 32 },
  { name: "Cheese Burst Pizza (3 slices)", calories: 1080, proteinG: 36 },
  { name: "Paneer Butter Masala + 2 Naan", calories: 920, proteinG: 28 },
  { name: "Butter Pav Bhaji", calories: 790, proteinG: 16 },
];

export default function HomePage() {
  const [profile, setProfile] = useState<SavedOnboarding>(DEFAULT_PROFILE);
  const [mode, setMode] = useState<AppMode>("DIET_PLANNER");
  const [budgetView, setBudgetView] = useState<BudgetView>("TODAY");
  const [slots, setSlots] = useState<MealSlot[]>(INITIAL_SLOTS);
  const [prePrepDone, setPrePrepDone] = useState(false);

  // Splurge / Calorie Banking modal state
  const [splurgeOpen, setSplurgeOpen] = useState(false);
  const [selectedSplurge, setSelectedSplurge] = useState(SPLURGE_PRESETS[0]);
  const [splurgeApplied, setSplurgeApplied] = useState(false);

  // Recipe search filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("headchef_onboarding_data");
      if (!raw) return;
      const parsed = JSON.parse(raw) as SavedOnboarding;
      setProfile({ ...DEFAULT_PROFILE, ...parsed });
      setMode(parsed.appMode ?? "DIET_PLANNER");
    } catch {
      // keep default skeleton data
    }
  }, []);

  const targets = profile.computed ?? DEFAULT_PROFILE.computed!;

  const todayStats = useMemo(() => {
    const consumed = slots
      .filter((s) => s.status === "COOKED")
      .reduce(
        (acc, s) => ({
          calories: acc.calories + s.calories,
          protein: acc.protein + s.proteinG,
          carbs: acc.carbs + s.carbsG,
          fat: acc.fat + s.fatG,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );
    const plannedTotal = slots.reduce((sum, s) => sum + s.calories, 0);
    return { consumed, plannedTotal };
  }, [slots]);

  // Simulated Week / Month totals built on top of Today's live consumed count
  const budgetMetrics = useMemo(() => {
    if (budgetView === "TODAY") {
      const total = targets.dailyCalories;
      const used = todayStats.consumed.calories;
      return {
        label: "Today's Remaining",
        total,
        used,
        remaining: Math.max(0, total - used),
        subtext: `${todayStats.plannedTotal} kcal scheduled across ${slots.length} meals`,
      };
    }
    if (budgetView === "WEEK") {
      const total = targets.dailyCalories * 7;
      const priorDaysUsed = targets.dailyCalories * 3 - 120; // mock 3 days already logged
      const used = priorDaysUsed + todayStats.consumed.calories;
      return {
        label: "7-Day Rolling Pool Left",
        total,
        used,
        remaining: Math.max(0, total - used),
        subtext: splurgeApplied
          ? "1 splurge meal pinned · trimmed smoothly across remaining days"
          : "4 days left in cycle · +120 kcal buffer banked",
      };
    }
    const total = targets.dailyCalories * 30;
    const priorDaysUsed = targets.dailyCalories * 11;
    const used = priorDaysUsed + todayStats.consumed.calories;
    return {
      label: "30-Day Monthly Pool Left",
      total,
      used,
      remaining: Math.max(0, total - used),
      subtext: "19 days remaining · on track with monthly calorie average",
    };
  }, [budgetView, targets.dailyCalories, todayStats, slots.length, splurgeApplied]);

  const progressPct = Math.min(100, Math.round((budgetMetrics.used / budgetMetrics.total) * 100));

  const toggleCooked = (slotId: string) => {
    setSlots((prev) =>
      prev.map((s) =>
        s.id === slotId ? { ...s, status: s.status === "COOKED" ? "PLANNED" : "COOKED" } : s
      )
    );
  };

  const handleSwapSlot = (slot: MealSlot) => {
    if (slot.isLocked) return;
    const alt = SWAP_ALTERNATIVES[slot.mealType];
    setSlots((prev) =>
      prev.map((s) =>
        s.id === slot.id
          ? {
            ...s,
            ...alt,
            id: s.id,
            scheduledTime: s.scheduledTime,
            status: "PLANNED",
            balanceNote: undefined,
          }
          : s
      )
    );
  };

  // Preview math for pinning a high-calorie favourite onto Tonight's Dinner
  const dinnerSlot = slots.find((s) => s.mealType === "DINNER");
  const splurgeSurplus = Math.max(0, selectedSplurge.calories - (dinnerSlot?.calories ?? 590));
  const lunchTrim = Math.round(splurgeSurplus * 0.35);
  const futureDaysDailyTrim = Math.round((splurgeSurplus - lunchTrim) / 3);
  const minProjectedDay = targets.dailyCalories - futureDaysDailyTrim;
  const withinSafetyFloor = minProjectedDay >= targets.minSafeDaily;

  const handleApplySplurge = () => {
    setSlots((prev) =>
      prev.map((s) => {
        if (s.mealType === "DINNER") {
          return {
            ...s,
            title: selectedSplurge.name,
            calories: selectedSplurge.calories,
            proteinG: selectedSplurge.proteinG,
            servingMultiplier: 1.0,
            isLocked: true,
            isSplurge: true,
            balanceNote: "Pinned Favourite · Locked",
          };
        }
        if (s.mealType === "LUNCH" && !s.isLocked) {
          return {
            ...s,
            calories: Math.max(320, s.calories - lunchTrim),
            servingMultiplier: 0.8,
            balanceNote: `Carbs scaled to 0.8x (-${lunchTrim} kcal) to balance Dinner`,
          };
        }
        return s;
      })
    );
    setSplurgeApplied(true);
    setSplurgeOpen(false);
  };

  const filteredRecipes = useMemo(() => {
    return DISCOVERY_RECIPES.filter((r) => {
      const matchesQuery =
        !searchQuery.trim() ||
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.cuisine.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter =
        activeFilter === "All" ||
        r.tags.includes(activeFilter) ||
        r.cuisine === activeFilter;
      return matchesQuery && matchesFilter;
    });
  }, [searchQuery, activeFilter]);

  return (
    <main className="min-h-screen bg-canvas pb-20 ">
      <div className="space-y-6 px-4 py-6 sm:px-12">
      <Navbar/>
        

        {/* ================================================================
            DIET PLANNER DASHBOARD SECTION
           ================================================================ */}

        <>
          {/* 1. Rolling Calorie Budget & Macro Card */}
          <section className="hc-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Today / Week / Month Toggle */}
              <div className="inline-flex rounded-xl bg-surface-muted p-1">
                {(["TODAY", "WEEK", "MONTH"] as BudgetView[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setBudgetView(tab)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-all ${budgetView === tab
                        ? "bg-surface text-ink shadow-sm"
                        : "text-ink-secondary hover:text-ink"
                      }`}
                  >
                    {tab === "TODAY" ? "Today" : tab === "WEEK" ? "Weekly" : "Monthly"}
                  </button>
                ))}
              </div>

              {/* Pin Favourite / Splurge Trigger */}
              <button
                type="button"
                onClick={() => setSplurgeOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-status-splurge-soft px-3.5 py-2 text-xs font-extrabold text-status-splurge transition-opacity hover:opacity-90"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Pin Favourite Food
              </button>
            </div>

            {/* Hero Remaining Calories */}
            <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-ink-secondary">
                  {budgetMetrics.label}
                </p>
                <p className="hc-nums mt-1 text-4xl font-extrabold text-ink">
                  {budgetMetrics.remaining.toLocaleString("en-IN")}{" "}
                  <span className="text-base font-bold text-ink-secondary">
                    / {budgetMetrics.total.toLocaleString("en-IN")} kcal
                  </span>
                </p>
                <p className="mt-1 text-xs font-semibold text-ink-secondary">
                  {budgetMetrics.subtext}
                </p>
              </div>

              <span className="hc-nums rounded-full bg-status-safe-soft px-3 py-1 text-xs font-bold text-status-safe">
                Safe floor: {targets.minSafeDaily} kcal/day
              </span>
            </div>

            {/* Progress Bar */}
            <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Today's Macro Breakdown */}
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-macro-protein-soft p-3">
                <p className="text-xs font-bold text-macro-protein">Protein</p>
                <p className="hc-nums mt-0.5 text-sm font-extrabold text-ink">
                  {todayStats.consumed.protein}g{" "}
                  <span className="text-xs font-semibold text-ink-secondary">
                    / {targets.proteinG}g
                  </span>
                </p>
              </div>
              <div className="rounded-xl bg-macro-carbs-soft p-3">
                <p className="text-xs font-bold text-macro-carbs">Carbs</p>
                <p className="hc-nums mt-0.5 text-sm font-extrabold text-ink">
                  {todayStats.consumed.carbs}g{" "}
                  <span className="text-xs font-semibold text-ink-secondary">
                    / {targets.carbsG}g
                  </span>
                </p>
              </div>
              <div className="rounded-xl bg-macro-fat-soft p-3">
                <p className="text-xs font-bold text-macro-fat">Fat</p>
                <p className="hc-nums mt-0.5 text-sm font-extrabold text-ink">
                  {todayStats.consumed.fat}g{" "}
                  <span className="text-xs font-semibold text-ink-secondary">
                    / {targets.fatG}g
                  </span>
                </p>
              </div>
            </div>
          </section>

          {/* 2. Smart Pre-Prep Reminder Banner */}
          {profile.enablePrePrepAlerts && !prePrepDone && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-brand-soft/60 px-4 py-3">
              <div className="flex items-center gap-3">
                <Bell className="h-4 w-4 shrink-0 text-brand" />
                <p className="text-xs font-bold text-ink sm:text-sm">
                  Night-before prep: Soak 80g Rajma by 9:30 PM for tomorrow&apos;s lunch.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrePrepDone(true)}
                className="shrink-0 rounded-lg bg-surface px-3 py-1.5 text-xs font-extrabold text-ink shadow-sm hover:bg-brand hover:text-brand-foreground"
              >
                Done
              </button>
            </div>
          )}

          {/* 3. Today's Meal Schedule */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="hc-heading text-2xl text-ink">Today&apos;s Meals</h2>
              <span className="text-xs font-bold text-ink-secondary">
                Cook Mode scales for {profile.householdServings ?? 1} · Logs 1 portion
              </span>
            </div>

            <div className="space-y-3">
              {slots.map((slot) => {
                const isCooked = slot.status === "COOKED";
                return (
                  <article
                    key={slot.id}
                    className={`hc-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${slot.isSplurge ? "border-status-splurge" : ""
                      }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-extrabold uppercase text-ink-secondary">
                          {slot.mealType} · {slot.scheduledTime}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-muted">
                          <Clock className="h-3.5 w-3.5" />
                          {slot.prepMins}m
                        </span>
                        {slot.isSplurge && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-status-splurge-soft px-2.5 py-0.5 text-[11px] font-extrabold text-status-splurge">
                            <Lock className="h-3 w-3" />
                            Splurge Locked
                          </span>
                        )}
                        {isCooked && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-status-safe-soft px-2.5 py-0.5 text-[11px] font-extrabold text-status-safe">
                            <Check className="h-3 w-3 stroke-[3]" />
                            Logged
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-extrabold text-ink">{slot.title}</h3>

                      <div className="hc-nums flex flex-wrap items-center gap-3 text-xs font-bold text-ink-secondary">
                        <span className="inline-flex items-center gap-1 text-ink">
                          <Flame className="h-3.5 w-3.5 text-brand" />
                          {slot.calories} kcal
                        </span>
                        <span className="text-macro-protein">{slot.proteinG}g P</span>
                        <span>{slot.carbsG}g C</span>
                        <span>{slot.fatG}g F</span>
                        {slot.servingMultiplier !== 1 && (
                          <span className="rounded bg-status-balanced-soft px-2 py-0.5 text-status-balanced">
                            {slot.servingMultiplier}x portion
                          </span>
                        )}
                      </div>

                      {slot.balanceNote && (
                        <p className="text-xs font-bold text-status-balanced">
                          {slot.balanceNote}
                        </p>
                      )}
                    </div>

                    {/* Slot Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      {!slot.isLocked && !isCooked && (
                        <button
                          type="button"
                          onClick={() => handleSwapSlot(slot)}
                          title="Swap dish"
                          className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-xs font-bold text-ink-secondary hover:border-brand hover:text-ink"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Swap
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleCooked(slot.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${isCooked
                            ? "bg-status-safe-soft text-status-safe"
                            : "border border-border bg-surface text-ink hover:bg-surface-muted"
                          }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isCooked ? "Eaten" : "Mark Eaten"}
                      </button>

                      {!slot.isSplurge && (
                        <Link
                          href={`/cook/${slot.recipeId}?slot=${slot.id}&scale=${slot.servingMultiplier}`}
                          className="hc-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                        >
                          <ChefHat className="h-3.5 w-3.5" />
                          Cook Now
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
       
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/30 bg-brand-soft/60 p-5">
          <div>
            <h2 className="hc-heading text-2xl text-ink">
              Cook Hands-Free with Smart Timers
            </h2>
            <p className="mt-1 text-xs font-semibold text-ink-secondary sm:text-sm">
              Want BMI targets, weekly meal plans &amp; calorie banking for favourite foods?
            </p>
          </div>
          <Link
            href="/onboarding/setup"
            className="hc-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
          >
            Enable Diet Planner
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>


        {/* ================================================================
            SHARED RECIPE DISCOVERY FEED (Both Modes)
           ================================================================ */}
        <section className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="hc-heading text-2xl text-ink">
              {mode === "DIET_PLANNER" ? "Explore & Cook Anytime" : "Recommended Recipes"}
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                placeholder="Search dish or cuisine..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface py-2 pr-3 pl-9 text-xs font-semibold text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {/* Filter Chips */}
          <div className="flex flex-wrap gap-2">
            {["All", "Under 15m", "High Protein", "North Indian", "South Indian", "Asian / Indo-Chinese", "Italian"].map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setActiveFilter(chip)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${activeFilter === chip
                      ? "border-brand bg-brand text-brand-foreground"
                      : "border-border bg-surface text-ink-secondary hover:text-ink"
                    }`}
                >
                  {chip}
                </button>
              )
            )}
          </div>

          {/* Recipe Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {filteredRecipes.map((recipe) => (
              <article
                key={recipe.id}
                className="hc-card flex flex-col justify-between p-5 transition-transform hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
                    <span>{recipe.cuisine}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-brand" />
                      {recipe.prepMins} mins
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-extrabold text-ink">
                    {recipe.title}
                  </h3>
                  <div className="hc-nums mt-2 flex items-center gap-3 text-xs font-bold">
                    <span className="text-ink">{recipe.calories} kcal</span>
                    <span className="text-macro-protein">{recipe.proteinG}g protein</span>
                    <span className="rounded bg-surface-muted px-2 py-0.5 text-ink-secondary">
                      {recipe.effortTier}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/cook/${recipe.id}?servings=${profile.householdServings ?? 1}`}
                  className="hc-btn-secondary mt-5 flex items-center justify-center gap-2 py-2.5 text-xs"
                >
                  <UtensilsCrossed className="h-3.5 w-3.5" />
                  Start Guided Cook Mode
                </Link>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* ================================================================
          CALORIE BANKING / PIN FAVOURITE PREVIEW MODAL
         ================================================================ */}
      {splurgeOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="hc-card w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h2 className="hc-heading text-2xl text-ink">Pin High-Calorie Favourite</h2>
              <button
                type="button"
                onClick={() => setSplurgeOpen(false)}
                className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs font-semibold text-ink-secondary">
              Replacing Tonight&apos;s Dinner—other meals auto-adjust to keep your weekly pool on track.
            </p>

            {/* Choose Splurge Food */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SPLURGE_PRESETS.map((item) => {
                const active = selectedSplurge.name === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setSelectedSplurge(item)}
                    className={`rounded-xl border p-3 text-left transition-all ${active
                        ? "border-status-splurge bg-status-splurge-soft"
                        : "border-border bg-surface-muted/40"
                      }`}
                  >
                    <p className="text-xs font-extrabold text-ink">{item.name}</p>
                    <p className="hc-nums mt-0.5 text-xs font-bold text-ink-secondary">
                      {item.calories} kcal · {item.proteinG}g P
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Rebalance Impact Preview */}
            <div className="mt-5 space-y-2 rounded-2xl border border-border bg-surface-muted/40 p-4">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-ink-secondary">Surplus to Balance</span>
                <span className="hc-nums text-status-splurge">+{splurgeSurplus} kcal</span>
              </div>
              <ul className="space-y-1.5 text-xs font-semibold text-ink">
                <li>
                  • Today&apos;s Lunch carbs scaled to <strong>0.8x</strong> (
                  <span className="text-status-balanced">-{lunchTrim} kcal</span>)
                </li>
                <li>
                  • Next 3 unlocked days trimmed by{" "}
                  <strong className="hc-nums">-{futureDaysDailyTrim} kcal/day</strong>
                </li>
              </ul>

              <div
                className={`mt-2 rounded-xl px-3 py-2 text-xs font-bold ${withinSafetyFloor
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
                onClick={() => setSplurgeOpen(false)}
                className="rounded-xl px-4 py-2.5 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplySplurge}
                className="hc-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Apply &amp; Rebalance Week
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}