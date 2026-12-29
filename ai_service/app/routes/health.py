from fastapi import APIRouter

from app.core.config import settings

router = APIRouter()


@router.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "socialic-ai-service",
        "embeddingModel": settings.embedding_model,
        "embeddingDim": settings.embedding_dim,
        "summaryModel": settings.summary_model,
        "geminiConfigured": bool(settings.gemini_api_key),
    }
