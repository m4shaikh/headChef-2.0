from django.contrib import admin
from .models import Ingredient, IngredientUnitConversion


class UnitConversionInline(admin.TabularInline):
    model = IngredientUnitConversion
    extra = 2


@admin.register(Ingredient)
class IngredientAdmin(admin.ModelAdmin):
    list_display = ("name", "aisle", "default_macro_role", "calories_per_100g", "protein_per_100g", "density_g_per_ml")
    list_filter = ("aisle", "default_macro_role", "source")
    search_fields = ("name", "slug")  # Required for autocomplete_fields in RecipeAdmin
    prepopulated_fields = {"slug": ("name",)}
    inlines = [UnitConversionInline]

def save_related(self, request, form, formsets, change):
    super().save_related(request, form, formsets, change)
    from recipes.models import Recipe
    from recipes.services import sync_recipe_nutrition

    affected = Recipe.objects.filter(
        recipe_ingredients__ingredient=form.instance
    ).distinct()
    for recipe in affected:
        sync_recipe_nutrition(recipe)