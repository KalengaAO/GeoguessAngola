from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from game.models import GeoLocation, LocationImage
from quiz.models import QuizQuestion

from .permissions import AdminApiPermission
from .serializers import (
    AdminGeoLocationSerializer,
    AdminLocationImageSerializer,
    AdminLocationImageUpdateSerializer,
    AdminQuizQuestionSerializer,
    AdminQuizQuestionWriteSerializer,
    AdminUserCreateSerializer,
    AdminUserUpdateSerializer,
    assignable_permissions,
)


User = get_user_model()


class AdminAPIView(APIView):
    permission_classes = [IsAuthenticated, AdminApiPermission]
    permission_map = {}


class AdminAccessView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        permissions = sorted(
            f"{permission.content_type.app_label}.{permission.codename}"
            for permission in assignable_permissions()
            if user.is_superuser
            or user.has_perm(
                f"{permission.content_type.app_label}.{permission.codename}"
            )
        )
        return Response(
            {
                "username": user.get_username(),
                "is_staff": user.is_staff,
                "is_superuser": user.is_superuser,
                "permissions": permissions,
            },
            status=status.HTTP_200_OK,
        )


def admin_user_payload(user):
    return {
        "id": user.pk,
        "username": user.get_username(),
        "email": user.email,
        "is_staff": user.is_staff,
        "is_superuser": user.is_superuser,
        "is_active": user.is_active,
        "date_joined": user.date_joined,
        "permissions": sorted(user.get_all_permissions()),
    }


class AdminPermissionListView(AdminAPIView):
    permission_map = {
        "GET": ("auth.add_user", "auth.change_user"),
    }

    def get(self, request):
        return Response(
            [
                {
                    "code": f"{permission.content_type.app_label}.{permission.codename}",
                    "name": permission.name,
                    "model": permission.content_type.model,
                }
                for permission in assignable_permissions()
            ],
            status=status.HTTP_200_OK,
        )


class AdminUserListCreateView(AdminAPIView):
    permission_map = {
        "GET": "auth.view_user",
        "POST": "auth.add_user",
    }

    def get(self, request):
        try:
            limit = min(int(request.query_params.get("limit", 50)), 100)
            offset = max(int(request.query_params.get("offset", 0)), 0)
        except ValueError:
            return Response(
                {"detail": "limit and offset must be numbers."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if limit < 1:
            return Response(
                {"detail": "limit must be greater than zero."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        users = User.objects.all().order_by("username")
        query = request.query_params.get("q", "").strip()
        if query:
            users = users.filter(
                Q(username__icontains=query) | Q(email__icontains=query)
            )
        is_active = request.query_params.get("is_active")
        if is_active is not None:
            if is_active.lower() not in {"true", "false"}:
                return Response(
                    {"detail": "is_active must be true or false."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            users = users.filter(is_active=is_active.lower() == "true")

        total = users.count()
        results = [
            admin_user_payload(user)
            for user in users[offset:offset + limit]
        ]
        return Response(
            {
                "count": total,
                "limit": limit,
                "offset": offset,
                "results": results,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = AdminUserCreateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            admin_user_payload(user),
            status=status.HTTP_201_CREATED,
        )


class AdminUserDetailView(AdminAPIView):
    permission_map = {
        "GET": "auth.view_user",
        "PATCH": "auth.change_user",
        "DELETE": "auth.delete_user",
    }

    def get_target(self, user_id):
        return get_object_or_404(User, pk=user_id)

    def get(self, request, user_id):
        user = self.get_target(user_id)
        if user.is_superuser and not request.user.is_superuser:
            return Response(
                {"detail": "Only a superuser can view another superuser."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(admin_user_payload(user), status=status.HTTP_200_OK)

    def patch(self, request, user_id):
        user = self.get_target(user_id)
        if user.is_superuser and not request.user.is_superuser:
            return Response(
                {"detail": "Only a superuser can change another superuser."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = AdminUserUpdateSerializer(
            user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        if serializer.validated_data.get("is_active") is False:
            return Response(
                {"detail": "Use DELETE to block a player."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = serializer.save()
        return Response(admin_user_payload(user), status=status.HTTP_200_OK)

    def delete(self, request, user_id):
        user = self.get_target(user_id)
        if user.pk == request.user.pk:
            return Response(
                {"detail": "You cannot block your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if user.is_superuser and not request.user.is_superuser:
            return Response(
                {"detail": "Only a superuser can block another superuser."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if user.is_active:
            user.is_active = False
            user.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminMapListCreateView(AdminAPIView):
    permission_map = {
        "GET": "game.view_geolocation",
        "POST": "game.add_geolocation",
    }

    def get(self, request):
        locations = GeoLocation.objects.prefetch_related("images").order_by(
            "province",
            "name",
        )
        return Response(
            AdminGeoLocationSerializer(
                locations,
                many=True,
                context={"request": request},
            ).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = AdminGeoLocationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        location = serializer.save()
        location = GeoLocation.objects.prefetch_related("images").get(
            pk=location.pk
        )
        return Response(
            AdminGeoLocationSerializer(
                location,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )


class AdminMapDetailView(AdminAPIView):
    permission_map = {
        "GET": "game.view_geolocation",
        "PATCH": "game.change_geolocation",
        "DELETE": "game.delete_geolocation",
    }

    def get_location(self, map_id):
        return get_object_or_404(
            GeoLocation.objects.prefetch_related("images"),
            pk=map_id,
        )

    def get(self, request, map_id):
        location = self.get_location(map_id)
        return Response(
            AdminGeoLocationSerializer(
                location,
                context={"request": request},
            ).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request, map_id):
        location = self.get_location(map_id)
        serializer = AdminGeoLocationSerializer(
            location,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        location = serializer.save()
        location = self.get_location(location.pk)
        return Response(
            AdminGeoLocationSerializer(
                location,
                context={"request": request},
            ).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, map_id):
        location = get_object_or_404(GeoLocation, pk=map_id)
        if location.is_active:
            location.is_active = False
            location.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminMapImageListCreateView(AdminAPIView):
    permission_map = {
        "GET": "game.view_locationimage",
        "POST": "game.add_locationimage",
    }

    def get_location(self, map_id):
        return get_object_or_404(GeoLocation, pk=map_id)

    def get(self, request, map_id):
        location = self.get_location(map_id)
        images = location.images.order_by("id")
        return Response(
            AdminLocationImageSerializer(
                images,
                many=True,
                context={"request": request},
            ).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request, map_id):
        location = self.get_location(map_id)
        serializer = AdminLocationImageSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        image = serializer.save(location=location)
        return Response(
            AdminLocationImageSerializer(
                image,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )


class AdminMapImageDetailView(AdminAPIView):
    permission_map = {
        "PATCH": "game.change_locationimage",
        "DELETE": "game.delete_locationimage",
    }

    def get_image(self, map_id, image_id):
        return get_object_or_404(
            LocationImage,
            pk=image_id,
            location_id=map_id,
        )

    def patch(self, request, map_id, image_id):
        image = self.get_image(map_id, image_id)
        serializer = AdminLocationImageUpdateSerializer(
            image,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        image = serializer.save()
        return Response(
            AdminLocationImageSerializer(
                image,
                context={"request": request},
            ).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, map_id, image_id):
        image = self.get_image(map_id, image_id)
        if image.is_active:
            image.is_active = False
            image.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminQuizQuestionListCreateView(AdminAPIView):
    permission_map = {
        "GET": "quiz.view_quizquestion",
        "POST": [
            "quiz.add_quizquestion",
            "quiz.add_quizoption",
        ],
    }

    def get(self, request):
        questions = QuizQuestion.objects.prefetch_related("options").order_by(
            "id"
        )
        active_filter = request.query_params.get("is_active")
        if active_filter is not None:
            if active_filter.lower() not in {"true", "false"}:
                return Response(
                    {"detail": "is_active must be true or false."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            questions = questions.filter(
                is_active=active_filter.lower() == "true"
            )
        return Response(
            AdminQuizQuestionSerializer(questions, many=True).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = AdminQuizQuestionWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = serializer.save()
        question = QuizQuestion.objects.prefetch_related("options").get(
            pk=question.pk
        )
        return Response(
            AdminQuizQuestionSerializer(question).data,
            status=status.HTTP_201_CREATED,
        )


class AdminQuizQuestionDetailView(AdminAPIView):
    permission_map = {
        "GET": "quiz.view_quizquestion",
        "PATCH": [
            "quiz.change_quizquestion",
            "quiz.change_quizoption",
        ],
        "DELETE": "quiz.delete_quizquestion",
    }

    def get_question(self, question_id):
        return get_object_or_404(
            QuizQuestion.objects.prefetch_related("options"),
            pk=question_id,
        )

    def get(self, request, question_id):
        question = self.get_question(question_id)
        return Response(
            AdminQuizQuestionSerializer(question).data,
            status=status.HTTP_200_OK,
        )

    @transaction.atomic
    def patch(self, request, question_id):
        question = self.get_question(question_id)
        serializer = AdminQuizQuestionWriteSerializer(
            question,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        question = serializer.save()
        question = self.get_question(question.pk)
        return Response(
            AdminQuizQuestionSerializer(question).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, question_id):
        question = get_object_or_404(QuizQuestion, pk=question_id)
        if question.is_active:
            question.is_active = False
            question.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)
