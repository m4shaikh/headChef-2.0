from django.conf import settings
from django.db import models


def default_meal_windows():
    return {
        "BREAKFAST": "08:30",
        "LUNCH": "13:15",
        "SNACK": "17:30",
        "DINNER": "20:30",
    }


class ReminderPreference(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="reminder_preferences",
    )
    timezone = models.CharField(max_length=64, default="Asia/Kolkata")
    meal_windows = models.JSONField(default=default_meal_windows)
    pre_prep_lead_mins = models.PositiveSmallIntegerField(default=30)
    night_before_soak_alerts = models.BooleanField(default=True)
    water_interval_mins = models.PositiveSmallIntegerField(default=90)  # 0 = disabled
    weigh_in_day = models.CharField(max_length=16, default="Sunday")
    push_enabled = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)