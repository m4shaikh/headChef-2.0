# reminders/views.py
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import ReminderPreference

DEFAULT_WINDOWS = {
    "BREAKFAST": "08:30",
    "LUNCH": "13:15",
    "SNACK": "17:30",
    "DINNER": "20:30",
}


class ReminderPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReminderPreference
        fields = [
            "push_enabled",
            "night_before_soak_alerts",
            "meal_windows",
            "water_interval_mins",
        ]


class ReminderPreferenceView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_pref(self, user):
        pref, _ = ReminderPreference.objects.get_or_create(
            user=user,
            defaults={
                "push_enabled": True,
                "night_before_soak_alerts": True,
                "meal_windows": DEFAULT_WINDOWS,
                "water_interval_mins": 90,
            },
        )
        return pref

    def get(self, request):
        return Response(ReminderPreferenceSerializer(self._get_pref(request.user)).data)

    def patch(self, request):
        pref = self._get_pref(request.user)
        serializer = ReminderPreferenceSerializer(pref, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)