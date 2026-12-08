*This project has been created as part of the 42 curriculum by <TODO: login_victor>, <TODO: login_ematari>, <TODO: login_sjoao>, <TODO: login_kalenga>.*

> **DRAFT.** Everything marked `TODO` is unconfirmed and must be filled in or deleted before submission. No information has been invented: sections without verified data say so explicitly.

# Description


## GeoGuessAngola




GeoGuessAngola is an interactive web platform that combines geographic exploration and cultural knowledge, inspired by GeoGuessr but focused on Angola.

Google Street View coverage is not available in Angola (as documented in the Plonkit guide), so the game cannot rely on panoramic street imagery. Instead, the team collects and registers 2D images of historical, cultural and tourist locations in Angola, and players must guess where each image was taken on a map.

The project is built on top of the open-source **worldguessr** codebase (see [Credits](#14-license-and-credits)), with a Django REST backend, a React frontend and a PostgreSQL database.

- **Intended audience:** TODO (e.g. Angolan and international players interested in Angolan geography and culture).
- **Architecture:** React single-page frontend (Leaflet maps) communicating with a Django API over JWT-authenticated REST endpoints, backed by PostgreSQL. TODO: confirm the role of Redis and Nginx.

### Key Features

- Solo geography game: sessions, rounds, timeouts, abandon, history and statistics.
- Global leaderboard.
- Multiplayer rooms: lobby, invitations, ready state, synchronized rounds and final results.
- Cultural quiz about Angola (four options per question, 100 points per correct answer).
- Administrative API to manage users, locations (and their images), with fine-grained permissions.
- JWT authentication.

TODO: confirm and complete this list (see [Features List](#7-features-list)).

---

## 2. Team Information

| Member | 42 login | Role | Responsibilities |
|---|---|---|---|
| Victor | TODO | Frontend Developer | Study the worldguessr frontend architecture; build React components; integrate Leaflet (including an adapted Leaflet.SmoothWheelZoom, `lib/leafletFluidZoom.js`); implement the mini-map with Vali (location distribution). |
| Ematari | TODO | Backend Developer (Backend lead) | Main responsibility for the Python 3 / Django API architecture; PostgreSQL setup; coordination of the backend team. |
| Sjoao | TODO | Backend Developer | Co-responsible for the backend with Ematari; Django API endpoints and PostgreSQL integration; support on business rules. |
| Kalenga | TODO | Backend Developer | Continuous backend support; database modelling and queries in PostgreSQL. |

**All members:** study and document the technologies used; write and maintain a README per module (Frontend, Backend, Database, Infrastructure); register 2D images of Angolan locations (historical, cultural and tourist sites).

TODO: confirm the Product Owner (PO) and Project Manager (PM), if any. Roles above come from the team's task plan; add full names if desired.

---

## 3. Project Management

### Work Organization

- **Task distribution:** tasks were split by area (frontend / backend / documentation and infrastructure), as listed in the team information table.
- Development workflow, sprints, meetings, progress reviews and code review practices: **TODO**.

### Project Management Tools

TODO (e.g. GitHub Issues / Projects, Trello). The task plan mentions GitHub and the 42 `vogsphere` remote as support tools.

### Communication Channels

TODO (e.g. Discord, WhatsApp).

---

## 4. Technical Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Leaflet, Leaflet.SmoothWheelZoom (adapted), Vali |
| Backend | Python 3, Django, Django REST API (TODO: confirm Django REST Framework and JWT library) |
| Database | PostgreSQL |
| Infrastructure | Docker, Nginx, Redis (TODO: confirm each is in use) |
| Support tools | Makefile, Bash scripts, GitHub / vogsphere42 |

### Frontend

React with Leaflet for interactive maps. Leaflet.SmoothWheelZoom was adapted into `lib/leafletFluidZoom.js` for smoother zooming. Vali is used for the mini-map showing the distribution of locations. TODO: confirm build tool (the dev origin `http://localhost:5173` suggests Vite), language (JS/TS) and UI libraries.

### Backend

Python 3 and Django, exposing a JWT-secured REST API (see [API Reference](#api-reference)). The traditional Django Admin is also available at `/admin/` on the backend server.

### Database

PostgreSQL. TODO: justify the choice (e.g. relational integrity, Django support) and document connection configuration.

### Infrastructure and DevOps

Docker, Nginx and Redis are listed in the team plan. TODO: document how each is used (e.g. Redis for cache / multiplayer / sessions?, Nginx as reverse proxy?).

> **To verify:** the plan lists *phpMyAdmin*, which is a MySQL/MariaDB tool and does not work with PostgreSQL. Replace with pgAdmin/Adminer or remove it.

### Technical Decisions

TODO. Documented so far: 2D images replace Google Street View because it is unavailable in Angola; worldguessr was chosen as the base project.

---

## 5. Database Schema

The full schema has **not** been provided, so only structures verified from the API and its permissions are listed (Django apps `game`, `quiz`, `multiplayer`, and the built-in `auth.User`).

| Model | App | Verified from |
|---|---|---|
| User | `auth` | Admin permissions (`auth.*_user`), `is_staff`, `is_superuser`, `is_active` |
| Geolocation | `game` | Admin permissions (`game.*_geolocation`); admin "maps" are soft-deactivated |
| LocationImage | `game` | Admin permissions (`game.*_locationimage`); belongs to a location |
| QuizQuestion | `quiz` | Admin permissions (`quiz.*_quizquestion`); has an active flag |
| QuizOption | `quiz` | Admin permissions (`quiz.*_quizoption`); four options per question |
| Game session / round, multiplayer room / match / round / invitation | `game`, `multiplayer` | API routes only; model names and fields TODO |

```mermaid
erDiagram
    GEOLOCATION ||--o{ LOCATIONIMAGE : has
    QUIZQUESTION ||--|{ QUIZOPTION : has
```

TODO: replace with the full ER diagram (fields, types, PK/FK, constraints) generated from `models.py` / migrations.

---

## 6. Modules

TODO: the team must confirm which modules were selected. The API suggests possible candidates (not confirmed, do not submit as is):

| Candidate | Classification | Points | Status | Responsible |
|---|---|---|---|---|
| Multiplayer (rooms, invitations, matches) | TODO | TODO | TODO | TODO |
| JWT authentication / user accounts | TODO | TODO | TODO | TODO |
| Administrative API / panel | TODO | TODO | TODO | TODO |
| Cultural quiz | TODO | TODO | TODO | TODO |
| Leaderboard and player statistics | TODO | TODO | TODO | TODO |

**Scoring:** Major = 2 points, Minor = 1 point.
`Total Points = (Major × 2) + (Minor × 1) = TODO`

For modules of choice, add: why it was selected, what it introduces, how it fits the project, how it was implemented.

---

## 7. Features List

| Feature | Description | Responsible | Status |
|---|---|---|---|
| Solo game sessions | Start, resume, complete, abandon; per-round answers and timeouts | TODO | TODO |
| Game history and player stats | Per-user history and statistics | TODO | TODO |
| Leaderboard | Global player ranking | TODO | TODO |
| Multiplayer rooms | Create/join/leave, ready state, invitations, start, rounds, results | TODO | TODO |
| Cultural quiz | One active quiz per user; four options per question; 100 points per correct answer; auto-completion | TODO | TODO |
| Admin API | Users, locations, location images, quiz questions with granular permissions | TODO | Backend implemented per API docs |
| Admin web panel (React) | Dashboard, users, locations, settings pages | Victor (TODO: confirm) | Partial: uses local demo data, not yet connected to the admin API |
| Interactive map and mini-map | Leaflet map with smooth zoom; Vali mini-map | Victor | TODO |
| 2D location images | Historical, cultural and tourist images of Angola | All | TODO |

Frontend security hardening (XSS protection, input sanitisation) appeared in the original plan but is **not** documented as implemented. TODO: confirm.

---

## 8. Individual Contributions

TODO: specific contributions, challenges and solutions per member. The task plan only gives areas of responsibility.

| Member | Contributions | Challenges and solutions |
|---|---|---|
| Victor | TODO | TODO |
| Ematari | TODO | TODO |
| Sjoao | TODO | TODO |
| Kalenga | TODO | TODO |

---

## 9. Installation and Instructions

### Prerequisites

TODO: versions of Python 3, Node.js, PostgreSQL, Docker and Docker Compose (list only what is actually required).

### Environment Configuration

Set the following environment variables. Never commit real values; provide a `.env.example` (TODO: add to the repository).

```bash
# Database password for the geoangola PostgreSQL user
export DB_PASSWORD='YOUR_PASSWORD'

# Allowed origins for frontend calls (comma-separated)
export CORS_ALLOWED_ORIGINS='http://localhost:5173'

# Required for POST, PUT, PATCH or DELETE requests
export CSRF_TRUSTED_ORIGINS='http://localhost:5173'
```

TODO: list any other variables (e.g. Django secret key, DB host/port, Redis URL).

### Database Setup

Create the database role and database in PostgreSQL (replace the password with your own):

```sql
CREATE USER geoangola WITH PASSWORD 'YOUR_PASSWORD';
CREATE DATABASE geoguessangola OWNER geoangola;
```

TODO: migrations (`python manage.py migrate`?), seed data and superuser creation.

### Installation, Build and Run

TODO: numbered steps with exact commands (clone, install dependencies, start backend, start frontend or `docker compose up`, stop commands).

### Accessing the Application

- Frontend dev URL: `http://localhost:5173` (from the CORS configuration; TODO: confirm).
- Backend API: `/api/` (host and port TODO).
- Django Admin: `/admin/` on the backend server.
- Admin web panel routes: see [Admin interface routes](#admin-interface-routes).

---

## 10. Usage Examples

TODO: main workflows (register/login, play a solo game, create a multiplayer room, take the quiz), screenshots and API call examples (e.g. `curl` with a Bearer token).

---

## API Reference

All routes require JWT authentication (`Authorization: Bearer <access_token>`).

### Account API

Base URL: `/api/`

TODO: endpoints are missing from the original documentation (register, login, token refresh, profile...).

### Game API

Base URL: `/api/games/`

| Method | Endpoint | View | Description |
|---|---|---|---|
| POST | `/api/games/start/` | `StartGameView` | Starts a new game session for the authenticated user. |
| GET | `/api/games/resume/` | `ResumeGameView` | Retrieves the in-progress session so the player can continue. |
| GET | `/api/games/history/` | `GameHistoryView` | Returns the user's game session history. |
| GET | `/api/games/leaderboard/` | `LeaderboardView` | Returns the global player ranking. |
| POST | `/api/games/rounds/{round_id}/answer/` | `SubmitAnswerView` | Submits the player's answer for a round. |
| POST | `/api/games/rounds/{round_id}/timeout/` | `TimeoutRoundView` | Records that time ran out for a round. |
| POST | `/api/games/{session_id}/next/` | `NextRoundView` | Advances the session to the next round. |
| GET | `/api/games/{session_id}/status/` | `GameStatusView` | Returns the current state of a session. |
| POST | `/api/games/{session_id}/complete/` | `CompleteGameView` | Finishes a game session. |
| POST | `/api/games/{session_id}/abandon/` | `AbandonGameView` | Lets the player abandon an in-progress session. |
| GET | `/api/games/stats/` | `PlayerStatsView` | Returns the player's individual statistics. |

### Multiplayer API

Base URL: `/api/multiplayer/`

| Method | Endpoint | View | Description |
|---|---|---|---|
| POST | `/api/multiplayer/rooms/` | `CreateRoomView` | Creates a new multiplayer room. |
| POST | `/api/multiplayer/rooms/join/` | `JoinRoomView` | Joins an existing room. |
| POST | `/api/multiplayer/rooms/ready/` | `PlayerReadyView` | Marks the player as ready to start. |
| POST | `/api/multiplayer/rooms/leave/` | `LeaveRoomView` | Leaves a room. |
| POST | `/api/multiplayer/rooms/invitations/` | `SendRoomInvitationView` | Invites another player to a room. |
| GET | `/api/multiplayer/invitations/` | `RoomInvitationListView` | Lists the invitations received by the player. |
| POST | `/api/multiplayer/invitations/{invitation_id}/{action}/` | `RespondRoomInvitationView` | Accepts or rejects a received invitation. |
| POST | `/api/multiplayer/rooms/start/` | `StartMatchView` | Starts a multiplayer match. |
| GET | `/api/multiplayer/rooms/{room_code}/` | `RoomLobbyView` | Returns room details and current state. |
| GET | `/api/multiplayer/rooms/{room_code}/match/` | `RoomMatchDetailView` | Returns the match details linked to the room. |
| POST | `/api/multiplayer/rounds/{round_id}/guess/` | `SubmitMultiplayerGuessView` | Submits the player's chosen location for a round. |
| POST | `/api/multiplayer/rounds/{round_id}/timeout/` | `TimeoutMultiplayerRoundView` | Records that time ran out in a round. |
| POST | `/api/multiplayer/matches/{match_id}/advance/` | `AdvanceMultiplayerRoundView` | Advances the match to the next round. |
| GET | `/api/multiplayer/matches/{match_id}/results/` | `MatchResultsView` | Returns the final match results. |

### Quiz API

Base URL: `/api/quiz/`. Each question has four answer options.

| Method | Endpoint | Description |
|:---:|---|---|
| POST | `/sessions/` | Starts a quiz for the authenticated user. Only one active quiz per user. |
| POST | `/sessions/{session_id}/end/` | Ends the user's active quiz. |
| GET | `/sessions/{session_id}/questions/` | Lists the active questions and their options. |
| GET | `/sessions/{session_id}/questions/{question_id}/` | Retrieves a specific question of the active session. |
| POST | `/sessions/{session_id}/questions/{question_id}/answer/` | Submits an answer with `{"option_id": id}`, records it and updates the score. |

Each correct answer is worth 100 points. A question can be answered only once per session. Session responses include `answered_questions`, `total_questions`, `score` and `percentage`. The session completes automatically when all active questions have been answered.

### Admin API

Base URL: `/api/admin/`. All routes require authentication via `Authorization: Bearer <access_token>`. Each method also requires the permission shown; superusers can perform all operations.

| Method | Endpoint | Required permission | Description |
|---|---|---|---|
| GET | `/api/admin/access/` | Authenticated user | Returns the user's name, `is_staff`, `is_superuser` and assignable admin permissions. |
| GET | `/api/admin/permissions/` | `auth.add_user` or `auth.change_user` | Lists permissions assignable to admin users. |
| GET | `/api/admin/users/` | `auth.view_user` | Lists users with `is_staff` and `is_superuser` as separate fields. Accepts `limit` (default 50, max 100), `offset` (default 0), `q` (search by username/e-mail) and `is_active` (`true`/`false`). |
| POST | `/api/admin/users/` | `auth.add_user` | Creates an admin user with the given permissions. |
| GET | `/api/admin/users/{user_id}/` | `auth.view_user` | Retrieves a user. |
| PATCH | `/api/admin/users/{user_id}/` | `auth.change_user` | Partially updates user data or permissions. |
| DELETE | `/api/admin/users/{user_id}/` | `auth.delete_user` | Blocks the user (`is_active=false`); does not delete the account. |
| GET | `/api/admin/maps/` | `game.view_geolocation` | Lists locations with their images. |
| POST | `/api/admin/maps/` | `game.add_geolocation` | Creates a location. |
| GET | `/api/admin/maps/{map_id}/` | `game.view_geolocation` | Retrieves a location and its images. |
| PATCH | `/api/admin/maps/{map_id}/` | `game.change_geolocation` | Partially updates a location. |
| DELETE | `/api/admin/maps/{map_id}/` | `game.delete_geolocation` | Deactivates a location; not deleted from the database. |
| GET | `/api/admin/maps/{map_id}/images/` | `game.view_locationimage` | Lists the location's images. |
| POST | `/api/admin/maps/{map_id}/images/` | `game.add_locationimage` | Adds an image to the location. |
| PATCH | `/api/admin/maps/{map_id}/images/{image_id}/` | `game.change_locationimage` | Partially updates an image. |
| DELETE | `/api/admin/maps/{map_id}/images/{image_id}/` | `game.delete_locationimage` | Deactivates the image; not deleted from the database. |
| GET | `/api/admin/quiz/questions/` | `quiz.view_quizquestion` | Lists questions. Accepts `is_active` (`true`/`false`). |
| POST | `/api/admin/quiz/questions/` | `quiz.add_quizquestion` and `quiz.add_quizoption` | Creates a question with its options. |
| GET | `/api/admin/quiz/questions/{question_id}/` | `quiz.view_quizquestion` | Retrieves a question and its options. |
| PATCH | `/api/admin/quiz/questions/{question_id}/` | `quiz.change_quizquestion` and `quiz.change_quizoption` | Partially updates a question and/or its options. |
| DELETE | `/api/admin/quiz/questions/{question_id}/` | `quiz.delete_quizquestion` | Deactivates the question; not deleted from the database. |

### Admin interface routes

| Frontend route | Page |
|---|---|
| `/admin/login` | Admin sign-in with platform credentials. |
| `/admin` | Dashboard. |
| `/admin/users` | User management. |
| `/admin/locations` | Location and image management. |
| `/admin/settings/profile` | Profile settings. |
| `/admin/settings/account` | Account settings. |
| `/admin/settings/appearance` | Theme and appearance. |

---

## 11. Resources

### Official Documentation and References

- [Django documentation](https://docs.djangoproject.com/)
- [Django REST Framework](https://www.django-rest-framework.org/) (TODO: confirm in use)
- [PostgreSQL documentation](https://www.postgresql.org/docs/)
- [React documentation](https://react.dev/)
- [Leaflet](https://leafletjs.com/)
- [Docker documentation](https://docs.docker.com/)
- [Nginx documentation](https://nginx.org/en/docs/)
- [Redis documentation](https://redis.io/docs/) (TODO: confirm in use)
- [Plonkit](https://www.plonkit.net/): Street View coverage reference for Angola
- worldguessr (base project): TODO add repository link

### AI Usage Disclosure

TODO: which AI tools were used, for which tasks (code generation, debugging, architecture, documentation, testing, research), which components were assisted, and how suggestions were reviewed and tested. Only state what the team confirms.

---

## 12. Known Limitations

- The React admin panel still uses local demonstration data and is not connected to the admin API.
- Google Street View is unavailable in Angola, so gameplay uses 2D images instead of panoramas (intentional design decision).
- TODO: other limitations and unfinished features.

---

## 13. License and Credits

- License: TODO (do not state one until confirmed).
- Base project: **worldguessr**, TODO: add author, link and license, and describe what is original work versus inherited code.
- Libraries: Leaflet, Leaflet.SmoothWheelZoom (adapted), Vali, React, Django, PostgreSQL.
- Image credits for the 2D location images: TODO.
