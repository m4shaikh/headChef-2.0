"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Clock, Search, UtensilsCrossed } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { RecipeCardItem } from "@/types/home";

const FALLBACK_RECIPES: RecipeCardItem[] = [
  {
    id: "rec-besan-chilla",
    slug: "paneer-besan-chilla",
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
    slug: "garlic-soy-paneer-stirfry",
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
    slug: "basil-pesto-burrata-pasta",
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
    slug: "crispy-pesarattu-dosa",
    title: "Crispy Pesarattu Dosa & Chutney",
    cuisine: "South Indian",
    prepMins: 15,
    calories: 400,
    proteinG: 24,
    effortTier: "MINIMAL",
    tags: ["Under 15m", "Vegetarian"],
  },
];

const FILTER_CHIPS = [
  "All",
  "Under 15m",
  "High Protein",
  "North Indian",
  "South Indian",
  "Asian / Indo-Chinese",
  "Italian",
];

export default function RecipeDiscoverySection({
  householdServings,
}: {
  householdServings: number;
}) {
  const [recipes, setRecipes] = useState<RecipeCardItem[]>(FALLBACK_RECIPES);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  // Fetch recipes from DRF when wired; falls back silently to local catalog
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("search", searchQuery.trim());

    apiFetch<RecipeCardItem[]>(`/recipes/?${params.toString()}`)
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setRecipes(data);
        }
      })
      .catch(() => {
        // Keep fallback recipes until /recipes/ view is wired
      });

    return () => {
      active = false;
    };
  }, [searchQuery]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q);
      const matchesChip =
        activeFilter === "All" ||
        r.tags.includes(activeFilter) ||
        r.cuisine === activeFilter;
      return matchesQuery && matchesChip;
    });
  }, [recipes, searchQuery, activeFilter]);

  return (
    <section className="space-y-4 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="hc-heading text-2xl text-ink">Explore &amp; Cook Anytime</h2>
          <Link
            href="/explore"
            className="text-xs font-extrabold text-brand hover:underline"
          >
            View all
          </Link>
        </div>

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

      <div className="flex flex-wrap gap-2">
        {FILTER_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setActiveFilter(chip)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
              activeFilter === chip
                ? "border-brand bg-brand text-brand-foreground"
                : "border-border bg-surface text-ink-secondary hover:text-ink"
            }`}
          >
            {chip}
          </button>
        ))}
      </div>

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
              href={`/cook/${recipe.slug}?servings=${householdServings}`}
              className="hc-btn-secondary mt-5 flex items-center justify-center gap-2 py-2.5 text-xs"
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              Start Guided Cook Mode
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}