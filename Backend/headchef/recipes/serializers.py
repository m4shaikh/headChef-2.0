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