"""MongoDB RAG context retriever for brief discovery playbooks & past templates."""

from __future__ import annotations

import re
import time
from typing import List, Optional, Tuple

from ..config import get_settings
from ..database import repo
from ..schemas import AgentStageStatus, RepoReferenceContext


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
    owner_id: str,
    raw_request: str,
    repo_context: Optional[RepoReferenceContext] = None,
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

    enriched_text = raw_request
    if repo_context and repo_context.status == "linked":
        extra = " ".join(
            [
                repo_context.primary_language,
                " ".join(repo_context.topics),
                " ".join(repo_context.detected_stack),
                repo_context.description,
            ]
        )
        enriched_text = f"{raw_request}\n{extra}"

    keywords = _extract_keywords(enriched_text)
    docs = await repo.fetch_rag_docs(
        owner_id=owner_id, keywords=keywords, limit=settings.rag_max_docs
    )
    if repo_context and repo_context.status == "linked":
        docs = list(docs) + [
            {
                "title": f"Reference Repo: {repo_context.repo_slug}",
                "content": (
                    f"Stack: {', '.join(repo_context.detected_stack) or repo_context.primary_language or 'N/A'}. "
                    f"Key files: {', '.join(repo_context.file_paths[:10])}. "
                    f"README: {repo_context.readme_excerpt[:300]}"
                ),
            }
        ]
    latency = int((time.perf_counter() - start) * 1000)

    mode = "live" if repo.is_mongo else "fallback"
    source_label = "MongoDB collection" if repo.is_mongo else "In-memory playbook store"
    repo_note = f" + repo ({repo_context.repo_slug})" if repo_context and repo_context.status == "linked" else ""
    return docs, AgentStageStatus(
        stage="rag_retriever",
        label="MongoDB RAG",
        mode=mode,
        status="ok",
        latency_ms=latency,
        detail=f"Retrieved {len(docs)} playbooks from {source_label}{repo_note}",
    )
