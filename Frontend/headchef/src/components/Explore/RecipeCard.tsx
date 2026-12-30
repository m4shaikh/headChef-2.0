"use client";

import Link from "next/link";
import { Bookmark, Clock, Heart, ListChecks, UtensilsCrossed } from "lucide-react";
import type { ExploreRecipe } from "@/types/explore";
import DishPhoto from "./DishPhoto";

const CARD_GRADIENTS = [
  "from-amber-900/80 via-orange-800/70 to-stone-900/80",
  "from-emerald-900/80 via-emerald-700/70 to-amber-900/65",
  "from-red-900/80 via-orange-800/70 to-amber-900/75",
  "from-stone-800/85 via-amber-950/75 to-stone-700/80",
  "from-yellow-800/80 via-amber-700/75 to-orange-900/75",
  "from-orange-900/80 via-amber-700/70 to-lime-900/70",
];

function gradientForSlug(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) | 0;
  }
  return CARD_GRADIENTS[Math.abs(hash) % CARD_GRADIENTS.length];
}

function formatLikes(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

export default function RecipeCard({
  recipe,
  isSaved,
  isLiked,
  likeCount,
  onToggleSave,
  onToggleLike,
  badgeText,
}: {
  recipe: ExploreRecipe;
  isSaved: boolean;
  isLiked: boolean;
  likeCount: number;
  onToggleSave: (recipe: ExploreRecipe) => void;
  onToggleLike: (recipe: ExploreRecipe) => void;
  badgeText?: string;
}) {
  const hasNutrition = recipe.calories !== null && recipe.calories > 0;

  return (
    <article className="hc-card group overflow-hidden transition-transform duration-200 hover:-translate-y-1">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
        <Link href={`/cook/${recipe.slug}`} className="block h-full w-full">
          <DishPhoto
            src={recipe.image}
            alt={recipe.title}
            fallbackGradient={gradientForSlug(recipe.slug)}
            className="transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {badgeText && (
          <span className="absolute top-3 left-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-extrabold text-ink shadow-pill backdrop-blur-sm">
            {badgeText}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleSave(recipe)}
          aria-label={
            isSaved ? `Remove ${recipe.title} from saved` : `Save ${recipe.title}`
          }
          className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full shadow-pill transition-colors ${
            isSaved
              ? "bg-brand text-white dark:text-brand-foreground"
              : "bg-surface/95 text-ink hover:bg-brand-soft"
          }`}
        >
          <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className="p-4 sm:p-5">
        <div className="hc-nums flex items-center justify-between gap-2 text-xs font-bold text-ink-muted">
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0 text-brand" />
            <span>{recipe.totalMins || recipe.cookMins} min</span>
            {recipe.cuisine && (
              <>
                <span>&middot;</span>
                <span className="truncate">{recipe.cuisine}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleLike(recipe)}
            aria-label={`Like ${recipe.title}`}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold transition-colors ${
              isLiked
                ? "bg-brand-soft text-brand"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            }`}
          >
            <Heart className={`h-3 w-3 ${isLiked ? "fill-current" : ""}`} />
            {formatLikes(likeCount)}
          </button>
        </div>

        <Link href={`/cook/${recipe.slug}`}>
          <h3 className="hc-heading mt-1.5 line-clamp-2 text-2xl text-ink transition-colors group-hover:text-brand">
            {recipe.title}
          </h3>
        </Link>

        {/* Shows kcal/protein when available; otherwise clean ingredient & step counts */}
        <div className="hc-nums mt-3 flex flex-wrap items-center gap-2 text-xs font-extrabold">
          {hasNutrition ? (
            <>
              <span className="rounded-lg bg-surface-muted px-2 py-0.5 text-ink">
                {recipe.calories} kcal
              </span>
              {recipe.proteinG !== null && (
                <span className="rounded-lg bg-macro-protein-soft px-2 py-0.5 text-macro-protein">
                  {recipe.proteinG}g protein
                </span>
              )}
            </>
          ) : (
            <>
              {recipe.ingredientCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-0.5 text-ink-secondary">
                  <UtensilsCrossed className="h-3 w-3 text-brand" />
                  {recipe.ingredientCount} ingredients
                </span>
              )}
              {recipe.stepCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-brand-soft/70 px-2 py-0.5 text-brand-soft-foreground">
                  <ListChecks className="h-3 w-3 text-brand" />
                  {recipe.stepCount} steps
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}