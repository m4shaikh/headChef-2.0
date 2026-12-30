from django.contrib import admin
from .models import Recipe,RecipeFitnessMetadata,RecipeIngredient,RecipeStep,RecipeLike,RecipeBookmark
# Register your models here.
admin.site.register(Recipe)
admin.site.register(RecipeFitnessMetadata)
admin.site.register(RecipeIngredient)
admin.site.register(RecipeStep)
admin.site.register(RecipeLike)
admin.site.register(RecipeBookmark)
