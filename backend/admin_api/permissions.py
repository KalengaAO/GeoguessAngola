from rest_framework.permissions import BasePermission


class AdminApiPermission(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated or not user.is_active:
            return False

        required_permission = view.permission_map.get(request.method)
        if required_permission is None:
            return False
        if user.is_superuser:
            return True

        if isinstance(required_permission, tuple):
            return any(user.has_perm(permission) for permission in required_permission)
        if isinstance(required_permission, list):
            return all(user.has_perm(permission) for permission in required_permission)
        return user.has_perm(required_permission)
