
from django.db import models


class Farmer(models.Model):
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)

    class Meta:
        db_table = "farmers"
        managed = False

    def __str__(self):
        return self.name


class Collection(models.Model):
    id = models.BigAutoField(primary_key=True)
    farmer = models.ForeignKey(
        Farmer,
        on_delete=models.DO_NOTHING,
        db_column="farmer_id"
    )
    litres = models.DecimalField(max_digits=6, decimal_places=2)
    fat_percent = models.DecimalField(max_digits=5, decimal_places=2)
    collect_date = models.DateField()

    class Meta:
        db_table = "collections"
        managed = False

    def __str__(self):
        return f"{self.farmer.name} - {self.litres} litres"
