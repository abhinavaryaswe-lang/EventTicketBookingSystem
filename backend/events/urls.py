from django.urls import path

from .views import EventAdminDetailView, EventCollectionView, EventSearchView


urlpatterns = [
    path("", EventCollectionView.as_view(), name="event-list-create"),
    path("search/", EventSearchView.as_view(), name="event-search"),
    path("<uuid:event_id>/", EventAdminDetailView.as_view(), name="event-update-delete"),
]
