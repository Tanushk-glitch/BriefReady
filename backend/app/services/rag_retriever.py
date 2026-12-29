"""MongoDB RAG context retriever for brief discovery playbooks & past templates."""

from __future__ import annotations

import re
import time
from typing import List, Tuple

from ..config import get_settings
from ..database import repo
from ..schemas import AgentStageStatus


def _extract_keywords(text: str) -> List[str]:
    words = re.findall(r"[a-zA-Z]{3,}", text.lower())
    stop = {
        "the", "and", "for", "that", "with", "this", "from", "have", "will", "want",
        "need", "also", "just", "very", "like", "into", "more", "some", "your", "our",
        "about", "would", "could", "should", "there", "their", "them", "been", "were",
    }
    seen = set()
    keywords: List[str] = []
    for w in words:
        if w not in stop and w not in seen:
            seen.add(w)
            keywords.append(w)
    return keywords[:30]


async def retrieve_rag_context(
    owner_id: str, raw_request: str
) -> Tuple[List[dict], AgentStageStatus]:
    start = time.perf_counter()
    settings = get_settings()

    if not settings.enable_rag:
        return [], AgentStageStatus(
            stage="rag_retriever",
            label="MongoDB RAG",
            mode="skipped",
            status="idle",
            latency_ms=0,
            detail="Disabled via ENABLE_RAG=false",
        )

    keywords = _extract_keywords(raw_request)
    docs = await repo.fetch_rag_docs(
        owner_id=owner_id, keywords=keywords, limit=settings.rag_max_docs
    )
    latency = int((time.perf_counter() - start) * 1000)

    mode = "live" if repo.is_mongo else "fallback"
    source_label = "MongoDB collection" if repo.is_mongo else "In-memory playbook store"
    return docs, AgentStageStatus(
        stage="rag_retriever",
        label="MongoDB RAG",
        mode=mode,
        status="ok",
        latency_ms=latency,
        detail=f"Retrieved {len(docs)} playbooks from {source_label}",
    )
