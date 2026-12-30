import re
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

# Ordered from most specific to most general (g/ml).
# Used only when neither IngredientUnitConversion nor density_g_per_ml is set.
ESTIMATED_DENSITY_PATTERNS: list[tuple[str, Decimal]] = [
    # Nut/seed butters & dairy spreads (before generic butter/cheese/oil)
    (r"\b(peanut butter|almond butter|cashew butter|tahini)\b", Decimal("1.07")),
    (r"\b(cream cheese|ricotta|cottage cheese|mascarpone|mayo|mayonnaise)\b", Decimal("0.96")),
    (r"\b(green onion|green onions|scallion|scallions|spring onion|spring onions|chive|chives)\b", Decimal("0.42")),
    (r"\b(bell pepper|bell peppers|sweet pepper|green pepper|red pepper|yellow pepper|jalapeno|jalapenos|chili pepper)\b", Decimal("0.62")),
    (r"\b(garlic powder|onion powder|chili powder|curry powder|cocoa powder|cocoa)\b", Decimal("0.55")),
    (r"\b(baking powder|baking soda)\b", Decimal("0.90")),
    (r"\b(powdered sugar|confectioners sugar|icing sugar)\b", Decimal("0.50")),
    (r"\b(brown sugar)\b", Decimal("0.90")),

    # Oils, fats, syrups & sweeteners
    (r"\b(oil|ghee|lard|shortening)\b", Decimal("0.91")),
    (r"\b(butter|margarine)\b", Decimal("0.95")),
    (r"\b(honey|molasses|maple syrup|corn syrup|syrup)\b", Decimal("1.42")),
    (r"\b(sugar)\b", Decimal("0.84")),

    # Salt, ground spices & dried herbs
    (r"\b(salt)\b", Decimal("1.20")),
    (r"\b(pepper|peppercorns|black pepper|white pepper|cayenne|paprika|cumin|turmeric|cinnamon|nutmeg|ginger powder|cloves|cardamom|coriander powder)\b", Decimal("0.46")),
    (r"\b(oregano|thyme|basil|rosemary|sage|dill|parsley flakes|italian seasoning|dried)\b", Decimal("0.28")),

    # Cheese & dairy
    (r"\b(cheddar|mozzarella|parmesan|swiss|monterey|colby|gouda|feta|cheese)\b", Decimal("0.47")),
    (r"\b(milk|buttermilk|cream|half-and-half|yogurt|curd|dahi|sour cream|kefir)\b", Decimal("1.02")),

    # Liquids & sauces
    (r"\b(water|broth|stock|juice|vinegar|wine|beer|sauce|salsa|marinara|puree|paste|gravy)\b", Decimal("1.01")),

    # Flours, grains, oats & pulses
    (r"\b(flour|besan|cornstarch|cornmeal|starch)\b", Decimal("0.52")),
    (r"\b(oats|oatmeal)\b", Decimal("0.34")),
    (r"\b(rice|quinoa|barley|dal|lentil|lentils|bean|beans|chickpea|chickpeas|peas)\b", Decimal("0.78")),
    (r"\b(pasta|macaroni|noodles|breadcrumb|breadcrumbs|panko|cereal|cracker|crackers)\b", Decimal("0.46")),

    # Produce (leafy greens weigh far less per cup than chopped dense veg)
    (r"\b(spinach|lettuce|kale|arugula|cabbage|cilantro|coriander leaves|mint|parsley)\b", Decimal("0.22")),
    (r"\b(potato|potatoes|sweet potato|yam|carrot|carrots|onion|onions|tomato|tomatoes|celery|broccoli|cauliflower|cucumber|zucchini|corn|apple|apples|berry|berries|mushroom|mushrooms)\b", Decimal("0.63")),

    # Nuts & seeds
    (r"\b(almond|almonds|walnut|walnuts|pecan|pecans|cashew|cashews|peanut|peanuts|nut|nuts|seed|seeds|chia|flax)\b", Decimal("0.56")),
]

AISLE_DEFAULT_DENSITY: dict[str, Decimal] = {
    Ingredient.Aisle.OILS_FATS: Decimal("0.91"),
    Ingredient.Aisle.PROTEIN_DAIRY: Decimal("0.75"),
    Ingredient.Aisle.GRAINS_PULSES: Decimal("0.65"),
    Ingredient.Aisle.PRODUCE: Decimal("0.60"),
    Ingredient.Aisle.PANTRY: Decimal("0.60"),
}


def _estimate_density_g_per_ml(ingredient: Ingredient) -> Decimal:
    name = (ingredient.name or "").strip().lower()
    for pattern, density in ESTIMATED_DENSITY_PATTERNS:
        if re.search(pattern, name):
            return density
    return AISLE_DEFAULT_DENSITY.get(ingredient.aisle, Decimal("0.65"))


def _get_override_grams(ingredient: Ingredient, unit: str) -> Decimal | None:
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


def _convert_to_grams_with_meta(
    ingredient: Ingredient,
    quantity: float | Decimal,
    unit: str,
    *,
    allow_fallback: bool = True,
) -> tuple[Decimal, bool]:
    qty = Decimal(str(quantity))
    if qty <= 0:
        return Decimal("0"), False

    # 1. Universal mass units (exact)
    if unit in MASS_TO_GRAMS:
        return qty * MASS_TO_GRAMS[unit], False

    # 2. Explicit IngredientUnitConversion override (exact)
    override = _get_override_grams(ingredient, unit)
    if override is not None:
        return qty * override, False

    # 3. Ingredient density_g_per_ml (exact for this ingredient)
    if unit in VOLUME_TO_ML and ingredient.density_g_per_ml:
        return qty * VOLUME_TO_ML[unit] * ingredient.density_g_per_ml, False

    # 4. Estimated volume density fallback so seeded data works immediately
    if allow_fallback and unit in VOLUME_TO_ML:
        est_density = _estimate_density_g_per_ml(ingredient)
        return qty * VOLUME_TO_ML[unit] * est_density, True

    raise ValueError(
        f"No gram conversion found for '{unit}' on ingredient '{ingredient.name}'."
    )


def convert_to_grams(
    ingredient: Ingredient,
    quantity: float | Decimal,
    unit: str,
    *,
    allow_fallback: bool = True,
) -> Decimal:
    grams, _ = _convert_to_grams_with_meta(
        ingredient, quantity, unit, allow_fallback=allow_fallback
    )
    return grams


def calculate_ingredient_nutrition(
    ingredient: Ingredient,
    quantity: float | Decimal,
    unit: str,
    *,
    allow_fallback: bool = True,
) -> dict:
    grams, is_estimated = _convert_to_grams_with_meta(
        ingredient, quantity, unit, allow_fallback=allow_fallback
    )
    factor = grams / Decimal("100")

    return {
        "ingredient": ingredient.name,
        "quantity": float(quantity),
        "unit": unit,
        "grams": round(float(grams), 1),
        "is_estimated": is_estimated,
        "calories": round(float(ingredient.calories_per_100g * factor), 1),
        "protein_g": round(float(ingredient.protein_per_100g * factor), 1),
        "carbs_g": round(float(ingredient.carbs_per_100g * factor), 1),
        "fat_g": round(float(ingredient.fat_per_100g * factor), 1),
        "fiber_g": round(float(ingredient.fiber_per_100g * factor), 1),
    }