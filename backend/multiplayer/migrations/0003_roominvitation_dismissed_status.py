from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("multiplayer", "0002_roominvitation"),
    ]

    operations = [
        migrations.AlterField(
            model_name="roominvitation",
            name="status",
            field=models.CharField(
                choices=[
                    ("pending", "Pendente"),
                    ("accepted", "Aceite"),
                    ("declined", "Recusado"),
                    ("cancelled", "Cancelado"),
                    ("expired", "Expirada"),
                    ("dismissed", "Dispensado"),
                ],
                default="pending",
                max_length=20,
            ),
        ),
    ]
