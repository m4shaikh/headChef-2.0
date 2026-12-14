from django.urls import path
from . import views

urlpatterns = [
    path("", views.RecipeListCreateView.as_view(), name="recipe-list"),
    path("ingredients/", views.IngredientListView.as_view(), name="ingredient-list"),
    path("<uuid:pk>/", views.RecipeDetailView.as_view(), name="recipe-detail"),
    path("<uuid:pk>/cook-preview/", views.RecipeCookPreviewView.as_view(), name="recipe-cook-preview"),
]