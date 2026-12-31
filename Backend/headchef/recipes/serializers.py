from django.conf import settings
from django.core.exceptions import ObjectDoesNotExist
from rest_framework import serializers
from ingredients.services import (
    can_convert_to_grams,
    ingredient_has_nutrition,
    is_known_zero_cal,
    is_unquantified_line,
    resolve_line_measurement,
)
from .models import Recipe


def _get_fitness_meta(recipe):
    try:
        return recipe.fitness_meta
    except ObjectDoesNotExist:
        return None


def _has_synced_nutrition(meta) -> bool:
    return bool(meta and meta.calories_per_serving and meta.calories_per_serving > 0)


def _build_cloudinary_url(public_id: str) -> str:
    if not public_id:
        return ""
    if public_id.startswith("http://") or public_id.startswith("https://"):
        return public_id
    cloud = getattr(settings, "CLOUDINARY_CLOUD_NAME", "")
    if not cloud:
        return ""
    return f"https://res.cloudinary.com/{cloud}/image/upload/f_auto,q_auto,w_800/{public_id}"


class ExploreRecipeSerializer(serializers.ModelSerializer):
    prepMins = serializers.IntegerField(source="prep_mins")
    cookMins = serializers.IntegerField(source="cook_mins")
    totalMins = serializers.SerializerMethodField()
    dietLabel = serializers.CharField(source="diet_type")
    image = serializers.SerializerMethodField()
    calories = serializers.SerializerMethodField()
    proteinG = serializers.SerializerMethodField()
    effortTier = serializers.SerializerMethodField()
    tags = serializers.SerializerMethodField()
    likes = serializers.SerializerMethodField()
    ingredientCount = serializers.SerializerMethodField()
    stepCount = serializers.SerializerMethodField()
    isSaved = serializers.SerializerMethodField()
    isLiked = serializers.SerializerMethodField()
    isIncomplete = serializers.SerializerMethodField()

    class Meta:
        model = Recipe
        fields = [
            "id",
            "slug",
            "title",
            "cuisine",
            "prepMins",
            "cookMins",
            "totalMins",
            "calories",
            "proteinG",
            "dietLabel",
            "effortTier",
            "tags",
            "likes",
            "ingredientCount",
            "stepCount",
            "isSaved",
            "isLiked",
            "isIncomplete",
            "image",
        ]
        
    def get_isIncomplete(self, obj):
        meta = _get_fitness_meta(obj)
        return bool(meta.is_incomplete) if meta else True

    def get_totalMins(self, obj):
        return (obj.prep_mins or 0) + (obj.cook_mins or 0)

    def get_image(self, obj):
        return _build_cloudinary_url(obj.image_public_id)

    def get_calories(self, obj):
        meta = _get_fitness_meta(obj)
        return round(float(meta.calories_per_serving)) if _has_synced_nutrition(meta) else None

    def get_proteinG(self, obj):
        meta = _get_fitness_meta(obj)
        return round(float(meta.protein_g or 0)) if _has_synced_nutrition(meta) else None

    def get_effortTier(self, obj):
        meta = _get_fitness_meta(obj)
        return meta.effort_tier if meta else None

    def get_tags(self, obj):
        meta = _get_fitness_meta(obj)
        return list(meta.tags) if meta and meta.tags else []

    def get_likes(self, obj):
        return getattr(obj, "likes_count", 0)

    def get_ingredientCount(self, obj):
        return getattr(obj, "ingredient_count", 0)

    def get_stepCount(self, obj):
        return getattr(obj, "step_count", 0)

    def get_isSaved(self, obj):
        return str(obj.id) in self.context.get("saved_ids", set())

    def get_isLiked(self, obj):
        return str(obj.id) in self.context.get("liked_ids", set())


class CookRecipeDetailSerializer(serializers.ModelSerializer):
    prepMins = serializers.IntegerField(source="prep_mins")
    cookMins = serializers.IntegerField(source="cook_mins")
    baseServings = serializers.IntegerField(source="base_servings")
    dietLabel = serializers.CharField(source="diet_type")
    image = serializers.SerializerMethodField()
    baseCalories = serializers.SerializerMethodField()
    baseProteinG = serializers.SerializerMethodField()
    baseCarbsG = serializers.SerializerMethodField()
    baseFatG = serializers.SerializerMethodField()
    nutritionCoverage = serializers.SerializerMethodField()
    ingredients = serializers.SerializerMethodField()
    steps = serializers.SerializerMethodField()
    isIncomplete = serializers.SerializerMethodField()
    incompleteIngredients = serializers.SerializerMethodField()

    class Meta:
        model = Recipe
        fields = [
            "id",
            "slug",
            "title",
            "cuisine",
            "dietLabel",
            "image",
            "prepMins",
            "cookMins",
            "baseServings",
            "baseCalories",
            "baseProteinG",
            "baseCarbsG",
            "baseFatG",
            "nutritionCoverage",
            "isIncomplete",
            "incompleteIngredients",
            "ingredients",
            "steps",
        ]

    def get_isIncomplete(self, obj):
        meta = _get_fitness_meta(obj)
        return bool(meta.is_incomplete) if meta else True

    def get_incompleteIngredients(self, obj):
        meta = _get_fitness_meta(obj)
        return list(meta.incomplete_ingredients) if meta and meta.incomplete_ingredients else []
    def get_image(self, obj):
        return _build_cloudinary_url(obj.image_public_id)

    def get_baseCalories(self, obj):
        meta = _get_fitness_meta(obj)
        return round(float(meta.calories_per_serving)) if _has_synced_nutrition(meta) else None

    def get_baseProteinG(self, obj):
        meta = _get_fitness_meta(obj)
        return round(float(meta.protein_g or 0)) if _has_synced_nutrition(meta) else None

    def get_baseCarbsG(self, obj):
        meta = _get_fitness_meta(obj)
        return round(float(meta.carbs_g or 0)) if _has_synced_nutrition(meta) else None

    def get_baseFatG(self, obj):
        meta = _get_fitness_meta(obj)
        return round(float(meta.fat_g or 0)) if _has_synced_nutrition(meta) else None

    def get_nutritionCoverage(self, obj):
        lines = list(obj.recipe_ingredients.all())
        if not lines:
            return None

        def _line_matched(line) -> bool:
            if is_known_zero_cal(line.ingredient):
                return True
            if is_unquantified_line(line) or not ingredient_has_nutrition(line.ingredient):
                return False
            return can_convert_to_grams(
                line.ingredient, line.quantity, line.unit, prep_note=line.prep_note
            )

        matched = sum(1 for line in lines if _line_matched(line))
        if matched == 0:
            return None
        return {"matched": matched, "total": len(lines)}

    def get_ingredients(self, obj):
        items = []
        for line in obj.recipe_ingredients.all():
            resolved = resolve_line_measurement(
                line.ingredient.name, line.quantity, line.unit, line.prep_note or ""
            )
            display_name = (
                f"{line.ingredient.name} ({resolved['note']})"
                if resolved["note"]
                else line.ingredient.name
            )
            items.append(
                {
                    "id": str(line.id),
                    "name": display_name,
                    "quantity": float(resolved["quantity"]),
                    "unit": resolved["unit"],
                    "isUnquantified": resolved["is_unquantified"],
                    "macroRole": line.resolved_macro_role,
                    "isDiscrete": line.is_discrete,
                }
            )
        return items

    def get_steps(self, obj):
        return [
            {
                "stepNumber": s.step_number,
                "title": s.title.strip() or f"Step {s.step_number}",
                "instruction": s.instruction,
                "heatLevel": s.heat_level or None,
                "timerSeconds": s.timer_seconds,
                "timerLabel": s.timer_label or "",
                "chefTip": s.chef_tip or "",
            }
            for s in obj.steps.all()
        ]