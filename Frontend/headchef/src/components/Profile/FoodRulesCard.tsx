"use client";

import { useEffect, useState } from "react";
import { Check, Flame, Plus, Trash2, UtensilsCrossed, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { FavoriteFoodItem, FoodPreferencesData } from "@/types/profile";

const DIET_TYPES = ["Vegetarian", "Eggetarian", "Non-Veg", "Vegan", "Jain"];
const ALLERGIES = ["Peanuts", "Tree Nuts", "Dairy / Lactose", "Gluten", "Soy", "Eggs", "Shellfish"];

export default function FoodRulesCard() {
  const [prefs, setPrefs] = useState<FoodPreferencesData>({
    diet_type: "Vegetarian",
    cuisines: ["North Indian", "South Indian"],
    allergies: [],
    disliked_ingredients: [],
  });
  const [dislikeInput, setDislikeInput] = useState("");
  const [saved, setSaved] = useState(false);

  const [favorites, setFavorites] = useState<FavoriteFoodItem[]>([]);
  const [favName, setFavName] = useState("");
  const [favCal, setFavCal] = useState("900");

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      apiFetch<FoodPreferencesData>("/fitness/preferences/"),
      apiFetch<FavoriteFoodItem[]>("/fitness/favorites/"),
    ]).then(([prefRes, favRes]) => {
      if (!active) return;
      if (prefRes.status === "fulfilled") setPrefs(prefRes.value);
      if (favRes.status === "fulfilled" && Array.isArray(favRes.value)) {
        setFavorites(favRes.value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const persistPrefs = async (next: FoodPreferencesData) => {
    setPrefs(next);
    try {
      await apiFetch("/fitness/preferences/", {
        method: "PATCH",
        body: JSON.stringify(next),
      });
    } catch {}
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const toggleAllergy = (item: string) => {
    const next = prefs.allergies.includes(item)
      ? prefs.allergies.filter((x) => x !== item)
      : [...prefs.allergies, item];
    persistPrefs({ ...prefs, allergies: next });
  };

  const addDislike = () => {
    const clean = dislikeInput.trim();
    if (!clean || prefs.disliked_ingredients.includes(clean)) return;
    setDislikeInput("");
    persistPrefs({
      ...prefs,
      disliked_ingredients: [...prefs.disliked_ingredients, clean],
    });
  };

  const removeDislike = (item: string) => {
    persistPrefs({
      ...prefs,
      disliked_ingredients: prefs.disliked_ingredients.filter((x) => x !== item),
    });
  };

  const handleAddFavorite = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = favName.trim();
    const calories = Number(favCal);
    if (!name || !calories) return;

    try {
      const created = await apiFetch<FavoriteFoodItem>("/fitness/favorites/", {
        method: "POST",
        body: JSON.stringify({ name, calories, protein_g: 22 }),
      });
      setFavorites((prev) => [created, ...prev]);
    } catch {
      setFavorites((prev) => [
        { id: `local-${Date.now()}`, name, calories, protein_g: 22 },
        ...prev,
      ]);
    }
    setFavName("");
    setFavCal("900");
  };

  const handleDeleteFavorite = async (id: string) => {
    setFavorites((prev) => prev.filter((x) => x.id !== id));
    if (!id.startsWith("local-")) {
      await apiFetch(`/fitness/favorites/${id}/`, { method: "DELETE" }).catch(() => {});
    }
  };

  return (
    <section className="hc-card space-y-5 p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UtensilsCrossed className="h-4 w-4 text-brand" />
          <h2 className="hc-heading text-2xl text-ink">Food Rules &amp; Splurges</h2>
        </div>
        {saved && (
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-status-safe">
            <Check className="h-3.5 w-3.5" /> Updated
          </span>
        )}
      </div>

      {/* Diet Type */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase text-ink-secondary">Diet</p>
        <div className="flex flex-wrap gap-1.5">
          {DIET_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => persistPrefs({ ...prefs, diet_type: type })}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                prefs.diet_type === type
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-surface-muted/50 text-ink"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Allergies */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase text-status-overflow">
          Allergies (Hard Filter)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALLERGIES.map((item) => {
            const active = prefs.allergies.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleAllergy(item)}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition-all ${
                  active
                    ? "border-status-overflow bg-status-overflow-soft text-status-overflow"
                    : "border-border bg-surface-muted/40 text-ink-secondary"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {/* Disliked Ingredients */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase text-ink-secondary">
          Disliked Ingredients
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="e.g. Karela, Mushrooms..."
            value={dislikeInput}
            onChange={(e) => setDislikeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addDislike();
              }
            }}
            className="flex-1 rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
          />
          <button
            type="button"
            onClick={addDislike}
            aria-label="Add disliked ingredient"
            className="rounded-xl bg-surface-muted px-3 text-ink hover:bg-brand-soft"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {prefs.disliked_ingredients.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {prefs.disliked_ingredients.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1 text-xs font-bold text-ink"
              >
                {item}
                <button type="button" onClick={() => removeDislike(item)}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Saved High-Calorie Favourites */}
      <div className="border-t border-border pt-4">
        <p className="mb-2 text-[11px] font-bold uppercase text-status-splurge">
          Saved Splurge Foods (For Planner Banking)
        </p>

        <form onSubmit={handleAddFavorite} className="flex gap-2">
          <input
            type="text"
            placeholder="Dish name (e.g. Dum Biryani)"
            value={favName}
            onChange={(e) => setFavName(e.target.value)}
            className="flex-1 rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
          />
          <input
            type="number"
            placeholder="kcal"
            value={favCal}
            onChange={(e) => setFavCal(e.target.value)}
            className="hc-nums w-24 rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-xs font-bold text-ink focus:border-brand focus:outline-none"
          />
          <button
            type="submit"
            className="hc-btn-secondary inline-flex items-center gap-1 px-3.5 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>

        {favorites.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {favorites.map((fav) => (
              <div
                key={fav.id}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/35 px-3.5 py-2 text-xs font-bold"
              >
                <span className="text-ink">{fav.name}</span>
                <div className="flex items-center gap-3">
                  <span className="hc-nums inline-flex items-center gap-1 text-status-splurge">
                    <Flame className="h-3 w-3" />
                    {fav.calories} kcal
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteFavorite(fav.id)}
                    aria-label={`Remove ${fav.name}`}
                    className="text-ink-muted hover:text-status-overflow"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}