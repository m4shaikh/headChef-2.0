from decimal import Decimal
from ingredients.services import (
    calculate_ingredient_nutrition,
    ingredient_has_nutrition,
    is_known_zero_cal,
    is_unquantified_line,
)
from .models import RecipeFitnessMetadata


def sync_recipe_nutrition(recipe, *, dry_run: bool = False) -> dict:
    """
    Recalculates per-serving calories, macros, and allergens from RecipeIngredient rows
    and persists them to RecipeFitnessMetadata. Marks recipes with skipped lines
    (such as 'as needed' / unquantified 1g entries) as incomplete.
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
    caloric_matched = 0
    skipped = []

    for line in lines:
        ing = line.ingredient

        for item in (ing.allergens or []):
            clean = str(item).strip()
            if clean:
                allergens.add(clean[:40])

        if is_known_zero_cal(ing):
            matched += 1
            continue

        if is_unquantified_line(line):
            skipped.append((ing.name, "missing quantity"))
            continue

        if not ingredient_has_nutrition(ing):
            skipped.append((ing.name, "no nutrition"))
            continue

        try:
            nut = calculate_ingredient_nutrition(
                ing, line.quantity, line.unit, prep_note=line.prep_note
            )
        except ValueError as exc:
            skipped.append((ing.name, str(exc)))
            continue

        for key in totals:
            totals[key] += nut[key]
        matched += 1
        caloric_matched += 1

    total_lines = len(lines)
    incomplete_items = [
        {"name": name, "reason": reason} for name, reason in skipped
    ]
    is_incomplete = bool(incomplete_items) or caloric_matched == 0

    if caloric_matched == 0:
        if not dry_run:
            # update_or_create preserves existing tags/effort_tier while ensuring missing rows get flagged
            RecipeFitnessMetadata.objects.update_or_create(
                recipe=recipe,
                defaults={
                    "calories_per_serving": Decimal("0"),
                    "protein_g": Decimal("0"),
                    "carbs_g": Decimal("0"),
                    "fat_g": Decimal("0"),
                    "allergens": sorted(allergens),
                    "is_incomplete": True,
                    "incomplete_ingredients": incomplete_items,
                },
            )
        return {
            "synced": False,
            "matched": matched,
            "total": total_lines,
            "skipped": skipped,
            "per_serving": None,
            "is_incomplete": True,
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
                "is_incomplete": is_incomplete,
                "incomplete_ingredients": incomplete_items,
            },
        )

    return {
        "synced": True,
        "matched": matched,
        "total": total_lines,
        "skipped": skipped,
        "per_serving": per_serving,
        "is_incomplete": is_incomplete,
    }