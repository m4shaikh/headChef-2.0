"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer";
import CalorieBudgetCard from "@/components/Home/CalorieBudgetCard";
import PrePrepBanner from "@/components/Home/PrePrepBanner";
import TodayMealsSection from "@/components/Home/TodayMealsSelection";
import PinFavouriteModal from "@/components/Home/PinFavouriteModal";
import RecipeDiscoverySection from "@/components/Home/RecipeDiscoverySection";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import type {
  MealSlot,
  MealType,
  NutritionTargets,
  SplurgePreset,
} from "@/types/home";

const DEFAULT_TARGETS: NutritionTargets = {
  bmi: 24.7,
  bmiCategory: "Healthy Range",
  dailyCalories: 1850,
  minSafeDaily: 1500,
  proteinG: 130,
  carbsG: 195,
  fatG: 52,
};

const INITIAL_SLOTS: MealSlot[] = [
  {
    id: "slot-bf-1",
    mealType: "BREAKFAST",
    scheduledTime: "08:30 AM",
    recipeId: "paneer-besan-chilla",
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
    recipeId: "moong-dal-tadka-jeera-rice",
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
    recipeId: "roasted-chana-sprouts-bowl",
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
    recipeId: "garlic-soy-paneer-stirfry",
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

const SWAP_FALLBACKS: Record<
  MealType,
  Omit<MealSlot, "id" | "scheduledTime" | "status" | "isLocked" | "isSplurge">
> = {
  BREAKFAST: {
    mealType: "BREAKFAST",
    recipeId: "crispy-pesarattu-dosa",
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
    recipeId: "one-pot-soya-matar-pulao",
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
    recipeId: "hung-curd-cucumber-bowl",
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
    recipeId: "basil-pesto-burrata-pasta",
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

export default function HomePage() {
  const { user } = useAuth();

  const [targets, setTargets] = useState<NutritionTargets>(DEFAULT_TARGETS);
  const [slots, setSlots] = useState<MealSlot[]>(INITIAL_SLOTS);
  const [activeCycleId, setActiveCycleId] = useState<string | null>(null);
  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [splurgeOpen, setSplurgeOpen] = useState(false);
  const [splurgeApplied, setSplurgeApplied] = useState(false);

  const householdServings = user?.household_servings ?? 1;
  const needsOnboarding = Boolean(user && !user.onboarding_completed);

  // Hydrate fitness targets & active meal cycle from DRF (with silent fallback)
  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [profileRes, cycleRes] = await Promise.allSettled([
          apiFetch<{
            daily_calorie_target: number;
            min_safe_daily_calories: number;
            protein_target_g: number;
            carbs_target_g: number;
            fat_target_g: number;
            bmi?: number;
            bmi_category?: string;
          }>("/fitness/profile/"),
          apiFetch<{ id: string; today_slots?: MealSlot[] }>("/planner/cycles/active/"),
        ]);

        if (!active) return;

        if (profileRes.status === "fulfilled" && profileRes.value?.daily_calorie_target) {
          const p = profileRes.value;
          setTargets((prev) => ({
            ...prev,
            bmi: p.bmi ?? prev.bmi,
            bmiCategory: p.bmi_category ?? prev.bmiCategory,
            dailyCalories: p.daily_calorie_target,
            minSafeDaily: p.min_safe_daily_calories,
            proteinG: p.protein_target_g,
            carbsG: p.carbs_target_g,
            fatG: p.fat_target_g,
          }));
        }

        if (cycleRes.status === "fulfilled" && cycleRes.value?.id) {
          setActiveCycleId(cycleRes.value.id);
          if (cycleRes.value.today_slots?.length) {
            setSlots(cycleRes.value.today_slots);
          }
        }
      } catch {
        // Keep local defaults until backend views are wired
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleToggleCooked = async (slot: MealSlot) => {
    const nextStatus = slot.status === "COOKED" ? "PLANNED" : "COOKED";
    setBusySlotId(slot.id);

    // Optimistic UI update
    setSlots((prev) =>
      prev.map((s) => (s.id === slot.id ? { ...s, status: nextStatus } : s))
    );

    try {
      if (activeCycleId) {
        await apiFetch(`/planner/slots/${slot.id}/complete/`, {
          method: "POST",
          body: JSON.stringify({
            status: nextStatus,
            actual_eaten_fraction: nextStatus === "COOKED" ? 1.0 : null,
          }),
        });
      }
    } catch {
      // Revert if live API rejects
      if (activeCycleId) {
        setSlots((prev) =>
          prev.map((s) => (s.id === slot.id ? { ...s, status: slot.status } : s))
        );
      }
    } finally {
      setBusySlotId(null);
    }
  };

  const handleSwapSlot = async (slot: MealSlot) => {
    if (slot.isLocked) return;
    setBusySlotId(slot.id);

    try {
      if (activeCycleId) {
        const updated = await apiFetch<MealSlot>(`/planner/slots/${slot.id}/`, {
          method: "PATCH",
          body: JSON.stringify({ action: "quick_swap" }),
        });
        setSlots((prev) => prev.map((s) => (s.id === slot.id ? updated : s)));
      } else {
        const alt = SWAP_FALLBACKS[slot.mealType];
        setSlots((prev) =>
          prev.map((s) =>
            s.id === slot.id
              ? { ...s, ...alt, status: "PLANNED", balanceNote: undefined }
              : s
          )
        );
      }
    } finally {
      setBusySlotId(null);
    }
  };

  const handleApplySplurge = async (splurge: SplurgePreset, lunchTrim: number) => {
    if (activeCycleId) {
      const res = await apiFetch<{ today_slots?: MealSlot[] }>(
        `/planner/cycles/${activeCycleId}/pin-favorite/`,
        {
          method: "POST",
          body: JSON.stringify({
            meal_type: "DINNER",
            favorite_food_id: splurge.id ?? null,
            custom_title: splurge.name,
            calories: splurge.calories,
            protein_g: splurge.proteinG,
          }),
        }
      );
      if (res.today_slots?.length) {
        setSlots(res.today_slots);
        setSplurgeApplied(true);
        return;
      }
    }

    // Local fallback update
    setSlots((prev) =>
      prev.map((s) => {
        if (s.mealType === "DINNER") {
          return {
            ...s,
            title: splurge.name,
            calories: splurge.calories,
            proteinG: splurge.proteinG,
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
  };

  const dinnerCalories =
    slots.find((s) => s.mealType === "DINNER")?.calories ?? 590;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="space-y-6 px-4 py-6 pb-20 sm:px-8 lg:px-12">
        {needsOnboarding && (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/30 bg-brand-soft/60 p-5">
            <div>
              <h2 className="hc-heading text-2xl text-ink">
                Personalize Your Calorie &amp; Meal Targets
              </h2>
              <p className="mt-1 text-xs font-semibold text-ink-secondary sm:text-sm">
                Complete your 2-minute setup to calculate your BMI, daily budget, and
                custom meal plan.
              </p>
            </div>
            <Link
              href="/onboarding/setup"
              className="hc-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
            >
              Finish Setup
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        )}

        <CalorieBudgetCard
          targets={targets}
          slots={slots}
          splurgeApplied={splurgeApplied}
          onOpenSplurge={() => setSplurgeOpen(true)}
        />

        <PrePrepBanner />

        <TodayMealsSection
          slots={slots}
          householdServings={householdServings}
          busySlotId={busySlotId}
          onToggleCooked={handleToggleCooked}
          onSwapSlot={handleSwapSlot}
        />

        <RecipeDiscoverySection householdServings={householdServings} />
      </main>

      <Footer />

      <PinFavouriteModal
        isOpen={splurgeOpen}
        dinnerCalories={dinnerCalories}
        targets={targets}
        onClose={() => setSplurgeOpen(false)}
        onApply={handleApplySplurge}
      />
    </div>
  );
}