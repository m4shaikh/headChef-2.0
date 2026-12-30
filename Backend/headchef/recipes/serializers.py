from django.conf import settings
from django.core.exceptions import ObjectDoesNotExist
from rest_framework import serializers
from .models import Recipe
from .services import IMPLICIT_UNITS, ingredient_has_nutrition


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
            "image",
        ]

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
            "ingredients",
            "steps",
        ]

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

        matched = sum(
            1
            for line in lines
            if ingredient_has_nutrition(line.ingredient)
            and not (
                line.unit == "g"
                and (line.prep_note or "").strip().lower() in IMPLICIT_UNITS
            )
        )
        if matched == 0:
            return None
        return {"matched": matched, "total": len(lines)}

    def get_ingredients(self, obj):
        items = []
        for line in obj.recipe_ingredients.all():
            note = (line.prep_note or "").strip()
            # Clean display when importer left a container unit like "cans" in prep_note
            if line.unit == "g" and note.lower() in IMPLICIT_UNITS:
                display_unit = note
                display_name = line.ingredient.name
            else:
                display_unit = line.unit
                display_name = (
                    f"{line.ingredient.name} ({note})" if note else line.ingredient.name
                )

            items.append(
                {
                    "id": str(line.id),
                    "name": display_name,
                    "quantity": float(line.quantity),
                    "unit": display_unit,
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