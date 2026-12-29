from django.contrib import admin
from core.models import (
    Account,
    Business,
    Category,
    Community,
    CommunityChapter,
    Contact,
    EntityType,
    Membership,
    OtpChallenge,
    RefreshSession,
)


@admin.register(Community)
class CommunityAdmin(admin.ModelAdmin):
    list_display = ("slug", "community_id", "kind", "plan_tier", "status")
    search_fields = ("slug", "community_id", "custom_domain")


@admin.register(CommunityChapter)
class CommunityChapterAdmin(admin.ModelAdmin):
    list_display = ("chapter_id", "community", "region", "chapter_number", "chapter_name", "is_active")
    list_filter = ("community", "is_active")


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("category_id", "community_id", "name", "sort_order")


@admin.register(EntityType)
class EntityTypeAdmin(admin.ModelAdmin):
    list_display = ("entity_type_id", "community_id", "country")


@admin.register(Account)
class AccountAdmin(admin.ModelAdmin):
    list_display = ("phone", "first_name", "last_name", "email", "is_verified")
    search_fields = ("phone", "email", "first_name", "last_name")


@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ("uid", "account", "community", "role", "is_verified", "is_profile_submitted")
    list_filter = ("community", "role", "is_verified")
    search_fields = ("uid", "account__phone", "email")


@admin.register(Business)
class BusinessAdmin(admin.ModelAdmin):
    list_display = ("business_name", "community", "category", "primary_city", "claim_status", "publication_status", "is_verified")
    list_filter = ("community", "claim_status", "publication_status", "is_verified")
    search_fields = ("business_name", "business_id", "primary_city")


@admin.register(Contact)
class ContactAdmin(admin.ModelAdmin):
    list_display = ("full_name", "company_name", "community", "owner_uid", "city", "linked_business_id")
    list_filter = ("community", "visibility")
    search_fields = ("full_name", "company_name", "primary_phone")


@admin.register(OtpChallenge)
class OtpChallengeAdmin(admin.ModelAdmin):
    list_display = ("challenge_id", "community", "phone", "purpose", "attempts", "used", "expires_at")


@admin.register(RefreshSession)
class RefreshSessionAdmin(admin.ModelAdmin):
    list_display = ("session_id", "community", "uid", "is_revoked", "expires_at")