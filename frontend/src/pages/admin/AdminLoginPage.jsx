import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, KeyRound } from "lucide-react";
import BrandLogo from "../../components/BrandLogo/BrandLogo";
import { useAuth } from "../../hooks/useAuth";
import { useAdminAccess } from "../../hooks/useAdminAccess";
import { useAppForm } from "../../hooks/useAppForm";
import { loginSchema } from "../../schemas/authSchemas";
import { getApiErrorMessage } from "../../utils/apiErrors";
import { adminQueryKeys } from "../../utils/queryKeys";
import { useQueryClient } from "@tanstack/react-query";
import "../../styles/admin.css";

function AdminLoginPage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, isAuthenticated, login } = useAuth();
    const accessQuery = useAdminAccess(isAuthenticated, user?.username);
    const [loginError, setLoginError] = useState("");

    const hasAdminAccess =
        accessQuery.data?.is_superuser ||
        (accessQuery.data?.permissions?.length ?? 0) > 0;

    useEffect(() => {
        if (hasAdminAccess) {
            navigate("/admin", { replace: true });
        }
    }, [hasAdminAccess, navigate]);

    async function handleLogin(credentials) {
        setLoginError("");
        try {
            const session = await login(credentials);
            await queryClient.invalidateQueries({
                queryKey: adminQueryKeys.access(session.user.username),
            });
        } catch (error) {
            const message = getApiErrorMessage(
                error,
                "Não foi possível iniciar sessão.",
            );
            setLoginError(message);
            toast.error(message);
        }
    }

    const { form, handleSubmit, isSubmitting, fieldError } = useAppForm({
        schema: loginSchema,
        defaultValues: { username: "", password: "" },
        onSubmit: handleLogin,
    });

    return (
        <main className="admin-login">
            <section className="admin-login__card">
                <Link to="/" className="admin-login__back">
                    <ArrowLeft size={16} aria-hidden="true" />
                    Voltar ao GeoGuess Angola
                </Link>
                <div className="admin-login__brand">
                    <BrandLogo
                        to="/admin"
                        compact
                        className="admin-login__logo"
                    />
                    <small>Painel administrativo</small>
                </div>
                <form onSubmit={handleSubmit} noValidate>
                    <input
                        className="admin-login__input"
                        type="text"
                        {...form.register("username")}
                        autoComplete="username"
                        aria-label="Nome de acesso do administrador"
                        placeholder="Nome de acesso do administrador"
                        aria-invalid={Boolean(fieldError("username"))}
                    />
                    {fieldError("username") && (
                        <small className="admin-field__error">
                            {fieldError("username")}
                        </small>
                    )}
                    <input
                        className="admin-login__input"
                        type="password"
                        {...form.register("password")}
                        autoComplete="current-password"
                        aria-label="Password"
                        placeholder="Palavra-passe"
                        aria-invalid={Boolean(fieldError("password"))}
                    />
                    {fieldError("password") && (
                        <small className="admin-field__error">
                            {fieldError("password")}
                        </small>
                    )}
                    {loginError && (
                        <p className="admin-form-error" role="alert">
                            {loginError}
                        </p>
                    )}
                    {isAuthenticated &&
                        accessQuery.data &&
                        !hasAdminAccess && (
                            <p className="admin-form-error" role="alert">
                                Esta conta não tem permissões administrativas.
                            </p>
                        )}
                    <button
                        className="admin-button admin-button--primary"
                        type="submit"
                        disabled={isSubmitting}
                    >
                        <KeyRound size={17} aria-hidden="true" />
                        {isSubmitting ? "A entrar…" : "Entrar"}
                    </button>
                </form>
            </section>
        </main>
    );
}

export default AdminLoginPage;
