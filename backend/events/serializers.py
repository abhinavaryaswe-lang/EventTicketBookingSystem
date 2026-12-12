from rest_framework import serializers

from .models import Event


class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = (
            "id", "event_code", "name", "venue", "category", "event_date", "event_time",
            "ticket_price", "seats_available", "created_at", "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


class EventSearchSerializer(serializers.Serializer):
    q = serializers.CharField(required=False, allow_blank=True, max_length=200)
    name = serializers.CharField(required=False, allow_blank=True, max_length=200)
    venue = serializers.CharField(required=False, allow_blank=True, max_length=250)
    category = serializers.CharField(required=False, allow_blank=True, max_length=100)
    date_from = serializers.DateField(required=False)
    date_to = serializers.DateField(required=False)
    price_min = serializers.DecimalField(required=False, max_digits=10, decimal_places=2, min_value=0)
    price_max = serializers.DecimalField(required=False, max_digits=10, decimal_places=2, min_value=0)

    def validate(self, attrs):
        if attrs.get("date_from") and attrs.get("date_to") and attrs["date_from"] > attrs["date_to"]:
            raise serializers.ValidationError({"date_to": "Must be on or after date_from."})
        if attrs.get("price_min") is not None and attrs.get("price_max") is not None and attrs["price_min"] > attrs["price_max"]:
            raise serializers.ValidationError({"price_max": "Must be greater than or equal to price_min."})
        return attrs
