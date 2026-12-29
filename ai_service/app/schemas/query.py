from pydantic import BaseModel, Field


class ParsedQuery(BaseModel):
    """Structured search intent extracted strictly against real DB facets."""

    semantic_query: str = Field(
        description="Core topic/product/service phrase with city names and filler words removed."
    )
    city: str | None = Field(
        default=None,
        description="Exact city name ONLY from the allowed cities list, else null.",
    )
    category: str | None = Field(
        default=None,
        description="Exact category name ONLY from the allowed categories list, else null.",
    )
    verified_only: bool = Field(
        default=False,
        description="True only if the user explicitly asks for verified/certified members.",
    )


class GroundedOverview(BaseModel):
    """Structured summary + relevance filter produced from candidate listings."""

    summary: str = Field(
        description="Concise 2-4 sentence answer using ONLY the relevant listings, cited as [1], [2], etc."
    )
    relevant_indices: list[int] = Field(
        description="1-based indices of ONLY the listings that genuinely match the user's request."
    )
