from datetime import date
from decimal import Decimal, InvalidOperation
from uuid import UUID

from django.db import transaction
from django.db.models.deletion import ProtectedError
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Event
from .permissions import IsAdminRole
from .serializers import EventSearchSerializer, EventSerializer


def upcoming_events():
    now = timezone.localtime()
    return Event.objects.filter(Q(event_date__gt=now.date()) | Q(event_date=now.date(), event_time__gt=now.time()))


class EventCollectionView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdminRole()]
        return [permissions.IsAuthenticated()]

    def get(self, request):
        events = upcoming_events()
        return Response(EventSerializer(events, many=True).data)

    def post(self, request):
        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)


class EventSearchView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        filters = EventSearchSerializer(data=request.query_params)
        filters.is_valid(raise_exception=True)
        values = filters.validated_data
        events = upcoming_events()

        if values.get("q"):
            term = values["q"].strip()
            search_query = (
                Q(name__icontains=term)
                | Q(venue__icontains=term)
                | Q(category__icontains=term)
                | Q(event_code__icontains=term)
            )
            try:
                search_query |= Q(id=UUID(term))
            except ValueError:
                pass
            try:
                price_term = Decimal(term)
                if price_term.is_finite():
                    search_query |= Q(ticket_price=price_term)
            except InvalidOperation:
                pass
            try:
                search_query |= Q(event_date=date.fromisoformat(term))
            except ValueError:
                pass
            events = events.filter(search_query)
        for field in ("name", "venue", "category"):
            if values.get(field):
                events = events.filter(**{f"{field}__icontains": values[field].strip()})
        if values.get("date_from"):
            events = events.filter(event_date__gte=values["date_from"])
        if values.get("date_to"):
            events = events.filter(event_date__lte=values["date_to"])
        if values.get("price_min") is not None:
            events = events.filter(ticket_price__gte=values["price_min"])
        if values.get("price_max") is not None:
            events = events.filter(ticket_price__lte=values["price_max"])

        return Response(EventSerializer(events, many=True).data)


class EventAdminDetailView(APIView):
    permission_classes = [IsAdminRole]

    def put(self, request, event_id):
        event = get_object_or_404(Event, pk=event_id)
        serializer = EventSerializer(event, data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        return Response(EventSerializer(event).data)

    def delete(self, request, event_id):
        event = get_object_or_404(Event, pk=event_id)
        try:
            event.delete()
        except ProtectedError:
            return Response(
                {"detail": "This event has bookings and cannot be deleted."},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
