"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, Search, X } from "lucide-react";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer";
import RecipeCard from "@/components/Explore/RecipeCard";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import type {
  ActiveSelection,
  ExploreApiResponse,
  ExploreRecipe,
  ShelfId,
} from "@/types/explore";

const SHELVES_META: Array<{
  id: ShelfId;
  eyebrow: string;
  title: string;
  subtitle: string;
  badge?: (r: ExploreRecipe, idx: number) => string | undefined;
}> = [
  {
    id: "few-ingredients",
    eyebrow: "Minimal pantry",
    title: "5 Ingredients or Less",
    subtitle: "Simple recipes you can pull together with minimal prep.",
    badge: (r) => `${r.ingredientCount} ingredients`,
  },
  {
    id: "quick-steps",
    eyebrow: "Easy workflow",
    title: "4 Steps or Less",
    subtitle: "Straightforward dishes with short, stress-free instructions.",
    badge: (r) => `${r.stepCount} steps`,
  },
  {
    id: "most-liked",
    eyebrow: "Community favorites",
    title: "Most Liked",
    subtitle: "Dishes cooks keep bookmarking and loving.",
    badge: (_, idx) => `#${idx + 1}`,
  },
  {
    id: "high-protein",
    eyebrow: "Macro friendly",
    title: "High-Protein Picks",
    subtitle: "25g+ protein per serving.",
    badge: (r) => (r.proteinG ? `${r.proteinG}g protein` : undefined),
  },
  {
    id: "discover",
    eyebrow: "Full catalog",
    title: "Browse All Recipes",
    subtitle: "Explore dishes straight from the HeadChef kitchen database.",
  },
];

export default function ExplorePage() {
  const { isAuthenticated, user, openAuthModal } = useAuth();

  const [exploreData, setExploreData] = useState<ExploreApiResponse | null>(null);
  const [loadingFeed, setLoadingFeed] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selection, setSelection] = useState<ActiveSelection>(null);

  const [drillResults, setDrillResults] = useState<ExploreRecipe[]>([]);
  const [drillPage, setDrillPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [drillLoading, setDrillLoading] = useState(false);

  const [savedOverrides, setSavedOverrides] = useState<Record<string, boolean>>({});
  const [likedOverrides, setLikedOverrides] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});

  // 1. Load Explore shelves from PostgreSQL
  useEffect(() => {
    let active = true;
    setLoadingFeed(true);
    apiFetch<ExploreApiResponse>("/recipes/explore/")
      .then((res) => {
        if (active) setExploreData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingFeed(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const isBrowsingDetail = Boolean(searchQuery.trim() || selection);

  const fetchDrillPage = useCallback(
    async (page: number, append: boolean) => {
      setDrillLoading(true);
      const params = new URLSearchParams({ page: String(page), page_size: "24" });
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (selection?.type === "CUISINE") params.set("cuisine", selection.id);
      if (selection?.type === "DIET") params.set("diet", selection.id);
      if (selection?.type === "SHELF") params.set("shelf", selection.id);

      try {
        const res = await apiFetch<{
          results: ExploreRecipe[];
          has_next: boolean;
        }>(`/recipes/?${params.toString()}`);

        setDrillResults((prev) =>
          append ? [...prev, ...(res.results ?? [])] : res.results ?? []
        );
        setHasNextPage(Boolean(res.has_next));
        setDrillPage(page);
      } catch {
        if (!append) setDrillResults([]);
      } finally {
        setDrillLoading(false);
      }
    },
    [searchQuery, selection]
  );

  // 2. Debounced search & drill-down fetch
  useEffect(() => {
    if (!isBrowsingDetail) return;
    const timer = setTimeout(() => {
      fetchDrillPage(1, false);
    }, 250);
    return () => clearTimeout(timer);
  }, [isBrowsingDetail, fetchDrillPage]);

  // 3. Optimistic Like & Save handlers
  const cardActions = useMemo(() => {
    const isSaved = (r: ExploreRecipe) => savedOverrides[r.slug] ?? r.isSaved;
    const isLiked = (r: ExploreRecipe) => likedOverrides[r.slug] ?? r.isLiked;
    const getLikeCount = (r: ExploreRecipe) => likeCounts[r.slug] ?? r.likes;

    const onToggleSave = async (recipe: ExploreRecipe) => {
      if (!isAuthenticated) {
        openAuthModal("login");
        return;
      }
      const prev = isSaved(recipe);
      setSavedOverrides((s) => ({ ...s, [recipe.slug]: !prev }));
      try {
        const res = await apiFetch<{ saved: boolean }>(
          `/recipes/${recipe.slug}/save/`,
          { method: "POST" }
        );
        setSavedOverrides((s) => ({ ...s, [recipe.slug]: res.saved }));
      } catch {
        setSavedOverrides((s) => ({ ...s, [recipe.slug]: prev }));
      }
    };

    const onToggleLike = async (recipe: ExploreRecipe) => {
      if (!isAuthenticated) {
        openAuthModal("login");
        return;
      }
      const prevLiked = isLiked(recipe);
      const prevCount = getLikeCount(recipe);
      setLikedOverrides((s) => ({ ...s, [recipe.slug]: !prevLiked }));
      setLikeCounts((s) => ({
        ...s,
        [recipe.slug]: prevCount + (prevLiked ? -1 : 1),
      }));
      try {
        const res = await apiFetch<{ liked: boolean; likes: number }>(
          `/recipes/${recipe.slug}/like/`,
          { method: "POST" }
        );
        setLikedOverrides((s) => ({ ...s, [recipe.slug]: res.liked }));
        setLikeCounts((s) => ({ ...s, [recipe.slug]: res.likes }));
      } catch {
        setLikedOverrides((s) => ({ ...s, [recipe.slug]: prevLiked }));
        setLikeCounts((s) => ({ ...s, [recipe.slug]: prevCount }));
      }
    };

    return { isSaved, isLiked, getLikeCount, onToggleSave, onToggleLike };
  }, [isAuthenticated, openAuthModal, savedOverrides, likedOverrides, likeCounts]);

  const visibleShelves = useMemo(() => {
    if (!exploreData) return [];
    return SHELVES_META.filter(
      (meta) => (exploreData.shelves[meta.id]?.items?.length ?? 0) > 0
    );
  }, [exploreData]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="w-full space-y-10 px-4 pt-6 pb-20 sm:px-8 lg:px-12">
        {/* Top Header & Live Search */}
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
                &mdash; Explore{" "}
                {exploreData?.total_recipes
                  ? `${exploreData.total_recipes.toLocaleString("en-IN")} recipes`
                  : "recipes"}
              </p>
              <h1 className="hc-heading mt-1 text-4xl text-ink sm:text-5xl">
                Find your next dish to cook
              </h1>
            </div>

            <div className="relative w-full md:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by dish name or ingredient (e.g. corn, cherry)..."
                className="w-full rounded-2xl border border-border bg-surface py-3 pr-10 pl-11 text-sm font-semibold text-ink shadow-sm placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Dynamic Quick Jump Chips */}
          {!isBrowsingDetail && visibleShelves.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
              {visibleShelves.map((shelf) => (
                <a
                  key={shelf.id}
                  href={`#shelf-${shelf.id}`}
                  className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-ink-secondary hover:border-brand hover:text-ink"
                >
                  {shelf.title}
                </a>
              ))}
            </div>
          )}
        </section>

        {/* Drill-Down / Live Search Results */}
        {isBrowsingDetail ? (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelection(null);
                    setSearchQuery("");
                  }}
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
                    Showing {drillResults.length} recipe{drillResults.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              {selection && searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setSelection(null)}
                  className="text-xs font-extrabold text-brand hover:underline"
                >
                  Search across all recipes instead
                </button>
              )}
            </div>

            {drillLoading && drillResults.length === 0 ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-brand" />
              </div>
            ) : drillResults.length === 0 ? (
              <div className="hc-card p-12 text-center">
                <p className="hc-heading text-2xl text-ink">No recipes found</p>
                <p className="mt-1 text-sm font-semibold text-ink-secondary">
                  Try another dish name or ingredient.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {drillResults.map((recipe) => (
                    <RecipeCard
                      key={recipe.id}
                      recipe={recipe}
                      isSaved={cardActions.isSaved(recipe)}
                      isLiked={cardActions.isLiked(recipe)}
                      likeCount={cardActions.getLikeCount(recipe)}
                      onToggleSave={cardActions.onToggleSave}
                      onToggleLike={cardActions.onToggleLike}
                      badgeText={recipe.dietLabel || undefined}
                    />
                  ))}
                </div>

                {hasNextPage && (
                  <div className="flex justify-center pt-4">
                    <button
                      type="button"
                      disabled={drillLoading}
                      onClick={() => fetchDrillPage(drillPage + 1, true)}
                      className="hc-btn-secondary inline-flex items-center gap-2 px-6 py-2.5 text-xs disabled:opacity-60"
                    >
                      {drillLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Load More Recipes
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        ) : loadingFeed ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-7 w-7 animate-spin text-brand" />
          </div>
        ) : (
          <div className="space-y-14">
            {/* Dynamic Cuisines (auto-appears once recipes have cuisine tags) */}
            {(exploreData?.cuisines?.length ?? 0) > 0 && (
              <section className="space-y-4">
                <h2 className="hc-heading text-3xl text-ink">Cuisines</h2>
                <div className="flex flex-wrap gap-2.5">
                  {exploreData!.cuisines.map((c) => (
                    <button
                      key={c.cuisine}
                      type="button"
                      onClick={() =>
                        setSelection({
                          type: "CUISINE",
                          id: c.cuisine,
                          label: `${c.cuisine} Recipes`,
                        })
                      }
                      className="hc-card inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold text-ink transition-colors hover:border-brand hover:text-brand"
                    >
                      <span>{c.cuisine}</span>
                      <span className="hc-nums rounded-full bg-surface-muted px-2 py-0.5 text-[11px] text-ink-secondary">
                        {c.count}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Dynamic Curated Shelves */}
            {visibleShelves.map((meta) => {
              const payload = exploreData!.shelves[meta.id];
              return (
                <section
                  key={meta.id}
                  id={`shelf-${meta.id}`}
                  className="scroll-mt-24 space-y-5"
                >
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
                        &mdash; {meta.eyebrow}
                      </p>
                      <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">
                        {meta.title}
                      </h2>
                      <p className="mt-1 text-sm font-semibold text-ink-secondary">
                        {meta.subtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSelection({ type: "SHELF", id: meta.id, label: meta.title })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand hover:underline"
                    >
                      See all ({payload.total.toLocaleString("en-IN")})
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {payload.items.slice(0, 6).map((recipe, idx) => (
                      <RecipeCard
                        key={recipe.id}
                        recipe={recipe}
                        isSaved={cardActions.isSaved(recipe)}
                        isLiked={cardActions.isLiked(recipe)}
                        likeCount={cardActions.getLikeCount(recipe)}
                        onToggleSave={cardActions.onToggleSave}
                        onToggleLike={cardActions.onToggleLike}
                        badgeText={meta.badge ? meta.badge(recipe, idx) : undefined}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}