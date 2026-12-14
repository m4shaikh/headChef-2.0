from django.urls import path
from . import views

urlpatterns = [
    path("calculate/", views.CalculateMetricsView.as_view(), name="fitness-calculate"),
    path("profile/", views.FitnessProfileView.as_view(), name="fitness-profile"),
    path("profile/recalibrate/", views.RecalibrateProfileView.as_view(), name="fitness-recalibrate"),
    path("biometrics/", views.BiometricLogListCreateView.as_view(), name="biometric-logs"),
    path("preferences/", views.FoodPreferenceView.as_view(), name="food-preferences"),
    path("favorites/", views.FavoriteFoodListCreateView.as_view(), name="favorite-list"),
    path("favorites/<uuid:pk>/", views.FavoriteFoodDestroyView.as_view(), name="favorite-delete"),
]