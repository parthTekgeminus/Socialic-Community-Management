from django.db import models

EMBEDDING_DIM = 1536


def default_branding() -> dict:
    return {
        "name": "",
        "tagline": "",
        "logoUrl": "",
        "primaryColor": "#3B82F6",
        "accentColor": "#6B7280",
        "typography": "Inter",
        "themeId": "modern-minimal",
    }


def default_dependencies() -> dict:
    return {
        "hasChapters": False,
        "chapterLabel": "",
        "entityTypeSource": "country",
        "requireAdminApproval": False,
        "bizscanEnabled": True,
        "publicDirectory": True,
        "sso": {"enabled": False},
    }


def default_data_schemas() -> dict:
    return {
        "memberFields": [],
        "businessFields": [],
        "contactFields": [],
    }


def default_vector_config() -> dict:
    return {
        "embeddingModel": "gemini-embedding-2",
        "dimensions": EMBEDDING_DIM,
        "includeCustomBusinessFields": [],
        "includeCustomContactFields": [],
    }


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
