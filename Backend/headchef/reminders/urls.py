from django.urls import path
from . import views

urlpatterns = [
    path("preferences/", views.ReminderPreferenceView.as_view(), name="reminder-preferences"),
    path("upcoming/", views.UpcomingRemindersView.as_view(), name="reminder-upcoming"),
]