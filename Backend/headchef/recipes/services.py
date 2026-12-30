from decimal import Decimal
from ingredients.services import calculate_ingredient_nutrition
from .models import RecipeFitnessMetadata

# Container units that landed in prep_note during import when unit defaulted to "g"
IMPLICIT_UNITS = {
    "can", "cans", "pkg", "pkgs", "package", "packages", "jar", "jars",
    "box", "boxes", "bag", "bags", "bottle", "bottles", "stick", "sticks",
    "bunch", "bunches", "head", "heads", "stalk", "stalks", "sprig", "sprigs",
    "dash", "dashes", "drop", "drops", "oz", "lb", "lbs", "pint", "quart",
    "envelope", "envelopes", "loaf", "loaves", "sheet", "sheets", "roll", "rolls",
}


def ingredient_has_nutrition(ing) -> bool:
    return any(
        val is not None and Decimal(str(val)) > 0
        for val in (
            ing.calories_per_100g,
            ing.protein_per_100g,
            ing.carbs_per_100g,
            ing.fat_per_100g,
        )
    )


def sync_recipe_nutrition(recipe, *, dry_run: bool = False) -> dict:
    """
    Recalculates per-serving calories, macros, and allergens from RecipeIngredient rows
    and persists them to RecipeFitnessMetadata. Safe for partial ingredient data.
    """
    lines = list(
        recipe.recipe_ingredients
        .select_related("ingredient")
        .prefetch_related("ingredient__unit_conversions")
        .all()
    )

    totals = {"calories": 0.0, "protein_g": 0.0, "carbs_g": 0.0, "fat_g": 0.0}
    allergens = set()
    matched = 0
    skipped = []

    for line in lines:
        ing = line.ingredient
        note = (line.prep_note or "").strip().lower()

        # Collect allergens even if nutrition/unit data is still missing
        for item in (ing.allergens or []):
            clean = str(item).strip()
            if clean:
                allergens.add(clean[:40])

        if not ingredient_has_nutrition(ing):
            skipped.append((ing.name, "no nutrition"))
            continue

        # Avoid treating e.g. "2 cans" (unit="g", prep_note="cans") as 2g
        if line.unit == "g" and note in IMPLICIT_UNITS:
            skipped.append((ing.name, f"implicit unit '{note}'"))
            continue

        try:
            nut = calculate_ingredient_nutrition(ing, line.quantity, line.unit)
        except ValueError as exc:
            skipped.append((ing.name, str(exc)))
            continue

        for key in totals:
            totals[key] += nut[key]
        matched += 1

    total_lines = len(lines)
    if matched == 0:
        return {
            "synced": False,
            "matched": 0,
            "total": total_lines,
            "skipped": skipped,
            "per_serving": None,
        }

    servings = max(1, recipe.base_servings or 1)
    per_serving = {k: round(v / servings, 1) for k, v in totals.items()}

    if not dry_run:
        RecipeFitnessMetadata.objects.update_or_create(
            recipe=recipe,
            defaults={
                "calories_per_serving": Decimal(str(per_serving["calories"])),
                "protein_g": Decimal(str(per_serving["protein_g"])),
                "carbs_g": Decimal(str(per_serving["carbs_g"])),
                "fat_g": Decimal(str(per_serving["fat_g"])),
                "allergens": sorted(allergens),
            },
        )

    return {
        "synced": True,
        "matched": matched,
        "total": total_lines,
        "skipped": skipped,
        "per_serving": per_serving,
    }