from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from decimal import Decimal
from django.db import transaction
from django.utils import timezone

from fitness.models import (
    BiometricLog,
    FitnessProfile,
    UserFavoriteFood,
    UserFoodPreference,
)
from fitness.services import (
    age_to_birth_date,
    birth_date_to_age,
    calculate_nutrition_metrics,
    parse_splurge_label,
)
from reminders.models import ReminderPreference

from .models import User
from .serializers import (
    GoogleAuthSerializer,
    RequestOTPSerializer,
    UserSerializer,
    VerifyOTPSerializer,
    OnboardingPayloadSerializer,
)
from .services import get_tokens_for_user, issue_email_otp, verify_email_otp


class RequestOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RequestOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]
        mode = serializer.validated_data["mode"]

        if mode == "login" and not User.objects.filter(email=email).exists():
            return Response(
                {"detail": "No account found with this email. Switch to Create Account."},
                status=status.HTTP_404_NOT_FOUND,
            )

        issue_email_otp(email)
        return Response(
            {"detail": "Verification code sent to your email.", "email": email},
            status=status.HTTP_200_OK,
        )


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            user, created = verify_email_otp(
                email=serializer.validated_data["email"],
                code=serializer.validated_data["code"],
                name=serializer.validated_data.get("name", ""),
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": get_tokens_for_user(user),
                "is_new_user": created,
            },
            status=status.HTTP_200_OK,
        )


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = GoogleAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        client_id = getattr(settings, "GOOGLE_CLIENT_ID", "")
        if not client_id:
            return Response(
                {"detail": "Google Sign-In is not configured on the server yet."},
                status=status.HTTP_501_NOT_IMPLEMENTED,
            )

        try:
            from google.auth.transport import requests as google_requests
            from google.oauth2 import id_token as google_id_token

            payload = google_id_token.verify_oauth2_token(
                serializer.validated_data["id_token"],
                google_requests.Request(),
                client_id,
            )
        except Exception:
            return Response(
                {"detail": "Invalid or expired Google token."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = payload.get("email", "").strip().lower()
        name = payload.get("name", "").strip()
        if not email:
            return Response(
                {"detail": "Google account did not return an email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "name": name or email.split("@")[0],
                "auth_provider": User.AuthProvider.GOOGLE,
            },
        )

        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": get_tokens_for_user(user),
                "is_new_user": created,
            },
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


# Onboarding stubs (next step)
class OnboardingStatusView(APIView):
    permission_classes = [IsAuthenticated]


class OnboardingStepView(APIView):
    permission_classes = [IsAuthenticated]


class OnboardingCompleteView(APIView):
    permission_classes = [IsAuthenticated]


def _persist_onboarding_payload(user: User, data: dict, mark_complete: bool = False) -> dict:
    with transaction.atomic():
        # 1. Update User fields
        user_fields = []
        if "name" in data and data["name"].strip():
            user.name = data["name"].strip()
            user_fields.append("name")
        if "household_servings" in data:
            user.household_servings = data["household_servings"]
            user_fields.append("household_servings")
        if "step" in data:
            user.onboarding_step = max(user.onboarding_step, data["step"])
            user_fields.append("onboarding_step")
        if mark_complete:
            user.onboarding_step = 8
            user.onboarding_completed = True
            user_fields.extend(["onboarding_step", "onboarding_completed"])
        if user_fields:
            user.save(update_fields=list(set(user_fields)))

        # 2. Upsert FitnessProfile & compute BMI/TDEE/macros
        existing_fp = FitnessProfile.objects.filter(user=user).first()
        sex = data.get("sex", existing_fp.sex if existing_fp else "MALE")
        age = data.get("age", birth_date_to_age(existing_fp.birth_date) if existing_fp else 24)
        height_cm = data.get(
            "height_cm", float(existing_fp.height_cm) if existing_fp else 173.0
        )
        current_weight = data.get(
            "current_weight_kg",
            float(existing_fp.current_weight_kg) if existing_fp else 74.0,
        )
        target_weight = data.get(
            "target_weight_kg",
            float(existing_fp.target_weight_kg) if existing_fp else 68.0,
        )
        goal_type = data.get("goal_type", existing_fp.goal_type if existing_fp else "CUT")
        activity = data.get(
            "activity_multiplier",
            float(existing_fp.activity_multiplier) if existing_fp else 1.375,
        )
        plan_cycle = data.get("plan_cycle", existing_fp.plan_cycle if existing_fp else "WEEKLY")

        metrics = calculate_nutrition_metrics(
            sex=sex,
            age=age,
            height_cm=height_cm,
            weight_kg=current_weight,
            activity_multiplier=activity,
            goal_type=goal_type,
            plan_cycle=plan_cycle,
        )

        FitnessProfile.objects.update_or_create(
            user=user,
            defaults={
                "sex": sex,
                "birth_date": age_to_birth_date(age),
                "height_cm": Decimal(str(round(height_cm, 1))),
                "baseline_weight_kg": Decimal(str(round(current_weight, 2))),
                "current_weight_kg": Decimal(str(round(current_weight, 2))),
                "target_weight_kg": Decimal(str(round(target_weight, 2))),
                "goal_type": goal_type,
                "activity_multiplier": Decimal(str(round(activity, 3))),
                "daily_calorie_target": metrics["daily_calories"],
                "min_safe_daily_calories": metrics["min_safe_daily"],
                "protein_target_g": metrics["protein_g"],
                "carbs_target_g": metrics["carbs_g"],
                "fat_target_g": metrics["fat_g"],
                "plan_cycle": plan_cycle,
                "planning_mode": data.get(
                    "planning_mode",
                    existing_fp.planning_mode if existing_fp else "FAST_REPETITIVE",
                ),
                "max_weekday_prep_mins": data.get(
                    "max_weekday_prep_mins",
                    existing_fp.max_weekday_prep_mins if existing_fp else 25,
                ),
                "meal_slots": data.get(
                    "meal_slots",
                    existing_fp.meal_slots
                    if existing_fp and existing_fp.meal_slots
                    else ["BREAKFAST", "LUNCH", "SNACK", "DINNER"],
                ),
            },
        )

        # 3. Upsert Food Preferences
        if any(
            k in data
            for k in ("diet_type", "cuisines", "allergies", "disliked_ingredients", "excluded_dishes")
        ):
            existing_pref = UserFoodPreference.objects.filter(user=user).first()
            dislikes = list(
                data.get(
                    "disliked_ingredients",
                    existing_pref.disliked_ingredients if existing_pref else [],
                )
            )
            # Keep free-text excluded dishes searchable alongside dislikes without breaking UUIDField
            for dish in data.get("excluded_dishes", []):
                tag = f"dish:{dish.strip()}"
                if dish.strip() and tag not in dislikes:
                    dislikes.append(tag)

            UserFoodPreference.objects.update_or_create(
                user=user,
                defaults={
                    "diet_type": data.get(
                        "diet_type",
                        existing_pref.diet_type if existing_pref else "Vegetarian",
                    ),
                    "cuisines": data.get(
                        "cuisines", existing_pref.cuisines if existing_pref else []
                    ),
                    "allergies": data.get(
                        "allergies", existing_pref.allergies if existing_pref else []
                    ),
                    "disliked_ingredients": dislikes,
                },
            )

        # 4. Sync High-Calorie Favourites when sent
        if "favorite_splurges" in data:
            existing_names = set(
                UserFavoriteFood.objects.filter(user=user).values_list("name", flat=True)
            )
            for raw_label in data["favorite_splurges"]:
                parsed = parse_splurge_label(raw_label)
                if parsed["name"] not in existing_names:
                    UserFavoriteFood.objects.create(
                        user=user,
                        name=parsed["name"],
                        calories=parsed["calories"],
                        protein_g=parsed["protein_g"],
                        carbs_g=parsed["carbs_g"],
                        fat_g=parsed["fat_g"],
                        is_high_calorie_splurge=True,
                    )
                    existing_names.add(parsed["name"])

        # 5. Upsert Reminder Preferences
        if "enable_reminders" in data or "enable_pre_prep_alerts" in data:
            existing_rem = ReminderPreference.objects.filter(user=user).first()
            ReminderPreference.objects.update_or_create(
                user=user,
                defaults={
                    "push_enabled": data.get(
                        "enable_reminders",
                        existing_rem.push_enabled if existing_rem else True,
                    ),
                    "night_before_soak_alerts": data.get(
                        "enable_pre_prep_alerts",
                        existing_rem.night_before_soak_alerts if existing_rem else True,
                    ),
                },
            )

        # 6. Log baseline weigh-in on completion
        if mark_complete:
            BiometricLog.objects.update_or_create(
                user=user,
                logged_date=timezone.localdate(),
                defaults={
                    "weight_kg": Decimal(str(round(current_weight, 2))),
                    "bmi": Decimal(str(metrics["bmi"])),
                    "calculated_bmr": metrics["bmr"],
                    "calculated_tdee": metrics["tdee"],
                },
            )

    return metrics


class OnboardingStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        fp = FitnessProfile.objects.filter(user=user).first()
        pref = UserFoodPreference.objects.filter(user=user).first()
        rem = ReminderPreference.objects.filter(user=user).first()
        favs = list(
            UserFavoriteFood.objects.filter(user=user).values_list("name", "calories")
        )

        raw_dislikes = pref.disliked_ingredients if pref else []
        disliked_ingredients = [x for x in raw_dislikes if not x.startswith("dish:")]
        excluded_dishes = [x.removeprefix("dish:") for x in raw_dislikes if x.startswith("dish:")]

        draft = {
            "name": user.name,
            "email": user.email,
            "householdServings": user.household_servings,
            "sex": fp.sex if fp else "MALE",
            "age": birth_date_to_age(fp.birth_date) if fp else 24,
            "heightCm": float(fp.height_cm) if fp else 173,
            "currentWeightKg": float(fp.current_weight_kg) if fp else 74,
            "targetWeightKg": float(fp.target_weight_kg) if fp else 68,
            "goalType": fp.goal_type if fp else "CUT",
            "activityMultiplier": float(fp.activity_multiplier) if fp else 1.375,
            "mealSlots": (fp.meal_slots if fp and fp.meal_slots else ["BREAKFAST", "LUNCH", "SNACK", "DINNER"]),
            "dietType": pref.diet_type if pref else "Vegetarian",
            "planningMode": fp.planning_mode if fp else "FAST_REPETITIVE",
            "maxWeekdayPrepMins": fp.max_weekday_prep_mins if fp else 25,
            "cuisines": (pref.cuisines if pref and pref.cuisines else ["North Indian", "South Indian", "Asian / Indo-Chinese"]),
            "allergies": pref.allergies if pref else [],
            "dislikedIngredients": disliked_ingredients,
            "excludedDishes": excluded_dishes,
            "planCycle": fp.plan_cycle if fp else "WEEKLY",
            "favoriteSplurges": [f"{n} (~{c} kcal)" for n, c in favs],
            "enableReminders": rem.push_enabled if rem else True,
            "enablePrePrepAlerts": rem.night_before_soak_alerts if rem else True,
        }

        return Response(
            {
                "onboarding_step": user.onboarding_step,
                "onboarding_completed": user.onboarding_completed,
                "draft": draft,
            }
        )


class OnboardingStepView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request):
        serializer = OnboardingPayloadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        metrics = _persist_onboarding_payload(
            request.user, serializer.validated_data, mark_complete=False
        )
        return Response(
            {
                "user": UserSerializer(request.user).data,
                "computed": metrics,
            },
            status=status.HTTP_200_OK,
        )


class OnboardingCompleteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = OnboardingPayloadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        metrics = _persist_onboarding_payload(
            request.user, serializer.validated_data, mark_complete=True
        )
        return Response(
            {
                "user": UserSerializer(request.user).data,
                "computed": metrics,
            },
            status=status.HTTP_200_OK,
        )