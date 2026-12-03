import { useEffect, useRef, useState } from "react";
import "./GoogleSignInButton.css";

const GOOGLE_SCRIPT_ID = "google-identity-services";
let configuredClientId = null;
let activeCredentialCallback = null;

function GoogleSignInButton({
    onCredential,
    disabled = false,
    text = "signin_with",
}) {
    const buttonRef = useRef(null);
    const onCredentialRef = useRef(onCredential);
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
    const [status, setStatus] = useState(
        clientId ? "loading" : "missing-client-id"
    );

    useEffect(() => {
        onCredentialRef.current = onCredential;
    }, [onCredential]);

    useEffect(() => {
        let cancelled = false;
        let componentCredentialCallback = null;
        const container = buttonRef.current;

        if (!clientId) {
            return undefined;
        }

        function renderButton() {
            if (cancelled || !container) return;

            const googleIdentity = window.google?.accounts?.id;
            if (!googleIdentity) {
                setStatus("load-error");
                return;
            }

            componentCredentialCallback = (response) => {
                if (response?.credential) {
                    onCredentialRef.current(response.credential);
                } else {
                    setStatus("credential-error");
                }
            };
            activeCredentialCallback = componentCredentialCallback;

            if (configuredClientId !== clientId) {
                googleIdentity.initialize({
                    client_id: clientId,
                    callback: (response) => {
                        activeCredentialCallback?.(response);
                    },
                });
                configuredClientId = clientId;
            }

            googleIdentity.renderButton(container, {
                theme: "outline",
                size: "large",
                shape: "rectangular",
                text,
                width: Math.round(container.clientWidth || 320),
            });
            setStatus("ready");
        }

        function handleScriptError() {
            if (!cancelled) setStatus("load-error");
        }

        if (window.google?.accounts?.id) {
            renderButton();
            return () => {
                cancelled = true;
                if (activeCredentialCallback === componentCredentialCallback) {
                    activeCredentialCallback = null;
                }
            };
        }

        let script = document.getElementById(GOOGLE_SCRIPT_ID);
        const shouldAppendScript = !script;

        if (!script) {
            script = document.createElement("script");
            script.id = GOOGLE_SCRIPT_ID;
            script.src = "https://accounts.google.com/gsi/client";
            script.async = true;
            script.defer = true;
        }

        script.addEventListener("load", renderButton);
        script.addEventListener("error", handleScriptError);
        if (shouldAppendScript) document.head.appendChild(script);

        return () => {
            cancelled = true;
            if (activeCredentialCallback === componentCredentialCallback) {
                activeCredentialCallback = null;
            }
            script.removeEventListener("load", renderButton);
            script.removeEventListener("error", handleScriptError);
        };
    }, [clientId, text]);

    return (
        <div className="google-sign-in">
            {status === "loading" && (
                <p className="google-sign-in__message" role="status">
                    A carregar o botão Google...
                </p>
            )}
            {status === "missing-client-id" && (
                <p className="google-sign-in__message" role="status">
                    O início de sessão Google não está configurado neste ambiente.
                </p>
            )}
            {status === "load-error" && (
                <p className="google-sign-in__message" role="alert">
                    Não foi possível carregar o serviço Google. Verifica a ligação
                    e tenta novamente.
                </p>
            )}
            {status === "credential-error" && (
                <p className="google-sign-in__message" role="alert">
                    O Google não devolveu uma credencial válida. Tenta novamente.
                </p>
            )}
            <div
                className={`google-sign-in__button${disabled ? " is-disabled" : ""}`}
                ref={buttonRef}
                aria-disabled={disabled}
                aria-busy={status === "loading"}
            />
        </div>
    );
}

export default GoogleSignInButton;
