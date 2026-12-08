import { useContext } from "react";
import ActiveSessionContext from "../contexts/ActiveSessionContext";

function useActiveSession() {
    const context = useContext(ActiveSessionContext);
    if (!context) {
        throw new Error(
            "useActiveSession must be used within ActiveSessionProvider"
        );
    }
    return context;
}

export default useActiveSession;
