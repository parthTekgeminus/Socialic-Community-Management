from django.db import models
from django.db.models import Q

from .base import TimeStampedModel
from .tenant import Community, CommunityChapter


class Account(TimeStampedModel):
    """Global person identity across communities (Phase 2-ready)."""

    phone = models.CharField(max_length=20, unique=True)
    email = models.EmailField(null=True, blank=True)
    first_name = models.CharField(max_length=100, default="")
    middle_name = models.CharField(max_length=100, blank=True, default="")
    last_name = models.CharField(max_length=100, default="")
    is_verified = models.BooleanField(default=False)

    class Meta:
        db_table = "accounts"
        verbose_name_plural = "Accounts"

    def __str__(self) -> str:
        return self.phone


class Membership(TimeStampedModel):
    class Role(models.TextChoices):
        MEMBER = "member", "Member"
        COMMUNITY_ADMIN = "community_admin", "Community Admin"
        SUPER_ADMIN = "super_admin", "Super Admin"

    uid = models.CharField(max_length=64, unique=True)
    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name="memberships")
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="memberships")
    alternate_phone = models.CharField(max_length=20, blank=True, default="")
    email = models.EmailField(null=True, blank=True)
    designation = models.CharField(max_length=120, blank=True, default="")
    employer = models.CharField(max_length=160, blank=True, default="")
    chapter = models.ForeignKey(
        CommunityChapter, on_delete=models.SET_NULL, null=True, blank=True, related_name="members"
    )
    role = models.CharField(max_length=24, choices=Role.choices, default=Role.MEMBER)
    is_verified = models.BooleanField(default=False)
    is_profile_submitted = models.BooleanField(default=False)
    is_business_submitted = models.BooleanField(default=False)
    custom_fields = models.JSONField(default=dict, blank=True)
    external_refs = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "memberships"
        constraints = [
            models.UniqueConstraint(fields=["account", "community"], name="uniq_account_community"),
            models.UniqueConstraint(
                fields=["community", "email"],
                condition=Q(email__isnull=False) & ~Q(email=""),
                name="uniq_membership_email_per_community",
            ),
        ]
        indexes = [
            models.Index(fields=["community", "chapter"]),
        ]
        verbose_name_plural = "Memberships"

    def __str__(self) -> str:
        return f"{self.uid} @ {self.community.slug}"


class OtpChallenge(models.Model):
    challenge_id = models.CharField(max_length=64, unique=True)
    community = models.ForeignKey(
        Community, on_delete=models.CASCADE, related_name="otp_challenges", null=True, blank=True
    )
    phone = models.CharField(max_length=20)
    purpose = models.CharField(max_length=24, default="login")  # login | claim | platform_signup
    target_business_id = models.CharField(max_length=64, null=True, blank=True)
    otp_hash = models.CharField(max_length=128)
    attempts = models.PositiveSmallIntegerField(default=0)
    used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(db_index=True)

    class Meta:
        db_table = "otp_challenges"
        indexes = [
            models.Index(fields=["community", "phone", "purpose"]),
        ]
        verbose_name_plural = "Otp Challenges"


class RefreshSession(models.Model):
    session_id = models.CharField(max_length=64, unique=True)
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="sessions")
    uid = models.CharField(max_length=64)
    refresh_token_hash = models.CharField(max_length=128, db_index=True)
    user_agent = models.CharField(max_length=300, blank=True, default="")
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    is_revoked = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(db_index=True)

    class Meta:
        db_table = "sessions"
        indexes = [
            models.Index(fields=["community", "uid"]),
        ]
        verbose_name_plural = "Sessions"
