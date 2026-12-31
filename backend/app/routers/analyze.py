"""Analysis endpoint (`POST /api/analyze`) and AI pipeline status telemetry."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import get_current_user
from ..config import get_settings
from ..database import repo
from ..schemas import AnalyzeRequest, AnalyzeResponse, AuthenticatedUser
from ..services.langchain_pipeline import analyze_client_request

router = APIRouter(prefix="/api", tags=["analysis"])


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_request(
    payload: AnalyzeRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> AnalyzeResponse:
    """Run BERT -> MongoDB RAG -> Grounding Validator pipeline."""
    return await analyze_client_request(
        owner_id=user.user_id,
        raw_request=payload.raw_request,
        project_title=payload.project_title,
        repo_url=payload.repo_url,
        repo_branch=payload.repo_branch,
    )


@router.get("/pipeline/status")
async def get_pipeline_status(
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    """Compact runtime telemetry showing configured modes (no secrets exposed)."""
    settings = get_settings()
    return {
        "owner_id": user.user_id,
        "auth_mode": user.auth_mode,
        "database_mode": repo.mode,
        "stages": [
            {
                "stage": "bert_classifier",
                "label": "BERT Classifier",
                "mode": (
                    "live"
                    if settings.bert_classifier_endpoint.strip() or settings.enable_bert
                    else "fallback"
                ),
                "model": settings.bert_model_name if settings.enable_bert else "lexical-calibrated-v2",
            },
            {
                "stage": "rag_retriever",
                "label": "MongoDB RAG",
                "mode": "skipped" if not settings.enable_rag else ("live" if repo.is_mongo else "fallback"),
                "model": "mongodb-playbooks" if repo.is_mongo else "in-memory-playbooks",
            },
            {
                "stage": "grounding_validator",
                "label": "Evidence Validator",
                "mode": "live",
                "model": "exact-substring-span-v1",
            },
        ],
    }
