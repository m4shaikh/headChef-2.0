"use client";

import { ArrowLeft, ArrowRight, Loader2, Search, X } from "lucide-react";
import type {
  ActiveSelection,
  ExploreRecipe,
  ShelfId,
} from "@/types/explore";
import { getCuisineVisual } from "./exploreConfig";
import DishPhoto from "./DishPhoto";
import RecipeCard from "./RecipeCard";

export interface CardActions {
  isSaved: (r: ExploreRecipe) => boolean;
  isLiked: (r: ExploreRecipe) => boolean;
  getLikeCount: (r: ExploreRecipe) => number;
  onToggleSave: (r: ExploreRecipe) => void;
  onToggleLike: (r: ExploreRecipe) => void;
}

export function ExploreHeader({
  totalRecipes,
  searchQuery,
  onSearchChange,
  quickJumpLinks,
}: {
  totalRecipes?: number;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  quickJumpLinks: Array<{ href: string; label: string }>;
}) {
  return (
    <section className="space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
            &mdash; Explore{" "}
            {totalRecipes
              ? `${totalRecipes.toLocaleString("en-IN")} recipes`
              : "recipes"}
          </p>
          <h1 className="hc-heading mt-1 text-4xl text-ink sm:text-5xl">
            Browse by taste, cuisine &amp; favorites
          </h1>
        </div>

        <div className="relative w-full md:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search dish, cuisine, or ingredient..."
            className="w-full rounded-2xl border border-border bg-surface py-3 pr-10 pl-11 text-sm font-semibold text-ink shadow-sm placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {quickJumpLinks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          {quickJumpLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-ink-secondary hover:border-brand hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

export function CuisineGrid({
  cuisines,
  onSelect,
}: {
  cuisines: Array<{ cuisine: string; count: number }>;
  onSelect: (sel: ActiveSelection) => void;
}) {
  if (cuisines.length === 0) return null;

  return (
    <section id="explore-cuisines" className="scroll-mt-24 space-y-4">
      <div>
        <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
          &mdash; Around the table
        </p>
        <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">Cuisines</h2>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {cuisines.map(({ cuisine, count }) => {
          const visual = getCuisineVisual(cuisine);
          return (
            <button
              key={cuisine}
              type="button"
              onClick={() =>
                onSelect({
                  type: "CUISINE",
                  id: cuisine,
                  label: `${cuisine} Recipes`,
                })
              }
              className="group relative h-36 overflow-hidden rounded-[1.25rem] border border-border text-left shadow-card transition-transform duration-200 hover:-translate-y-1"
            >
              <DishPhoto
                src={visual.coverImage}
                alt={cuisine}
                fallbackGradient={visual.fallbackGradient}
                className="transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="hc-heading truncate text-2xl leading-none text-white">
                    {cuisine}
                  </h3>
                  <span className="hc-nums shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold backdrop-blur-sm">
                    {count.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] font-semibold text-white/80">
                  {visual.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function DietChips({
  diets,
  onSelect,
}: {
  diets: Array<{ diet_type: string; count: number }>;
  onSelect: (sel: ActiveSelection) => void;
}) {
  if (diets.length === 0) return null;

  return (
    <section id="explore-diets" className="scroll-mt-24 space-y-4">
      <div>
        <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
          &mdash; Dietary preferences
        </p>
        <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">By Diet</h2>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {diets.map(({ diet_type, count }) => (
          <button
            key={diet_type}
            type="button"
            onClick={() =>
              onSelect({
                type: "DIET",
                id: diet_type,
                label: `${diet_type} Recipes`,
              })
            }
            className="hc-card inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold text-ink transition-all hover:-translate-y-0.5 hover:border-brand hover:text-brand"
          >
            <span>{diet_type}</span>
            <span className="hc-nums rounded-full bg-surface-muted px-2 py-0.5 text-[11px] text-ink-secondary">
              {count.toLocaleString("en-IN")}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function RecipeShelf({
  id,
  eyebrow,
  title,
  subtitle,
  items,
  total,
  badge,
  onSeeAll,
  actions,
}: {
  id: ShelfId;
  eyebrow: string;
  title: string;
  subtitle: string;
  items: ExploreRecipe[];
  total: number;
  badge?: (r: ExploreRecipe, idx: number) => string | undefined;
  onSeeAll: () => void;
  actions: CardActions;
}) {
  if (items.length === 0) return null;

  return (
    <section id={`shelf-${id}`} className="scroll-mt-24 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
            &mdash; {eyebrow}
          </p>
          <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">{title}</h2>
          <p className="mt-1 text-sm font-semibold text-ink-secondary">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onSeeAll}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand hover:underline"
        >
          See all ({total.toLocaleString("en-IN")})
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((recipe, idx) => (
          <RecipeCard
            key={recipe.id}
            recipe={recipe}
            isSaved={actions.isSaved(recipe)}
            isLiked={actions.isLiked(recipe)}
            likeCount={actions.getLikeCount(recipe)}
            onToggleSave={actions.onToggleSave}
            onToggleLike={actions.onToggleLike}
            badgeText={badge ? badge(recipe, idx) : undefined}
          />
        ))}
      </div>
    </section>
  );
}

export function ExploreDrilldown({
  selection,
  searchQuery,
  results,
  loading,
  hasNextPage,
  onLoadMore,
  onBack,
  onClearSelection,
  actions,
}: {
  selection: ActiveSelection;
  searchQuery: string;
  results: ExploreRecipe[];
  loading: boolean;
  hasNextPage: boolean;
  onLoadMore: () => void;
  onBack: () => void;
  onClearSelection: () => void;
  actions: CardActions;
}) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-extrabold text-ink hover:border-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Explore
          </button>
          <div>
            <h2 className="hc-heading text-3xl text-ink">
              {selection ? selection.label : `Search: "${searchQuery.trim()}"`}
            </h2>
            <p className="hc-nums text-xs font-semibold text-ink-secondary">
              {loading && results.length === 0
                ? "Loading recipes..."
                : `Showing ${results.length} recipe${results.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>

        {selection && searchQuery.trim() && (
          <button
            type="button"
            onClick={onClearSelection}
            className="text-xs font-extrabold text-brand hover:underline"
          >
            Search across all recipes instead
          </button>
        )}
      </div>

      {loading && results.length === 0 ? (
        <div className="flex items-center justify-center py-16 text-ink-secondary">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      ) : results.length === 0 ? (
        <div className="hc-card p-12 text-center">
          <p className="hc-heading text-2xl text-ink">No recipes found</p>
          <p className="mt-1 text-sm font-semibold text-ink-secondary">
            Try another dish name, cuisine, or ingredient.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="hc-btn-primary mt-5 px-5 py-2.5 text-xs"
          >
            Back to Explore
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                isSaved={actions.isSaved(recipe)}
                isLiked={actions.isLiked(recipe)}
                likeCount={actions.getLikeCount(recipe)}
                onToggleSave={actions.onToggleSave}
                onToggleLike={actions.onToggleLike}
                badgeText={recipe.dietLabel || undefined}
              />
            ))}
          </div>

          {hasNextPage && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                disabled={loading}
                onClick={onLoadMore}
                className="hc-btn-secondary inline-flex items-center gap-2 px-6 py-2.5 text-xs disabled:opacity-60"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Load More Recipes
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}