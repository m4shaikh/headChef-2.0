from decimal import Decimal
from .models import Ingredient, IngredientUnitConversion, MeasurementUnit

MASS_TO_GRAMS: dict[str, Decimal] = {
    MeasurementUnit.GRAM: Decimal("1"),
    MeasurementUnit.KILOGRAM: Decimal("1000"),
    MeasurementUnit.MILLIGRAM: Decimal("0.001"),
}

VOLUME_TO_ML: dict[str, Decimal] = {
    MeasurementUnit.MILLILITER: Decimal("1"),
    MeasurementUnit.LITER: Decimal("1000"),
    MeasurementUnit.TEASPOON: Decimal("5"),
    MeasurementUnit.TABLESPOON: Decimal("15"),
    MeasurementUnit.CUP: Decimal("240"),
    MeasurementUnit.KATORI: Decimal("150"),
    MeasurementUnit.PINCH: Decimal("0.35"),
}


def _get_override_grams(ingredient: Ingredient, unit: str) -> Decimal | None:
    # Use prefetched cache if available (avoids extra SQL queries in recipe loops)
    prefetched = getattr(ingredient, "_prefetched_objects_cache", {})
    if "unit_conversions" in prefetched:
        for conv in prefetched["unit_conversions"]:
            if conv.unit == unit:
                return conv.grams_per_unit
        return None

    return (
        IngredientUnitConversion.objects.filter(ingredient=ingredient, unit=unit)
        .values_list("grams_per_unit", flat=True)
        .first()
    )


def convert_to_grams(ingredient: Ingredient, quantity: float | Decimal, unit: str) -> Decimal:
    qty = Decimal(str(quantity))
    if qty <= 0:
        return Decimal("0")

    if unit in MASS_TO_GRAMS:
        return qty * MASS_TO_GRAMS[unit]

    override = _get_override_grams(ingredient, unit)
    if override is not None:
        return qty * override

    if unit in VOLUME_TO_ML and ingredient.density_g_per_ml:
        return qty * VOLUME_TO_ML[unit] * ingredient.density_g_per_ml

    raise ValueError(
        f"No gram conversion found for '{unit}' on ingredient '{ingredient.name}'."
    )


def calculate_ingredient_nutrition(
    ingredient: Ingredient, quantity: float | Decimal, unit: str
) -> dict:
    grams = convert_to_grams(ingredient, quantity, unit)
    factor = grams / Decimal("100")

    return {
        "ingredient": ingredient.name,
        "quantity": float(quantity),
        "unit": unit,
        "grams": round(float(grams), 1),
        "calories": round(float(ingredient.calories_per_100g * factor), 1),
        "protein_g": round(float(ingredient.protein_per_100g * factor), 1),
        "carbs_g": round(float(ingredient.carbs_per_100g * factor), 1),
        "fat_g": round(float(ingredient.fat_per_100g * factor), 1),
        "fiber_g": round(float(ingredient.fiber_per_100g * factor), 1),
    }