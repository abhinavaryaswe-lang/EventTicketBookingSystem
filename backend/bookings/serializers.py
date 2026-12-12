from rest_framework import serializers

from events.serializers import EventSerializer

from .models import Booking


class TicketBookingRequestSerializer(serializers.Serializer):
    tickets = serializers.IntegerField(min_value=1)


class AddSeatsRequestSerializer(serializers.Serializer):
    seats = serializers.IntegerField(min_value=1)


class BookingSerializer(serializers.ModelSerializer):
    event = EventSerializer(read_only=True)

    class Meta:
        model = Booking
        fields = ("id", "event", "tickets", "status", "booked_at", "cancelled_at")
        read_only_fields = fields
