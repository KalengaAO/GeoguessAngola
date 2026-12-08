from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.test import override_settings
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APITestCase

from game.models import GameSession, PlayerStats
from .models import Friendship, GoogleIdentity, UserProfile

User = get_user_model()


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class AccountApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="explorer",
            email="explorer@example.com",
            password="Old-password123",
        )
        self.client.force_authenticate(self.user)

    def test_password_change_requires_current_password(self):
        response = self.client.post(
            "/api/account/password/change/",
            {
                "current_password": "Old-password123",
                "new_password": "New-password123",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("New-password123"))

    def test_password_reset_request_and_confirmation(self):
        response = self.client.post(
            "/api/account/password/reset/",
            {"email": self.user.email},
        )
        self.assertEqual(response.status_code, 202)
        self.assertEqual(len(mail.outbox), 1)

        token = default_token_generator.make_token(self.user)
        uid = urlsafe_base64_encode(force_bytes(self.user.pk))
        self.client.force_authenticate(None)
        response = self.client.post(
            "/api/account/password/reset/confirm/",
            {
                "uid": uid,
                "token": token,
                "new_password": "Reset-password123",
            },
        )
        self.assertEqual(response.status_code, 200)

        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("Reset-password123"))

    def test_public_profile_and_search_do_not_expose_email(self):
        PlayerStats.objects.create(
            user=self.user,
            total_score=1200,
            games_played=2,
            best_score=800,
            completed_rounds=10,
        )

        response = self.client.get(
            f"/api/account/players/{self.user.username}/"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], self.user.username)
        self.assertEqual(response.data["total_score"], 1200)
        self.assertNotIn("email", response.data)

        response = self.client.get(
            "/api/account/players/",
            {"q": "expl"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]["username"], self.user.username)

    def test_account_deletion_removes_user_data(self):
        session = GameSession.objects.create(user=self.user)
        PlayerStats.objects.create(user=self.user)

        response = self.client.delete(
            "/api/account/delete/",
            {"password": "Old-password123"},
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(User.objects.filter(pk=self.user.pk).exists())
        self.assertFalse(GameSession.objects.filter(pk=session.pk).exists())

    def test_friend_request_accept_and_list(self):
        friend = User.objects.create_user(
            username="friend",
            email="friend@example.com",
            password="Strong-password123",
        )
        self.client.force_authenticate(friend)
        request_response = self.client.post(
            "/api/account/friends/request/explorer/"
        )
        self.assertEqual(request_response.status_code, 201)
        friendship_id = request_response.data["id"]

        self.client.force_authenticate(self.user)
        accept_response = self.client.post(
            f"/api/account/friends/{friendship_id}/accept/"
        )
        self.assertEqual(accept_response.status_code, 200)

        friends_response = self.client.get(
            "/api/account/friends/",
            {"status": "accepted"},
        )
        self.assertEqual(friends_response.status_code, 200)
        self.assertEqual(friends_response.data[0]["username"], "friend")

    def test_accepted_friends_can_be_paginated_by_query_parameter(self):
        for index in range(5):
            friend = User.objects.create_user(
                username=f"friend{index}",
                password="Strong-password123",
            )
            Friendship.objects.create(
                requester=self.user,
                receiver=friend,
                status=Friendship.Status.ACCEPTED,
            )

        first_page = self.client.get(
            "/api/account/friends/",
            {"status": "accepted", "page": 1},
        )
        self.assertEqual(first_page.status_code, 200)
        self.assertEqual(first_page.data["count"], 5)
        self.assertEqual(len(first_page.data["results"]), 4)
        self.assertIsNotNone(first_page.data["next"])
        self.assertIsNone(first_page.data["previous"])

        second_page = self.client.get(
            "/api/account/friends/",
            {"status": "accepted", "page": 2},
        )
        self.assertEqual(second_page.status_code, 200)
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertIsNone(second_page.data["next"])
        self.assertIsNotNone(second_page.data["previous"])

    def test_receiver_can_dismiss_friend_request(self):
        friend = User.objects.create_user(
            username="friend",
            email="friend@example.com",
            password="Strong-password123",
        )
        self.client.force_authenticate(friend)
        request_response = self.client.post(
            "/api/account/friends/request/explorer/"
        )
        friendship_id = request_response.data["id"]

        requester_response = self.client.post(
            f"/api/account/friends/{friendship_id}/dismiss/"
        )
        self.assertEqual(requester_response.status_code, 403)

        self.client.force_authenticate(self.user)
        dismiss_response = self.client.post(
            f"/api/account/friends/{friendship_id}/dismiss/"
        )
        self.assertEqual(dismiss_response.status_code, 200)
        friendship = Friendship.objects.get(pk=friendship_id)
        self.assertEqual(friendship.status, Friendship.Status.DISMISSED)
        self.assertIsNotNone(friendship.responded_at)

        pending_response = self.client.get(
            "/api/account/friends/",
            {"status": Friendship.Status.PENDING},
        )
        self.assertEqual(pending_response.status_code, 200)
        self.assertEqual(pending_response.data, [])

    def test_friendship_can_be_removed_by_either_participant(self):
        friend = User.objects.create_user(
            username="friend",
            email="friend@example.com",
            password="Strong-password123",
        )
        friendship_from_user = Friendship.objects.create(
            requester=self.user,
            receiver=friend,
            status=Friendship.Status.ACCEPTED,
        )
        friendship_to_user = Friendship.objects.create(
            requester=friend,
            receiver=self.user,
            status=Friendship.Status.ACCEPTED,
        )

        response = self.client.delete(
            f"/api/account/friends/{friendship_from_user.pk}/"
        )
        self.assertEqual(response.status_code, 204)

        self.client.force_authenticate(friend)
        response = self.client.delete(
            f"/api/account/friends/{friendship_to_user.pk}/"
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Friendship.objects.filter(
            pk__in=[friendship_from_user.pk, friendship_to_user.pk]
        ).exists())

    def test_non_participant_cannot_remove_friendship(self):
        friend = User.objects.create_user(
            username="friend",
            email="friend@example.com",
            password="Strong-password123",
        )
        outsider = User.objects.create_user(
            username="outsider",
            email="outsider@example.com",
            password="Strong-password123",
        )
        friendship = Friendship.objects.create(
            requester=self.user,
            receiver=friend,
            status=Friendship.Status.ACCEPTED,
        )

        self.client.force_authenticate(outsider)
        response = self.client.delete(
            f"/api/account/friends/{friendship.pk}/"
        )

        self.assertEqual(response.status_code, 403)
        self.assertTrue(Friendship.objects.filter(pk=friendship.pk).exists())

    def test_pending_friend_request_cannot_be_removed_as_friend(self):
        friend = User.objects.create_user(
            username="friend",
            email="friend@example.com",
            password="Strong-password123",
        )
        friendship = Friendship.objects.create(
            requester=self.user,
            receiver=friend,
        )

        response = self.client.delete(
            f"/api/account/friends/{friendship.pk}/"
        )

        self.assertEqual(response.status_code, 400)
        self.assertTrue(Friendship.objects.filter(pk=friendship.pk).exists())


@override_settings(GOOGLE_OAUTH_CLIENT_ID="google-client-id")
class GoogleSignInTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(None)

    @patch("accounts.views.id_token.verify_oauth2_token")
    def test_google_sign_in_creates_user_and_returns_jwt_tokens(
        self,
        verify_token,
    ):
        verify_token.return_value = {
            "sub": "google-user-123",
            "email": "new.explorer@example.com",
            "email_verified": True,
        }

        response = self.client.post(
            "/api/account/google/",
            {"credential": "google-id-token"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        user = User.objects.get(email="new.explorer@example.com")
        self.assertTrue(UserProfile.objects.filter(user=user).exists())
        self.assertEqual(
            GoogleIdentity.objects.get(user=user).google_sub,
            "google-user-123",
        )
        verify_token.assert_called_once()
        self.assertEqual(
            verify_token.call_args.kwargs["audience"],
            "google-client-id",
        )

    @patch("accounts.views.id_token.verify_oauth2_token")
    def test_google_sign_in_rejects_unverified_email(self, verify_token):
        verify_token.return_value = {
            "sub": "google-user-123",
            "email": "explorer@example.com",
            "email_verified": False,
        }

        response = self.client.post(
            "/api/account/google/",
            {"credential": "google-id-token"},
        )

        self.assertEqual(response.status_code, 401)
        self.assertFalse(User.objects.exists())

    @patch("accounts.views.id_token.verify_oauth2_token")
    def test_google_sign_in_does_not_link_existing_email_automatically(
        self,
        verify_token,
    ):
        existing_user = User.objects.create_user(
            username="existing",
            email="explorer@example.com",
            password="Existing-password123",
        )
        verify_token.return_value = {
            "sub": "google-user-123",
            "email": "EXPLORER@example.com",
            "email_verified": True,
        }

        response = self.client.post(
            "/api/account/google/",
            {"credential": "google-id-token"},
        )

        self.assertEqual(response.status_code, 409)
        self.assertFalse(
            GoogleIdentity.objects.filter(user=existing_user).exists()
        )

    @patch("accounts.views.id_token.verify_oauth2_token")
    def test_google_sign_in_reuses_existing_google_identity(self, verify_token):
        user = User.objects.create_user(
            username="google-explorer",
            email="explorer@example.com",
            password=None,
        )
        GoogleIdentity.objects.create(user=user, google_sub="google-user-123")
        verify_token.return_value = {
            "sub": "google-user-123",
            "email": "explorer@example.com",
            "email_verified": True,
        }

        response = self.client.post(
            "/api/account/google/",
            {"credential": "google-id-token"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(User.objects.count(), 1)

# Create your tests here.
