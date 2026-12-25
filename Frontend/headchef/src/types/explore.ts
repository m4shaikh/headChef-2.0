export type CategoryId =
  | "quick"
  | "high-protein"
  | "plant-forward"
  | "comfort"
  | "breakfast"
  | "batch-friendly";

export type CuisineId =
  | "North Indian"
  | "South Indian"
  | "Gujarati"
  | "Asian"
  | "Italian"
  | "Mediterranean"
  | "Mexican"
  | "Continental";

export type ShelfId =
  | "most-liked"
  | "trending"
  | "under-20"
  | "high-protein"
  | "comfort";

export interface ExploreRecipe {
  id: string;
  slug: string;
  title: string;
  cuisine: CuisineId;
  cookMins: number;
  calories: number;
  proteinG: number;
  dietLabel: string;
  likes: number;
  isSaved?: boolean;
  isLiked?: boolean;
  trendingRank?: number;
  categories: CategoryId[];
  ingredients?: string[];
  image: string;
  fallbackGradient?: string;
}

export interface ShelfPayload {
  total: number;
  items: ExploreRecipe[];
}

export interface ExploreApiResponse {
  category_counts: Partial<Record<CategoryId, number>>;
  cuisine_counts: Partial<Record<CuisineId, number>>;
  shelves: Record<ShelfId, ShelfPayload>;
}

export type ActiveSelection =
  | { type: "CATEGORY"; id: CategoryId; label: string }
  | { type: "CUISINE"; id: CuisineId; label: string }
  | { type: "SHELF"; id: ShelfId; label: string }
  | null;