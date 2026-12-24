from django.contrib import admin
from .models import CalorieBankAdjustment, MealPlanCycle,PlannedMealSlot

# Register your models here.

admin.site.register(CalorieBankAdjustment)
admin.site.register(MealPlanCycle)
admin.site.register(PlannedMealSlot)
