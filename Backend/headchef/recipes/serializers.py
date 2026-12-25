from rest_framework import serializers
from .models import Recipe


class ExploreRecipeSerializer(serializers.ModelSerializer):
    cookMins = serializers.IntegerField(source="cook_mins")
    dietLabel = serializers.CharField(source="diet_label")
    image = serializers.SerializerMethodField()
    calories = serializers.SerializerMethodField()
    proteinG = serializers.SerializerMethodField()
    likes = serializers.SerializerMethodField()
    isSaved = serializers.SerializerMethodField()
    isLiked = serializers.SerializerMethodField()
    categories = serializers.SerializerMethodField()

    class Meta:
        model = Recipe
        fields = [
            "id",
            "slug",
            "title",
            "cuisine",
            "cookMins",
            "calories",
            "proteinG",
            "dietLabel",
            "likes",
            "isSaved",
            "isLiked",
            "categories",
            "image",
        ]

    def get_image(self, obj):
        return getattr(obj, "image_url", "") or ""

    def get_calories(self, obj):
        meta = getattr(obj, "fitness_meta", None)
        return int(meta.calories_per_serving) if meta else getattr(obj, "calories", 0)

    def get_proteinG(self, obj):
        meta = getattr(obj, "fitness_meta", None)
        return int(meta.protein_g) if meta else getattr(obj, "protein_g", 0)

    def get_likes(self, obj):
        return getattr(obj, "likes_count", 0)

    def get_isSaved(self, obj):
        saved_ids = self.context.get("saved_ids", set())
        return str(obj.id) in saved_ids

    def get_isLiked(self, obj):
        liked_ids = self.context.get("liked_ids", set())
        return str(obj.id) in liked_ids

    def get_categories(self, obj):
        return getattr(obj, "categories", []) or []


class CookRecipeDetailSerializer(serializers.ModelSerializer):
    prepMins = serializers.IntegerField(source="prep_mins", default=10)
    cookMins = serializers.IntegerField(source="cook_mins")
    baseCalories = serializers.SerializerMethodField()
    baseProteinG = serializers.SerializerMethodField()
    baseCarbsG = serializers.SerializerMethodField()
    baseFatG = serializers.SerializerMethodField()
    ingredients = serializers.SerializerMethodField()
    steps = serializers.SerializerMethodField()

    class Meta:
        model = Recipe
        fields = [
            "id",
            "slug",
            "title",
            "cuisine",
            "prepMins",
            "cookMins",
            "baseCalories",
            "baseProteinG",
            "baseCarbsG",
            "baseFatG",
            "ingredients",
            "steps",
        ]

    def get_baseCalories(self, obj):
        meta = getattr(obj, "fitness_meta", None)
        return int(meta.calories_per_serving) if meta else getattr(obj, "calories", 0)

    def get_baseProteinG(self, obj):
        meta = getattr(obj, "fitness_meta", None)
        return int(meta.protein_g) if meta else getattr(obj, "protein_g", 0)

    def get_baseCarbsG(self, obj):
        meta = getattr(obj, "fitness_meta", None)
        return int(meta.carbs_g) if meta else getattr(obj, "carbs_g", 0)

    def get_baseFatG(self, obj):
        meta = getattr(obj, "fitness_meta", None)
        return int(meta.fat_g) if meta else getattr(obj, "fat_g", 0)

    def get_ingredients(self, obj):
        # Supports either related RecipeIngredient rows or a JSONField fallback
        rel = getattr(obj, "recipe_ingredients", None)
        if rel is not None and hasattr(rel, "all"):
            return [
                {
                    "id": str(item.id),
                    "name": item.ingredient.name if hasattr(item, "ingredient") else item.name,
                    "quantity": float(item.quantity),
                    "unit": item.unit,
                    "macroRole": getattr(item, "macro_role", "SEASONING"),
                    "isDiscrete": getattr(item, "is_discrete", False),
                }
                for item in rel.all()
            ]
        return getattr(obj, "ingredients_json", []) or []

    def get_steps(self, obj):
        rel = getattr(obj, "steps", None)
        if rel is not None and hasattr(rel, "all"):
            return [
                {
                    "stepNumber": s.step_number,
                    "title": s.title,
                    "instruction": s.instruction,
                    "heatLevel": getattr(s, "heat_level", None),
                    "timerSeconds": getattr(s, "timer_seconds", None),
                    "timerLabel": getattr(s, "timer_label", ""),
                    "chefTip": getattr(s, "chef_tip", ""),
                }
                for s in rel.all().order_by("step_number")
            ]
        return getattr(obj, "steps_json", []) or []