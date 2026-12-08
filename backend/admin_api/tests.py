from io import BytesIO

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from PIL import Image
from rest_framework.test import APIClient

from game.models import GeoLocation, LocationImage
from quiz.models import QuizAnswer, QuizQuestion, QuizSession


User = get_user_model()


class AdminApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser(
            username="root",
            email="root@example.com",
            password="Admin-password123",
        )
        self.client.force_authenticate(self.admin)

    def grant(self, user, *permission_names):
        permissions = [
            Permission.objects.get(
                content_type__app_label=app_label,
                codename=codename,
            )
            for app_label, codename in (
                permission_name.split(".", 1)
                for permission_name in permission_names
            )
        ]
        user.user_permissions.set(permissions)

    def image_upload(self):
        image_bytes = BytesIO()
        Image.new("RGB", (1, 1), color="red").save(image_bytes, format="PNG")
        return SimpleUploadedFile(
            "map.png",
            image_bytes.getvalue(),
            content_type="image/png",
        )

    def test_create_staff_user_with_scoped_permissions(self):
        response = self.client.post(
            "/api/admin/users/",
            {
                "username": "map-manager",
                "email": "map-manager@example.com",
                "password": "Random-Cloud-47!",
                "permissions": [
                    "game.view_geolocation",
                    "game.add_geolocation",
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.data["is_superuser"])
        manager = User.objects.get(username="map-manager")
        self.assertTrue(manager.is_staff)
        self.assertFalse(manager.is_superuser)
        self.assertEqual(
            set(manager.get_all_permissions()),
            {"game.add_geolocation", "game.view_geolocation"},
        )

    def test_access_endpoint_returns_only_current_users_admin_access(self):
        manager = User.objects.create_user(
            username="map-manager",
            password="Manager-password123",
            is_staff=True,
        )
        self.grant(manager, "game.view_geolocation")
        self.client.force_authenticate(manager)

        response = self.client.get("/api/admin/access/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data,
            {
                "username": "map-manager",
                "is_staff": True,
                "is_superuser": False,
                "permissions": ["game.view_geolocation"],
            },
        )

    def test_access_endpoint_requires_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.get("/api/admin/access/")

        self.assertEqual(response.status_code, 401)

    def test_staff_user_cannot_grant_permissions_they_do_not_have(self):
        manager = User.objects.create_user(
            username="manager",
            password="Manager-password123",
            is_staff=True,
        )
        self.grant(manager, "auth.add_user")
        self.client.force_authenticate(manager)

        response = self.client.post(
            "/api/admin/users/",
            {
                "username": "escalated",
                "password": "Escalated-password123",
                "permissions": ["game.add_geolocation"],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(username="escalated").exists())

    def test_staff_user_can_change_role_only_with_owned_permissions(self):
        manager = User.objects.create_user(
            username="manager",
            password="Manager-password123",
            is_staff=True,
        )
        player = User.objects.create_user(
            username="player",
            password="Player-password123",
        )
        self.grant(
            manager,
            "auth.change_user",
            "game.view_geolocation",
        )
        self.client.force_authenticate(manager)

        response = self.client.patch(
            f"/api/admin/users/{player.pk}/",
            {"permissions": ["game.view_geolocation"]},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["permissions"],
            ["game.view_geolocation"],
        )

        escalation_response = self.client.patch(
            f"/api/admin/users/{player.pk}/",
            {"permissions": ["auth.add_user"]},
            format="json",
        )
        self.assertEqual(escalation_response.status_code, 400)

    def test_delete_user_blocks_without_deleting_account(self):
        player = User.objects.create_user(
            username="player",
            password="Player-password123",
        )

        response = self.client.delete(f"/api/admin/users/{player.pk}/")

        self.assertEqual(response.status_code, 204)
        player.refresh_from_db()
        self.assertFalse(player.is_active)
        self.assertTrue(User.objects.filter(pk=player.pk).exists())

    def test_map_can_be_created_edited_and_deactivated_with_images(self):
        response = self.client.post(
            "/api/admin/maps/",
            {
                "name": "Kalandula Falls",
                "province": "Malanje",
                "latitude": "-9.074100",
                "longitude": "16.000300",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        location_id = response.data["id"]

        image_response = self.client.post(
            f"/api/admin/maps/{location_id}/images/",
            {"image": self.image_upload()},
            format="multipart",
        )
        self.assertEqual(image_response.status_code, 201)
        image_id = image_response.data["id"]

        update_response = self.client.patch(
            f"/api/admin/maps/{location_id}/",
            {"province": "Malanje Province"},
            format="json",
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data["province"], "Malanje Province")

        delete_response = self.client.delete(
            f"/api/admin/maps/{location_id}/"
        )
        self.assertEqual(delete_response.status_code, 204)
        location = GeoLocation.objects.get(pk=location_id)
        self.assertFalse(location.is_active)
        self.assertTrue(
            LocationImage.objects.get(pk=image_id).is_active
        )

    def test_quiz_question_can_be_created_edited_and_removed_from_play(self):
        response = self.client.post(
            "/api/admin/quiz/questions/",
            {
                "question": "Which province is Kalandula Falls in?",
                "category": QuizQuestion.Category.PROVINCE,
                "province": "Malanje",
                "explanation": "It is in Malanje.",
                "options": [
                    {"text": "Malanje", "is_correct": True},
                    {"text": "Luanda", "is_correct": False},
                    {"text": "Benguela", "is_correct": False},
                    {"text": "Huambo", "is_correct": False},
                ],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        question_id = response.data["id"]
        correct_option_id = next(
            option["id"]
            for option in response.data["options"]
            if option["is_correct"]
        )

        player = User.objects.create_user(
            username="quiz-player",
            password="Player-password123",
        )
        quiz_session = QuizSession.objects.create(user=player)
        QuizAnswer.objects.create(
            session=quiz_session,
            question_id=question_id,
            option_id=correct_option_id,
            is_correct=True,
            score=100,
        )

        update_response = self.client.patch(
            f"/api/admin/quiz/questions/{question_id}/",
            {
                "explanation": "Updated explanation.",
                "options": [
                    {"text": "Malanje", "is_correct": False},
                    {"text": "Luanda", "is_correct": True},
                    {"text": "Benguela", "is_correct": False},
                    {"text": "Huambo", "is_correct": False},
                ],
            },
            format="json",
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(
            update_response.data["explanation"],
            "Updated explanation.",
        )

        delete_response = self.client.delete(
            f"/api/admin/quiz/questions/{question_id}/"
        )
        self.assertEqual(delete_response.status_code, 204)
        question = QuizQuestion.objects.get(pk=question_id)
        self.assertFalse(question.is_active)
        self.assertTrue(
            QuizAnswer.objects.filter(
                question=question,
                session=quiz_session,
            ).exists()
        )

    def test_staff_without_permissions_cannot_access_admin_api(self):
        player = User.objects.create_user(
            username="regular-player",
            password="Player-password123",
            is_staff=True,
        )
        self.client.force_authenticate(player)

        response = self.client.get("/api/admin/maps/")

        self.assertEqual(response.status_code, 403)
