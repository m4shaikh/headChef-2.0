import re
from decimal import Decimal
from .models import Ingredient, IngredientUnitConversion, MeasurementUnit
from .reference_data import (
    BLOCKED_DUPLICATE_PAIRS,
    COUNTABLE_UNIT_PATTERNS,
    COUNTABLE_UNITS,
    STARTER_NUTRITION_PER_100G,
    SYNONYM_GROUPS,
    ZERO_CAL_ITEMS,
    should_skip_countable_match,
)

# Exact mass conversions to grams (includes imported 'lb' / 'oz' strings)
MASS_TO_GRAMS: dict[str, Decimal] = {
    MeasurementUnit.GRAM: Decimal("1"),
    MeasurementUnit.KILOGRAM: Decimal("1000"),
    MeasurementUnit.MILLIGRAM: Decimal("0.001"),
    "lb": Decimal("453.592"),
    "oz": Decimal("28.35"),
}

# Standard kitchen volume conversions to milliliters
VOLUME_TO_ML: dict[str, Decimal] = {
    MeasurementUnit.MILLILITER: Decimal("1"),
    MeasurementUnit.LITER: Decimal("1000"),
    MeasurementUnit.TEASPOON: Decimal("5"),
    MeasurementUnit.TABLESPOON: Decimal("15"),
    MeasurementUnit.CUP: Decimal("240"),
    MeasurementUnit.KATORI: Decimal("150"),
    MeasurementUnit.PINCH: Decimal("0.35"),
    "fl oz": Decimal("29.5735"),
}

# Plural / long-form aliases normalized before lookup (display text stays untouched)
UNIT_ALIASES: dict[str, str] = {
    "lbs": "lb",
    "lb.": "lb",
    "lbs.": "lb",
    "oz.": "oz",
    "fl. oz": "fl oz",
    "fl. oz.": "fl oz",
    "fl oz.": "fl oz",
    "floz": "fl oz",
    "kg.": "kg",
    "kgs": "kg",
    "kgs.": "kg",
    "gram": "g",
    "grams": "g",
    "gm": "g",
    "gms": "g",
    "cans": "can",
    "sticks": "stick",
    "boxes": "box",
    "pkgs": "pkg",
    "pkg.": "pkg",
    "pkgs.": "pkg",
    "package": "pkg",
    "packages": "pkg",
    "jars": "jar",
    "bags": "bag",
    "bottles": "bottle",
    "cartons": "carton",
    "bunches": "bunch",
    "heads": "head",
    "stalks": "stalk",
    "sprigs": "sprig",
    "dashes": "dash",
    "drops": "drop",
    "envelopes": "envelope",
    "loaves": "loaf",
    "sheets": "sheet",
    "rolls": "roll",
    "slices": "slice",
    "cloves": "clove",
    "pcs": "pc",
    "piece": "pc",
    "pieces": "pc",
    "cups": "cup",
    "tsps": "tsp",
    "tbsps": "tbsp",
}

# Units that often landed in prep_note during import when RecipeIngredient.unit defaulted to "g"
IMPLICIT_UNITS = {
    "can", "cans", "pkg", "pkgs", "package", "packages", "jar", "jars",
    "box", "boxes", "bag", "bags", "bottle", "bottles", "stick", "sticks",
    "carton", "cartons", "bunch", "bunches", "head", "heads", "stalk", "stalks",
    "sprig", "sprigs", "dash", "dashes", "drop", "drops", "oz", "lb", "lbs",
    "pint", "quart", "envelope", "envelopes", "loaf", "loaves", "sheet", "sheets",
    "roll", "rolls",
}

# Approximate midpoint net weights (g) for numbered US can sizes
CAN_SIZE_GRAMS: dict[str, Decimal] = {
    "300": Decimal("425"),   # 14–16 oz (~15 oz midpoint)
    "303": Decimal("454"),   # 15–17 oz (~16 oz midpoint)
    "2": Decimal("567"),     # 20 oz
    "2.5": Decimal("794"),   # 27–29 oz (~28 oz midpoint)
    "3": Decimal("1375"),    # 46–51 oz (~48.5 oz midpoint)
    "5": Decimal("1588"),    # 56 oz
    "10": Decimal("2892"),   # 6 lb 6 oz+ (~102 oz)
}

_UNICODE_FRACTIONS: dict[str, Decimal] = {
    "¼": Decimal("0.25"),
    "½": Decimal("0.5"),
    "¾": Decimal("0.75"),
    "⅓": Decimal("0.3333"),
    "⅔": Decimal("0.6667"),
    "⅛": Decimal("0.125"),
}

_NUM_PAT = r"(?:\d+\s+\d+/\d+|\d+/\d+|\d+\s*[¼½¾⅓⅔⅛]|[¼½¾⅓⅔⅛]|\d+(?:\.\d+)?)"

# Matches embedded weights inside prep_note, e.g. "(8 oz.)", "12 oz. can", "14-oz.",
# "(about 1 1/2 lb.)", "(10 1/2 oz.)", "(400 g)".
_EMBEDDED_WEIGHT_RE = re.compile(
    rf"(?:\(\s*(?:about\s+|approx\.?\s*)?(?P<p_num>{_NUM_PAT})[\s-]*(?P<p_unit>fl\.?\s*oz\.?|oz\.?|lbs?\.?|kgs?\.?|grams?\.?|gms?\.?|g)(?=\s*[\),;]|$)\s*\)"
    rf"|(?<![\w/])(?:about\s+|approx\.?\s*)?(?P<u_num>{_NUM_PAT})[\s-]*(?P<u_unit>fl\.?\s*oz\.?|oz\.?|lbs?\.?|kgs?\.?|grams?\.?|gms?\.?)(?=$|[\s,;)\-/]))",
    re.IGNORECASE,
)

# Matches "No. 303", "(No. 2) can", "No. 2 1/2", "#10 can"
_CAN_SIZE_RE = re.compile(
    r"^\s*\(?\s*(?:no\.?|number|#)\s*(300|303|10|2\s*(?:1/2|½|\.5)|2|3|5)\s*\)?(?=$|[\s,;])(?:\s+cans?(?=$|[\s,;]))?",
    re.IGNORECASE,
)

# Matches leading container/mass units with trailing notes, e.g. "lb. of", "can French",
# "tall can evaporated", "pkg. chopped", "small box".
_CONTAINER_ALT = (
    r"cans?|pkgs?\.?|packages?|box(?:es)?|sticks?|jars?|bags?|bottles?|cartons?"
    r"|lbs?\.?|oz\.?"
)
_LEADING_CONTAINER_RE = re.compile(
    rf"^\s*(?:(?P<adj>small|medium|large|tall|big|regular|whole)\s+)?(?P<unit>{_CONTAINER_ALT})(?=$|[\s,;])(?:\s+of(?=$|[\s,;]))?",
    re.IGNORECASE,
)

_REDUNDANT_CONTAINER_RE = re.compile(
    r"^\s*(?:cans?|pkgs?\.?|packages?|box(?:es)?|cartons?|tins?|jars?|bags?|bottles?)(?=$|[\s,;])",
    re.IGNORECASE,
)

_UNQUANTIFIED_NOTE_RE = re.compile(
    r"\b(as needed|as many|to taste|your choice|if desired|for frying|for garnish|for dusting|for serving|for greasing)\b",
    re.IGNORECASE,
)

_TINY_SPICE_RE = re.compile(
    r"\b(pepper|black pepper|white pepper|cayenne|paprika|cumin|turmeric|cinnamon|nutmeg|cloves|cardamom|saffron|oregano|thyme|basil|rosemary|sage|ginger powder|garlic powder|onion powder|chili powder|curry powder|vanilla extract|almond extract|peppercorns)\b",
    re.IGNORECASE,
)

# Ordered from most specific to most general (g/ml).
# Used only when neither IngredientUnitConversion nor density_g_per_ml is set.
ESTIMATED_DENSITY_PATTERNS: list[tuple[str, Decimal]] = [
    (r"\b(peanut butter|almond butter|cashew butter|tahini)\b", Decimal("1.07")),
    (r"\b(cream cheese|ricotta|cottage cheese|mascarpone|mayo|mayonnaise)\b", Decimal("0.96")),
    (r"\b(green onion|green onions|scallion|scallions|spring onion|spring onions|chive|chives)\b", Decimal("0.42")),
    (r"\b(bell pepper|bell peppers|sweet pepper|green pepper|red pepper|yellow pepper|jalapeno|jalapenos|chili pepper)\b", Decimal("0.62")),
    (r"\b(garlic powder|onion powder|chili powder|curry powder|cocoa powder|cocoa)\b", Decimal("0.55")),
    (r"\b(baking powder|baking soda)\b", Decimal("0.90")),
    (r"\b(powdered sugar|confectioners sugar|icing sugar)\b", Decimal("0.50")),
    (r"\b(brown sugar)\b", Decimal("0.90")),

    (r"\b(oil|ghee|lard|shortening)\b", Decimal("0.91")),
    (r"\b(butter|margarine)\b", Decimal("0.95")),
    (r"\b(honey|molasses|maple syrup|corn syrup|syrup)\b", Decimal("1.42")),
    (r"\b(sugar)\b", Decimal("0.84")),

    (r"\b(salt)\b", Decimal("1.20")),
    (r"\b(pepper|peppercorns|black pepper|white pepper|cayenne|paprika|cumin|turmeric|cinnamon|nutmeg|ginger powder|cloves|cardamom|coriander powder)\b", Decimal("0.46")),
    (r"\b(oregano|thyme|basil|rosemary|sage|dill|parsley flakes|italian seasoning|dried)\b", Decimal("0.28")),

    (r"\b(cheddar|mozzarella|parmesan|swiss|monterey|colby|gouda|feta|cheese)\b", Decimal("0.47")),
    (r"\b(milk|buttermilk|cream|half-and-half|yogurt|curd|dahi|sour cream|kefir)\b", Decimal("1.02")),

    (r"\b(water|broth|stock|juice|vinegar|wine|beer|sauce|salsa|marinara|puree|paste|gravy)\b", Decimal("1.01")),

    (r"\b(flour|besan|cornstarch|cornmeal|starch)\b", Decimal("0.52")),
    (r"\b(oats|oatmeal)\b", Decimal("0.34")),
    (r"\b(rice|quinoa|barley|dal|lentil|lentils|bean|beans|chickpea|chickpeas|peas)\b", Decimal("0.78")),
    (r"\b(pasta|macaroni|noodles|breadcrumb|breadcrumbs|panko|cereal|cracker|crackers)\b", Decimal("0.46")),

    (r"\b(spinach|lettuce|kale|arugula|cabbage|cilantro|coriander leaves|mint|parsley)\b", Decimal("0.22")),
    (r"\b(potato|potatoes|sweet potato|yam|carrot|carrots|onion|onions|tomato|tomatoes|celery|broccoli|cauliflower|cucumber|zucchini|corn|apple|apples|berry|berries|mushroom|mushrooms)\b", Decimal("0.63")),

    (r"\b(almond|almonds|walnut|walnuts|pecan|pecans|cashew|cashews|peanut|peanuts|nut|nuts|seed|seeds|chia|flax)\b", Decimal("0.56")),
]

AISLE_DEFAULT_DENSITY: dict[str, Decimal] = {
    Ingredient.Aisle.OILS_FATS: Decimal("0.91"),
    Ingredient.Aisle.PROTEIN_DAIRY: Decimal("0.75"),
    Ingredient.Aisle.GRAINS_PULSES: Decimal("0.65"),
    Ingredient.Aisle.PRODUCE: Decimal("0.60"),
    Ingredient.Aisle.PANTRY: Decimal("0.60"),
}


def _normalize_ingredient_name(name: str) -> str:
    return " ".join((name or "").strip().lower().split())


def is_known_zero_cal(ingredient: Ingredient) -> bool:
    """True for items explicitly listed in ZERO_CAL_ITEMS."""
    return _normalize_ingredient_name(ingredient.name) in ZERO_CAL_ITEMS


def ingredient_has_nutrition(ingredient: Ingredient) -> bool:
    return any(
        val is not None and Decimal(str(val)) > 0
        for val in (
            ingredient.calories_per_100g,
            ingredient.protein_per_100g,
            ingredient.carbs_per_100g,
            ingredient.fat_per_100g,
        )
    )


def strip_outer_parens(text: str) -> str:
    """Strip one wrapping pair of parentheses, e.g. '(your choice)' -> 'your choice'."""
    clean = (text or "").strip()
    if clean.startswith("(") and clean.endswith(")"):
        depth = 0
        wraps_all = True
        for idx, ch in enumerate(clean):
            if ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
            if depth == 0 and idx < len(clean) - 1:
                wraps_all = False
                break
        if wraps_all and depth == 0:
            return clean[1:-1].strip()
    return clean


def _clean_note(text: str) -> str:
    clean = re.sub(r"\s+,", ",", text or "")
    clean = re.sub(r"\s{2,}", " ", clean)
    clean = clean.strip(" ,;.-")
    return strip_outer_parens(clean)


def _parse_number_token(raw: str) -> Decimal:
    text = (raw or "").strip()
    if text in _UNICODE_FRACTIONS:
        return _UNICODE_FRACTIONS[text]

    # Mixed unicode fraction like "1½"
    for sym, val in _UNICODE_FRACTIONS.items():
        if text.endswith(sym):
            whole = text[:-1].strip()
            return (Decimal(whole) if whole else Decimal("0")) + val

    # Mixed slash fraction like "1 1/2"
    parts = text.split()
    if len(parts) == 2 and "/" in parts[1]:
        num, den = parts[1].split("/", 1)
        return Decimal(parts[0]) + (Decimal(num) / Decimal(den))

    # Simple slash fraction like "1/2"
    if "/" in text:
        num, den = text.split("/", 1)
        return Decimal(num) / Decimal(den)

    return Decimal(text)


def _parse_can_size_note(note: str) -> tuple[str | None, str]:
    match = _CAN_SIZE_RE.match(note or "")
    if not match:
        return None, (note or "").strip()

    token = re.sub(r"\s+", "", match.group(1).lower())
    if token in {"21/2", "2½", "2.5"}:
        token = "2.5"
    remainder = (note[match.end():] or "").lstrip(" ,;")
    return token, remainder


def _normalize_lookup_unit(unit: str) -> str:
    clean = (unit or "").strip().lower()
    clean = re.sub(r"\s+", " ", clean)
    can_key, _ = _parse_can_size_note(clean)
    if can_key is not None:
        return f"can_no_{can_key}"
    if clean in UNIT_ALIASES:
        return UNIT_ALIASES[clean]
    # Handle "fl.  oz." / "fl.oz" spacing variations
    if re.fullmatch(r"fl\.?\s*oz\.?", clean):
        return "fl oz"
    return clean.rstrip(".")


def resolve_line_measurement(
    ingredient_name: str,
    quantity: float | Decimal,
    unit: str,
    prep_note: str = "",
) -> dict:
    """
    Resolve effective quantity, display unit, lookup unit, cleaned prep note, and
    unquantified status when imported rows fell back to unit='g' with text in prep_note.
    """
    qty = Decimal(str(quantity))
    note = (prep_note or "").strip()

    if unit == MeasurementUnit.GRAM and note:
        # 1. Explicit embedded weight in prep_note, e.g. "(8 oz.)", "12 oz. can", "1 1/2 lb."
        w_match = _EMBEDDED_WEIGHT_RE.search(note)
        if w_match:
            raw_num = w_match.group("p_num") or w_match.group("u_num")
            raw_unit = w_match.group("p_unit") or w_match.group("u_unit")
            lookup_unit = _normalize_lookup_unit(raw_unit)
            if lookup_unit in MASS_TO_GRAMS or lookup_unit in VOLUME_TO_ML:
                val = _parse_number_token(raw_num)
                before = note[: w_match.start()]
                after = note[w_match.end() :]
                if w_match.start() == 0:
                    after = _REDUNDANT_CONTAINER_RE.sub("", after)
                cleaned_note = _clean_note(f"{before} {after}")
                return {
                    "quantity": qty * val,
                    "unit": lookup_unit,
                    "lookup_unit": lookup_unit,
                    "note": cleaned_note,
                    "is_unquantified": False,
                }

        # 2. Exact single-word implicit unit, e.g. "lb", "stick", "can"
        if note.lower() in IMPLICIT_UNITS:
            lookup_unit = _normalize_lookup_unit(note)
            return {
                "quantity": qty,
                "unit": note.lower(),
                "lookup_unit": lookup_unit,
                "note": "",
                "is_unquantified": False,
            }

        # 3. Numbered US can size, e.g. "(No. 2) can crushed", "No. 303"
        can_key, remainder = _parse_can_size_note(note)
        if can_key is not None:
            display = "No. 2½ can" if can_key == "2.5" else f"No. {can_key} can"
            return {
                "quantity": qty,
                "unit": display,
                "lookup_unit": f"can_no_{can_key}",
                "note": _clean_note(remainder),
                "is_unquantified": False,
            }

        # 4. Leading container/mass unit with trailing description, e.g. "lb. of",
        #    "can French", "tall can evaporated", "pkg. chopped", "small box".
        c_match = _LEADING_CONTAINER_RE.match(note)
        if c_match:
            raw_unit = c_match.group("unit")
            adj = (c_match.group("adj") or "").strip()
            remainder = (note[c_match.end() :] or "").lstrip(" ,;")
            # Preserve size adjectives like "small box" while dropping filler "tall can" only if desired
            if adj and adj.lower() in {"small", "large", "medium", "big"} and not remainder:
                cleaned_note = adj.lower()
            elif adj:
                cleaned_note = _clean_note(f"{adj} {remainder}")
            else:
                cleaned_note = _clean_note(remainder)
            lookup_unit = _normalize_lookup_unit(raw_unit)
            display_unit = raw_unit.rstrip(".").lower()
            return {
                "quantity": qty,
                "unit": display_unit,
                "lookup_unit": lookup_unit,
                "note": cleaned_note,
                "is_unquantified": False,
            }

    # 5. Detect unquantified importer fallbacks ("1 g flour", "1 g chicken (as many as you need)", etc.)
    lookup_unit = _normalize_lookup_unit(unit)
    is_zero_cal = _normalize_ingredient_name(ingredient_name) in ZERO_CAL_ITEMS
    is_unquantified = False
    if unit == MeasurementUnit.GRAM and qty == Decimal("1") and not is_zero_cal:
        if _UNQUANTIFIED_NOTE_RE.search(note) or not _TINY_SPICE_RE.search(ingredient_name or ""):
            is_unquantified = True

    return {
        "quantity": qty,
        "unit": "as needed" if is_unquantified else unit,
        "lookup_unit": lookup_unit,
        "note": _clean_note(note),
        "is_unquantified": is_unquantified,
    }


def resolve_display_unit(unit: str, prep_note: str = "") -> tuple[str, str]:
    """Backwards-compatible wrapper returning (display_unit, cleaned_note)."""
    res = resolve_line_measurement("", Decimal("0"), unit, prep_note)
    return res["unit"], res["note"]


def is_unquantified_line(line) -> bool:
    """True if a RecipeIngredient row is likely an unquantified 1g importer fallback."""
    if is_known_zero_cal(line.ingredient):
        return False
    res = resolve_line_measurement(
        line.ingredient.name, line.quantity, line.unit, line.prep_note or ""
    )
    return res["is_unquantified"]


def _estimate_density_g_per_ml(ingredient: Ingredient) -> Decimal:
    name = (ingredient.name or "").strip().lower()
    for pattern, density in ESTIMATED_DENSITY_PATTERNS:
        if re.search(pattern, name):
            return density
    return AISLE_DEFAULT_DENSITY.get(ingredient.aisle, Decimal("0.65"))


def _estimate_container_grams(
    ingredient_name: str, lookup_unit: str, qty: Decimal, prep_note: str = ""
) -> Decimal | None:
    """Fallback typical US container/can/stick weights when no DB override exists."""
    if lookup_unit.startswith("can_no_"):
        can_key = lookup_unit.removeprefix("can_no_")
        grams_per_can = CAN_SIZE_GRAMS.get(can_key)
        return qty * grams_per_can if grams_per_can is not None else None

    ctx = f"{ingredient_name or ''} {prep_note or ''}".strip().lower()

    if lookup_unit == "stick":
        if "cinnamon" in ctx:
            return qty * Decimal("2.5")
        if any(k in ctx for k in ("butter", "margarine", "oleo")):
            return qty * Decimal("113.4")
        return None

    if lookup_unit == "can":
        if "tomato paste" in ctx:
            return qty * Decimal("170")      # ~6 oz
        if any(k in ctx for k in ("condensed", "eagle brand")):
            return qty * Decimal("396")      # ~14 oz
        if "evaporated" in ctx:
            return qty * Decimal("354")      # ~12 fl oz tall can
        if "green chili" in ctx:
            return qty * Decimal("113")      # ~4 oz
        if "cherry pie" in ctx:
            return qty * Decimal("595")      # ~21 oz
        if "crescent roll" in ctx:
            return qty * Decimal("227")      # ~8 oz tube
        if "chocolate syrup" in ctx:
            return qty * Decimal("454")      # ~16 oz
        if "corned beef" in ctx:
            return qty * Decimal("340")      # ~12 oz
        if any(k in ctx for k in ("cream of", "consomme", "soup")):
            return qty * Decimal("305")      # ~10.75 oz condensed soup
        return qty * Decimal("400")          # ~14 oz standard can

    if lookup_unit == "box":
        if "cake mix" in ctx:
            return qty * Decimal("432")      # ~15.25 oz
        if any(k in ctx for k in ("powdered sugar", "confectioners")):
            return qty * Decimal("454")      # ~1 lb box
        return None

    if lookup_unit == "pkg":
        if "cream cheese" in ctx:
            return qty * Decimal("227")      # ~8 oz block
        if "taco seasoning" in ctx:
            return qty * Decimal("28")       # ~1 oz packet
        if any(k in ctx for k in ("chicken", "cutlet")):
            return qty * Decimal("454")      # ~1 lb pack
        return None

    return None


def _get_override_grams(ingredient: Ingredient, lookup_unit: str) -> Decimal | None:
    prefetched = getattr(ingredient, "_prefetched_objects_cache", {})
    if "unit_conversions" in prefetched:
        for conv in prefetched["unit_conversions"]:
            if _normalize_lookup_unit(conv.unit) == lookup_unit:
                return conv.grams_per_unit
        return None

    return (
        IngredientUnitConversion.objects.filter(ingredient=ingredient, unit=lookup_unit)
        .values_list("grams_per_unit", flat=True)
        .first()
    )


def _convert_to_grams_with_meta(
    ingredient: Ingredient,
    quantity: float | Decimal,
    unit: str,
    *,
    prep_note: str = "",
    allow_fallback: bool = True,
) -> tuple[Decimal, bool]:
    resolved = resolve_line_measurement(ingredient.name, quantity, unit, prep_note)
    if resolved["is_unquantified"]:
        raise ValueError(f"Unquantified amount (imported as 1g) for '{ingredient.name}'.")

    qty = resolved["quantity"]
    lookup_unit = resolved["lookup_unit"]
    if qty <= 0:
        return Decimal("0"), False

    # 1. Universal mass units (exact: g, kg, mg, lb, oz)
    if lookup_unit in MASS_TO_GRAMS:
        return qty * MASS_TO_GRAMS[lookup_unit], False

    # 2. Explicit IngredientUnitConversion DB override (exact)
    override = _get_override_grams(ingredient, lookup_unit)
    if override is not None:
        return qty * override, False

    # 3. Ingredient density_g_per_ml for volume units (exact for this ingredient)
    if lookup_unit in VOLUME_TO_ML and ingredient.density_g_per_ml:
        return qty * VOLUME_TO_ML[lookup_unit] * ingredient.density_g_per_ml, False

    # 4. Estimated fallbacks (numbered cans, containers/sticks, volume densities)
    if allow_fallback:
        container_grams = _estimate_container_grams(
            ingredient.name, lookup_unit, qty, prep_note
        )
        if container_grams is not None:
            return container_grams, True

        if lookup_unit in VOLUME_TO_ML:
            est_density = _estimate_density_g_per_ml(ingredient)
            return qty * VOLUME_TO_ML[lookup_unit] * est_density, True

    raise ValueError(
        f"No gram conversion found for '{resolved['unit']}' on ingredient '{ingredient.name}'."
    )


def convert_to_grams(
    ingredient: Ingredient,
    quantity: float | Decimal,
    unit: str,
    *,
    prep_note: str = "",
    allow_fallback: bool = True,
) -> Decimal:
    grams, _ = _convert_to_grams_with_meta(
        ingredient, quantity, unit, prep_note=prep_note, allow_fallback=allow_fallback
    )
    return grams


def can_convert_to_grams(
    ingredient: Ingredient,
    quantity: float | Decimal,
    unit: str,
    *,
    prep_note: str = "",
    allow_fallback: bool = True,
) -> bool:
    try:
        convert_to_grams(
            ingredient, quantity, unit, prep_note=prep_note, allow_fallback=allow_fallback
        )
        return True
    except ValueError:
        return False


def calculate_ingredient_nutrition(
    ingredient: Ingredient,
    quantity: float | Decimal,
    unit: str,
    *,
    prep_note: str = "",
    allow_fallback: bool = True,
) -> dict:
    resolved = resolve_line_measurement(ingredient.name, quantity, unit, prep_note)
    grams, is_estimated = _convert_to_grams_with_meta(
        ingredient, quantity, unit, prep_note=prep_note, allow_fallback=allow_fallback
    )
    factor = grams / Decimal("100")

    return {
        "ingredient": ingredient.name,
        "quantity": float(resolved["quantity"]),
        "unit": resolved["unit"],
        "grams": round(float(grams), 1),
        "is_estimated": is_estimated,
        "calories": round(float(ingredient.calories_per_100g * factor), 1),
        "protein_g": round(float(ingredient.protein_per_100g * factor), 1),
        "carbs_g": round(float(ingredient.carbs_per_100g * factor), 1),
        "fat_g": round(float(ingredient.fat_per_100g * factor), 1),
        "fiber_g": round(float(ingredient.fiber_per_100g * factor), 1),
    }


def _singular_plural_variants(norm_name: str) -> list[str]:
    """Simple singular/plural variants for the final word (e.g. 'tomatoes' -> 'tomato')."""
    parts = norm_name.split(" ")
    last = parts[-1]
    prefix = " ".join(parts[:-1])
    candidates: list[str] = []

    def add(word: str):
        if not word or word == last:
            return
        full = f"{prefix} {word}".strip() if prefix else word
        if full not in candidates:
            candidates.append(full)

    if last.endswith("ies") and len(last) > 4:
        add(last[:-3] + "y")
    if last.endswith("ves") and len(last) > 4:
        add(last[:-3] + "f")
        add(last[:-3] + "fe")
    if last.endswith("es") and len(last) > 3:
        add(last[:-2])
    if last.endswith("s") and not last.endswith("ss") and len(last) > 2:
        add(last[:-1])

    if last.endswith("y") and len(last) > 2 and last[-2] not in "aeiou":
        add(last[:-1] + "ies")
    if last.endswith(("o", "ch", "sh", "x", "z", "s")):
        add(last + "es")
    if not last.endswith("s"):
        add(last + "s")

    return candidates


def _build_synonym_map() -> dict[str, set[str]]:
    syn_map: dict[str, set[str]] = {}
    for group in SYNONYM_GROUPS:
        norm_group = {_normalize_ingredient_name(item) for item in group if item.strip()}
        for term in norm_group:
            syn_map.setdefault(term, set()).update(norm_group)
    return syn_map


def _match_countable_grams(name: str, lookup_unit: str) -> tuple[Decimal, str] | None:
    if should_skip_countable_match(name):
        return None
    norm = _normalize_ingredient_name(name)
    for pattern, unit, grams, note in COUNTABLE_UNIT_PATTERNS:
        if unit == lookup_unit and re.search(pattern, norm):
            return grams, note
    return None


def auto_fill_unit_conversions() -> dict:
    """
    Create missing countable IngredientUnitConversion rows (pc/slice/clove/scoop/bunch)
    only for (ingredient, unit) pairs actually used in RecipeIngredient.
    Existing Admin rows are never overwritten.
    """
    from recipes.models import RecipeIngredient

    existing = set(
        IngredientUnitConversion.objects.values_list("ingredient_id", "unit")
    )
    used_rows = (
        RecipeIngredient.objects.values_list(
            "ingredient_id", "ingredient__name", "unit", "prep_note"
        )
        .distinct()
    )

    created: list[tuple[str, str, Decimal]] = []
    for ing_id, ing_name, unit, prep_note in used_rows.iterator(chunk_size=500):
        res = resolve_line_measurement(ing_name, Decimal("0"), unit, prep_note or "")
        lookup_unit = res["lookup_unit"]
        if lookup_unit not in COUNTABLE_UNITS or lookup_unit not in MeasurementUnit.values:
            continue
        if (ing_id, lookup_unit) in existing:
            continue

        matched = _match_countable_grams(ing_name, lookup_unit)
        if not matched:
            continue

        grams, note = matched
        IngredientUnitConversion.objects.create(
            ingredient_id=ing_id,
            unit=lookup_unit,
            grams_per_unit=grams,
            notes=note[:100],
        )
        existing.add((ing_id, lookup_unit))
        created.append((ing_name, lookup_unit, grams))

    return {"created": len(created), "items": created}


def _copy_ingredient_data(dst: Ingredient, src: Ingredient) -> int:
    dst.calories_per_100g = src.calories_per_100g
    dst.protein_per_100g = src.protein_per_100g
    dst.carbs_per_100g = src.carbs_per_100g
    dst.fat_per_100g = src.fat_per_100g
    dst.fiber_per_100g = src.fiber_per_100g

    if dst.density_g_per_ml is None and src.density_g_per_ml is not None:
        dst.density_g_per_ml = src.density_g_per_ml
    if not dst.allergens and src.allergens:
        dst.allergens = list(src.allergens)
    if (
        dst.default_macro_role == Ingredient.MacroRole.SEASONING
        and src.default_macro_role != Ingredient.MacroRole.SEASONING
    ):
        dst.default_macro_role = src.default_macro_role
    if not dst.external_code and src.external_code:
        dst.external_code = src.external_code
    dst.source = src.source

    dst.save(
        update_fields=[
            "calories_per_100g",
            "protein_per_100g",
            "carbs_per_100g",
            "fat_per_100g",
            "fiber_per_100g",
            "density_g_per_ml",
            "allergens",
            "default_macro_role",
            "external_code",
            "source",
            "updated_at",
        ]
    )

    conv_copied = 0
    existing_units = {c.unit for c in dst.unit_conversions.all()}
    for conv in src.unit_conversions.all():
        if conv.unit in existing_units:
            continue
        _, was_created = IngredientUnitConversion.objects.get_or_create(
            ingredient=dst,
            unit=conv.unit,
            defaults={"grams_per_unit": conv.grams_per_unit, "notes": conv.notes},
        )
        if was_created:
            existing_units.add(conv.unit)
            conv_copied += 1
    return conv_copied


def backfill_duplicate_ingredients(*, use_estimates: bool = True) -> dict:
    """
    Two-phase backfill so real DB values always take precedence:
      Pass 1: Exact case/whitespace -> DB aliases -> singular/plural -> SYNONYM_GROUPS
      Pass 2: STARTER_NUTRITION_PER_100G (tagged source='ESTIMATE') + propagation pass
    """
    all_ingredients = list(
        Ingredient.objects.prefetch_related("unit_conversions").order_by("name")
    )
    syn_map = _build_synonym_map()

    by_norm: dict[str, list[Ingredient]] = {}
    empties: list[Ingredient] = []

    def index_filled(ing: Ingredient):
        by_norm.setdefault(_normalize_ingredient_name(ing.name), []).append(ing)
        for alias in (ing.aliases or []):
            clean = _normalize_ingredient_name(str(alias))
            if clean:
                by_norm.setdefault(clean, []).append(ing)

    for ing in all_ingredients:
        if ingredient_has_nutrition(ing):
            index_filled(ing)
        elif not is_known_zero_cal(ing):
            empties.append(ing)

    def find_db_source(dst: Ingredient) -> Ingredient | None:
        norm = _normalize_ingredient_name(dst.name)

        for cand in by_norm.get(norm, []):
            if cand.id != dst.id:
                return cand

        for alias in (dst.aliases or []):
            clean = _normalize_ingredient_name(str(alias))
            for cand in by_norm.get(clean, []):
                if cand.id != dst.id:
                    return cand

        variants = _singular_plural_variants(norm)
        for variant in variants:
            if frozenset((norm, variant)) in BLOCKED_DUPLICATE_PAIRS:
                continue
            for cand in by_norm.get(variant, []):
                if cand.id != dst.id:
                    return cand

        syn_terms: set[str] = set()
        for key in (norm, *variants):
            if key in syn_map:
                syn_terms.update(syn_map[key])
        syn_terms.discard(norm)

        for term in sorted(syn_terms):
            for probe in (term, *_singular_plural_variants(term)):
                if frozenset((norm, probe)) in BLOCKED_DUPLICATE_PAIRS:
                    continue
                for cand in by_norm.get(probe, []):
                    if cand.id != dst.id:
                        return cand
        return None

    copied_pairs: list[tuple[str, str]] = []
    estimated_items: list[str] = []
    conv_copied = 0

    def run_propagation_pass():
        nonlocal conv_copied
        for _ in range(3):
            progressed = False
            still_empty: list[Ingredient] = []
            for dst in empties:
                src = find_db_source(dst)
                if not src:
                    still_empty.append(dst)
                    continue
                conv_copied += _copy_ingredient_data(dst, src)
                index_filled(dst)
                copied_pairs.append((dst.name, src.name))
                progressed = True
            empties[:] = still_empty
            if not progressed:
                break

    run_propagation_pass()

    if use_estimates and empties:
        norm_estimates = {
            _normalize_ingredient_name(k): v
            for k, v in STARTER_NUTRITION_PER_100G.items()
        }
        still_empty: list[Ingredient] = []
        for dst in empties:
            norm = _normalize_ingredient_name(dst.name)
            vals = norm_estimates.get(norm)
            if vals is None:
                for variant in _singular_plural_variants(norm):
                    if frozenset((norm, variant)) in BLOCKED_DUPLICATE_PAIRS:
                        continue
                    if variant in norm_estimates:
                        vals = norm_estimates[variant]
                        break
            if vals is None:
                still_empty.append(dst)
                continue

            kcal, p, c, f, fib = vals
            dst.calories_per_100g = Decimal(str(kcal))
            dst.protein_per_100g = Decimal(str(p))
            dst.carbs_per_100g = Decimal(str(c))
            dst.fat_per_100g = Decimal(str(f))
            dst.fiber_per_100g = Decimal(str(fib))
            dst.source = "ESTIMATE"
            dst.save(
                update_fields=[
                    "calories_per_100g",
                    "protein_per_100g",
                    "carbs_per_100g",
                    "fat_per_100g",
                    "fiber_per_100g",
                    "source",
                    "updated_at",
                ]
            )
            index_filled(dst)
            estimated_items.append(dst.name)

        empties[:] = still_empty
        run_propagation_pass()

    return {
        "matched": len(copied_pairs),
        "estimated": len(estimated_items),
        "conversions_copied": conv_copied,
        "pairs": copied_pairs,
        "estimated_items": estimated_items,
    }