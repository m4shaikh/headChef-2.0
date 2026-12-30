from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Ingredient
from .services import calculate_ingredient_nutrition


class IngredientSearchSerializer(serializers.ModelSerializer):
    supported_units = serializers.SerializerMethodField()

    class Meta:
        model = Ingredient
        fields = [
            "id",
            "slug",
            "name",
            "aisle",
            "default_macro_role",
            "calories_per_100g",
            "protein_per_100g",
            "carbs_per_100g",
            "fat_per_100g",
            "supported_units",
        ]

    def get_supported_units(self, obj):
        units = ["g", "kg"]
        if obj.density_g_per_ml:
            units.extend(["ml", "tsp", "tbsp", "cup", "katori"])
        for conv in obj.unit_conversions.all():
            if conv.unit not in units:
                units.append(conv.unit)
        return units


class IngredientListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        q = request.query_params.get("search", "").strip()
        qs = Ingredient.objects.prefetch_related("unit_conversions")
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(slug__icontains=q))
        return Response(IngredientSearchSerializer(qs[:30], many=True).data)


class IngredientCalcView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        slug = request.query_params.get("slug", "").strip()
        unit = request.query_params.get("unit", "g").strip()
        try:
            qty = float(request.query_params.get("qty", "100"))
        except ValueError:
            return Response({"detail": "Invalid qty."}, status=status.HTTP_400_BAD_REQUEST)

        ingredient = get_object_or_404(
            Ingredient.objects.prefetch_related("unit_conversions"), slug=slug
        )
        try:
            return Response(calculate_ingredient_nutrition(ingredient, qty, unit))
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)