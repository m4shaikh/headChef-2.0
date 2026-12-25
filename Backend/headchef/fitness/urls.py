from django.urls import path
from .views import (
    BiometricLogView,
    FavoriteFoodDeleteView,
    FavoriteFoodListCreateView,
    FitnessProfileView,
    FoodPreferenceView,
)

urlpatterns = [
    path("profile/", FitnessProfileView.as_view(), name="fitness-profile"),
    path("biometrics/", BiometricLogView.as_view(), name="fitness-biometrics"),
    path("preferences/", FoodPreferenceView.as_view(), name="fitness-preferences"),
    path("favorites/", FavoriteFoodListCreateView.as_view(), name="fitness-favorites"),
    path("favorites/<uuid:pk>/", FavoriteFoodDeleteView.as_view(), name="fitness-favorite-delete"),
]