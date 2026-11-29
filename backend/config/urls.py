
from django.contrib import admin
from django.urls import path, include
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def api_home(request):
    return Response({
        "message": "Welcome to DairyTrack API!",
        "status": "success",
        "project": "Milk Collection Centre Tracker"
    })


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", api_home, name="api-home"),
    path("api/", include("dairy.urls")),
]
