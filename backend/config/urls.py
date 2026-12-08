from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path('api/health/', include('health.urls')),
    path("api/game/", include("game.urls")),
    path("api/account/", include("accounts.urls")),
    path("api/multiplayer/", include("multiplayer.urls")),
    path("api/quiz/", include("quiz.urls")),
    path("api/admin/", include("admin_api.urls")),
    path(
        "api/login/",
        TokenObtainPairView.as_view(),
        name="login_obtain_pair",
    ),
    path(
        "api/login/refresh/",
        TokenRefreshView.as_view(),
        name="login_refresh",
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)