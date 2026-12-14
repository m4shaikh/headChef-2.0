from django.urls import path
from . import views

urlpatterns = [
    path("cycles/generate/", views.GenerateCycleView.as_view(), name="cycle-generate"),
    path("cycles/active/", views.ActiveCycleView.as_view(), name="cycle-active"),
    path("cycles/<uuid:pk>/switch-mode/", views.SwitchCycleModeView.as_view(), name="cycle-switch-mode"),
    path("cycles/<uuid:pk>/grocery-list/", views.CycleGroceryListView.as_view(), name="cycle-grocery-list"),
    path("cycles/<uuid:pk>/pin-favorite/preview/", views.PinFavoritePreviewView.as_view(), name="pin-favorite-preview"),
    path("cycles/<uuid:pk>/pin-favorite/", views.PinFavoriteCommitView.as_view(), name="pin-favorite-commit"),
    path("cycles/<uuid:pk>/rebalance/", views.RebalanceCycleView.as_view(), name="cycle-rebalance"),
    path("slots/<uuid:pk>/", views.PlannedMealSlotUpdateView.as_view(), name="slot-update"),
    path("slots/<uuid:pk>/cook-session/", views.StartCookSessionView.as_view(), name="slot-cook-session"),
    path("slots/<uuid:pk>/complete/", views.CompleteMealSlotView.as_view(), name="slot-complete"),
    path("adjustments/<uuid:pk>/revert/", views.RevertAdjustmentView.as_view(), name="adjustment-revert"),
]