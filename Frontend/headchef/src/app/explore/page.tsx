"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer";
import {
  buildFallbackExplore,
  FALLBACK_RECIPES,
  SHELF_CONFIG,
} from "@/components/Explore/exploreConfig";
import {
  CategoryGrid,
  CuisineGrid,
  ExploreDrilldown,
  ExploreHeader,
  RecipeShelf,
} from "@/components/Explore/ExploreSections";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import type {
  ActiveSelection,
  ExploreApiResponse,
  ExploreRecipe,
} from "@/types/explore";

export default function ExplorePage() {
  const { isAuthenticated, user, openAuthModal } = useAuth();

  const [exploreData, setExploreData] = useState<ExploreApiResponse>(() =>
    buildFallbackExplore()
  );
  const [usingLiveApi, setUsingLiveApi] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selection, setSelection] = useState<ActiveSelection>(null);
  const [drillResults, setDrillResults] = useState<ExploreRecipe[]>([]);
  const [drillLoading, setDrillLoading] = useState(false);

  // Optimistic interaction overrides keyed by recipe.slug
  const [savedOverrides, setSavedOverrides] = useState<Record<string, boolean>>({});
  const [likedOverrides, setLikedOverrides] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});

  // 1. Load main Explore feed from Django
  useEffect(() => {
    let active = true;
    apiFetch<ExploreApiResponse>("/recipes/explore/")
      .then((res) => {
        if (!active) return;
        const hasLiveItems = Object.values(res.shelves ?? {}).some(
          (s) => s.items?.length > 0
        );
        if (hasLiveItems) {
          setExploreData(res);
          setUsingLiveApi(true);
        }
      })
      .catch(() => {
        // Stay on fallback data until recipes are seeded in Postgres
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const isBrowsingDetail = Boolean(searchQuery.trim() || selection);

  // 2. Load drill-down or debounced search results
  useEffect(() => {
    if (!isBrowsingDetail) return;
    let active = true;

    const timer = setTimeout(async () => {
      if (usingLiveApi) {
        setDrillLoading(true);
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set("search", searchQuery.trim());
        if (selection?.type === "CATEGORY") params.set("category", selection.id);
        if (selection?.type === "CUISINE") params.set("cuisine", selection.id);
        if (selection?.type === "SHELF") params.set("shelf", selection.id);

        try {
          const res = await apiFetch<{ results: ExploreRecipe[] }>(
            `/recipes/?${params.toString()}`
          );
          if (active) setDrillResults(res.results ?? []);
        } catch {
          if (active) setDrillResults([]);
        } finally {
          if (active) setDrillLoading(false);
        }
        return;
      }

      // Local fallback filtering when DB isn't seeded yet
      let list = [...FALLBACK_RECIPES];
      if (selection?.type === "CATEGORY") {
        list = list.filter((r) => r.categories.includes(selection.id));
      } else if (selection?.type === "CUISINE") {
        list = list.filter((r) => r.cuisine === selection.id);
      } else if (selection?.type === "SHELF") {
        if (selection.id === "most-liked") list.sort((a, b) => b.likes - a.likes);
        if (selection.id === "trending") {
          list = list
            .filter((r) => r.trendingRank !== undefined)
            .sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99));
        }
        if (selection.id === "under-20") {
          list = list.filter((r) => r.cookMins <= 20).sort((a, b) => a.cookMins - b.cookMins);
        }
        if (selection.id === "high-protein") {
          list = list.filter((r) => r.proteinG >= 28).sort((a, b) => b.proteinG - a.proteinG);
        }
        if (selection.id === "comfort") {
          list = list.filter((r) => r.categories.includes("comfort"));
        }
      }

      const q = searchQuery.trim().toLowerCase();
      if (q) {
        list = list.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.cuisine.toLowerCase().includes(q) ||
            r.dietLabel.toLowerCase().includes(q) ||
            (r.ingredients ?? []).some((ing) => ing.toLowerCase().includes(q))
        );
      }

      if (active) setDrillResults(list);
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isBrowsingDetail, searchQuery, selection, usingLiveApi]);

  // 3. Optimistic Save & Like handlers wired to DRF
  const cardActions = useMemo(() => {
    const isSaved = (r: ExploreRecipe) =>
      savedOverrides[r.slug] ?? Boolean(r.isSaved);
    const isLiked = (r: ExploreRecipe) =>
      likedOverrides[r.slug] ?? Boolean(r.isLiked);
    const getLikeCount = (r: ExploreRecipe) => likeCounts[r.slug] ?? r.likes;

    const onToggleSave = async (recipe: ExploreRecipe) => {
      if (!isAuthenticated) {
        openAuthModal("login");
        return;
      }
      const prev = isSaved(recipe);
      setSavedOverrides((s) => ({ ...s, [recipe.slug]: !prev }));

      if (!usingLiveApi) return;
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

      if (!usingLiveApi) return;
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
  }, [
    isAuthenticated,
    openAuthModal,
    usingLiveApi,
    savedOverrides,
    likedOverrides,
    likeCounts,
  ]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-12 px-4 pt-6 pb-20 sm:px-8 lg:px-12">
        <ExploreHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          showQuickJumps={!isBrowsingDetail}
        />

        {isBrowsingDetail ? (
          <ExploreDrilldown
            selection={selection}
            searchQuery={searchQuery}
            results={drillResults}
            loading={drillLoading}
            onBack={() => {
              setSelection(null);
              setSearchQuery("");
            }}
            onClearSelection={() => setSelection(null)}
            actions={cardActions}
          />
        ) : (
          <div className="space-y-14">
            <CategoryGrid
              counts={exploreData.category_counts}
              onSelect={setSelection}
            />
            <CuisineGrid
              counts={exploreData.cuisine_counts}
              onSelect={setSelection}
            />

            {SHELF_CONFIG.map((shelf) => {
              const payload = exploreData.shelves[shelf.id];
              return (
                <RecipeShelf
                  key={shelf.id}
                  id={shelf.id}
                  eyebrow={shelf.eyebrow}
                  title={shelf.title}
                  subtitle={shelf.subtitle}
                  items={payload?.items ?? []}
                  total={payload?.total ?? 0}
                  badge={shelf.badge}
                  onSeeAll={() =>
                    setSelection({
                      type: "SHELF",
                      id: shelf.id,
                      label: shelf.title,
                    })
                  }
                  actions={cardActions}
                />
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}