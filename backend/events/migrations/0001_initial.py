import uuid

import django.core.validators
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Event",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("event_code", models.CharField(max_length=40, unique=True)),
                ("name", models.CharField(max_length=200)),
                ("venue", models.CharField(max_length=250)),
                ("category", models.CharField(max_length=100)),
                ("event_date", models.DateField(db_index=True)),
                ("event_time", models.TimeField()),
                ("ticket_price", models.DecimalField(decimal_places=2, max_digits=10, validators=[django.core.validators.MinValueValidator(0)])),
                ("seats_available", models.PositiveIntegerField(default=0)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ("event_date", "event_time", "name")},
        ),
    ]
