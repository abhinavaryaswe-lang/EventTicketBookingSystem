from django.contrib import admin

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "event", "tickets", "status", "booked_at")
    list_filter = ("status", "booked_at")
    search_fields = ("user__username", "event__event_code", "event__name")
