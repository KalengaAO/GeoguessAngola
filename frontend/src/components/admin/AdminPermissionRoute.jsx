import { Navigate, useOutletContext } from "react-router-dom";

function AdminPermissionRoute({ permissions, children }) {
    const { access } = useOutletContext();

    if (
        access.is_superuser ||
        permissions.some((permission) => access.permissions.includes(permission))
    ) {
        return children;
    }

    return <Navigate to="/admin" replace />;
}

export default AdminPermissionRoute;
