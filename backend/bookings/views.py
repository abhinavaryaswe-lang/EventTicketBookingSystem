from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from events.models import Event
from events.permissions import IsAdminRole
from events.serializers import EventSerializer

from .models import Booking
from .serializers import AddSeatsRequestSerializer, BookingSerializer, TicketBookingRequestSerializer


class BookEventView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, event_id):
        request_serializer = TicketBookingRequestSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)
        event = get_object_or_404(Event.objects.select_for_update(), pk=event_id)
        now = timezone.localtime()
        if event.event_date < now.date() or (event.event_date == now.date() and event.event_time <= now.time()):
            raise ValidationError({"detail": "This event has already started."})

        tickets = request_serializer.validated_data["tickets"]
        if event.seats_available < tickets:
            return Response({"detail": "There are not enough seats available."}, status=status.HTTP_409_CONFLICT)

        event.seats_available -= tickets
        event.save(update_fields=("seats_available", "updated_at"))
        booking = Booking.objects.create(user=request.user, event=event, tickets=tickets)
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class AddEventSeatsView(APIView):
    permission_classes = [IsAdminRole]

    @transaction.atomic
    def post(self, request, event_id):
        request_serializer = AddSeatsRequestSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)
        event = get_object_or_404(Event.objects.select_for_update(), pk=event_id)
        event.seats_available += request_serializer.validated_data["seats"]
        event.save(update_fields=("seats_available", "updated_at"))
        return Response(EventSerializer(event).data)


class MyBookingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        bookings = Booking.objects.filter(user=request.user).select_related("event")
        return Response(BookingSerializer(bookings, many=True).data)


class CancelBookingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, booking_id):
        booking = get_object_or_404(
            Booking.objects.select_for_update().select_related("event"),
            pk=booking_id,
            user=request.user,
        )
        if booking.status == Booking.Status.CANCELLED:
            raise ValidationError({"detail": "This booking has already been cancelled."})

        event = Event.objects.select_for_update().get(pk=booking.event_id)
        event.seats_available += booking.tickets
        event.save(update_fields=("seats_available", "updated_at"))
        booking.status = Booking.Status.CANCELLED
        booking.cancelled_at = timezone.now()
        booking.save(update_fields=("status", "cancelled_at"))
        return Response(BookingSerializer(booking).data)
