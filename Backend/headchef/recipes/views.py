from datetime import timedelta
from django.db.models import Count, Exists, F, OuterRef, Q, Subquery, IntegerField
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Recipe, RecipeBookmark, RecipeIngredient, RecipeLike, RecipeStep
from .serializers import CookRecipeDetailSerializer, ExploreRecipeSerializer


def _annotated_recipes():
    """Fast per-recipe counts using correlated subqueries (no multi-table join explosion)."""
    like_sq = (
        RecipeLike.objects.filter(recipe=OuterRef("pk"))
        .values("recipe")
        .annotate(c=Count("id"))
        .values("c")
    )
    ing_sq = (
        RecipeIngredient.objects.filter(recipe=OuterRef("pk"))
        .values("recipe")
        .annotate(c=Count("id"))
        .values("c")
    )
    step_sq = (
        RecipeStep.objects.filter(recipe=OuterRef("pk"))
        .values("recipe")
        .annotate(c=Count("id"))
        .values("c")
    )
    return Recipe.objects.select_related("fitness_meta").annotate(
        likes_count=Coalesce(Subquery(like_sq, output_field=IntegerField()), 0),
        ingredient_count=Coalesce(Subquery(ing_sq, output_field=IntegerField()), 0),
        step_count=Coalesce(Subquery(step_sq, output_field=IntegerField()), 0),
    )


def _user_interaction_context(request) -> dict:
    if not request.user or not request.user.is_authenticated:
        return {"saved_ids": set(), "liked_ids": set()}
    return {
        "saved_ids": set(
            str(rid)
            for rid in RecipeBookmark.objects.filter(user=request.user).values_list(
                "recipe_id", flat=True
            )
        ),
        "liked_ids": set(
            str(rid)
            for rid in RecipeLike.objects.filter(user=request.user).values_list(
                "recipe_id", flat=True
            )
        ),
    }


class RecipeExploreView(APIView):
    """Lightweight SQL-sliced shelves + real DB counts for /explore."""

    permission_classes = [AllowAny]

    def get(self, request):
        base = _annotated_recipes()
        ctx = _user_interaction_context(request)
        total_recipes = Recipe.objects.count()

        # Non-empty cuisines & diet types directly from Postgres
        cuisines = list(
            Recipe.objects.exclude(cuisine="")
            .values("cuisine")
            .annotate(count=Count("id"))
            .order_by("-count")[:12]
        )
        diets = list(
            Recipe.objects.exclude(diet_type="")
            .values("diet_type")
            .annotate(count=Count("id"))
            .order_by("-count")[:8]
        )

        # Shelves that work immediately with your seeded DB + auto-activate when nutrition lands
        most_liked_qs = base.order_by("-likes_count", "-created_at")
        few_ingredients_qs = base.filter(
            ingredient_count__gt=0, ingredient_count__lte=5
        ).order_by("ingredient_count", "-likes_count")
        quick_steps_qs = base.filter(step_count__gt=0, step_count__lte=4).order_by(
            "step_count", "-likes_count"
        )
        under_20_qs = base.filter(cook_mins__lte=20).order_by("cook_mins", "-likes_count")
        high_protein_qs = base.filter(fitness_meta__protein_g__gte=25).order_by(
            "-fitness_meta__protein_g"
        )
        discover_qs = base.order_by("-created_at")

        def pack(qs, limit=6):
            items = list(qs[:limit])
            return {
                "total": qs.count(),
                "items": ExploreRecipeSerializer(items, many=True, context=ctx).data,
            }

        return Response(
            {
                "total_recipes": total_recipes,
                "cuisines": cuisines,
                "diets": diets,
                "shelves": {
                    "most-liked": pack(most_liked_qs),
                    "few-ingredients": pack(few_ingredients_qs),
                    "quick-steps": pack(quick_steps_qs),
                    "under-20": pack(under_20_qs),
                    "high-protein": pack(high_protein_qs),
                    "discover": pack(discover_qs),
                },
            }
        )


class RecipeListView(APIView):
    """Paginated search & drill-down for Explore and Home."""

    permission_classes = [AllowAny]

    def get(self, request):
        qs = _annotated_recipes()
        ctx = _user_interaction_context(request)

        search = request.query_params.get("search", "").strip()
        cuisine = request.query_params.get("cuisine", "").strip()
        diet = request.query_params.get("diet", "").strip()
        shelf = request.query_params.get("shelf", "").strip()

        try:
            page = max(1, int(request.query_params.get("page", 1)))
            page_size = min(48, max(1, int(request.query_params.get("page_size", 24))))
        except ValueError:
            page, page_size = 1, 24

        if cuisine:
            qs = qs.filter(cuisine__iexact=cuisine)

        if diet:
            qs = qs.filter(diet_type__iexact=diet)

        if search:
            has_ingredient = Exists(
                RecipeIngredient.objects.filter(
                    recipe=OuterRef("pk"),
                    ingredient__name__icontains=search,
                )
            )
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(cuisine__icontains=search)
                | Q(diet_type__icontains=search)
                | has_ingredient
            )

        if shelf == "most-liked":
            qs = qs.order_by("-likes_count", "title")
        elif shelf == "few-ingredients":
            qs = qs.filter(ingredient_count__gt=0, ingredient_count__lte=5).order_by(
                "ingredient_count", "-likes_count"
            )
        elif shelf == "quick-steps":
            qs = qs.filter(step_count__gt=0, step_count__lte=4).order_by(
                "step_count", "-likes_count"
            )
        elif shelf == "under-20":
            qs = qs.filter(cook_mins__lte=20).order_by("cook_mins", "-likes_count")
        elif shelf == "high-protein":
            qs = qs.filter(fitness_meta__protein_g__gte=25).order_by(
                "-fitness_meta__protein_g"
            )
        elif shelf == "discover":
            qs = qs.order_by("-created_at")
        else:
            qs = qs.order_by("-likes_count", "-created_at")

        offset = (page - 1) * page_size
        # Fetch page_size + 1 to detect has_next without running COUNT(*) on huge search queries
        rows = list(qs[offset : offset + page_size + 1])
        has_next = len(rows) > page_size
        page_items = rows[:page_size]

        return Response(
            {
                "page": page,
                "page_size": page_size,
                "has_next": has_next,
                "results": ExploreRecipeSerializer(
                    page_items, many=True, context=ctx
                ).data,
            }
        )


class RecipeDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        recipe = get_object_or_404(
            Recipe.objects.select_related("fitness_meta").prefetch_related(
                "recipe_ingredients__ingredient",
                "steps",
            ),
            slug=slug,
        )
        return Response(CookRecipeDetailSerializer(recipe).data)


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