from django.contrib import admin

from .models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("event_code", "name", "category", "event_date", "event_time", "ticket_price", "seats_available")
    list_filter = ("category", "event_date")
    search_fields = ("event_code", "name", "venue", "category")
