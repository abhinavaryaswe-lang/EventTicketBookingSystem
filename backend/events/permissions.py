from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    message = "Admin access is required to manage events."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and (user.role == "admin" or user.is_superuser))
