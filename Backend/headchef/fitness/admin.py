from django.contrib import admin
from .models import FitnessProfile, BiometricLog, UserFavoriteFood, UserFoodPreference
# Register your models here.


admin.site.register(FitnessProfile)
admin.site.register(BiometricLog)
admin.site.register(UserFavoriteFood)
admin.site.register(UserFoodPreference)
