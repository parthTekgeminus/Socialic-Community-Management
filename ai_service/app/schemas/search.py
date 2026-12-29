from typing import Any
from pydantic import BaseModel, Field
from app.core.config import settings


class IndexBusinessRequest(BaseModel):
    communityId: str = Field(min_length=1)
    businessId: str = Field(min_length=1)


class SearchRequest(BaseModel):
    communityId: str = Field(min_length=1)
    query: str = Field(min_length=1, max_length=240)
    category: str | None = None
    city: str | None = None
    topK: int = Field(default=settings.default_top_k, ge=1, le=20)
    includeOverview: bool = True

class OverviewRequest(BaseModel):
    communityId: str = Field(min_length=1)
    query: str = Field(min_length=1, max_length=240)
    results: list[dict[str, Any]] = Field(default_factory=list, max_length=20)
