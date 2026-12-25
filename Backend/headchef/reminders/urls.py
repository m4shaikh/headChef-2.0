# reminders/urls.py
from django.urls import path
from .views import ReminderPreferenceView

urlpatterns = [
    path("preferences/", ReminderPreferenceView.as_view(), name="reminder-preferences"),
]