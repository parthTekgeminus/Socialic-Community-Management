from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVectorField
from django.db import models
from django.db.models import Q
from pgvector.django import HnswIndex, VectorField

from .base import EMBEDDING_DIM, TimeStampedModel
from .tenant import Community


class Business(TimeStampedModel):
    class ListedVia(models.TextChoices):
        SELF = "self", "Self"
        COMMUNITY_ADMIN = "community_admin", "Community Admin"
        PHONEBOOK_IMPORT = "phonebook_import", "Phonebook Import"

    class ClaimStatus(models.TextChoices):
        CLAIMED = "claimed", "Claimed"
        UNCLAIMED = "unclaimed", "Unclaimed"

    class PublicationStatus(models.TextChoices):
        PENDING_REVIEW = "pending_review", "Pending Review"
        PUBLISHED = "published", "Published"

    business_id = models.CharField(max_length=64, unique=True)
    community = models.ForeignKey(
        Community, on_delete=models.CASCADE, related_name="businesses")
    owner_uid = models.CharField(
        max_length=64, null=True, blank=True, db_index=True)
    listed_by_uid = models.CharField(max_length=64, null=True, blank=True)
    listed_via = models.CharField(
        max_length=24, choices=ListedVia.choices, default=ListedVia.SELF)
    referred_by_uid = models.CharField(max_length=64, null=True, blank=True)
    claim_status = models.CharField(
        max_length=16, choices=ClaimStatus.choices, default=ClaimStatus.CLAIMED)
    claimed_at = models.DateTimeField(null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    # The name an admin last checked. Only set while a new name waits for a check.
    verified_name = models.CharField(max_length=200, blank=True, default="")
    publication_status = models.CharField(
        max_length=20, choices=PublicationStatus.choices, default=PublicationStatus.PUBLISHED
    )

    business_name = models.CharField(max_length=200)
    category = models.CharField(max_length=120)
    sub_category = models.CharField(max_length=120, blank=True, default="")
    entity_type = models.CharField(max_length=120)
    tagline = models.CharField(max_length=240, blank=True, default="")
    description = models.TextField(blank=True, default="")
    logo_url = models.URLField(max_length=500, blank=True, default="")
    website_url = models.URLField(max_length=500, blank=True, default="")

    specialities = models.JSONField(default=list, blank=True)
    keywords = models.JSONField(default=list, blank=True)
    hide_owner_info = models.BooleanField(default=False)
    owner_contact = models.JSONField(default=dict)
    phones = models.JSONField(default=list, blank=True)
    emails = models.JSONField(default=list, blank=True)
    addresses = models.JSONField(default=list, blank=True)
    primary_city = models.CharField(max_length=100, blank=True, default="")
    custom_fields = models.JSONField(default=dict, blank=True)

    embedding = VectorField(dimensions=EMBEDDING_DIM, null=True, blank=True)
    search_vector = SearchVectorField(null=True, blank=True)

    class Meta:
        db_table = "businesses"
        indexes = [
            models.Index(
                fields=["community", "publication_status", "-is_verified", "business_name"]),
            models.Index(fields=["community", "owner_uid"]),
            models.Index(
                fields=["community", "claim_status", "listed_by_uid"]),
            models.Index(fields=["community", "category", "primary_city"]),
            GinIndex(fields=["search_vector"], name="biz_search_vec_gin"),
            HnswIndex(
                name="biz_embedding_hnsw",
                fields=["embedding"],
                m=16,
                ef_construction=64,
                opclasses=["vector_cosine_ops"],
            ),
        ]
        verbose_name_plural = "Businesses"

    def __str__(self) -> str:
        return f"{self.business_name} ({self.business_id})"


class Contact(TimeStampedModel):
    class Visibility(models.TextChoices):
        PRIVATE = "private", "Private"
        COMMUNITY_INVITED = "community_invited", "Community Invited"

    contact_id = models.CharField(max_length=64, unique=True)
    community = models.ForeignKey(
        Community, on_delete=models.CASCADE, related_name="contacts")
    owner_uid = models.CharField(max_length=64)
    is_external_business = models.BooleanField(default=True)
    linked_business_id = models.CharField(max_length=64, null=True, blank=True)

    full_name = models.CharField(max_length=180)
    designation = models.CharField(max_length=120, blank=True, default="")
    company_name = models.CharField(max_length=200, blank=True, default="")
    primary_phone = models.CharField(max_length=20, null=True, blank=True)
    phones = models.JSONField(default=list, blank=True)
    emails = models.JSONField(default=list, blank=True)
    website_url = models.URLField(max_length=500, blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="")
    category = models.CharField(max_length=120, blank=True, default="")
    card_front_url = models.URLField(max_length=500, blank=True, default="")
    card_back_url = models.URLField(max_length=500, blank=True, default="")
    logo_url = models.URLField(max_length=500, blank=True, default="")
    bizscan_job_id = models.CharField(max_length=64, blank=True, default="")
    met_at = models.CharField(max_length=160, blank=True, default="")
    met_date = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True, default="")
    tags = models.JSONField(default=list, blank=True)
    recent_interactions = models.JSONField(default=list, blank=True)
    visibility = models.CharField(
        max_length=24, choices=Visibility.choices, default=Visibility.PRIVATE)
    custom_fields = models.JSONField(default=dict, blank=True)
    embedding = VectorField(dimensions=EMBEDDING_DIM, null=True, blank=True)

    class Meta:
        db_table = "contacts"
        constraints = [
            models.UniqueConstraint(
                fields=["community", "owner_uid", "primary_phone"],
                condition=Q(primary_phone__isnull=False) & ~Q(
                    primary_phone=""),
                name="uniq_contact_phone_per_owner",
            ),
        ]
        indexes = [
            models.Index(fields=["community", "owner_uid", "-met_date"]),
            models.Index(fields=["community", "linked_business_id"]),
        ]
        verbose_name_plural = "Contacts"

    def __str__(self) -> str:
        return f"{self.full_name} ({self.contact_id})"
