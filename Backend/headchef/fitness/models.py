import uuid
from django.conf import settings
from django.contrib.postgres.fields import ArrayField
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q


class FitnessProfile(models.Model):
    class Sex(models.TextChoices):
        MALE = "MALE", "Male"
        FEMALE = "FEMALE", "Female"

    class GoalType(models.TextChoices):
        CUT = "CUT", "Fat Loss"
        MAINTAIN = "MAINTAIN", "Maintain"
        BULK = "BULK", "Muscle Gain"

    class BMRFormula(models.TextChoices):
        MIFFLIN_ST_JEOR = "MIFFLIN_ST_JEOR", "Mifflin-St Jeor"
        KATCH_MCARDLE = "KATCH_MCARDLE", "Katch-McArdle"

    class PlanCycle(models.TextChoices):
        WEEKLY = "WEEKLY", "Weekly"
        MONTHLY = "MONTHLY", "Monthly"

    class PlanningMode(models.TextChoices):
        FAST_REPETITIVE = "FAST_REPETITIVE", "Fast & Repetitive"
        TASTY_VARIED = "TASTY_VARIED", "Tasty & Varied"
        HYBRID = "HYBRID", "Hybrid Batch-Cook"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="fitness_profile",
    )
    sex = models.CharField(max_length=16, choices=Sex.choices, default=Sex.MALE)
    birth_date = models.DateField(null=True, blank=True)
    height_cm = models.DecimalField(
        max_digits=5, decimal_places=1, validators=[MinValueValidator(100), MaxValueValidator(250)]
    )
    baseline_weight_kg = models.DecimalField(max_digits=5, decimal_places=2)
    current_weight_kg = models.DecimalField(max_digits=5, decimal_places=2)
    target_weight_kg = models.DecimalField(max_digits=5, decimal_places=2)
    body_fat_pct = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True)
    goal_type = models.CharField(max_length=16, choices=GoalType.choices, default=GoalType.CUT)
    activity_multiplier = models.DecimalField(
        max_digits=4, decimal_places=3, default=1.375,
        validators=[MinValueValidator(1.2), MaxValueValidator(1.95)],
    )
    bmr_formula = models.CharField(
        max_length=24, choices=BMRFormula.choices, default=BMRFormula.MIFFLIN_ST_JEOR
    )
    daily_calorie_target = models.PositiveSmallIntegerField(default=1850)
    min_safe_daily_calories = models.PositiveSmallIntegerField(default=1500)
    protein_target_g = models.PositiveSmallIntegerField(default=130)
    carbs_target_g = models.PositiveSmallIntegerField(default=195)
    fat_target_g = models.PositiveSmallIntegerField(default=52)
    plan_cycle = models.CharField(max_length=16, choices=PlanCycle.choices, default=PlanCycle.WEEKLY)
    planning_mode = models.CharField(
        max_length=20, choices=PlanningMode.choices, default=PlanningMode.FAST_REPETITIVE
    )
    max_weekday_prep_mins = models.PositiveSmallIntegerField(default=25)
    meal_slots = ArrayField(
        models.CharField(max_length=20),
        default=list,  # e.g. ["BREAKFAST", "LUNCH", "SNACK", "DINNER"]
    )
    last_recalibrated_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(min_safe_daily_calories__lte=F("daily_calorie_target")),
                name="safe_floor_lte_daily_target",
            )
        ]


class BiometricLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="biometric_logs"
    )
    logged_date = models.DateField()
    weight_kg = models.DecimalField(max_digits=5, decimal_places=2)
    bmi = models.DecimalField(max_digits=4, decimal_places=1)
    calculated_bmr = models.PositiveSmallIntegerField()
    calculated_tdee = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-logged_date"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "logged_date"], name="unique_biometric_log_per_day"
            )
        ]


class UserFoodPreference(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="food_preferences",
    )
    diet_type = models.CharField(max_length=32, default="Vegetarian")
    cuisines = ArrayField(models.CharField(max_length=64), default=list, blank=True)
    allergies = ArrayField(models.CharField(max_length=64), default=list, blank=True)
    disliked_ingredients = ArrayField(models.CharField(max_length=64), default=list, blank=True)
    excluded_recipe_ids = ArrayField(models.UUIDField(), default=list, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class UserFavoriteFood(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorite_foods"
    )
    recipe = models.ForeignKey(
        "recipes.Recipe", on_delete=models.SET_NULL, null=True, blank=True, related_name="favorited_by"
    )
    name = models.CharField(max_length=120)
    serving_label = models.CharField(max_length=64, default="1 serving")
    calories = models.PositiveSmallIntegerField()
    protein_g = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    carbs_g = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    fat_g = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    is_high_calorie_splurge = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]