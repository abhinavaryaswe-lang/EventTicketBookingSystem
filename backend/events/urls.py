from django.urls import path

from bookings.views import AddEventSeatsView, BookEventView

from .views import EventAdminDetailView, EventCollectionView, EventSearchView


urlpatterns = [
    path("", EventCollectionView.as_view(), name="event-list-create"),
    path("search/", EventSearchView.as_view(), name="event-search"),
    path("<uuid:event_id>/book/", BookEventView.as_view(), name="event-book"),
    path("<uuid:event_id>/add-seats/", AddEventSeatsView.as_view(), name="event-add-seats"),
    path("<uuid:event_id>/", EventAdminDetailView.as_view(), name="event-update-delete"),
]
