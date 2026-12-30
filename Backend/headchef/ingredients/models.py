import uuid
from decimal import Decimal
from django.core.validators import MinValueValidator
from django.db import models


class MeasurementUnit(models.TextChoices):
    # Mass
    GRAM = "g", "Gram (g)"
    KILOGRAM = "kg", "Kilogram (kg)"
    MILLIGRAM = "mg", "Milligram (mg)"

    # Volume (Indian + Global kitchen)
    MILLILITER = "ml", "Milliliter (ml)"
    LITER = "l", "Liter (l)"
    TEASPOON = "tsp", "Teaspoon (tsp)"
    TABLESPOON = "tbsp", "Tablespoon (tbsp)"
    CUP = "cup", "Cup (240 ml)"
    KATORI = "katori", "Katori (150 ml)"
    PINCH = "pinch", "Pinch"

    # Countable / Discrete
    PIECE = "pc", "Piece (medium)"
    SLICE = "slice", "Slice"
    CLOVE = "clove", "Clove"
    SCOOP = "scoop", "Scoop"
    BUNCH = "bunch", "Bunch"


class Ingredient(models.Model):
    
    class MacroRole(models.TextChoices):
        PROTEIN = "PROTEIN", "Protein"
        CARB = "CARB", "Carb"
        FAT = "FAT", "Fat"
        SEASONING = "SEASONING", "Seasoning / Veg"

    class Aisle(models.TextChoices):
        PROTEIN_DAIRY = "Protein & Dairy", "Protein & Dairy"
        GRAINS_PULSES = "Grains & Pulses", "Grains & Pulses"
        PRODUCE = "Produce", "Produce"
        OILS_FATS = "Oils & Fats", "Oils & Fats"
        PANTRY = "Pantry & Spices", "Pantry & Spices"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=140, unique=True)
    slug = models.SlugField(max_length=150, unique=True)
    aliases = models.JSONField(default=list, blank=True)  # ["besan", "gram flour"]
    aisle = models.CharField(max_length=32, choices=Aisle.choices, default=Aisle.PANTRY)
    default_macro_role = models.CharField(
        max_length=16, choices=MacroRole.choices, default=MacroRole.SEASONING
    )
    allergens = models.JSONField(default=list, blank=True)  # ["Dairy / Lactose"]

    # Canonical nutrition per 100g (IFCT / USDA standard)
    calories_per_100g = models.DecimalField(
        max_digits=7, decimal_places=2, validators=[MinValueValidator(Decimal("0"))]
    )
    protein_per_100g = models.DecimalField(
        max_digits=6, decimal_places=2, default=Decimal("0"), validators=[MinValueValidator(Decimal("0"))]
    )
    carbs_per_100g = models.DecimalField(
        max_digits=6, decimal_places=2, default=Decimal("0"), validators=[MinValueValidator(Decimal("0"))]
    )
    fat_per_100g = models.DecimalField(
        max_digits=6, decimal_places=2, default=Decimal("0"), validators=[MinValueValidator(Decimal("0"))]
    )
    fiber_per_100g = models.DecimalField(
        max_digits=6, decimal_places=2, default=Decimal("0"), validators=[MinValueValidator(Decimal("0"))]
    )

    # Optional density (g/ml) for automatic ml, l, tsp, tbsp, cup, katori conversion
    density_g_per_ml = models.DecimalField(
        max_digits=5,
        decimal_places=3,
        null=True,
        blank=True,
        help_text="Water=1.000, Milk=1.030, Oil/Ghee=0.915, Honey=1.420",
    )

    source = models.CharField(max_length=24, default="IFCT")  # IFCT, USDA, CUSTOM
    external_code = models.CharField(max_length=40, blank=True, db_index=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["name"]),
            models.Index(fields=["aisle"]),
        ]

    def __str__(self):
        return self.name


class IngredientUnitConversion(models.Model):
    """Exact gram weight of 1 unit for a specific ingredient (e.g. 1 pc Onion = 110g)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ingredient = models.ForeignKey(
        Ingredient, on_delete=models.CASCADE, related_name="unit_conversions"
    )
    unit = models.CharField(max_length=16, choices=MeasurementUnit.choices)
    grams_per_unit = models.DecimalField(
        max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal("0.01"))]
    )
    notes = models.CharField(max_length=100, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["ingredient", "unit"], name="unique_ingredient_unit_conversion"
            )
        ]

    def __str__(self):
        return f"1 {self.unit} {self.ingredient.name} = {self.grams_per_unit}g"