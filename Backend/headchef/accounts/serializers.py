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