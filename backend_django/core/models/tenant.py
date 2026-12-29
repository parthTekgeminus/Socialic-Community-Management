from django.db import models
from django.db.models import Q

from .base import (
    TimeStampedModel,
    default_branding,
    default_data_schemas,
    default_dependencies,
    default_vector_config,
)


class Community(TimeStampedModel):
    class Kind(models.TextChoices):
        ORGANIZATION = "organization", "Organization"
        INDIVIDUAL = "individual", "Individual"

    class PlanTier(models.TextChoices):
        FREE = "free", "Free"
        PRO = "pro", "Pro"
        ENTERPRISE = "enterprise", "Enterprise"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        PENDING = "pending", "Pending"
        SUSPENDED = "suspended", "Suspended"

    community_id = models.CharField(max_length=64, unique=True)
    slug = models.SlugField(max_length=64, unique=True)
    custom_domain = models.CharField(max_length=255, null=True, blank=True)
    kind = models.CharField(max_length=20, choices=Kind.choices, default=Kind.ORGANIZATION, db_index=True)
    plan_tier = models.CharField(max_length=20, choices=PlanTier.choices, default=PlanTier.FREE)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)

    branding = models.JSONField(default=default_branding)
    dependencies = models.JSONField(default=default_dependencies)
    data_schemas = models.JSONField(default=default_data_schemas)
    feed_config = models.JSONField(default=dict, blank=True)
    vector_config = models.JSONField(default=default_vector_config)

    class Meta:
        db_table = "communities"
        constraints = [
            models.UniqueConstraint(
                fields=["custom_domain"],
                condition=Q(custom_domain__isnull=False) & ~Q(custom_domain=""),
                name="uniq_community_custom_domain",
            ),
        ]
        verbose_name_plural = "Communities"

    def __str__(self) -> str:
        return f"{self.slug} ({self.community_id})"


class CommunityChapter(TimeStampedModel):
    chapter_id = models.CharField(max_length=64, unique=True)
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="chapters")
    region = models.CharField(max_length=120)
    chapter_number = models.IntegerField(null=True, blank=True)
    chapter_name = models.CharField(max_length=160)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "community_chapters"
        constraints = [
            models.UniqueConstraint(
                fields=["community", "region", "chapter_name"],
                name="uniq_chapter_per_community_region",
            ),
        ]
        indexes = [
            models.Index(fields=["community", "chapter_number"]),
        ]
        verbose_name_plural = "Community chapters"

    def __str__(self) -> str:
        return f"{self.community.slug} - {self.chapter_name}"


class Category(TimeStampedModel):
    category_id = models.IntegerField()
    community_id = models.CharField(max_length=64, default="*")
    name = models.CharField(max_length=120)
    sub_categories = models.JSONField(default=list, blank=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "categories"
        verbose_name_plural = "Categories"
        constraints = [
            models.UniqueConstraint(fields=["community_id", "name"], name="uniq_category_per_scope"),
        ]
        indexes = [
            models.Index(fields=["community_id", "sort_order"]),
        ]


class EntityType(TimeStampedModel):
    entity_type_id = models.IntegerField()
    community_id = models.CharField(max_length=64, default="*")
    country = models.CharField(max_length=80)
    types = models.JSONField(default=list, blank=True)

    class Meta:
        db_table = "entity_types"
        constraints = [
            models.UniqueConstraint(fields=["community_id", "country"], name="uniq_entity_type_per_scope"),
        ]
        verbose_name_plural = "EntityTypes"
