import { useState } from "react";
import { Menu, Sun, Moon } from "lucide-react";
import {
    Navigate,
    Outlet,
    useLocation,
    useNavigate,
} from "react-router-dom";
import AdminSidebar from "../components/admin/AdminSidebar";
import { useAuth } from "../hooks/useAuth";
import { useAdminAccess } from "../hooks/useAdminAccess";
import "../styles/admin.css";

const pageTitles = {
    "/admin": "Dashboard",
    "/admin/users": "Utilizadores",
    "/admin/locations": "Localidades",
    "/admin/settings/profile": "Perfil",
    "/admin/settings/account": "Conta",
    "/admin/settings/appearance": "Aparência",
};

function getInitialTheme() {
    return window.localStorage.getItem("admin-theme") || "dark";
}

function AdminLayout() {
    const [theme, setTheme] = useState(getInitialTheme);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isAuthenticated, isLoading, authError, retrySession, logout } =
        useAuth();
    const accessQuery = useAdminAccess(isAuthenticated, user?.username);

    function updateTheme(nextTheme) {
        window.localStorage.setItem("admin-theme", nextTheme);
        setTheme(nextTheme);
    }

    function handleLogout() {
        logout();
        setIsSidebarOpen(false);
        navigate("/admin/login", { replace: true });
    }

    if (isLoading) {
        return <p className="admin-feedback">A carregar a sessão…</p>;
    }

    if (authError) {
        return (
            <section className="admin-feedback" role="alert">
                <p>Não foi possível validar a sessão.</p>
                <button
                    className="admin-button admin-button--secondary"
                    type="button"
                    onClick={() => retrySession()}
                >
                    Tentar novamente
                </button>
            </section>
        );
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/admin/login"
                replace
                state={{ from: location.pathname }}
            />
        );
    }

    if (accessQuery.isPending) {
        return <p className="admin-feedback">A verificar permissões…</p>;
    }

    if (accessQuery.isError) {
        return (
            <section className="admin-feedback" role="alert">
                <p>Não foi possível carregar as permissões administrativas.</p>
                <button
                    className="admin-button admin-button--secondary"
                    type="button"
                    onClick={() => accessQuery.refetch()}
                >
                    Tentar novamente
                </button>
            </section>
        );
    }

    const access = accessQuery.data;
    if (!access.is_superuser && access.permissions.length === 0) {
        return (
            <section className="admin-feedback" role="alert">
                <h1>Acesso não autorizado</h1>
                <p>Esta conta não tem permissões para gerir o painel.</p>
                <button
                    className="admin-button admin-button--secondary"
                    type="button"
                    onClick={handleLogout}
                >
                    Terminar sessão
                </button>
            </section>
        );
    }

    return (
        <div
            className="admin-shell"
            data-theme={theme}
        >
            <AdminSidebar
                isOpen={isSidebarOpen}
                onNavigate={() => setIsSidebarOpen(false)}
                onLogout={handleLogout}
                access={access}
                user={user}
            />
            {isSidebarOpen && (
                <button
                    type="button"
                    className="admin-shell__backdrop"
                    aria-label="Fechar menu"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}
            <div className="admin-shell__main">
                <header className="admin-topbar">
                    <button
                        type="button"
                        className="admin-topbar__menu"
                        aria-label={isSidebarOpen ? "Fechar menu" : "Abrir menu"}
                        onClick={() => setIsSidebarOpen((open) => !open)}
                    >
                        <Menu size={20} aria-hidden="true" />
                    </button>
                    <div className="admin-topbar__title">
                        <span>Painel administrativo</span>
                        <h1>{pageTitles[location.pathname] || "Painel"}</h1>
                    </div>
                    <button
                        type="button"
                        className="admin-topbar__theme"
                        aria-label={
                            theme === "dark"
                                ? "Mudar para tema claro"
                                : "Mudar para tema escuro"
                        }
                        onClick={() =>
                            updateTheme(theme === "dark" ? "light" : "dark")
                        }
                    >
                        {theme === "dark" ? (
                            <Sun size={18} aria-hidden="true" />
                        ) : (
                            <Moon size={18} aria-hidden="true" />
                        )}
                        <span>{theme === "dark" ? "Claro" : "Escuro"}</span>
                    </button>
                </header>
                <main className="admin-content">
                    <Outlet
                        context={{
                            theme,
                            setTheme: updateTheme,
                            access,
                            user,
                        }}
                    />
                </main>
            </div>
        </div>
    );
}

export default AdminLayout;
