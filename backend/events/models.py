import uuid

from django.core.validators import MinValueValidator
from django.db import models


class Event(models.Model):
    class Category(models.TextChoices):
        CONCERT = "concert", "concert"
        CONFERENCE = "conference", "conference"
        SPORTS = "sports", "sports"
        THEATRE = "theatre", "theatre"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event_code = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=200)
    venue = models.CharField(max_length=250)
    category = models.CharField(max_length=100, choices=Category.choices)
    event_date = models.DateField(db_index=True)
    event_time = models.TimeField()
    ticket_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    seats_available = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("event_date", "event_time", "name")

    def __str__(self):
        return f"{self.name} ({self.event_code})"
