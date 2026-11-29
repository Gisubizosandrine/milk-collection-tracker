
from rest_framework import serializers
from .models import Farmer, Collection


class FarmerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Farmer
        fields = ["id", "name", "phone"]


class CollectionSerializer(serializers.ModelSerializer):
    farmer_name = serializers.CharField(
        source="farmer.name",
        read_only=True
    )

    payment = serializers.SerializerMethodField()

    class Meta:
        model = Collection
        fields = [
            "id",
            "farmer",
            "farmer_name",
            "litres",
            "fat_percent",
            "collect_date",
            "payment",
        ]

    def validate_litres(self, value):
        if value <= 0 or value > 100:
            raise serializers.ValidationError(
                "Litres must be greater than 0 and no more than 100."
            )
        return value

    def get_payment(self, obj):
        rate = 500  # RWF per litre
        return float(obj.litres) * rate
