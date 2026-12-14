import uuid
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q


class MealPlanCycle(models.Model):
    class PeriodType(models.TextChoices):
        WEEKLY = "WEEKLY", "Weekly"
        MONTHLY = "MONTHLY", "Monthly"

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        ACTIVE = "ACTIVE", "Active"
        COMPLETED = "COMPLETED", "Completed"
        ARCHIVED = "ARCHIVED", "Archived"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="meal_plan_cycles"
    )
    period_type = models.CharField(max_length=16, choices=PeriodType.choices, default=PeriodType.WEEKLY)
    planning_mode_snapshot = models.CharField(max_length=20)
    start_date = models.DateField()
    end_date = models.DateField()
    daily_base_calories = models.PositiveSmallIntegerField()
    total_calorie_budget = models.PositiveIntegerField()
    planned_calories_total = models.PositiveIntegerField(default=0)
    consumed_calories_total = models.PositiveIntegerField(default=0)
    banked_delta_calories = models.IntegerField(default=0)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.ACTIVE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user"],
                condition=Q(status="ACTIVE"),
                name="unique_active_cycle_per_user",
            ),
            models.CheckConstraint(
                condition=Q(end_date__gte=F("start_date")),
                name="cycle_end_gte_start",
            ),
        ]


class PlannedMealSlot(models.Model):
    class MealType(models.TextChoices):
        BREAKFAST = "BREAKFAST", "Breakfast"
        MID_MORNING = "MID_MORNING", "Mid-Morning"
        LUNCH = "LUNCH", "Lunch"
        SNACK = "SNACK", "Snack"
        DINNER = "DINNER", "Dinner"

    class SlotStatus(models.TextChoices):
        PLANNED = "PLANNED", "Planned"
        IN_COOK_MODE = "IN_COOK_MODE", "In Cook Mode"
        COOKED = "COOKED", "Cooked"
        SKIPPED = "SKIPPED", "Skipped"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    cycle = models.ForeignKey(MealPlanCycle, on_delete=models.CASCADE, related_name="slots")
    meal_date = models.DateField()
    meal_type = models.CharField(max_length=16, choices=MealType.choices)
    scheduled_time = models.TimeField(null=True, blank=True)
    recipe = models.ForeignKey(
        "recipes.Recipe", on_delete=models.SET_NULL, null=True, blank=True
    )
    favorite_food = models.ForeignKey(
        "fitness.UserFavoriteFood", on_delete=models.SET_NULL, null=True, blank=True
    )
    custom_title = models.CharField(max_length=140, blank=True)
    base_calories = models.PositiveSmallIntegerField()
    adjusted_calories = models.PositiveSmallIntegerField()
    protein_g = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    carbs_g = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    fat_g = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    serving_multiplier = models.DecimalField(
        max_digits=3, decimal_places=2, default=1.00,
        validators=[MinValueValidator(0.50), MaxValueValidator(2.50)],
    )
    actual_eaten_fraction = models.DecimalField(
        max_digits=3, decimal_places=2, null=True, blank=True
    )
    is_locked = models.BooleanField(default=False)
    is_splurge = models.BooleanField(default=False)
    balance_note = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=16, choices=SlotStatus.choices, default=SlotStatus.PLANNED)
    cooked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["meal_date", "scheduled_time"]
        indexes = [models.Index(fields=["cycle", "meal_date", "is_locked", "status"])]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(recipe__isnull=False)
                    | Q(favorite_food__isnull=False)
                    | ~Q(custom_title="")
                ),
                name="slot_must_have_food_source",
            )
        ]


class CalorieBankAdjustment(models.Model):
    class Strategy(models.TextChoices):
        DISTRIBUTE_CYCLE = "DISTRIBUTE_CYCLE", "Distribute Across Cycle"
        SWAP_HIGH_VOLUME = "SWAP_HIGH_VOLUME", "Swap to High-Volume Meal"
        EXTEND_WINDOW = "EXTEND_WINDOW", "Extend Rolling Window"
        SHIFT_GOAL_DATE = "SHIFT_GOAL_DATE", "Shift Goal Date"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    cycle = models.ForeignKey(MealPlanCycle, on_delete=models.CASCADE, related_name="adjustments")
    trigger_slot = models.ForeignKey(
        PlannedMealSlot, on_delete=models.SET_NULL, null=True, blank=True
    )
    delta_calories = models.IntegerField()
    strategy_used = models.CharField(max_length=32, choices=Strategy.choices)
    slot_diffs = models.JSONField(default=list)  # [{slot_id, before: {...}, after: {...}}]
    is_reverted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)