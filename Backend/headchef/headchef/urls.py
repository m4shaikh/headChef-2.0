from django.contrib import admin
from django.urls import path,include

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/fitness/", include("fitness.urls")),
    path("api/v1/recipes/", include("recipes.urls")),
    path("api/v1/planner/", include("planner.urls")),
    path("api/v1/reminders/", include("reminders.urls")),
    path("api/v1/ingredients/", include("ingredients.urls")),
]

