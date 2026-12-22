"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  Flame,
  Heart,
  Leaf,
  Search,
  Sparkles,
  TrendingUp,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer";

type CategoryId =
  | "quick"
  | "high-protein"
  | "plant-forward"
  | "comfort"
  | "breakfast"
  | "batch-friendly";

type CuisineId =
  | "North Indian"
  | "South Indian"
  | "Gujarati"
  | "Asian"
  | "Italian"
  | "Mediterranean"
  | "Mexican"
  | "Continental";

type ShelfId =
  | "most-liked"
  | "trending"
  | "under-20"
  | "high-protein"
  | "comfort";

interface Recipe {
  id: string;
  slug: string;
  title: string;
  cuisine: CuisineId;
  cookMins: number;
  calories: number;
  proteinG: number;
  dietLabel: string;
  likes: number;
  trendingRank?: number;
  categories: CategoryId[];
  ingredients: string[];
  image: string;
  fallbackGradient: string;
}

type ActiveSelection =
  | { type: "CATEGORY"; id: CategoryId; label: string }
  | { type: "CUISINE"; id: CuisineId; label: string }
  | { type: "SHELF"; id: ShelfId; label: string }
  | null;

const RECIPES: Recipe[] = [
  {
    id: "1",
    slug: "basil-pesto-burrata-pasta",
    title: "Basil Pesto & Burrata Pasta",
    cuisine: "Italian",
    cookMins: 20,
    calories: 575,
    proteinG: 26,
    dietLabel: "Vegetarian",
    likes: 1840,
    trendingRank: 1,
    categories: ["quick", "plant-forward", "comfort"],
    ingredients: ["pasta", "basil", "burrata", "olive oil", "garlic"],
    image: "/food/pesto.webp",
    fallbackGradient: "from-emerald-900/80 via-emerald-700/70 to-amber-900/60",
  },
  {
    id: "2",
    slug: "miso-salmon-rice-bowl",
    title: "Miso Salmon Rice Bowl",
    cuisine: "Asian",
    cookMins: 30,
    calories: 590,
    proteinG: 41,
    dietLabel: "High protein",
    likes: 1620,
    trendingRank: 2,
    categories: ["high-protein"],
    ingredients: ["salmon", "miso", "rice", "avocado", "cucumber"],
    image: "/food/salmon.webp",
    fallbackGradient: "from-amber-900/80 via-orange-800/70 to-emerald-950/75",
  },
  {
    id: "3",
    slug: "crispy-cauliflower-tacos",
    title: "Crispy Cauliflower Tacos",
    cuisine: "Mexican",
    cookMins: 25,
    calories: 480,
    proteinG: 18,
    dietLabel: "Plant-based",
    likes: 1310,
    trendingRank: 4,
    categories: ["plant-forward"],
    ingredients: ["cauliflower", "tortillas", "black beans", "lime"],
    image: "/food/tacos.webp",
    fallbackGradient: "from-orange-900/80 via-amber-700/70 to-lime-900/70",
  },
  {
    id: "4",
    slug: "lemon-herb-roast-chicken",
    title: "Lemon & Herb Roast Chicken",
    cuisine: "Mediterranean",
    cookMins: 45,
    calories: 610,
    proteinG: 48,
    dietLabel: "High protein",
    likes: 1490,
    categories: ["high-protein", "comfort", "batch-friendly"],
    ingredients: ["chicken", "lemon", "garlic", "thyme", "olive oil"],
    image: "/food/chicken.webp",
    fallbackGradient: "from-amber-800/85 via-orange-900/75 to-stone-900/80",
  },
  {
    id: "5",
    slug: "tomato-chickpea-stew",
    title: "Tomato & Chickpea Stew",
    cuisine: "Mediterranean",
    cookMins: 25,
    calories: 520,
    proteinG: 22,
    dietLabel: "Plant-based",
    likes: 1180,
    trendingRank: 3,
    categories: ["plant-forward", "comfort", "batch-friendly"],
    ingredients: ["chickpeas", "tomatoes", "paprika", "garlic", "sourdough"],
    image: "/food/chickpeas.webp",
    fallbackGradient: "from-red-900/85 via-orange-800/75 to-amber-900/75",
  },
  {
    id: "6",
    slug: "wild-mushroom-thyme-risotto",
    title: "Wild Mushroom & Thyme Risotto",
    cuisine: "Italian",
    cookMins: 40,
    calories: 620,
    proteinG: 20,
    dietLabel: "Vegetarian",
    likes: 1560,
    categories: ["plant-forward", "comfort"],
    ingredients: ["arborio rice", "mushrooms", "thyme", "parmesan"],
    image: "/food/risotto.webp",
    fallbackGradient: "from-stone-800/85 via-amber-950/75 to-stone-700/80",
  },
  {
    id: "7",
    slug: "paneer-besan-chilla",
    title: "High-Protein Paneer Besan Chilla",
    cuisine: "North Indian",
    cookMins: 12,
    calories: 410,
    proteinG: 28,
    dietLabel: "High protein",
    likes: 1710,
    trendingRank: 5,
    categories: ["quick", "high-protein", "breakfast"],
    ingredients: ["besan", "paneer", "onion", "tomato", "coriander"],
    image: "/food/chilla.webp",
    fallbackGradient: "from-amber-700/80 via-orange-700/70 to-yellow-900/75",
  },
  {
    id: "8",
    slug: "moong-dal-tadka-jeera-rice",
    title: "Moong Dal Tadka, Jeera Rice & Curd",
    cuisine: "North Indian",
    cookMins: 22,
    calories: 560,
    proteinG: 32,
    dietLabel: "Vegetarian",
    likes: 1420,
    categories: ["comfort", "high-protein", "batch-friendly"],
    ingredients: ["moong dal", "basmati rice", "curd", "ghee", "cumin"],
    image: "/food/dal-rice.webp",
    fallbackGradient: "from-yellow-800/80 via-amber-700/75 to-orange-900/75",
  },
  {
    id: "9",
    slug: "crispy-pesarattu-dosa",
    title: "Crispy Pesarattu Dosa & Chutney",
    cuisine: "South Indian",
    cookMins: 15,
    calories: 400,
    proteinG: 24,
    dietLabel: "Plant-based",
    likes: 980,
    categories: ["quick", "plant-forward", "breakfast", "batch-friendly"],
    ingredients: ["green moong", "ginger", "curry leaves", "cumin"],
    image: "/food/pesarattu.webp",
    fallbackGradient: "from-emerald-800/80 via-lime-800/70 to-amber-900/75",
  },
  {
    id: "10",
    slug: "steamed-khaman-dhokla",
    title: "Steamed Khaman Dhokla with Tadka",
    cuisine: "Gujarati",
    cookMins: 18,
    calories: 255,
    proteinG: 13,
    dietLabel: "Plant-based",
    likes: 1120,
    categories: ["quick", "plant-forward", "breakfast"],
    ingredients: ["besan", "mustard seeds", "curry leaves", "lemon"],
    image: "/food/dhokla.webp",
    fallbackGradient: "from-yellow-700/80 via-amber-600/70 to-orange-800/75",
  },
  {
    id: "11",
    slug: "garlic-soy-paneer-stirfry",
    title: "Garlic Soy Paneer & Broccoli Stir-Fry",
    cuisine: "Asian",
    cookMins: 16,
    calories: 590,
    proteinG: 42,
    dietLabel: "High protein",
    likes: 1390,
    trendingRank: 6,
    categories: ["quick", "high-protein", "batch-friendly"],
    ingredients: ["paneer", "broccoli", "bell peppers", "soy sauce", "garlic"],
    image: "/food/stirfry.webp",
    fallbackGradient: "from-stone-800/85 via-emerald-900/75 to-amber-900/75",
  },
  {
    id: "12",
    slug: "overnight-protein-oats",
    title: "Overnight Protein Oats & Chia",
    cuisine: "Continental",
    cookMins: 5,
    calories: 405,
    proteinG: 31,
    dietLabel: "High protein",
    likes: 1090,
    categories: ["quick", "high-protein", "breakfast", "batch-friendly"],
    ingredients: ["oats", "milk", "chia seeds", "curd", "cinnamon"],
    image: "/food/oats.webp",
    fallbackGradient: "from-amber-900/75 via-stone-700/75 to-rose-950/75",
  },
];

const CATEGORY_LIST: Array<{
  id: CategoryId;
  label: string;
  tagline: string;
  icon: typeof Utensils;
  iconBg: string;
  iconColor: string;
}> = [
  {
    id: "quick",
    label: "Quick meals",
    tagline: "Under 20 mins",
    icon: Zap,
    iconBg: "bg-macro-carbs-soft",
    iconColor: "text-macro-carbs",
  },
  {
    id: "high-protein",
    label: "High protein",
    tagline: "25g+ per plate",
    icon: Flame,
    iconBg: "bg-macro-fat-soft",
    iconColor: "text-macro-fat",
  },
  {
    id: "plant-forward",
    label: "Plant-forward",
    tagline: "Veg & plant-based",
    icon: Leaf,
    iconBg: "bg-macro-protein-soft",
    iconColor: "text-macro-protein",
  },
  {
    id: "comfort",
    label: "Comfort food",
    tagline: "Warm & hearty",
    icon: Heart,
    iconBg: "bg-brand-soft",
    iconColor: "text-brand",
  },
  {
    id: "breakfast",
    label: "Breakfast",
    tagline: "Fast morning fuel",
    icon: Sparkles,
    iconBg: "bg-macro-carbs-soft",
    iconColor: "text-macro-carbs",
  },
  {
    id: "batch-friendly",
    label: "Batch friendly",
    tagline: "Cook once, eat twice",
    icon: Clock,
    iconBg: "bg-status-balanced-soft",
    iconColor: "text-status-balanced",
  },
];

const CUISINE_LIST: Array<{
  id: CuisineId;
  subtitle: string;
  coverImage: string;
  fallbackGradient: string;
}> = [
  {
    id: "North Indian",
    subtitle: "Dal, paneer & tawa staples",
    coverImage: "/food/dal-rice.webp",
    fallbackGradient: "from-amber-800 via-orange-900 to-stone-900",
  },
  {
    id: "South Indian",
    subtitle: "Crisp dosas & chutneys",
    coverImage: "/food/pesarattu.webp",
    fallbackGradient: "from-emerald-900 via-lime-900 to-stone-900",
  },
  {
    id: "Gujarati",
    subtitle: "Steamed & home-style",
    coverImage: "/food/dhokla.webp",
    fallbackGradient: "from-yellow-700 via-amber-800 to-stone-900",
  },
  {
    id: "Asian",
    subtitle: "Wok bowls & stir-fries",
    coverImage: "/food/salmon.webp",
    fallbackGradient: "from-stone-800 via-amber-950 to-emerald-950",
  },
  {
    id: "Italian",
    subtitle: "Pastas & risottos",
    coverImage: "/food/pesto.webp",
    fallbackGradient: "from-emerald-900 via-stone-800 to-amber-950",
  },
  {
    id: "Mediterranean",
    subtitle: "Stews, herbs & roasts",
    coverImage: "/food/chickpeas.webp",
    fallbackGradient: "from-red-900 via-orange-900 to-stone-900",
  },
  {
    id: "Mexican",
    subtitle: "Tacos & spiced bowls",
    coverImage: "/food/tacos.webp",
    fallbackGradient: "from-orange-800 via-amber-900 to-lime-950",
  },
  {
    id: "Continental",
    subtitle: "Oats, jars & quick plates",
    coverImage: "/food/oats.webp",
    fallbackGradient: "from-stone-700 via-amber-900 to-stone-900",
  },
];

function formatLikes(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

function DishPhoto({
  src,
  alt,
  fallbackGradient,
  className = "",
}: {
  src: string;
  alt: string;
  fallbackGradient: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-label={alt}
        className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${fallbackGradient} ${className}`}
      >
        <Utensils className="h-7 w-7 text-white/35" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

function RecipeCard({
  recipe,
  isSaved,
  isLiked,
  onToggleSave,
  onToggleLike,
  badgeText,
}: {
  recipe: Recipe;
  isSaved: boolean;
  isLiked: boolean;
  onToggleSave: (id: string) => void;
  onToggleLike: (id: string) => void;
  badgeText?: string;
}) {
  const displayLikes = recipe.likes + (isLiked ? 1 : 0);

  return (
    <article className="hc-card group overflow-hidden transition-transform duration-200 hover:-translate-y-1">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
        <Link href={`/cook/${recipe.slug}`} className="block h-full w-full">
          <DishPhoto
            src={recipe.image}
            alt={recipe.title}
            fallbackGradient={recipe.fallbackGradient}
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
          onClick={() => onToggleSave(recipe.id)}
          aria-label={isSaved ? `Remove ${recipe.title} from saved` : `Save ${recipe.title}`}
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
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-brand" />
            <span>{recipe.cookMins} min</span>
            <span>&middot;</span>
            <span>{recipe.cuisine}</span>
          </div>

          <button
            type="button"
            onClick={() => onToggleLike(recipe.id)}
            aria-label={`Like ${recipe.title}`}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold transition-colors ${
              isLiked
                ? "bg-brand-soft text-brand"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink"
            }`}
          >
            <Heart className={`h-3 w-3 ${isLiked ? "fill-current" : ""}`} />
            {formatLikes(displayLikes)}
          </button>
        </div>

        <Link href={`/cook/${recipe.slug}`}>
          <h3 className="hc-heading mt-1.5 text-2xl text-ink transition-colors group-hover:text-brand">
            {recipe.title}
          </h3>
        </Link>

        <div className="hc-nums mt-3 flex items-center gap-2 text-xs font-extrabold">
          <span className="rounded-lg bg-surface-muted px-2 py-0.5 text-ink">
            {recipe.calories} kcal
          </span>
          <span className="rounded-lg bg-macro-protein-soft px-2 py-0.5 text-macro-protein">
            {recipe.proteinG}g protein
          </span>
        </div>
      </div>
    </article>
  );
}

export default function ExplorePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selection, setSelection] = useState<ActiveSelection>(null);
  const [savedIds, setSavedIds] = useState<string[]>(["1"]);
  const [likedIds, setLikedIds] = useState<string[]>([]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleLike = (id: string) => {
    setLikedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // Curated recipe shelves
  const shelves = useMemo(() => {
    const mostLiked = [...RECIPES].sort((a, b) => b.likes - a.likes);
    const trending = RECIPES.filter((r) => r.trendingRank !== undefined).sort(
      (a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99)
    );
    const under20 = RECIPES.filter((r) => r.cookMins <= 20).sort(
      (a, b) => a.cookMins - b.cookMins
    );
    const highProtein = [...RECIPES]
      .filter((r) => r.proteinG >= 28)
      .sort((a, b) => b.proteinG - a.proteinG);
    const comfort = RECIPES.filter((r) => r.categories.includes("comfort"));

    return {
      "most-liked": mostLiked,
      trending,
      "under-20": under20,
      "high-protein": highProtein,
      comfort,
    };
  }, []);

  // Category & cuisine counts
  const categoryCounts = useMemo(() => {
    const map: Record<CategoryId, number> = {
      quick: 0,
      "high-protein": 0,
      "plant-forward": 0,
      comfort: 0,
      breakfast: 0,
      "batch-friendly": 0,
    };
    RECIPES.forEach((r) => r.categories.forEach((c) => (map[c] += 1)));
    return map;
  }, []);

  const cuisineCounts = useMemo(() => {
    const map: Record<string, number> = {};
    RECIPES.forEach((r) => {
      map[r.cuisine] = (map[r.cuisine] ?? 0) + 1;
    });
    return map;
  }, []);

  // Drill-down or live search results
  const isBrowsingDetail = Boolean(searchQuery.trim() || selection);

  const focusedResults = useMemo(() => {
    let list = RECIPES;

    if (selection?.type === "CATEGORY") {
      list = RECIPES.filter((r) => r.categories.includes(selection.id));
    } else if (selection?.type === "CUISINE") {
      list = RECIPES.filter((r) => r.cuisine === selection.id);
    } else if (selection?.type === "SHELF") {
      list = shelves[selection.id];
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.cuisine.toLowerCase().includes(q) ||
          r.dietLabel.toLowerCase().includes(q) ||
          r.ingredients.some((ing) => ing.toLowerCase().includes(q))
      );
    }

    return list;
  }, [selection, searchQuery, shelves]);

  const curatedShelfConfig: Array<{
    id: ShelfId;
    eyebrow: string;
    title: string;
    subtitle: string;
    icon: typeof Heart;
    badge?: (r: Recipe, idx: number) => string;
  }> = [
    {
      id: "most-liked",
      eyebrow: "Community favorites",
      title: "Most liked",
      subtitle: "Highest-rated dishes cooks come back to every week.",
      icon: Heart,
      badge: (_, idx) => `#${idx + 1} Most liked`,
    },
    {
      id: "trending",
      eyebrow: "Popular right now",
      title: "Trending this week",
      subtitle: "What everyone is adding to their meal plans.",
      icon: TrendingUp,
      badge: (r) => (r.trendingRank ? `Trending #${r.trendingRank}` : "Trending"),
    },
    {
      id: "under-20",
      eyebrow: "Fast weeknights",
      title: "Ready in 20 minutes or less",
      subtitle: "Minimal prep, quick cleanup, full flavor.",
      icon: Zap,
      badge: (r) => `${r.cookMins} min`,
    },
    {
      id: "high-protein",
      eyebrow: "Macro friendly",
      title: "High-protein picks",
      subtitle: "Balanced plates built around 28g+ protein per serving.",
      icon: Flame,
      badge: (r) => `${r.proteinG}g protein`,
    },
    {
      id: "comfort",
      eyebrow: "Slow & hearty",
      title: "Comfort classics",
      subtitle: "Warm bowls, pastas, and stews worth lingering over.",
      icon: Utensils,
    },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-12 px-4 pt-6 pb-20 sm:px-8 lg:px-12">
        {/* ================================================================
            1. TOP HEADER & SEARCH BAR
           ================================================================ */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
                &mdash; Explore recipes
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
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish, cuisine, or ingredient..."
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

          {/* Quick jump links when on main Explore view */}
          {!isBrowsingDetail && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <a
                href="#explore-categories"
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-ink-secondary hover:border-brand hover:text-ink"
              >
                Categories
              </a>
              <a
                href="#explore-cuisines"
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-ink-secondary hover:border-brand hover:text-ink"
              >
                Cuisines
              </a>
              <a
                href="#shelf-most-liked"
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-ink-secondary hover:border-brand hover:text-ink"
              >
                Most liked
              </a>
              <a
                href="#shelf-trending"
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-ink-secondary hover:border-brand hover:text-ink"
              >
                Trending
              </a>
              <a
                href="#shelf-under-20"
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-ink-secondary hover:border-brand hover:text-ink"
              >
                Under 20 mins
              </a>
              <a
                href="#shelf-high-protein"
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-ink-secondary hover:border-brand hover:text-ink"
              >
                High protein
              </a>
            </div>
          )}
        </section>

        {/* ================================================================
            DRILL-DOWN / SEARCH RESULTS VIEW
           ================================================================ */}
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
                    {focusedResults.length} recipe{focusedResults.length === 1 ? "" : "s"}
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

            {focusedResults.length === 0 ? (
              <div className="hc-card p-12 text-center">
                <p className="hc-heading text-2xl text-ink">No recipes found</p>
                <p className="mt-1 text-sm font-semibold text-ink-secondary">
                  Try another dish name, cuisine, or ingredient.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelection(null);
                    setSearchQuery("");
                  }}
                  className="hc-btn-primary mt-5 px-5 py-2.5 text-xs"
                >
                  Back to Explore
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {focusedResults.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    isSaved={savedIds.includes(recipe.id)}
                    isLiked={likedIds.includes(recipe.id)}
                    onToggleSave={toggleSave}
                    onToggleLike={toggleLike}
                    badgeText={recipe.dietLabel}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          /* ================================================================
             MAIN CURATED EXPLORE FEED
             ================================================================ */
          <div className="space-y-14">
            {/* 2. LIST OF CATEGORIES */}
            <section id="explore-categories" className="scroll-mt-24 space-y-4">
              <div>
                <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
                  &mdash; By cooking style
                </p>
                <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">
                  Categories
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
                {CATEGORY_LIST.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setSelection({ type: "CATEGORY", id: cat.id, label: cat.label })
                      }
                      className="hc-card group flex flex-col justify-between p-4 text-left transition-all hover:-translate-y-1 hover:border-brand"
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${cat.iconBg} ${cat.iconColor}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>

                      <div className="mt-4">
                        <p className="text-sm font-extrabold text-ink group-hover:text-brand">
                          {cat.label}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-ink-muted">
                          {cat.tagline} &middot;{" "}
                          <span className="hc-nums">{categoryCounts[cat.id]}</span>
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. LIST OF CUISINES */}
            <section id="explore-cuisines" className="scroll-mt-24 space-y-4">
              <div>
                <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
                  &mdash; Around the table
                </p>
                <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">
                  Cuisines
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {CUISINE_LIST.map((cuisine) => (
                  <button
                    key={cuisine.id}
                    type="button"
                    onClick={() =>
                      setSelection({
                        type: "CUISINE",
                        id: cuisine.id,
                        label: `${cuisine.id} Recipes`,
                      })
                    }
                    className="group relative h-36 overflow-hidden rounded-[1.25rem] border border-border text-left shadow-card transition-transform duration-200 hover:-translate-y-1"
                  >
                    <DishPhoto
                      src={cuisine.coverImage}
                      alt={cuisine.id}
                      fallbackGradient={cuisine.fallbackGradient}
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="hc-heading text-2xl leading-none text-white">
                          {cuisine.id}
                        </h3>
                        <span className="hc-nums rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold backdrop-blur-sm">
                          {cuisineCounts[cuisine.id] ?? 0}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11px] font-semibold text-white/80">
                        {cuisine.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* 4. CURATED RECIPE LISTS (Most Liked, Trending, Under 20m, High Protein, Comfort) */}
            {curatedShelfConfig.map((shelf) => {
              const items = shelves[shelf.id];
              const previewItems = items.slice(0, 3);
              return (
                <section
                  key={shelf.id}
                  id={`shelf-${shelf.id}`}
                  className="scroll-mt-24 space-y-5"
                >
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
                        &mdash; {shelf.eyebrow}
                      </p>
                      <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">
                        {shelf.title}
                      </h2>
                      <p className="mt-1 text-sm font-semibold text-ink-secondary">
                        {shelf.subtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSelection({ type: "SHELF", id: shelf.id, label: shelf.title })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand hover:underline"
                    >
                      See all ({items.length})
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {previewItems.map((recipe, idx) => (
                      <RecipeCard
                        key={recipe.id}
                        recipe={recipe}
                        isSaved={savedIds.includes(recipe.id)}
                        isLiked={likedIds.includes(recipe.id)}
                        onToggleSave={toggleSave}
                        onToggleLike={toggleLike}
                        badgeText={shelf.badge ? shelf.badge(recipe, idx) : undefined}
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