from rest_framework import serializers
from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "name",
            "auth_provider",
            "onboarding_step",
            "onboarding_completed",
            "household_servings",
        ]
        read_only_fields = ["id", "email", "auth_provider"]


class RequestOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    mode = serializers.ChoiceField(choices=["signup", "login"], default="signup")
    name = serializers.CharField(max_length=120, required=False, allow_blank=True)

    def validate_email(self, value: str) -> str:
        return value.strip().lower()


class VerifyOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.RegexField(regex=r"^\d{6}$", error_messages={"invalid": "Code must be 6 digits."})
    name = serializers.CharField(max_length=120, required=False, allow_blank=True)

    def validate_email(self, value: str) -> str:
        return value.strip().lower()


class GoogleAuthSerializer(serializers.Serializer):
    id_token = serializers.CharField()

class OnboardingPayloadSerializer(serializers.Serializer):
    step = serializers.IntegerField(min_value=1, max_value=8, required=False)
    name = serializers.CharField(max_length=120, required=False, allow_blank=True)
    sex = serializers.ChoiceField(choices=["MALE", "FEMALE"], required=False)
    age = serializers.IntegerField(min_value=14, max_value=90, required=False)
    height_cm = serializers.FloatField(min_value=100, max_value=250, required=False)
    current_weight_kg = serializers.FloatField(min_value=30, max_value=300, required=False)
    target_weight_kg = serializers.FloatField(min_value=30, max_value=300, required=False)
    goal_type = serializers.ChoiceField(choices=["CUT", "MAINTAIN", "BULK"], required=False)
    activity_multiplier = serializers.FloatField(min_value=1.2, max_value=1.95, required=False)
    meal_slots = serializers.ListField(child=serializers.CharField(max_length=20), required=False)
    household_servings = serializers.IntegerField(min_value=1, max_value=10, required=False)
    diet_type = serializers.CharField(max_length=32, required=False)
    planning_mode = serializers.ChoiceField(
        choices=["FAST_REPETITIVE", "TASTY_VARIED", "HYBRID"], required=False
    )
    max_weekday_prep_mins = serializers.IntegerField(min_value=10, max_value=90, required=False)
    cuisines = serializers.ListField(child=serializers.CharField(max_length=64), required=False)
    allergies = serializers.ListField(child=serializers.CharField(max_length=64), required=False)
    disliked_ingredients = serializers.ListField(
        child=serializers.CharField(max_length=64), required=False
    )
    excluded_dishes = serializers.ListField(
        child=serializers.CharField(max_length=120), required=False
    )
    plan_cycle = serializers.ChoiceField(choices=["WEEKLY", "MONTHLY"], required=False)
    favorite_splurges = serializers.ListField(
        child=serializers.CharField(max_length=160), required=False
    )
    enable_reminders = serializers.BooleanField(required=False)
    enable_pre_prep_alerts = serializers.BooleanField(required=False)