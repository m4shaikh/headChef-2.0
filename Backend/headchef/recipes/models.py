import uuid
from decimal import Decimal
from django.conf import settings
from django.contrib.postgres.fields import ArrayField
from django.contrib.postgres.indexes import GinIndex
from django.core.validators import MinValueValidator
from django.db import models

from ingredients.models import Ingredient, MeasurementUnit


class Recipe(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(max_length=160, unique=True)
    title = models.CharField(max_length=160)
    cuisine = models.CharField(max_length=64, db_index=True)
    diet_type = models.CharField(max_length=32, db_index=True)
    image_public_id = models.CharField(max_length=255, blank=True)  # Cloudinary public_id
    prep_mins = models.PositiveSmallIntegerField(default=10)
    cook_mins = models.PositiveSmallIntegerField(default=15)
    base_servings = models.PositiveSmallIntegerField(default=1)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    is_incomplete = models.BooleanField(default=False, db_index=True)
    incomplete_ingredients = models.JSONField(default=list, blank=True)

    def __str__(self):
        return self.title


class RecipeFitnessMetadata(models.Model):
    class EffortTier(models.TextChoices):
        MINIMAL = "MINIMAL", "Minimal"
        MODERATE = "MODERATE", "Moderate"
        GOURMET = "GOURMET", "Gourmet"

    recipe = models.OneToOneField(
        Recipe, on_delete=models.CASCADE, primary_key=True, related_name="fitness_meta"
    )
    effort_tier = models.CharField(
        max_length=16, choices=EffortTier.choices, default=EffortTier.MODERATE
    )
    batch_friendly = models.BooleanField(default=False)
    max_reheat_days = models.PositiveSmallIntegerField(default=1)
    requires_advance_prep = models.BooleanField(default=False)
    advance_prep_hours = models.PositiveSmallIntegerField(default=0)
    advance_prep_note = models.CharField(max_length=200, blank=True)
    calories_per_serving = models.DecimalField(max_digits=6, decimal_places=1)
    protein_g = models.DecimalField(max_digits=5, decimal_places=1)
    carbs_g = models.DecimalField(max_digits=5, decimal_places=1)
    fat_g = models.DecimalField(max_digits=5, decimal_places=1)
    protein_per_100kcal = models.DecimalField(
        max_digits=5, decimal_places=2, editable=False, default=0
    )
    is_portion_scalable = models.BooleanField(default=True)
    tags = ArrayField(models.CharField(max_length=40), default=list, blank=True)
    allergens = ArrayField(models.CharField(max_length=40), default=list, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_incomplete = models.BooleanField(default=False, db_index=True)
    incomplete_ingredients = models.JSONField(default=list, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["effort_tier", "-protein_per_100kcal"]),
            GinIndex(fields=["tags"]),
            GinIndex(fields=["allergens"]),
        ]

    def save(self, *args, **kwargs):
        if self.calories_per_serving and self.calories_per_serving > 0:
            self.protein_per_100kcal = round(
                (Decimal(self.protein_g) / Decimal(self.calories_per_serving)) * Decimal(100),
                2,
            )
        super().save(*args, **kwargs)


class RecipeIngredient(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipe = models.ForeignKey(
        Recipe,
        on_delete=models.CASCADE,
        related_name="recipe_ingredients",
    )
    ingredient = models.ForeignKey(
        "ingredients.Ingredient",
        on_delete=models.PROTECT,
        related_name="recipe_usages",
    )
    quantity = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    unit = models.CharField(
        max_length=16,
        choices=MeasurementUnit.choices,
        default=MeasurementUnit.GRAM,
    )
    prep_note = models.CharField(max_length=80, blank=True)
    macro_role = models.CharField(
        max_length=16,
        choices=Ingredient.MacroRole.choices,
        blank=True,  # Blank = inherit ingredient.default_macro_role
    )
    is_discrete = models.BooleanField(default=False)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["recipe", "ingredient", "prep_note"],
                name="unique_recipe_ingredient_line",
            )
        ]

    @property
    def resolved_macro_role(self) -> str:
        return self.macro_role or self.ingredient.default_macro_role

    def __str__(self):
        return f"{self.quantity} {self.unit} {self.ingredient.name}"


class RecipeStep(models.Model):
    class HeatLevel(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        OFF = "OFF", "Off"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipe = models.ForeignKey(Recipe, on_delete=models.CASCADE, related_name="steps")
    step_number = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=120)
    instruction = models.TextField()
    heat_level = models.CharField(max_length=12, choices=HeatLevel.choices, blank=True)
    timer_seconds = models.PositiveIntegerField(null=True, blank=True)
    timer_label = models.CharField(max_length=80, blank=True)
    chef_tip = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["step_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["recipe", "step_number"], name="unique_recipe_step_num"
            )
        ]


class RecipeLike(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recipe_likes",
    )
    recipe = models.ForeignKey(
        Recipe,
        on_delete=models.CASCADE,
        related_name="likes",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "recipe"], name="unique_user_recipe_like"
            )
        ]


class RecipeBookmark(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recipe_bookmarks",
    )
    recipe = models.ForeignKey(
        Recipe,
        on_delete=models.CASCADE,
        related_name="bookmarks",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "recipe"], name="unique_user_recipe_bookmark"
            )
        ]