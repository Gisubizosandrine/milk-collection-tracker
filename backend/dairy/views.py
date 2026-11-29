
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Sum, Value, DecimalField
from django.db.models.functions import Coalesce

from .models import Farmer, Collection
from .serializers import FarmerSerializer, CollectionSerializer


class FarmerListCreateView(generics.ListCreateAPIView):
    queryset = Farmer.objects.all().order_by("id")
    serializer_class = FarmerSerializer


class FarmerDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Farmer.objects.all()
    serializer_class = FarmerSerializer


class CollectionListCreateView(generics.ListCreateAPIView):
    queryset = Collection.objects.select_related("farmer").all().order_by(
        "-collect_date", "-id"
    )
    serializer_class = CollectionSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        litres = serializer.validated_data["litres"]

        if litres <= 0 or litres > 100:
            return Response(
                {"litres": "Litres must be greater than 0 and no more than 100."},
                status=status.HTTP_400_BAD_REQUEST
            )

        collection = serializer.save()
        data = self.get_serializer(collection).data

        return Response(data, status=status.HTTP_201_CREATED)


class CollectionDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Collection.objects.select_related("farmer").all()
    serializer_class = CollectionSerializer


class TopSuppliersView(APIView):
    def get(self, request):
        suppliers = (
            Farmer.objects
            .annotate(
                total_litres=Coalesce(
                    Sum("collection__litres"),
                    Value(0),
                    output_field=DecimalField(max_digits=10, decimal_places=2)
                )
            )
            .order_by("-total_litres", "id")[:10]
        )

        results = [
            {
                "farmer_id": farmer.id,
                "name": farmer.name,
                "total_litres": float(farmer.total_litres),
            }
            for farmer in suppliers
        ]

        return Response(results)
