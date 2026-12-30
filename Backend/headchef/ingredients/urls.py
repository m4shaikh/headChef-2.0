from django.urls import path
from .views import IngredientCalcView, IngredientListView

urlpatterns = [
    path("", IngredientListView.as_view(), name="ingredients-list"),
    path("calc/", IngredientCalcView.as_view(), name="ingredients-calc"),
]