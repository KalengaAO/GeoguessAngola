import { getApiErrorMessage } from "./apiErrors.js";

export function getGoogleSignInErrorMessage(error) {
    switch (error?.response?.status) {
        case 401:
            return "Não foi possível validar a conta Google. Tenta novamente.";
        case 409:
            return "Já existe uma conta com este email. Inicia sessão com o teu nome de utilizador e palavra-passe.";
        case 503:
            return "O início de sessão Google ainda não está configurado no servidor.";
        default:
            return getApiErrorMessage(
                error,
                "Não foi possível iniciar sessão com o Google."
            );
    }
}
