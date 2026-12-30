import {
  Flame,
  Heart,
  ListChecks,
  Sparkles,
  UtensilsCrossed,
  Zap,
} from "lucide-react";
import type { ExploreRecipe, ShelfId } from "@/types/explore";

export const DEFAULT_GRADIENT =
  "from-stone-800/85 via-amber-950/75 to-stone-700/80";

const CUISINE_VISUALS: Record<
  string,
  { subtitle: string; coverImage?: string; fallbackGradient: string }
> = {
  "north indian": {
    subtitle: "Dal, paneer & tawa staples",
    coverImage: "/food/dal-rice.webp",
    fallbackGradient: "from-amber-800 via-orange-900 to-stone-900",
  },
  "south indian": {
    subtitle: "Crisp dosas & chutneys",
    coverImage: "/food/pesarattu.webp",
    fallbackGradient: "from-emerald-900 via-lime-900 to-stone-900",
  },
  gujarati: {
    subtitle: "Steamed & home-style",
    coverImage: "/food/dhokla.webp",
    fallbackGradient: "from-yellow-700 via-amber-800 to-stone-900",
  },
  asian: {
    subtitle: "Wok bowls & stir-fries",
    coverImage: "/food/salmon.webp",
    fallbackGradient: "from-stone-800 via-amber-950 to-emerald-950",
  },
  italian: {
    subtitle: "Pastas & risottos",
    coverImage: "/food/pesto.webp",
    fallbackGradient: "from-emerald-900 via-stone-800 to-amber-950",
  },
  mediterranean: {
    subtitle: "Stews, herbs & roasts",
    coverImage: "/food/chickpeas.webp",
    fallbackGradient: "from-red-900 via-orange-900 to-stone-900",
  },
  mexican: {
    subtitle: "Tacos & spiced bowls",
    coverImage: "/food/tacos.webp",
    fallbackGradient: "from-orange-800 via-amber-900 to-lime-950",
  },
  continental: {
    subtitle: "Oats, jars & quick plates",
    coverImage: "/food/oats.webp",
    fallbackGradient: "from-stone-700 via-amber-900 to-stone-900",
  },
};

const FALLBACK_CUISINE_GRADIENTS = [
  "from-amber-800 via-orange-900 to-stone-900",
  "from-emerald-900 via-stone-800 to-amber-950",
  "from-red-900 via-orange-900 to-stone-900",
  "from-stone-800 via-amber-950 to-emerald-950",
];

export function getCuisineVisual(name: string) {
  const known = CUISINE_VISUALS[name.trim().toLowerCase()];
  if (known) return known;

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return {
    subtitle: "Explore dishes",
    coverImage: undefined,
    fallbackGradient:
      FALLBACK_CUISINE_GRADIENTS[
        Math.abs(hash) % FALLBACK_CUISINE_GRADIENTS.length
      ],
  };
}

export const SHELF_CONFIG: Array<{
  id: ShelfId;
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: typeof Heart;
  badge?: (r: ExploreRecipe, idx: number) => string | undefined;
}> = [
  {
    id: "few-ingredients",
    eyebrow: "Minimal pantry",
    title: "5 ingredients or less",
    subtitle: "Simple recipes you can pull together with minimal prep.",
    icon: UtensilsCrossed,
    badge: (r) =>
      r.ingredientCount > 0 ? `${r.ingredientCount} ingredients` : undefined,
  },
  {
    id: "quick-steps",
    eyebrow: "Easy workflow",
    title: "4 steps or less",
    subtitle: "Straightforward dishes with short, stress-free instructions.",
    icon: ListChecks,
    badge: (r) => (r.stepCount > 0 ? `${r.stepCount} steps` : undefined),
  },
  {
    id: "under-20",
    eyebrow: "Fast weeknights",
    title: "Ready in 20 minutes or less",
    subtitle: "Minimal cook time, quick cleanup, full flavor.",
    icon: Zap,
    badge: (r) => `${r.totalMins || r.cookMins} min`,
  },
  {
    id: "most-liked",
    eyebrow: "Community favorites",
    title: "Most liked",
    subtitle: "Dishes cooks keep bookmarking and coming back to.",
    icon: Heart,
    badge: (_, idx) => `#${idx + 1} Most liked`,
  },
  {
    id: "high-protein",
    eyebrow: "Macro friendly",
    title: "High-protein picks",
    subtitle: "Balanced plates built around 25g+ protein per serving.",
    icon: Flame,
    badge: (r) => (r.proteinG ? `${r.proteinG}g protein` : undefined),
  },
  {
    id: "discover",
    eyebrow: "Full catalog",
    title: "Browse all recipes",
    subtitle: "Fresh picks straight from the HeadChef kitchen database.",
    icon: Sparkles,
  },
];