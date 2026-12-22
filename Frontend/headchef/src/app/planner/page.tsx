"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CalendarRange,
  Check,
  ChefHat,
  Clock,
  Flame,
  Lock,
  RefreshCw,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  Unlock,
  X,
} from "lucide-react";
import Navbar from "@/components/Navbar/Navbar";

type CycleView = "WEEKLY" | "MONTHLY";
type PlanningMode = "FAST_REPETITIVE" | "TASTY_VARIED" | "HYBRID";
type DayStatus = "COMPLETED" | "NORMAL" | "SPLURGE" | "BALANCED";

interface IngredientLine {
  name: string;
  qty: number;
  unit: string;
  aisle: "Protein & Dairy" | "Grains & Pulses" | "Produce" | "Pantry";
}

interface MealTemplate {
  recipeId: string;
  title: string;
  cuisine: string;
  prepMins: number;
  calories: number;
  proteinG: number;
  effortTier: "MINIMAL" | "MODERATE" | "GOURMET";
  ingredients: IngredientLine[];
}

interface PlannerSlot {
  id: string;
  mealType: "BREAKFAST" | "LUNCH" | "SNACK" | "DINNER";
  recipeId: string;
  title: string;
  cuisine: string;
  prepMins: number;
  baseCalories: number;
  adjustedCalories: number;
  proteinG: number;
  servingMultiplier: number;
  isLocked: boolean;
  isSplurge: boolean;
  balanceNote?: string;
  ingredients: IngredientLine[];
}

interface PlannerDay {
  dayIndex: number; // 0..29
  shortDay: string; // Mon, Tue...
  dateLabel: string; // Nov 29
  isPast: boolean;
  slots: PlannerSlot[];
}

interface LastAdjustmentSnapshot {
  label: string;
  surplusKcal: number;
  previousDays: PlannerDay[];
}

// Fast & Repetitive pool: intentionally reuses only 2 anchor meals per slot -> minimal grocery list
const FAST_POOL: Record<PlannerSlot["mealType"], MealTemplate[]> = {
  BREAKFAST: [
    {
      recipeId: "rec-besan-chilla",
      title: "High-Protein Paneer Besan Chilla",
      cuisine: "North Indian",
      prepMins: 12,
      calories: 410,
      proteinG: 28,
      effortTier: "MINIMAL",
      ingredients: [
        { name: "Low-Fat Paneer", qty: 80, unit: "g", aisle: "Protein & Dairy" },
        { name: "Besan (Gram Flour)", qty: 55, unit: "g", aisle: "Grains & Pulses" },
        { name: "Onion & Tomato", qty: 50, unit: "g", aisle: "Produce" },
      ],
    },
    {
      recipeId: "rec-oats-whey",
      title: "Overnight Protein Oats & Chia",
      cuisine: "Continental",
      prepMins: 5,
      calories: 400,
      proteinG: 30,
      effortTier: "MINIMAL",
      ingredients: [
        { name: "Rolled Oats", qty: 60, unit: "g", aisle: "Grains & Pulses" },
        { name: "Low-Fat Milk / Curd", qty: 200, unit: "ml", aisle: "Protein & Dairy" },
        { name: "Chia Seeds", qty: 10, unit: "g", aisle: "Pantry" },
      ],
    },
  ],
  LUNCH: [
    {
      recipeId: "rec-dal-rice",
      title: "Moong Dal Tadka, Jeera Rice & Curd",
      cuisine: "North Indian",
      prepMins: 20,
      calories: 560,
      proteinG: 32,
      effortTier: "MINIMAL",
      ingredients: [
        { name: "Yellow Moong Dal", qty: 75, unit: "g", aisle: "Grains & Pulses" },
        { name: "Basmati Rice", qty: 65, unit: "g", aisle: "Grains & Pulses" },
        { name: "Low-Fat Milk / Curd", qty: 100, unit: "ml", aisle: "Protein & Dairy" },
      ],
    },
  ],
  SNACK: [
    {
      recipeId: "rec-chana-chaat",
      title: "Roasted Chana & Sprouts Bowl",
      cuisine: "Gujarati / Home-Style",
      prepMins: 5,
      calories: 240,
      proteinG: 16,
      effortTier: "MINIMAL",
      ingredients: [
        { name: "Roasted Chana", qty: 45, unit: "g", aisle: "Grains & Pulses" },
        { name: "Moong Sprouts", qty: 60, unit: "g", aisle: "Produce" },
      ],
    },
  ],
  DINNER: [
    {
      recipeId: "rec-tofu-stirfry",
      title: "Garlic Soy Paneer & Veggie Stir-Fry",
      cuisine: "Asian / Indo-Chinese",
      prepMins: 16,
      calories: 590,
      proteinG: 42,
      effortTier: "MINIMAL",
      ingredients: [
        { name: "Low-Fat Paneer", qty: 150, unit: "g", aisle: "Protein & Dairy" },
        { name: "Bell Peppers & Broccoli", qty: 140, unit: "g", aisle: "Produce" },
        { name: "Soy Sauce & Garlic", qty: 15, unit: "ml", aisle: "Pantry" },
      ],
    },
  ],
};

// Tasty & Varied pool: distinct recipes across the week with similar calories, longer cook times
const TASTY_POOL: Record<PlannerSlot["mealType"], MealTemplate[]> = {
  BREAKFAST: [
    {
      recipeId: "rec-moong-dosa",
      title: "Crispy Pesarattu Dosa & Ginger Chutney",
      cuisine: "South Indian",
      prepMins: 25,
      calories: 420,
      proteinG: 24,
      effortTier: "MODERATE",
      ingredients: [
        { name: "Whole Green Moong", qty: 70, unit: "g", aisle: "Grains & Pulses" },
        { name: "Fresh Ginger & Curry Leaves", qty: 20, unit: "g", aisle: "Produce" },
      ],
    },
    {
      recipeId: "rec-shakshuka-paneer",
      title: "Spiced Tomato Paneer Shakshuka + Toast",
      cuisine: "Mediterranean",
      prepMins: 30,
      calories: 430,
      proteinG: 26,
      effortTier: "GOURMET",
      ingredients: [
        { name: "Low-Fat Paneer", qty: 90, unit: "g", aisle: "Protein & Dairy" },
        { name: "Ripe Tomatoes & Bell Peppers", qty: 150, unit: "g", aisle: "Produce" },
        { name: "Sourdough Bread", qty: 2, unit: "slices", aisle: "Grains & Pulses" },
      ],
    },
    {
      recipeId: "rec-avocado-poha",
      title: "Indori Peanuts Poha & Spiced Sprouts",
      cuisine: "North Indian",
      prepMins: 20,
      calories: 405,
      proteinG: 18,
      effortTier: "MODERATE",
      ingredients: [
        { name: "Thick Poha", qty: 65, unit: "g", aisle: "Grains & Pulses" },
        { name: "Roasted Peanuts", qty: 20, unit: "g", aisle: "Pantry" },
        { name: "Pomegranate & Coriander", qty: 40, unit: "g", aisle: "Produce" },
      ],
    },
  ],
  LUNCH: [
    {
      recipeId: "rec-rajma-bowl",
      title: "Slow-Simmered Punjabi Rajma Burrito Bowl",
      cuisine: "North Indian",
      prepMins: 38,
      calories: 570,
      proteinG: 30,
      effortTier: "GOURMET",
      ingredients: [
        { name: "Red Kidney Beans (Rajma)", qty: 80, unit: "g", aisle: "Grains & Pulses" },
        { name: "Brown Rice", qty: 60, unit: "g", aisle: "Grains & Pulses" },
        { name: "Sweet Corn & Salsa", qty: 80, unit: "g", aisle: "Produce" },
      ],
    },
    {
      recipeId: "rec-thai-curry",
      title: "Thai Green Curry with Tofu & Jasmine Rice",
      cuisine: "Asian / Indo-Chinese",
      prepMins: 40,
      calories: 580,
      proteinG: 29,
      effortTier: "GOURMET",
      ingredients: [
        { name: "Firm Tofu", qty: 130, unit: "g", aisle: "Protein & Dairy" },
        { name: "Light Coconut Milk", qty: 100, unit: "ml", aisle: "Pantry" },
        { name: "Zucchini & Thai Basil", qty: 120, unit: "g", aisle: "Produce" },
      ],
    },
    {
      recipeId: "rec-pesto-pasta",
      title: "High-Protein Chickpea Pasta Arrabbiata",
      cuisine: "Italian",
      prepMins: 32,
      calories: 560,
      proteinG: 34,
      effortTier: "GOURMET",
      ingredients: [
        { name: "Chickpea Penne Pasta", qty: 85, unit: "g", aisle: "Grains & Pulses" },
        { name: "Cherry Tomatoes & Basil", qty: 130, unit: "g", aisle: "Produce" },
        { name: "Olive Oil & Chilli Flakes", qty: 10, unit: "ml", aisle: "Pantry" },
      ],
    },
  ],
  SNACK: [
    {
      recipeId: "rec-hummus-pita",
      title: "Smoky Beetroot Hummus & Crisp Veggies",
      cuisine: "Mediterranean",
      prepMins: 15,
      calories: 245,
      proteinG: 14,
      effortTier: "MODERATE",
      ingredients: [
        { name: "Boiled Chickpeas", qty: 60, unit: "g", aisle: "Grains & Pulses" },
        { name: "Beetroot & Carrot Sticks", qty: 90, unit: "g", aisle: "Produce" },
        { name: "Tahini Paste", qty: 10, unit: "g", aisle: "Pantry" },
      ],
    },
    {
      recipeId: "rec-dhokla",
      title: "Steamed Khaman Dhokla with Mustard Tadka",
      cuisine: "Gujarati / Home-Style",
      prepMins: 22,
      calories: 235,
      proteinG: 13,
      effortTier: "MODERATE",
      ingredients: [
        { name: "Besan (Gram Flour)", qty: 50, unit: "g", aisle: "Grains & Pulses" },
        { name: "Mustard Seeds & Green Chilli", qty: 10, unit: "g", aisle: "Pantry" },
      ],
    },
  ],
  DINNER: [
    {
      recipeId: "rec-paneer-tikka-wrap",
      title: "Charred Tandoori Paneer Tikka Whole-Wheat Wrap",
      cuisine: "North Indian",
      prepMins: 35,
      calories: 585,
      proteinG: 39,
      effortTier: "GOURMET",
      ingredients: [
        { name: "Low-Fat Paneer", qty: 140, unit: "g", aisle: "Protein & Dairy" },
        { name: "Whole-Wheat Roti / Tortilla", qty: 2, unit: "pcs", aisle: "Grains & Pulses" },
        { name: "Mint Chutney & Red Onion", qty: 60, unit: "g", aisle: "Produce" },
      ],
    },
    {
      recipeId: "rec-soba-noodles",
      title: "Sesame Peanut Soba Noodles with Edamame",
      cuisine: "Asian / Indo-Chinese",
      prepMins: 30,
      calories: 575,
      proteinG: 33,
      effortTier: "GOURMET",
      ingredients: [
        { name: "Buckwheat Soba Noodles", qty: 75, unit: "g", aisle: "Grains & Pulses" },
        { name: "Shelled Edamame", qty: 90, unit: "g", aisle: "Protein & Dairy" },
        { name: "Sesame Oil & Spring Onion", qty: 20, unit: "g", aisle: "Pantry" },
      ],
    },
    {
      recipeId: "rec-stuffed-peppers",
      title: "Mexican Quinoa & Black Bean Stuffed Peppers",
      cuisine: "Mexican",
      prepMins: 42,
      calories: 565,
      proteinG: 31,
      effortTier: "GOURMET",
      ingredients: [
        { name: "Quinoa & Black Beans", qty: 95, unit: "g", aisle: "Grains & Pulses" },
        { name: "Large Bell Peppers", qty: 2, unit: "pcs", aisle: "Produce" },
        { name: "Light Mozzarella", qty: 30, unit: "g", aisle: "Protein & Dairy" },
      ],
    },
  ],
};

const SPLURGE_OPTIONS = [
  { name: "Hyderabadi Dum Biryani", calories: 1020, proteinG: 32 },
  { name: "Wood-Fired Cheese Pizza (3 slices)", calories: 1120, proteinG: 38 },
  { name: "Paneer Butter Masala + 2 Garlic Naan", calories: 960, proteinG: 29 },
  { name: "Chole Bhature + Lassi", calories: 1050, proteinG: 24 },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Nov", "Dec"];

function pickTemplate(
  mode: PlanningMode,
  mealType: PlannerSlot["mealType"],
  dayIndex: number
): MealTemplate {
  const isWeekend = dayIndex % 7 === 0 || dayIndex % 7 === 6;
  const pool =
    mode === "FAST_REPETITIVE"
      ? FAST_POOL[mealType]
      : mode === "TASTY_VARIED"
        ? TASTY_POOL[mealType]
        : isWeekend
          ? TASTY_POOL[mealType]
          : FAST_POOL[mealType];

  return pool[dayIndex % pool.length];
}

function buildCycleDays(mode: PlanningMode, existing?: PlannerDay[]): PlannerDay[] {
  const baseDate = new Date(2026, 10, 29); // Sun Nov 29, 2026
  const mealOrder: PlannerSlot["mealType"][] = ["BREAKFAST", "LUNCH", "SNACK", "DINNER"];

  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    const prevDay = existing?.[i];

    const slots: PlannerSlot[] = mealOrder.map((mealType) => {
      const prevSlot = prevDay?.slots.find((s) => s.mealType === mealType);
      // Preserve locked or splurge meals when user switches planning mode mid-cycle
      if (prevSlot && (prevSlot.isLocked || prevSlot.isSplurge)) {
        return prevSlot;
      }
      const tpl = pickTemplate(mode, mealType, i);
      return {
        id: `day-${i}-${mealType}`,
        mealType,
        recipeId: tpl.recipeId,
        title: tpl.title,
        cuisine: tpl.cuisine,
        prepMins: tpl.prepMins,
        baseCalories: tpl.calories,
        adjustedCalories: tpl.calories,
        proteinG: tpl.proteinG,
        servingMultiplier: 1.0,
        isLocked: false,
        isSplurge: false,
        ingredients: tpl.ingredients,
      };
    });

    return {
      dayIndex: i,
      shortDay: WEEKDAYS[d.getDay()],
      dateLabel: `${MONTHS[d.getMonth() === 10 ? 0 : 1]} ${d.getDate()}`,
      isPast: false,
      slots,
    };
  });
}

function getDayStatus(day: PlannerDay): DayStatus {
  if (day.isPast) return "COMPLETED";
  if (day.slots.some((s) => s.isSplurge)) return "SPLURGE";
  if (day.slots.some((s) => s.servingMultiplier < 1 || s.balanceNote)) return "BALANCED";
  return "NORMAL";
}

export default function PlannerPage() {
  const [cycleView, setCycleView] = useState<CycleView>("WEEKLY");
  const [planningMode, setPlanningMode] = useState<PlanningMode>("FAST_REPETITIVE");
  const [dailyTarget, setDailyTarget] = useState(1800);
  const [minSafeDaily, setMinSafeDaily] = useState(1500);
  const [householdServings, setHouseholdServings] = useState(1);

  const [days, setDays] = useState<PlannerDay[]>(() => buildCycleDays("FAST_REPETITIVE"));
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  // Modals & Undo banner
  const [splurgeModalOpen, setSplurgeModalOpen] = useState(false);
  const [selectedSplurge, setSelectedSplurge] = useState(SPLURGE_OPTIONS[0]);
  const [splurgeTargetMeal, setSplurgeTargetMeal] = useState<"LUNCH" | "DINNER">("DINNER");
  const [lastAdjustment, setLastAdjustment] = useState<LastAdjustmentSnapshot | null>(null);
  const [groceryOpen, setGroceryOpen] = useState(false);

  // Hydrate targets from onboarding localStorage if available
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("headchef_onboarding_data");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.planningMode) {
        setPlanningMode(parsed.planningMode);
        setDays(buildCycleDays(parsed.planningMode));
      }
      if (parsed.planCycle === "MONTHLY" || parsed.planCycle === "WEEKLY") {
        setCycleView(parsed.planCycle);
      }
      if (parsed.householdServings) setHouseholdServings(parsed.householdServings);
      if (parsed.computed?.dailyCalories) setDailyTarget(parsed.computed.dailyCalories);
      if (parsed.computed?.minSafeDaily) setMinSafeDaily(parsed.computed.minSafeDaily);
    } catch {
      // keep defaults
    }
  }, []);

  const visibleDays = useMemo(
    () => (cycleView === "WEEKLY" ? days.slice(0, 7) : days),
    [cycleView, days]
  );

  const activeDay = days[selectedDayIdx] ?? days[0];

  const handleCycleChange = (next: CycleView) => {
    setCycleView(next);
    if (next === "WEEKLY" && selectedDayIdx > 6) {
      setSelectedDayIdx(0);
    }
  };

  const handleModeSwitch = (nextMode: PlanningMode) => {
    setPlanningMode(nextMode);
    setDays((prev) => buildCycleDays(nextMode, prev));
  };

  const toggleLock = (dayIndex: number, slotId: string) => {
    setDays((prev) =>
      prev.map((d) =>
        d.dayIndex !== dayIndex
          ? d
          : {
            ...d,
            slots: d.slots.map((s) =>
              s.id === slotId ? { ...s, isLocked: !s.isLocked } : s
            ),
          }
      )
    );
  };

  const swapSlotRecipe = (dayIndex: number, slot: PlannerSlot) => {
    if (slot.isLocked) return;
    const pool = [...FAST_POOL[slot.mealType], ...TASTY_POOL[slot.mealType]];
    const alt = pool.find((t) => t.recipeId !== slot.recipeId) ?? pool[0];
    setDays((prev) =>
      prev.map((d) =>
        d.dayIndex !== dayIndex
          ? d
          : {
            ...d,
            slots: d.slots.map((s) =>
              s.id === slot.id
                ? {
                  ...s,
                  recipeId: alt.recipeId,
                  title: alt.title,
                  cuisine: alt.cuisine,
                  prepMins: alt.prepMins,
                  baseCalories: alt.calories,
                  adjustedCalories: Math.round(alt.calories * s.servingMultiplier),
                  proteinG: alt.proteinG,
                  ingredients: alt.ingredients,
                }
                : s
            ),
          }
      )
    );
  };

  // Calorie Banking Dry-Run Calculation for the selected day
  const rebalancePreview = useMemo(() => {
    const targetSlot = activeDay.slots.find((s) => s.mealType === splurgeTargetMeal);
    const surplus = Math.max(0, selectedSplurge.calories - (targetSlot?.adjustedCalories ?? 560));

    const windowLimit = cycleView === "WEEKLY" ? 7 : 30;
    const candidateDayIndices = days
      .slice(0, windowLimit)
      .filter(
        (d) =>
          d.dayIndex !== activeDay.dayIndex &&
          d.slots.some((s) => s.mealType === "LUNCH" && !s.isLocked && !s.isSplurge)
      )
      .map((d) => d.dayIndex);

    const spreadCount = Math.max(1, Math.min(candidateDayIndices.length, 5));
    const affectedIndices = candidateDayIndices.slice(0, spreadCount);
    const trimPerDay = Math.round(surplus / spreadCount);

    const lowestDayAfterTrim = affectedIndices.reduce((minVal, idx) => {
      const dayTotal = days[idx].slots.reduce((sum, s) => sum + s.adjustedCalories, 0);
      return Math.min(minVal, dayTotal - trimPerDay);
    }, dailyTarget);

    return {
      surplus,
      affectedIndices,
      trimPerDay,
      lowestDayAfterTrim,
      isSafe: lowestDayAfterTrim >= minSafeDaily && candidateDayIndices.length > 0,
    };
  }, [activeDay, splurgeTargetMeal, selectedSplurge, cycleView, days, dailyTarget, minSafeDaily]);

  const applySplurgeAndRebalance = () => {
    const snapshot = days;
    const { surplus, affectedIndices, trimPerDay } = rebalancePreview;

    const updated = days.map((d) => {
      if (d.dayIndex === activeDay.dayIndex) {
        return {
          ...d,
          slots: d.slots.map((s) =>
            s.mealType === splurgeTargetMeal
              ? {
                ...s,
                title: selectedSplurge.name,
                cuisine: "Favourite Splurge",
                prepMins: 0,
                adjustedCalories: selectedSplurge.calories,
                proteinG: selectedSplurge.proteinG,
                servingMultiplier: 1.0,
                isLocked: true,
                isSplurge: true,
                balanceNote: `Pinned (+${surplus} kcal balanced across ${affectedIndices.length} days)`,
                ingredients: [],
              }
              : s
          ),
        };
      }

      if (affectedIndices.includes(d.dayIndex)) {
        return {
          ...d,
          slots: d.slots.map((s) => {
            if (s.mealType !== "LUNCH") return s;
            const nextCal = Math.max(300, s.adjustedCalories - trimPerDay);
            const nextScale = Number(Math.max(0.65, nextCal / s.baseCalories).toFixed(2));
            return {
              ...s,
              adjustedCalories: nextCal,
              servingMultiplier: nextScale,
              balanceNote: `Trimmed -${trimPerDay} kcal to bank ${activeDay.shortDay} ${splurgeTargetMeal.toLowerCase()}`,
            };
          }),
        };
      }

      return d;
    });

    setLastAdjustment({
      label: `Pinned ${selectedSplurge.name} on ${activeDay.shortDay} ${activeDay.dateLabel}`,
      surplusKcal: surplus,
      previousDays: snapshot,
    });
    setDays(updated);
    setSplurgeModalOpen(false);
  };

  const handleUndoAdjustment = () => {
    if (!lastAdjustment) return;
    setDays(lastAdjustment.previousDays);
    setLastAdjustment(null);
  };

  // Cycle Calorie Summary
  const cycleStats = useMemo(() => {
    const budget = dailyTarget * visibleDays.length;
    const planned = visibleDays.reduce(
      (sum, d) => sum + d.slots.reduce((ds, s) => ds + s.adjustedCalories, 0),
      0
    );
    const splurgeCount = visibleDays.filter((d) => getDayStatus(d) === "SPLURGE").length;
    const avgPrep = Math.round(
      visibleDays.reduce(
        (sum, d) => sum + d.slots.reduce((ds, s) => ds + s.prepMins, 0),
        0
      ) / visibleDays.length
    );
    return { budget, planned, splurgeCount, avgPrep };
  }, [visibleDays, dailyTarget]);

  // Aggregated Grocery List for the visible cycle
  const groceryList = useMemo(() => {
    const map = new Map<
      string,
      { name: string; qty: number; unit: string; aisle: IngredientLine["aisle"] }
    >();

    visibleDays.forEach((d) => {
      d.slots.forEach((s) => {
        s.ingredients.forEach((ing) => {
          const key = `${ing.name}|${ing.unit}`;
          const scaled = ing.qty * s.servingMultiplier * householdServings;
          const prev = map.get(key);
          if (prev) {
            prev.qty += scaled;
          } else {
            map.set(key, { name: ing.name, qty: scaled, unit: ing.unit, aisle: ing.aisle });
          }
        });
      });
    });

    const grouped: Record<string, Array<{ name: string; qty: number; unit: string }>> = {};
    Array.from(map.values()).forEach((item) => {
      if (!grouped[item.aisle]) grouped[item.aisle] = [];
      grouped[item.aisle].push({
        name: item.name,
        qty: Math.round(item.qty),
        unit: item.unit,
      });
    });

    return { grouped, uniqueCount: map.size };
  }, [visibleDays, householdServings]);

  const activeDayTotals = useMemo(() => {
    return activeDay.slots.reduce(
      (acc, s) => ({
        calories: acc.calories + s.adjustedCalories,
        protein: acc.protein + s.proteinG,
        prepMins: acc.prepMins + s.prepMins,
      }),
      { calories: 0, protein: 0, prepMins: 0 }
    );
  }, [activeDay]);

  return (
    <div className="min-h-screen bg-canvas ">
      <Navbar/>
      <main className="px-4 py-8 pb-20 sm:px-12">
        <div className=" space-y-5">
          {/* Top Back + Actions Header (No Navbar) */}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
      
              <div>
                <h1 className="hc-heading text-2xl text-ink sm:text-3xl">Meal Planner</h1>
                <p className="hc-nums text-xs font-semibold text-ink-secondary">
                  {cycleView === "WEEKLY" ? "7-Day" : "30-Day"} Pool:{" "}
                  {cycleStats.planned.toLocaleString("en-IN")} /{" "}
                  {cycleStats.budget.toLocaleString("en-IN")} kcal · Avg {cycleStats.avgPrep}m cook/day
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGroceryOpen(true)}
              className="hc-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs"
            >
              <ShoppingBasket className="h-4 w-4 text-brand" />
              Grocery List ({groceryList.uniqueCount})
            </button>
          </header>

          {/* Controls Strip: Weekly/Monthly + Planning Priority Mode */}
          <section className="hc-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
            {/* Weekly vs Monthly Toggle */}
            <div className="inline-flex rounded-xl bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => handleCycleChange("WEEKLY")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-all ${cycleView === "WEEKLY"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-secondary hover:text-ink"
                  }`}
              >
                <CalendarRange className="h-3.5 w-3.5 text-brand" />
                Weekly (7d)
              </button>
              <button
                type="button"
                onClick={() => handleCycleChange("MONTHLY")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-all ${cycleView === "MONTHLY"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-secondary hover:text-ink"
                  }`}
              >
                <Calendar className="h-3.5 w-3.5 text-brand" />
                Monthly (30d)
              </button>
            </div>

            {/* Priority Mode Switcher (Preserves Locked Slots) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "FAST_REPETITIVE", label: "Fast & Repetitive" },
                  { id: "HYBRID", label: "Hybrid Batch" },
                  { id: "TASTY_VARIED", label: "Tasty & Varied" },
                ] as Array<{ id: PlanningMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeSwitch(m.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${planningMode === m.id
                      ? "border-brand bg-brand-soft text-ink"
                      : "border-border bg-surface-muted/40 text-ink-secondary hover:text-ink"
                    }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </section>

            {/* Undo Banner after Calorie Banking */}
          {lastAdjustment && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-status-balanced bg-status-balanced-soft px-4 py-3">
              <p className="text-xs font-bold text-status-balanced">
                {lastAdjustment.label} · +{lastAdjustment.surplusKcal} kcal balanced smoothly across
                unlocked days.
              </p>
              <button
                type="button"
                onClick={handleUndoAdjustment}
                className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-extrabold text-ink shadow-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Undo Balance
              </button>
            </div>
          )}

          {/* ================================================================
            DATE SELECTOR: 7-DAY STRIP OR 30-DAY HEATMAP GRID
           ================================================================ */}
          <section className="hc-card p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-ink-secondary">
              <span>Select a day to inspect, lock, or pin a favourite food</span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-status-safe" /> On Target
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-status-splurge" /> Splurge Day
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-status-balanced" /> Trimmed Balance
                </span>
              </div>
            </div>

            {cycleView === "WEEKLY" ? (
              <div className="grid grid-cols-7 gap-2">
                {visibleDays.map((day) => {
                  const status = getDayStatus(day);
                  const selected = day.dayIndex === selectedDayIdx;
                  const totalKcal = day.slots.reduce((s, x) => s + x.adjustedCalories, 0);

                  return (
                    <button
                      key={day.dayIndex}
                      type="button"
                      onClick={() => setSelectedDayIdx(day.dayIndex)}
                      className={`flex flex-col items-center rounded-2xl border px-1.5 py-3 transition-all ${selected
                          ? "border-brand bg-brand-soft shadow-sm"
                          : "border-border bg-surface-muted/40 hover:border-border-strong"
                        }`}
                    >
                      <span className="text-[11px] font-bold text-ink-secondary">{day.shortDay}</span>
                      <span className="hc-nums mt-0.5 text-xs font-extrabold text-ink">
                        {day.dateLabel.split(" ")[1]}
                      </span>
                      <span className="hc-nums mt-1 text-[10px] font-bold text-ink-muted">
                        {totalKcal}
                      </span>
                      <span
                        className={`mt-1.5 h-2 w-2 rounded-full ${status === "SPLURGE"
                            ? "bg-status-splurge"
                            : status === "BALANCED"
                              ? "bg-status-balanced"
                              : "bg-status-safe"
                          }`}
                      />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-7 md:grid-cols-10">
                {visibleDays.map((day) => {
                  const status = getDayStatus(day);
                  const selected = day.dayIndex === selectedDayIdx;
                  const totalKcal = day.slots.reduce((s, x) => s + x.adjustedCalories, 0);

                  return (
                    <button
                      key={day.dayIndex}
                      type="button"
                      onClick={() => setSelectedDayIdx(day.dayIndex)}
                      className={`flex flex-col items-center rounded-xl border p-2 transition-all ${selected
                          ? "border-2 border-brand bg-brand-soft"
                          : status === "SPLURGE"
                            ? "border-status-splurge/50 bg-status-splurge-soft/60"
                            : status === "BALANCED"
                              ? "border-status-balanced/50 bg-status-balanced-soft/60"
                              : "border-border bg-surface-muted/40"
                        }`}
                    >
                      <span className="text-[10px] font-bold text-ink-secondary">
                        {day.shortDay}
                      </span>
                      <span className="hc-nums text-xs font-extrabold text-ink">
                        {day.dateLabel}
                      </span>
                      <span className="hc-nums mt-0.5 text-[10px] font-bold text-ink-muted">
                        {totalKcal}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* ================================================================
            SELECTED DAY DETAIL + MEAL SLOTS
           ================================================================ */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="hc-heading text-2xl text-ink">
                  {activeDay.shortDay}, {activeDay.dateLabel}
                </h2>
                <p className="hc-nums text-xs font-bold text-ink-secondary">
                  {activeDayTotals.calories} kcal · {activeDayTotals.protein}g protein ·{" "}
                  {activeDayTotals.prepMins} mins total prep
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSplurgeModalOpen(true)}
                className="hc-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Pin Favourite on {activeDay.shortDay}
              </button>
            </div>

            <div className="space-y-3">
              {activeDay.slots.map((slot) => (
                <article
                  key={slot.id}
                  className={`hc-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${slot.isSplurge ? "border-status-splurge" : ""
                    }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-extrabold uppercase text-ink-secondary">
                        {slot.mealType}
                      </span>
                      <span className="text-xs font-bold text-ink-muted">{slot.cuisine}</span>
                      {slot.prepMins > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-muted">
                          <Clock className="h-3 w-3" />
                          {slot.prepMins}m
                        </span>
                      )}
                      {slot.isSplurge && (
                        <span className="rounded-full bg-status-splurge-soft px-2.5 py-0.5 text-[11px] font-extrabold text-status-splurge">
                          Splurge
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-extrabold text-ink sm:text-base">{slot.title}</h3>

                    <div className="hc-nums flex flex-wrap items-center gap-3 text-xs font-bold">
                      <span className="inline-flex items-center gap-1 text-ink">
                        <Flame className="h-3.5 w-3.5 text-brand" />
                        {slot.adjustedCalories} kcal
                      </span>
                      <span className="text-macro-protein">{slot.proteinG}g protein</span>
                      {slot.servingMultiplier !== 1 && (
                        <span className="rounded bg-status-balanced-soft px-2 py-0.5 text-status-balanced">
                          {slot.servingMultiplier}x portion
                        </span>
                      )}
                    </div>

                    {slot.balanceNote && (
                      <p className="text-xs font-bold text-status-balanced">{slot.balanceNote}</p>
                    )}
                  </div>

                  {/* Slot Actions: Lock, Swap, Cook */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleLock(activeDay.dayIndex, slot.id)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold ${slot.isLocked
                          ? "border-brand bg-brand-soft text-ink"
                          : "border-border bg-surface text-ink-secondary hover:text-ink"
                        }`}
                    >
                      {slot.isLocked ? (
                        <>
                          <Lock className="h-3.5 w-3.5 text-brand" />
                          Locked
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          Lock
                        </>
                      )}
                    </button>

                    {!slot.isLocked && (
                      <button
                        type="button"
                        onClick={() => swapSlotRecipe(activeDay.dayIndex, slot)}
                        className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-xs font-bold text-ink-secondary hover:border-brand hover:text-ink"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Swap
                      </button>
                    )}

                    {!slot.isSplurge && (
                      <Link
                        href={`/cook/${slot.recipeId}?slot=${slot.id}&scale=${slot.servingMultiplier}&servings=${householdServings}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-surface-muted px-3 py-2 text-xs font-bold text-ink hover:bg-brand-soft"
                      >
                        <ChefHat className="h-3.5 w-3.5 text-brand" />
                        Cook
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* ================================================================
          MODAL 1: PIN FAVOURITE & DRY-RUN CALORIE BANKING SHEET
         ================================================================ */}
        {splurgeModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
            <div className="hc-card w-full max-w-lg p-6">
              <div className="flex items-center justify-between">
                <h2 className="hc-heading text-2xl text-ink">
                  Pin Splurge on {activeDay.shortDay}, {activeDay.dateLabel}
                </h2>
                <button
                  type="button"
                  onClick={() => setSplurgeModalOpen(false)}
                  className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Target Slot Toggle */}
              <div className="mt-4 flex gap-2">
                {(["LUNCH", "DINNER"] as const).map((meal) => (
                  <button
                    key={meal}
                    type="button"
                    onClick={() => setSplurgeTargetMeal(meal)}
                    className={`flex-1 rounded-xl border py-2 text-xs font-extrabold ${splurgeTargetMeal === meal
                        ? "border-brand bg-brand-soft text-ink"
                        : "border-border bg-surface-muted/40 text-ink-secondary"
                      }`}
                  >
                    Replace {meal}
                  </button>
                ))}
              </div>

              {/* Pick High-Calorie Favourite */}
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SPLURGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setSelectedSplurge(opt)}
                    className={`rounded-xl border p-3 text-left ${selectedSplurge.name === opt.name
                        ? "border-status-splurge bg-status-splurge-soft"
                        : "border-border bg-surface-muted/40"
                      }`}
                  >
                    <p className="text-xs font-extrabold text-ink">{opt.name}</p>
                    <p className="hc-nums mt-0.5 text-xs font-bold text-ink-secondary">
                      {opt.calories} kcal · {opt.proteinG}g protein
                    </p>
                  </button>
                ))}
              </div>

              {/* Dry-Run Rebalance Summary */}
              <div className="mt-4 space-y-2 rounded-2xl border border-border bg-surface-muted/40 p-4">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-ink-secondary">Calorie Surplus</span>
                  <span className="hc-nums text-status-splurge">+{rebalancePreview.surplus} kcal</span>
                </div>
                <p className="text-xs font-semibold text-ink">
                  Auto-trims <strong>-{rebalancePreview.trimPerDay} kcal/day</strong> across{" "}
                  <strong>{rebalancePreview.affectedIndices.length} unlocked days</strong> (
                  {rebalancePreview.affectedIndices.map((idx) => days[idx].shortDay).join(", ")}).
                </p>

                <div
                  className={`rounded-xl px-3 py-2 text-xs font-bold ${rebalancePreview.isSafe
                      ? "bg-status-safe-soft text-status-safe"
                      : "bg-status-overflow-soft text-status-overflow"
                    }`}
                >
                  {rebalancePreview.isSafe
                    ? `Safe Floor Check Passed: Lowest day stays at ${rebalancePreview.lowestDayAfterTrim} kcal (min ${minSafeDaily} kcal).`
                    : `Overflow Warning: Lowest day would dip to ${rebalancePreview.lowestDayAfterTrim} kcal. Switch to Monthly (30d) to spread it safely.`}
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSplurgeModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!rebalancePreview.isSafe}
                  onClick={applySplurgeAndRebalance}
                  className="hc-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  Apply &amp; Rebalance
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
          MODAL 2: AGGREGATED GROCERY LIST DRAWER
         ================================================================ */}
        {groceryOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
            <div className="hc-card max-h-[82vh] w-full max-w-lg overflow-y-auto p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="hc-heading text-2xl text-ink">
                    {cycleView === "WEEKLY" ? "7-Day" : "30-Day"} Grocery List
                  </h2>
                  <p className="text-xs font-semibold text-ink-secondary">
                    Scaled for {householdServings} serving(s) · {groceryList.uniqueCount} unique
                    ingredients ({planningMode.replace("_", " ")})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGroceryOpen(false)}
                  className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {Object.entries(groceryList.grouped).map(([aisle, items]) => (
                  <div key={aisle}>
                    <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-brand">
                      {aisle}
                    </p>
                    <ul className="space-y-1.5">
                      {items.map((item) => (
                        <li
                          key={`${aisle}-${item.name}`}
                          className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 px-3.5 py-2.5 text-xs font-bold text-ink"
                        >
                          <span>{item.name}</span>
                          <span className="hc-nums text-ink-secondary">
                            {item.qty} {item.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>

  );
}