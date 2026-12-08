import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import { Outlet, useBlocker } from "react-router-dom";
import { toast } from "sonner";
import ActiveSessionContext from "./ActiveSessionContext";
import { getApiErrorMessage } from "../utils/apiErrors";
import "./ActiveSessionProvider.css";

function ActiveSessionProvider({ children }) {
    const [activeSession, setActiveSession] = useState(null);
    const [isLeaving, setIsLeaving] = useState(false);
    const activeSessionRef = useRef(null);
    const cancelButtonRef = useRef(null);
    const leaveButtonRef = useRef(null);
    const blocker = useBlocker(
        useCallback(
            ({ currentLocation, nextLocation }) =>
                Boolean(
                    activeSessionRef.current &&
                        (currentLocation.pathname !== nextLocation.pathname ||
                            currentLocation.search !== nextLocation.search ||
                            currentLocation.hash !== nextLocation.hash)
                ),
            []
        )
    );

    const registerActiveSession = useCallback((session) => {
        activeSessionRef.current = session;
        setActiveSession(session);
    }, []);

    const clearActiveSession = useCallback((sessionId) => {
        if (
            !sessionId ||
            activeSessionRef.current?.id === sessionId
        ) {
            activeSessionRef.current = null;
            setActiveSession(null);
        }
    }, []);

    const abandonActiveSession = useCallback(async () => {
        const session = activeSessionRef.current;
        if (!session) return;

        await session.abandon();
        clearActiveSession(session.id);
    }, [clearActiveSession]);

    useEffect(() => {
        if (blocker.state !== "blocked") return undefined;

        cancelButtonRef.current?.focus();
        function handleKeyDown(event) {
            if (event.key === "Escape" && !isLeaving) {
                blocker.reset();
                return;
            }

            if (event.key === "Tab") {
                if (
                    event.shiftKey &&
                    document.activeElement === cancelButtonRef.current
                ) {
                    event.preventDefault();
                    leaveButtonRef.current?.focus();
                } else if (
                    !event.shiftKey &&
                    document.activeElement === leaveButtonRef.current
                ) {
                    event.preventDefault();
                    cancelButtonRef.current?.focus();
                }
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [blocker, isLeaving]);

    async function confirmAbandon() {
        if (isLeaving) return;
        setIsLeaving(true);
        const session = activeSessionRef.current;

        try {
            if (session) {
                await session.abandon();
                clearActiveSession(session.id);
            }
            blocker.proceed();
        } catch (error) {
            toast.error(
                getApiErrorMessage(
                    error,
                    session?.failureMessage ||
                        "Não foi possível abandonar a sessão. Continuas na partida."
                )
            );
            blocker.reset();
        } finally {
            setIsLeaving(false);
        }
    }

    const contextValue = {
        activeSession,
        registerActiveSession,
        clearActiveSession,
        abandonActiveSession,
    };

    return (
        <ActiveSessionContext.Provider value={contextValue}>
            {children ?? <Outlet />}
            {blocker.state === "blocked" && (
                <div className="active-session-dialog-backdrop">
                    <section
                        aria-labelledby="active-session-dialog-title"
                        aria-describedby="active-session-dialog-description"
                        aria-modal="true"
                        className="active-session-dialog"
                        role="alertdialog"
                        aria-busy={isLeaving}
                    >
                        <h2 id="active-session-dialog-title">
                            Queres abandonar esta sessão?
                        </h2>
                        <p id="active-session-dialog-description">
                            {activeSession?.confirmationMessage ||
                                "A sessão actual será terminada antes de saíres."}
                        </p>
                        <div className="active-session-dialog__actions">
                            <button
                                ref={cancelButtonRef}
                                type="button"
                                className="active-session-dialog__stay"
                                disabled={isLeaving}
                                onClick={() => blocker.reset()}
                            >
                                Continuar a jogar
                            </button>
                            <button
                                ref={leaveButtonRef}
                                type="button"
                                className="active-session-dialog__leave"
                                disabled={isLeaving}
                                onClick={confirmAbandon}
                            >
                                {isLeaving
                                    ? "A terminar..."
                                    : "Abandonar e sair"}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </ActiveSessionContext.Provider>
    );
}

export default ActiveSessionProvider;
