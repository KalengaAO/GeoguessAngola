import { Outlet } from "react-router-dom";
import ActiveSessionProvider from "../contexts/ActiveSessionProvider";

function RouteProviders() {
    return (
        <ActiveSessionProvider>
            <Outlet />
        </ActiveSessionProvider>
    );
}

export default RouteProviders;
