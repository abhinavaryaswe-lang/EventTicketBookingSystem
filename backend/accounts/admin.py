from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class EventUserAdmin(UserAdmin):
    list_display = ("username", "phone_number", "role", "is_active", "is_staff")
    list_filter = ("role", "is_active", "is_staff")
    search_fields = ("username", "phone_number")
    fieldsets = UserAdmin.fieldsets + (("Event account", {"fields": ("phone_number", "role")} ),)
    add_fieldsets = UserAdmin.add_fieldsets + (("Event account", {"fields": ("phone_number", "role")} ),)
