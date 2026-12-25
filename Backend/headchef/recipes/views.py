from datetime import timedelta
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Recipe, RecipeBookmark, RecipeLike
from .serializers import CookRecipeDetailSerializer
from .serializers import ExploreRecipeSerializer


def _base_recipe_queryset():
    week_ago = timezone.now() - timedelta(days=7)
    return (
        Recipe.objects.select_related("fitness_meta")
        .annotate(
            likes_count=Count("likes", distinct=True),
            recent_likes=Count(
                "likes",
                filter=Q(likes__created_at__gte=week_ago),
                distinct=True,
            ),
        )
    )


def _user_interaction_context(request) -> dict:
    if not request.user or not request.user.is_authenticated:
        return {"saved_ids": set(), "liked_ids": set()}
    saved_ids = set(
        str(rid)
        for rid in RecipeBookmark.objects.filter(user=request.user).values_list(
            "recipe_id", flat=True
        )
    )
    liked_ids = set(
        str(rid)
        for rid in RecipeLike.objects.filter(user=request.user).values_list(
            "recipe_id", flat=True
        )
    )
    return {"saved_ids": saved_ids, "liked_ids": liked_ids}


class RecipeExploreView(APIView):
    """Curated shelves + category/cuisine counts for the Explore landing view."""

    permission_classes = [AllowAny]

    def get(self, request):
        qs = _base_recipe_queryset()
        ctx = _user_interaction_context(request)

        all_recipes = list(qs)

        # Compute counts
        category_counts: dict[str, int] = {}
        cuisine_counts: dict[str, int] = {}
        for r in all_recipes:
            cuisine_counts[r.cuisine] = cuisine_counts.get(r.cuisine, 0) + 1
            for cat in getattr(r, "categories", []) or []:
                category_counts[cat] = category_counts.get(cat, 0) + 1

        # Build curated shelves (top 3 preview + total count per shelf)
        most_liked = sorted(all_recipes, key=lambda r: r.likes_count, reverse=True)
        trending = sorted(
            all_recipes, key=lambda r: (r.recent_likes, r.likes_count), reverse=True
        )
        under_20 = sorted(
            [r for r in all_recipes if r.cook_mins <= 20], key=lambda r: r.cook_mins
        )
        high_protein = sorted(
            [
                r
                for r in all_recipes
                if (getattr(r, "fitness_meta", None) and r.fitness_meta.protein_g >= 28)
            ],
            key=lambda r: r.fitness_meta.protein_g,
            reverse=True,
        )
        comfort = [
            r for r in all_recipes if "comfort" in (getattr(r, "categories", []) or [])
        ]

        def serialize_shelf(items):
            return {
                "total": len(items),
                "items": ExploreRecipeSerializer(
                    items[:3], many=True, context=ctx
                ).data,
            }

        return Response(
            {
                "category_counts": category_counts,
                "cuisine_counts": cuisine_counts,
                "shelves": {
                    "most-liked": serialize_shelf(most_liked),
                    "trending": serialize_shelf(trending),
                    "under-20": serialize_shelf(under_20),
                    "high-protein": serialize_shelf(high_protein),
                    "comfort": serialize_shelf(comfort),
                },
            }
        )


class RecipeListView(APIView):
    """Drill-down and live search endpoint for Explore."""

    permission_classes = [AllowAny]

    def get(self, request):
        qs = _base_recipe_queryset()
        ctx = _user_interaction_context(request)

        search = request.query_params.get("search", "").strip()
        category = request.query_params.get("category", "").strip()
        cuisine = request.query_params.get("cuisine", "").strip()
        shelf = request.query_params.get("shelf", "").strip()

        if cuisine:
            qs = qs.filter(cuisine__iexact=cuisine)

        if category:
            # Works cleanly on Postgres JSONField
            qs = qs.filter(categories__contains=[category])

        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(cuisine__icontains=search)
                | Q(diet_label__icontains=search)
            )

        if shelf == "most-liked":
            qs = qs.order_by("-likes_count", "title")
        elif shelf == "trending":
            qs = qs.order_by("-recent_likes", "-likes_count")
        elif shelf == "under-20":
            qs = qs.filter(cook_mins__lte=20).order_by("cook_mins")
        elif shelf == "high-protein":
            qs = qs.filter(fitness_meta__protein_g__gte=28).order_by(
                "-fitness_meta__protein_g"
            )
        elif shelf == "comfort":
            qs = qs.filter(categories__contains=["comfort"]).order_by("-likes_count")
        else:
            qs = qs.order_by("-likes_count", "title")

        serializer = ExploreRecipeSerializer(qs[:60], many=True, context=ctx)
        return Response({"count": qs.count(), "results": serializer.data})


class ToggleRecipeLikeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        recipe = get_object_or_404(Recipe, slug=slug)
        like, created = RecipeLike.objects.get_or_create(
            user=request.user, recipe=recipe
        )
        if not created:
            like.delete()

        return Response(
            {
                "liked": created,
                "likes": RecipeLike.objects.filter(recipe=recipe).count(),
            },
            status=status.HTTP_200_OK,
        )


class ToggleRecipeSaveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        recipe = get_object_or_404(Recipe, slug=slug)
        bookmark, created = RecipeBookmark.objects.get_or_create(
            user=request.user, recipe=recipe
        )
        if not created:
            bookmark.delete()

        return Response({"saved": created}, status=status.HTTP_200_OK)      



class RecipeDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        recipe = get_object_or_404(
            Recipe.objects.select_related("fitness_meta"), slug=slug
        )
        return Response(CookRecipeDetailSerializer(recipe).data)