
from django.urls import path
from .views import (
    FarmerListCreateView,
    FarmerDetailView,
    CollectionListCreateView,
    CollectionDetailView,
    TopSuppliersView,
)

urlpatterns = [
    path("farmers/", FarmerListCreateView.as_view(), name="farmer-list"),
    path("farmers/<int:pk>/", FarmerDetailView.as_view(), name="farmer-detail"),

    path("collections/", CollectionListCreateView.as_view(), name="collection-list"),
    path("collections/<int:pk>/", CollectionDetailView.as_view(), name="collection-detail"),

    path("analytics/top-suppliers/", TopSuppliersView.as_view(), name="top-suppliers"),
]
