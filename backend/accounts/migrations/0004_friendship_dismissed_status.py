from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0003_googleidentity"),
    ]

    operations = [
        migrations.AlterField(
            model_name="friendship",
            name="status",
            field=models.CharField(
                choices=[
                    ("pending", "Pendente"),
                    ("accepted", "Aceite"),
                    ("rejected", "Rejeitado"),
                    ("cancelled", "Cancelado"),
                    ("dismissed", "Dispensado"),
                ],
                default="pending",
                max_length=20,
            ),
        ),
    ]
