from decimal import Decimal
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import BiometricLog, FitnessProfile, UserFavoriteFood, UserFoodPreference
from .serializers import (
    BiometricLogSerializer,
    FavoriteFoodSerializer,
    FitnessProfileSerializer,
    FoodPreferenceSerializer,
)
from .services import birth_date_to_age, calculate_nutrition_metrics


def _apply_targets(fp: FitnessProfile, use_current_as_baseline: bool = False):
    if use_current_as_baseline:
        fp.baseline_weight_kg = fp.current_weight_kg

    metrics = calculate_nutrition_metrics(
        sex=fp.sex,
        age=birth_date_to_age(fp.birth_date),
        height_cm=float(fp.height_cm),
        weight_kg=float(fp.baseline_weight_kg),
        activity_multiplier=float(fp.activity_multiplier),
        goal_type=fp.goal_type,
        plan_cycle=fp.plan_cycle,
    )
    fp.daily_calorie_target = metrics["daily_calories"]
    fp.min_safe_daily_calories = metrics["min_safe_daily"]
    fp.protein_target_g = metrics["protein_g"]
    fp.carbs_target_g = metrics["carbs_g"]
    fp.fat_target_g = metrics["fat_g"]
    fp.save()
    return metrics


class FitnessProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        fp = FitnessProfile.objects.filter(user=request.user).first()
        if not fp:
            return Response({"detail": "Profile not initialized yet."}, status=status.HTTP_404_NOT_FOUND)
        return Response(FitnessProfileSerializer(fp).data)

    def patch(self, request):
        fp = get_object_or_404(FitnessProfile, user=request.user)
        recalibrate = bool(request.data.get("recalibrate"))

        serializer = FitnessProfileSerializer(fp, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        _apply_targets(fp, use_current_as_baseline=recalibrate)
        return Response(FitnessProfileSerializer(fp).data)


class BiometricLogView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        logs = BiometricLog.objects.filter(user=request.user).order_by("-logged_date")[:5]
        return Response(BiometricLogSerializer(logs, many=True).data)

    def post(self, request):
        fp = get_object_or_404(FitnessProfile, user=request.user)
        try:
            weight_kg = float(request.data.get("weight_kg", 0))
        except (TypeError, ValueError):
            return Response({"detail": "Enter a valid weight in kg."}, status=status.HTTP_400_BAD_REQUEST)

        if not (30 <= weight_kg <= 250):
            return Response({"detail": "Weight must be between 30 kg and 250 kg."}, status=status.HTTP_400_BAD_REQUEST)

        metrics = calculate_nutrition_metrics(
            sex=fp.sex,
            age=birth_date_to_age(fp.birth_date),
            height_cm=float(fp.height_cm),
            weight_kg=weight_kg,
            activity_multiplier=float(fp.activity_multiplier),
            goal_type=fp.goal_type,
            plan_cycle=fp.plan_cycle,
        )

        fp.current_weight_kg = Decimal(str(round(weight_kg, 2)))
        fp.save(update_fields=["current_weight_kg"])

        log, _ = BiometricLog.objects.update_or_create(
            user=request.user,
            logged_date=timezone.localdate(),
            defaults={
                "weight_kg": fp.current_weight_kg,
                "bmi": Decimal(str(metrics["bmi"])),
                "calculated_bmr": metrics["bmr"],
                "calculated_tdee": metrics["tdee"],
            },
        )

        return Response(
            {
                "log": BiometricLogSerializer(log).data,
                "profile": FitnessProfileSerializer(fp).data,
            },
            status=status.HTTP_201_CREATED,
        )


class FoodPreferenceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        pref, _ = UserFoodPreference.objects.get_or_create(
            user=request.user, defaults={"diet_type": "Vegetarian"}
        )
        return Response(FoodPreferenceSerializer(pref).data)

    def patch(self, request):
        pref, _ = UserFoodPreference.objects.get_or_create(
            user=request.user, defaults={"diet_type": "Vegetarian"}
        )
        serializer = FoodPreferenceSerializer(pref, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class FavoriteFoodListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = UserFavoriteFood.objects.filter(user=request.user).order_by("-id")
        return Response(FavoriteFoodSerializer(items, many=True).data)

    def post(self, request):
        serializer = FavoriteFoodSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cal = serializer.validated_data["calories"]
        prot = float(serializer.validated_data.get("protein_g") or 0)
        rem_cal = max(0.0, cal - prot * 4)

        item = serializer.save(
            user=request.user,
            carbs_g=Decimal(str(round((rem_cal * 0.55) / 4, 1))),
            fat_g=Decimal(str(round((rem_cal * 0.45) / 9, 1))),
            is_high_calorie_splurge=True,
        )
        return Response(FavoriteFoodSerializer(item).data, status=status.HTTP_201_CREATED)


class FavoriteFoodDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        item = get_object_or_404(UserFavoriteFood, pk=pk, user=request.user)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)