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

export interface ShelfPayload {
  total: number;
  items: ExploreRecipe[];
}

export interface ExploreApiResponse {
  category_counts: Partial<Record<CategoryId, number>>;
  cuisine_counts: Partial<Record<CuisineId, number>>;
  shelves: Record<ShelfId, ShelfPayload>;
}

export type ShelfId =
  | "most-liked"
  | "few-ingredients"
  | "quick-steps"
  | "under-20"
  | "high-protein"
  | "discover";

export interface ExploreRecipe {
  id: string;
  slug: string;
  title: string;
  cuisine: string;
  prepMins: number;
  cookMins: number;
  totalMins: number;
  calories: number | null;
  proteinG: number | null;
  dietLabel: string;
  effortTier: string | null;
  tags: string[];
  likes: number;
  ingredientCount: number;
  stepCount: number;
  isSaved: boolean;
  isLiked: boolean;
  image: string;
}

export interface ShelfPayload {
  total: number;
  items: ExploreRecipe[];
}

export interface ExploreApiResponse {
  total_recipes: number;
  cuisines: Array<{ cuisine: string; count: number }>;
  diets: Array<{ diet_type: string; count: number }>;
  shelves: Record<ShelfId, ShelfPayload>;
}

export type ActiveSelection =
  | { type: "CUISINE"; id: string; label: string }
  | { type: "DIET"; id: string; label: string }
  | { type: "SHELF"; id: ShelfId; label: string }
  | null;