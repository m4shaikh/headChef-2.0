from decimal import Decimal

# Never auto-copy nutrition between these singular/plural pairs (different foods)
BLOCKED_DUPLICATE_PAIRS: set[frozenset[str]] = {
    frozenset(("pepper", "peppers")),  # spice vs fresh vegetable
}

# Safe synonym groups (normalized lowercase). Real DB rows take precedence over estimates.
SYNONYM_GROUPS: list[tuple[str, ...]] = [
    ("oleo", "margarine"),
    ("catsup", "ketchup"),
    ("velveeta", "velveeta cheese"),
    ("hen", "chicken"),
    ("purple grapes", "white grapes", "red grapes", "green grapes", "grapes"),
    ("corn flake crumbs", "cornflakes", "corn flakes"),
    ("cream-style", "cream-style corn", "creamed corn"),
    ("confectioners sugar", "powdered sugar", "icing sugar"),
    ("green onion", "scallion", "spring onion"),
    ("cilantro", "coriander leaves", "fresh coriander"),
    ("curd", "dahi", "plain yogurt"),
    ("besan", "gram flour", "chickpea flour"),
    ("all-purpose flour", "all purpose flour", "plain flour", "maida"),
    ("whole wheat flour", "atta"),
    ("semolina", "sooji", "rava"),
    ("garbanzo beans", "chickpeas"),
    ("zucchini", "courgette"),
    ("eggplant", "aubergine", "brinjal"),
    ("bell pepper", "capsicum", "sweet pepper"),
]

# Effectively ~0 kcal / non-caloric items: excluded from --export-missing by default
ZERO_CAL_ITEMS: set[str] = {
    "water",
    "ice",
    "ice cubes",
    "baking soda",
    "bicarbonate of soda",
    "paraffin",
    "paraffin wax",
}

# Valid countable DB units handled by auto_fill_unit_conversions()
COUNTABLE_UNITS: set[str] = {"pc", "slice", "clove", "scoop", "bunch"}

# Skip countable pattern matching for processed forms (e.g. "garlic powder" != 1 clove)
_SKIP_COUNTABLE_TERMS = (
    "powder", "salt", "flake", "flakes", "extract", "oil",
    "juice", "sauce", "paste", "broth", "stock",
)

# Ordered most specific -> most general: (regex, unit, grams_per_unit, note)
# Only creates an IngredientUnitConversion row when no DB row exists yet.
COUNTABLE_UNIT_PATTERNS: list[tuple[str, str, Decimal, str]] = [
    (r"\b(?:clove\s+)?garlic\b", "clove", Decimal("3.0"), "auto: ~1 clove"),
    (r"\bbacon\b", "slice", Decimal("12.0"), "auto: ~1 cooked slice"),
    (r"\b(bread|toast)\b", "pc", Decimal("28.0"), "auto: ~1 slice"),
    (r"\b(bread|toast)\b", "slice", Decimal("28.0"), "auto: ~1 slice"),
    (r"\b(cheese|cheddar|swiss|mozzarella|provolone)\b", "slice", Decimal("25.0"), "auto: ~1 slice"),
    (r"\b(ham|turkey|salami|bologna)\b", "slice", Decimal("28.0"), "auto: ~1 slice"),
    (r"\b(green onion|scallion|spring onion)s?\b", "pc", Decimal("15.0"), "auto: ~1 stalk"),
    (r"\b(eggplant|aubergine)s?\b", "pc", Decimal("300.0"), "auto: ~1 medium"),
    (r"\beggs?\b", "pc", Decimal("50.0"), "auto: ~1 whole egg"),
    (r"\b(cherry tomato|grape tomato)", "pc", Decimal("17.0"), "auto: ~1 small"),
    (r"\btomato(es)?\b", "pc", Decimal("120.0"), "auto: ~1 medium"),
    (r"\b(sweet potato|yam)s?\b", "pc", Decimal("150.0"), "auto: ~1 medium"),
    (r"\bpotato(es)?\b", "pc", Decimal("170.0"), "auto: ~1 medium"),
    (r"\bonions?\b", "pc", Decimal("110.0"), "auto: ~1 medium"),
    (r"\bshallots?\b", "pc", Decimal("35.0"), "auto: ~1 medium"),
    (r"\bcarrots?\b", "pc", Decimal("60.0"), "auto: ~1 medium"),
    (r"\b(bell pepper|capsicum)s?\b", "pc", Decimal("120.0"), "auto: ~1 medium"),
    (r"\blimes?\b", "pc", Decimal("45.0"), "auto: ~1 medium"),
    (r"\blemons?\b", "pc", Decimal("60.0"), "auto: ~1 medium"),
    (r"\b(banana|apple|orange|pear|peach)(es|s)?\b", "pc", Decimal("130.0"), "auto: ~1 medium"),
    (r"\b(whey|protein)\b", "scoop", Decimal("30.0"), "auto: ~1 scoop"),
    (r"\b(coriander|cilantro|mint|parsley|dill|basil|spinach)\b", "bunch", Decimal("30.0"), "auto: ~1 small bunch"),
]

# Approximate starter values per 100g: (calories, protein_g, carbs_g, fat_g, fiber_g).
# Applied only when no DB row/synonym has nutrition; tagged source="ESTIMATE".
STARTER_NUTRITION_PER_100G: dict[str, tuple[float, float, float, float, float]] = {
    "cabbage": (25, 1.3, 5.8, 0.1, 2.5),
    "corn": (86, 3.2, 19.0, 1.2, 2.7),
    "cream-style corn": (72, 1.7, 18.1, 0.4, 1.2),
    "cranberries": (46, 0.4, 12.2, 0.1, 4.6),
    "lemons": (29, 1.1, 9.3, 0.3, 2.8),
    "rhubarb": (21, 0.9, 4.5, 0.2, 1.8),
    "cornflakes": (357, 7.5, 84.0, 0.4, 3.0),
    "bisquick": (400, 7.5, 67.5, 11.0, 2.5),
    "hearts": (53, 2.9, 12.0, 0.3, 5.7),  # approx artichoke hearts; adjust in Admin if different
    "bits 'o brickle": (500, 0.0, 64.0, 28.0, 0.0),
    "frango": (500, 4.0, 56.0, 30.0, 2.0),
    "oleo": (717, 0.2, 0.7, 80.7, 0.0),
    "catsup": (101, 1.0, 27.4, 0.1, 0.3),
    "velveeta": (286, 17.9, 7.1, 21.4, 0.0),
    "hen": (170, 20.0, 0.0, 9.5, 0.0),
    "purple grapes": (69, 0.7, 18.1, 0.2, 0.9),
}


def should_skip_countable_match(ingredient_name: str) -> bool:
    name = (ingredient_name or "").strip().lower()
    return any(term in name for term in _SKIP_COUNTABLE_TERMS)