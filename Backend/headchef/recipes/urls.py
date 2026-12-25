from django.urls import path
from .views import (
    RecipeExploreView,
    RecipeListView,
    ToggleRecipeLikeView,
    ToggleRecipeSaveView,
    RecipeDetailView
)

urlpatterns = [
    path("explore/", RecipeExploreView.as_view(), name="recipes-explore"),
    path("<slug:slug>/", RecipeDetailView.as_view(), name="recipe-detail"),
    path("", RecipeListView.as_view(), name="recipes-list"),
    path("<slug:slug>/like/", ToggleRecipeLikeView.as_view(), name="recipe-like"),
    path("<slug:slug>/save/", ToggleRecipeSaveView.as_view(), name="recipe-save"),
]