
import { createBrowserRouter, Navigate } from "react-router-dom";

import HomePage from "../pages/public/HomePage";
import LegalPage from "../pages/public/LegalPage";
import NotFoundPage from "../pages/public/NotFoundPage";
import AdminLayout from "../layouts/AdminLayout";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";
import AdminLocationsPage from "../pages/admin/AdminLocationsPage";
import AdminSettingsProfilePage from "../pages/admin/AdminSettingsProfilePage";
import AdminSettingsAccountPage from "../pages/admin/AdminSettingsAccountPage";
import AdminSettingsAppearancePage from "../pages/admin/AdminSettingsAppearancePage";
import AdminLoginPage from "../pages/admin/AdminLoginPage";
import AdminPermissionRoute from "../components/admin/AdminPermissionRoute";
import AuthenticatedLayout from "../components/AuthenticatedLayout/AuthenticatedLayout";
import GamesPage from "../pages/private/GamesPage";
import LeaderboardPage from "../pages/private/LeaderboardPage";
import SettingsPage from "../pages/private/SettingsPage";
import ProfilePage from "../pages/private/ProfilePage";
import GamePage from "../pages/private/GamePage";
import QuizPage from "../pages/private/QuizPage";
import MultiplayerPage from "../pages/private/MultiplayerPage";

import PrivateRoute from "./PrivateRoute";
import PublicRoute from "./PublicRoute";
import RouteProviders from "./RouteProviders";

const router = createBrowserRouter([
    {
        element: <RouteProviders />,
        children: [
            {
                path: "/",
                element: (
                    <PublicRoute>
                        <HomePage />
                    </PublicRoute>
                ),
            },
            {
                path: "/login",
                element: (
                    <PublicRoute>
                        <HomePage />
                    </PublicRoute>
                ),
            },
            {
                path: "/register",
                element: (
                    <PublicRoute>
                        <HomePage />
                    </PublicRoute>
                ),
            },
            {
                path: "/privacy-policy",
                element: <LegalPage documentType="privacy" />,
            },
            {
                path: "/terms-of-service",
                element: <LegalPage documentType="terms" />,
            },
            {
                element: <PrivateRoute />,
                children: [
                    {
                        element: <AuthenticatedLayout />,
                        children: [
                            {
                                path: "/dashboard",
                                element: <Navigate to="/games" replace />,
                            },
                            { path: "/games", element: <GamesPage /> },
                            {
                                path: "/leaderboard",
                                element: <LeaderboardPage />,
                            },
                            { path: "/settings", element: <SettingsPage /> },
                            { path: "/profile", element: <ProfilePage /> },
                            {
                                path: "/game/:sessionId",
                                element: <GamePage />,
                            },
                            {
                                path: "/quiz/:sessionId",
                                element: <QuizPage />,
                            },
                            {
                                path: "/multiplayer/:roomCode",
                                element: <MultiplayerPage />,
                            },
                        ],
                    },
                ],
            },
            { path: "/admin/login", element: <AdminLoginPage /> },
            {
                path: "/admin",
                element: <AdminLayout />,
                children: [
                    { index: true, element: <AdminDashboardPage /> },
                    {
                        path: "users",
                        element: (
                            <AdminPermissionRoute permissions={["auth.view_user"]}>
                                <AdminUsersPage />
                            </AdminPermissionRoute>
                        ),
                    },
                    {
                        path: "locations",
                        element: (
                            <AdminPermissionRoute
                                permissions={["game.view_geolocation"]}
                            >
                                <AdminLocationsPage />
                            </AdminPermissionRoute>
                        ),
                    },
                    {
                        path: "settings/profile",
                        element: <AdminSettingsProfilePage />,
                    },
                    {
                        path: "settings/account",
                        element: <AdminSettingsAccountPage />,
                    },
                    {
                        path: "settings/appearance",
                        element: <AdminSettingsAppearancePage />,
                    },
                ],
            },
            { path: "*", element: <NotFoundPage /> },
        ],
    },
]);

export default router;
