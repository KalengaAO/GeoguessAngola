import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    LogOut,
    MapPinned,
    Palette,
    Settings,
    UserRound,
    UsersRound,
} from "lucide-react";
import BrandLogo from "../BrandLogo/BrandLogo";

const mainLinks = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
    {
        to: "/admin/users",
        label: "Utilizadores",
        icon: UsersRound,
        permission: "auth.view_user",
    },
    {
        to: "/admin/locations",
        label: "Localidades",
        icon: MapPinned,
        permission: "game.view_geolocation",
    },
];

const settingsLinks = [
    { to: "/admin/settings/profile", label: "Perfil", icon: UserRound },
    { to: "/admin/settings/account", label: "Conta", icon: Settings },
    {
        to: "/admin/settings/appearance",
        label: "Aparência",
        icon: Palette,
    },
];

function SidebarLink({ to, label, icon: Icon, end = false, onNavigate }) {
    return (
        <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
                `admin-sidebar__link${isActive ? " is-active" : ""}`
            }
        >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
        </NavLink>
    );
}

function AdminSidebar({ isOpen, onNavigate, onLogout, access, user }) {
    const canAccess = (permission) =>
        !permission ||
        access.is_superuser ||
        access.permissions.includes(permission);

    return (
        <aside className={`admin-sidebar${isOpen ? " is-open" : ""}`}>
            <div className="admin-sidebar__brand">
                <BrandLogo
                    to="/admin"
                    compact
                    className="admin-sidebar__logo"
                    onClick={onNavigate}
                />
                <small>Painel de gestão</small>
            </div>

            <nav aria-label="Navegação do painel" className="admin-sidebar__nav">
                <p className="admin-sidebar__section-label">GERAL</p>
                {mainLinks.filter((link) => canAccess(link.permission)).map((link) => (
                    <SidebarLink
                        key={link.to}
                        {...link}
                        onNavigate={onNavigate}
                    />
                ))}

                <p className="admin-sidebar__section-label">DEFINIÇÕES</p>
                {settingsLinks.map((link) => (
                    <SidebarLink
                        key={link.to}
                        {...link}
                        onNavigate={onNavigate}
                    />
                ))}
            </nav>

            <div className="admin-sidebar__user">
                <div className="admin-sidebar__user-profile">
                    <span className="admin-sidebar__avatar" aria-hidden="true">
                        {user?.username?.charAt(0)?.toUpperCase() || "A"}
                    </span>
                    <span className="admin-sidebar__user-info">
                        <strong>{user?.username || "Administrador"}</strong>
                        <small>Gestão da plataforma</small>
                    </span>
                </div>
                <button
                    type="button"
                    className="admin-sidebar__logout"
                    onClick={onLogout}
                >
                    <LogOut size={17} aria-hidden="true" />
                    <span>Terminar sessão</span>
                </button>
            </div>
        </aside>
    );
}

export default AdminSidebar;
