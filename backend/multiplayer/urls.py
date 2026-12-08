
from django.urls import path
from .views import (
    CreateRoomView, JoinRoomView, 
    PlayerReadyView, StartMatchView, RoomLobbyView,
    RoomMatchDetailView, SubmitMultiplayerGuessView,
    AdvanceMultiplayerRoundView, MatchResultsView,
    LeaveRoomView, TimeoutMultiplayerRoundView,
    SendRoomInvitationView, RoomInvitationListView,
    RespondRoomInvitationView, RemoveRoomParticipantView,
)

urlpatterns = [
    path("rooms/", CreateRoomView.as_view(), name="create_room"),
    path("rooms/join/", JoinRoomView.as_view(), name="join_room"),
    path("rooms/ready/", PlayerReadyView.as_view(), name="player_ready"),
    path("rooms/leave/", LeaveRoomView.as_view(), name="leave_room"),
    path(
        "rooms/<str:room_code>/participants/<int:participant_id>/",
        RemoveRoomParticipantView.as_view(),
        name="remove_room_participant",
    ),
    path(
        "rooms/invitations/",
        SendRoomInvitationView.as_view(),
        name="send_room_invitation",
    ),
    path(
        "invitations/",
        RoomInvitationListView.as_view(),
        name="room_invitations",
    ),
    path(
        "invitations/<int:invitation_id>/<str:action>/",
        RespondRoomInvitationView.as_view(),
        name="respond_room_invitation",
    ),
    path("rooms/start/", StartMatchView.as_view(), name="start_match"),
    path("rooms/<str:room_code>/", RoomLobbyView.as_view(), name="room_lobby"),
    path("rooms/<str:room_code>/match/", RoomMatchDetailView.as_view(), name="room_match_detail"),
    path("rounds/<int:round_id>/guess/", SubmitMultiplayerGuessView.as_view(), name="submit-multiplayer-guess"),
    path("rounds/<int:round_id>/timeout/", TimeoutMultiplayerRoundView.as_view(), name="timeout-multiplayer-round"),
    path("matches/<int:match_id>/advance/", AdvanceMultiplayerRoundView.as_view(), name="advance-multiplayer-round"),
    path("matches/<int:match_id>/results/", MatchResultsView.as_view(), name="match-results"),
]
