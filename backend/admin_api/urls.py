from django.urls import path

from .views import (
    AdminAccessView,
    AdminMapDetailView,
    AdminMapImageDetailView,
    AdminMapImageListCreateView,
    AdminMapListCreateView,
    AdminPermissionListView,
    AdminQuizQuestionDetailView,
    AdminQuizQuestionListCreateView,
    AdminUserDetailView,
    AdminUserListCreateView,
)


urlpatterns = [
    path("access/", AdminAccessView.as_view(), name="admin-access"),
    path("permissions/", AdminPermissionListView.as_view(), name="admin-permissions"),
    path("users/", AdminUserListCreateView.as_view(), name="admin-users"),
    path(
        "users/<int:user_id>/",
        AdminUserDetailView.as_view(),
        name="admin-user-detail",
    ),
    path("maps/", AdminMapListCreateView.as_view(), name="admin-maps"),
    path(
        "maps/<int:map_id>/",
        AdminMapDetailView.as_view(),
        name="admin-map-detail",
    ),
    path(
        "maps/<int:map_id>/images/",
        AdminMapImageListCreateView.as_view(),
        name="admin-map-images",
    ),
    path(
        "maps/<int:map_id>/images/<int:image_id>/",
        AdminMapImageDetailView.as_view(),
        name="admin-map-image-detail",
    ),
    path(
        "quiz/questions/",
        AdminQuizQuestionListCreateView.as_view(),
        name="admin-quiz-questions",
    ),
    path(
        "quiz/questions/<int:question_id>/",
        AdminQuizQuestionDetailView.as_view(),
        name="admin-quiz-question-detail",
    ),
]
