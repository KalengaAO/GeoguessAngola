import { useEffect, useRef, useState } from "react";
import BrandLogo from "../BrandLogo/BrandLogo";
import FriendsDialog from "./FriendsDialog";
import InviteNotifications from "./InviteNotifications";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import useActiveSession from "../../hooks/useActiveSession";
import { getApiErrorMessage } from "../../utils/apiErrors";
import { toast } from "sonner";
import {
    ChevronDown,
    Clock3,
    FileText,
    LogOut,
    Settings2,
    ShieldCheck,
    UserRound,
} from "lucide-react";
import "./AuthenticatedLayout.css";

function AccountMenu({ user, onLogout, menuId }) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);
    const triggerRef = useRef(null);
    const initial = user?.username?.charAt(0).toUpperCase() || "J";

    useEffect(() => {
        if (!isOpen) return undefined;

        function handlePointerDown(event) {
            if (!containerRef.current?.contains(event.target)) {
                setIsOpen(false);
            }
        }

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        }

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    function closeMenu() {
        setIsOpen(false);
    }

    return (
        <div className="app-shell__account-menu" ref={containerRef}>
            <button
                ref={triggerRef}
                type="button"
                className="app-shell__account-trigger"
                aria-label={`Menu da conta de ${user?.username || "Jogador"}`}
                aria-expanded={isOpen}
                aria-controls={`${menuId}-panel`}
                onClick={() => setIsOpen((open) => !open)}
            >
                <span className="app-shell__avatar" aria-hidden="true">
                    {user?.avatar ? (
                        <img src={user.avatar} alt="" />
                    ) : (
                        initial
                    )}
                </span>
                <span className="app-shell__account-name">
                    {user?.username || "Jogador"}
                </span>
                <ChevronDown
                    className="app-shell__account-chevron"
                    size={16}
                    aria-hidden="true"
                />
            </button>

            {isOpen && (
                <div
                    className="app-shell__account-dropdown"
                    id={`${menuId}-panel`}
                >
                    <div className="app-shell__account-heading">
                        <strong>{user?.username || "Jogador"}</strong>
                        <span>Explorador de Angola</span>
                    </div>
                    <NavLink
                        to="/profile"
                        className="app-shell__account-item"
                        onClick={closeMenu}
                    >
                        <UserRound   size={17} aria-hidden="true" />
                        Perfil
                    </NavLink>
                    <NavLink
                        to="/settings"
                        className="app-shell__account-item"
                        onClick={closeMenu}
                    >
                        <Settings2 size={17} aria-hidden="true" />
                        Configurações
                    </NavLink>
                    <NavLink
                        to="/privacy-policy"
                        className="app-shell__account-item"
                        onClick={closeMenu}
                    >
                        <ShieldCheck size={17} aria-hidden="true" />
                        Política de Privacidade
                    </NavLink>
                    <NavLink
                        to="/terms-of-service"
                        className="app-shell__account-item"
                        onClick={closeMenu}
                    >
                        <FileText size={17} aria-hidden="true" />
                        Termos de Serviço
                    </NavLink>
                    <div className="app-shell__account-divider" />
                    <button
                        type="button"
                        className="app-shell__account-item app-shell__account-item--logout"
                        onClick={onLogout}
                    >
                        <LogOut size={17} aria-hidden="true" />
                        Terminar sessão
                    </button>
                </div>
            )}
        </div>
    );
}

function formatGameTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function GameNavbarStatus({ gameStatus }) {
    const {
        currentRound,
        totalRounds,
        score,
        completed,
    } = gameStatus;

    return (
        <div className="app-shell__game-status">
            <div
                className="app-shell__game-rounds"
                role="group"
                aria-label={`Ronda ${currentRound} de ${totalRounds}`}
            >
                <span>Ronda</span>
                <ol>
                    {Array.from({ length: totalRounds }, (_, index) => {
                        const roundNumber = index + 1;
                        const isComplete = completed || roundNumber < currentRound;
                        const isCurrent = !completed && roundNumber === currentRound;

                        return (
                            <li
                                className={[
                                    "app-shell__game-round",
                                    isComplete ? "is-complete" : "",
                                    isCurrent ? "is-current" : "",
                                ].filter(Boolean).join(" ")}
                                key={roundNumber}
                                aria-current={isCurrent ? "step" : undefined}
                            >
                                {roundNumber}
                            </li>
                        );
                    })}
                </ol>
            </div>
            {Number.isFinite(score) && (
                <div className="app-shell__game-score">
                    <span>Pontos</span>
                    <strong>{score.toLocaleString("pt-PT")}</strong>
                </div>
            )}
        </div>
    );
}

export function GameNavbarTimer({ secondsLeft }) {
    return (
        <span
            className={`app-shell__game-timer${secondsLeft <= 10 ? " is-urgent" : ""}`}
            role="timer"
            aria-label={`Tempo restante: ${secondsLeft} segundos`}
        >
            <Clock3 size={15} aria-hidden="true" />
            {formatGameTime(secondsLeft)}
        </span>
    );
}

export function Navbar({ gameStatus = null, hideSocialActions = false }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { activeSession, abandonActiveSession } = useActiveSession();

    async function handleLogout() {
        if (activeSession) {
            if (!window.confirm("Queres abandonar a sessão antes de terminar sessão?")) {
                return;
            }

            try {
                await abandonActiveSession();
            } catch (error) {
                toast.error(
                    getApiErrorMessage(
                        error,
                        "Não foi possível terminar a sessão de jogo. Continuas na partida."
                    )
                );
                return;
            }
        }

        logout();
        navigate("/", { replace: true });
    }

    return (
        <header
            className={`app-shell__topbar${gameStatus ? " app-shell__topbar--game" : ""}`}
        >
            <BrandLogo to="/games" className="app-shell__brand" compact />
            {gameStatus && <GameNavbarStatus gameStatus={gameStatus} />}
            <div className="app-shell__header-actions">
                {!hideSocialActions && (
                    <>
                        <FriendsDialog />
                        <InviteNotifications />
                    </>
                )}
                {gameStatus && Number.isFinite(gameStatus.secondsLeft) && (
                    <GameNavbarTimer secondsLeft={gameStatus.secondsLeft} />
                )}
                {gameStatus?.onAbandon && (
                    <button
                        type="button"
                        className="app-shell__game-abandon"
                        onClick={gameStatus.onAbandon}
                        disabled={gameStatus.actionDisabled}
                        aria-label={gameStatus.actionLabel}
                    >
                        <LogOut size={15} aria-hidden="true" />
                        <span className="app-shell__game-abandon-label">
                            {gameStatus.actionLabel}
                        </span>
                    </button>
                )}
                <AccountMenu
                    user={user}
                    onLogout={handleLogout}
                    menuId="account-menu"
                />
            </div>
        </header>
    );
}