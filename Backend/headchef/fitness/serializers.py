from rest_framework import serializers
from .models import BiometricLog, FitnessProfile, UserFavoriteFood, UserFoodPreference
from .services import birth_date_to_age, calculate_nutrition_metrics


class FitnessProfileSerializer(serializers.ModelSerializer):
    age = serializers.SerializerMethodField()
    bmi = serializers.SerializerMethodField()
    bmi_category = serializers.SerializerMethodField()
    weight_shift_kg = serializers.SerializerMethodField()
    needs_recalibration = serializers.SerializerMethodField()
    fresh_daily_calories = serializers.SerializerMethodField()

    class Meta:
        model = FitnessProfile
        fields = [
            "sex",
            "age",
            "height_cm",
            "baseline_weight_kg",
            "current_weight_kg",
            "target_weight_kg",
            "goal_type",
            "activity_multiplier",
            "daily_calorie_target",
            "min_safe_daily_calories",
            "protein_target_g",
            "carbs_target_g",
            "fat_target_g",
            "bmi",
            "bmi_category",
            "weight_shift_kg",
            "needs_recalibration",
            "fresh_daily_calories",
        ]
        read_only_fields = [
            "baseline_weight_kg",
            "daily_calorie_target",
            "min_safe_daily_calories",
            "protein_target_g",
            "carbs_target_g",
            "fat_target_g",
        ]

    def _fresh_metrics(self, obj):
        return calculate_nutrition_metrics(
            sex=obj.sex,
            age=birth_date_to_age(obj.birth_date),
            height_cm=float(obj.height_cm),
            weight_kg=float(obj.current_weight_kg),
            activity_multiplier=float(obj.activity_multiplier),
            goal_type=obj.goal_type,
            plan_cycle=obj.plan_cycle,
        )

    def get_age(self, obj):
        return birth_date_to_age(obj.birth_date)

    def get_bmi(self, obj):
        return self._fresh_metrics(obj)["bmi"]

    def get_bmi_category(self, obj):
        return self._fresh_metrics(obj)["bmi_category"]

    def get_weight_shift_kg(self, obj):
        return round(abs(float(obj.current_weight_kg) - float(obj.baseline_weight_kg)), 1)

    def get_needs_recalibration(self, obj):
        return self.get_weight_shift_kg(obj) >= 3.0

    def get_fresh_daily_calories(self, obj):
        return self._fresh_metrics(obj)["daily_calories"]


class BiometricLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = BiometricLog
        fields = ["id", "logged_date", "weight_kg", "bmi"]
        read_only_fields = ["id", "logged_date", "bmi"]


class FoodPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserFoodPreference
        fields = ["diet_type", "cuisines", "allergies", "disliked_ingredients"]


class FavoriteFoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserFavoriteFood
        fields = ["id", "name", "calories", "protein_g"]
        read_only_fields = ["id"]