import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "./useAuth";
import { getGoogleSignInErrorMessage } from "../utils/googleAuthErrors";

export default function useGoogleSignIn() {
    const { loginWithGoogle } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const requestInProgress = useRef(false);

    async function signInWithGoogle(credential) {
        if (requestInProgress.current) return;

        requestInProgress.current = true;
        setIsLoading(true);

        try {
            const session = await loginWithGoogle(credential);
            toast.success(`Bem-vindo, ${session.user.username}.`);
            navigate(location.state?.from?.pathname || "/games", {
                replace: true,
            });
        } catch (error) {
            toast.error(getGoogleSignInErrorMessage(error));
        } finally {
            requestInProgress.current = false;
            setIsLoading(false);
        }
    }

    return { signInWithGoogle, isLoading };
}
