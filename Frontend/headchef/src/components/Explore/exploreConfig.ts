import {
  Clock,
  Flame,
  Heart,
  Leaf,
  Sparkles,
  TrendingUp,
  Utensils,
  Zap,
} from "lucide-react";
import type {
  CategoryId,
  CuisineId,
  ExploreApiResponse,
  ExploreRecipe,
  ShelfId,
} from "@/types/explore";

export const DEFAULT_GRADIENT = "from-stone-800/85 via-amber-950/75 to-stone-700/80";

export const CATEGORY_LIST: Array<{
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

export const CUISINE_LIST: Array<{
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

export const SHELF_CONFIG: Array<{
  id: ShelfId;
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: typeof Heart;
  badge?: (r: ExploreRecipe, idx: number) => string;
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
    badge: (_, idx) => `Trending #${idx + 1}`,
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

export const QUICK_JUMP_LINKS = [
  { href: "#explore-categories", label: "Categories" },
  { href: "#explore-cuisines", label: "Cuisines" },
  { href: "#shelf-most-liked", label: "Most liked" },
  { href: "#shelf-trending", label: "Trending" },
  { href: "#shelf-under-20", label: "Under 20 mins" },
  { href: "#shelf-high-protein", label: "High protein" },
];

export const FALLBACK_RECIPES: ExploreRecipe[] = [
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

export function buildFallbackExplore(): ExploreApiResponse {
  const category_counts: Partial<Record<CategoryId, number>> = {};
  const cuisine_counts: Partial<Record<CuisineId, number>> = {};

  FALLBACK_RECIPES.forEach((r) => {
    cuisine_counts[r.cuisine] = (cuisine_counts[r.cuisine] ?? 0) + 1;
    r.categories.forEach((c) => {
      category_counts[c] = (category_counts[c] ?? 0) + 1;
    });
  });

  const mostLiked = [...FALLBACK_RECIPES].sort((a, b) => b.likes - a.likes);
  const trending = FALLBACK_RECIPES.filter((r) => r.trendingRank !== undefined).sort(
    (a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99)
  );
  const under20 = FALLBACK_RECIPES.filter((r) => r.cookMins <= 20).sort(
    (a, b) => a.cookMins - b.cookMins
  );
  const highProtein = FALLBACK_RECIPES.filter((r) => r.proteinG >= 28).sort(
    (a, b) => b.proteinG - a.proteinG
  );
  const comfort = FALLBACK_RECIPES.filter((r) => r.categories.includes("comfort"));

  return {
    category_counts,
    cuisine_counts,
    shelves: {
      "most-liked": { total: mostLiked.length, items: mostLiked.slice(0, 3) },
      trending: { total: trending.length, items: trending.slice(0, 3) },
      "under-20": { total: under20.length, items: under20.slice(0, 3) },
      "high-protein": { total: highProtein.length, items: highProtein.slice(0, 3) },
      comfort: { total: comfort.length, items: comfort.slice(0, 3) },
    },
  };
}           