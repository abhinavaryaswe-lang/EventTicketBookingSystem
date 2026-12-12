from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("events", "0001_initial")]

    operations = [
        migrations.AlterField(
            model_name="event",
            name="category",
            field=models.CharField(
                choices=[
                    ("concert", "concert"),
                    ("conference", "conference"),
                    ("sports", "sports"),
                    ("theatre", "theatre"),
                ],
                max_length=100,
            ),
        ),
    ]
