"""BERT classifier stage for requirement category & certainty triage.

Supports three modes cleanly:
1. Remote HTTP endpoint (BERT_CLASSIFIER_ENDPOINT)
2. Local HuggingFace Transformers pipeline (ENABLE_BERT=true)
3. Fast deterministic keyword-calibrated fallback (zero extra GPU/model download required)
"""

from __future__ import annotations

import logging
import time
from typing import Dict, List, Tuple

import httpx

from ..config import get_settings
from ..schemas import AgentStageStatus, RequirementCategory

logger = logging.getLogger(__name__)

_CATEGORY_LEXICON: Dict[RequirementCategory, List[str]] = {
    RequirementCategory.TIMELINE: [
        "deadline", "launch", "week", "month", "asap", "urgent", "by ", "q1", "q2", "q3", "q4",
        "timeline", "schedule", "go live", "go-live", "next monday", "friday", "rush", "immediately",
    ],
    RequirementCategory.BUDGET: [
        "budget", "$", "usd", "eur", "inr", "gbp", "cost", "price", "affordable", "cheap",
        "under ", "max ", "spend", "investment", "retainer", "fixed fee", "cap",
    ],
    RequirementCategory.AUDIENCE: [
        "users", "customers", "audience", "clients", "b2b", "b2c", "teams", "students",
        "patients", "merchants", "admins", "founders", "buyers", "target", "for ",
    ],
    RequirementCategory.DESIGN: [
        "modern", "premium", "clean", "simple", "minimal", "sleek", "brand", "logo", "theme",
        "dark mode", "responsive", "mobile-first", "ui", "ux", "design", "luxury", "figma", "aesthetic",
    ],
    RequirementCategory.INTEGRATION: [
        "stripe", "paypal", "crm", "erp", "hubspot", "salesforce", "slack", "api", "webhook",
        "zapier", "sso", "oauth", "clerk", "auth0", "google", "shopify", "wordpress", "sync",
        "integrate", "integration", "payment",
    ],
    RequirementCategory.COMPLIANCE: [
        "gdpr", "hipaa", "soc2", "soc 2", "pci", "accessibility", "wcag", "security",
        "privacy", "encryption", "audit", "compliance", "legal", "terms",
    ],
    RequirementCategory.CONTENT: [
        "copy", "copywriting", "content", "photos", "video", "assets", "blog", "seo",
        "translations", "multi-language", "multilingual", "cms",
    ],
    RequirementCategory.SUCCESS_METRICS: [
        "kpi", "metric", "conversion", "growth", "retention", "revenue", "target", "success",
        "measure", "analytics", "tracking", "roi",
    ],
    RequirementCategory.TECHNICAL: [
        "react", "next", "nextjs", "vue", "python", "fastapi", "node", "django", "mongodb",
        "postgres", "aws", "vercel", "cloud", "ios", "android", "flutter", "hosting", "database",
    ],
    RequirementCategory.OBJECTIVE: [
        "need a", "want to", "build a", "looking for", "goal", "objective", "redesign",
        "replace", "launch a", "create a", "platform", "website", "app", "portal", "marketplace",
    ],
    RequirementCategory.FUNCTIONAL: [
        "login", "signup", "dashboard", "checkout", "cart", "search", "filter", "booking",
        "calendar", "chat", "notification", "email", "export", "pdf", "upload", "admin",
        "role", "billing", "subscription", "report", "analytics", "review",
    ],
}

_CERTAINTY_HEDGES = [
    "maybe", "perhaps", "might", "possibly", "probably", "not sure", "tbd", "to be decided",
    "something like", "similar to", "roughly", "around", "kind of", "sort of", "or something",
    "we'll see", "later", "ideally", "hopefully", "asap", "modern", "premium", "simple",
    "clean", "flexible", "scalable", "nice", "professional", "etc",
]


class BertClassifierService:
    """Classifies request clauses into brief categories + certainty signals."""

    def __init__(self) -> None:
        self._hf_pipeline = None
        self._hf_attempted = False

    def _try_load_local_bert(self, model_name: str) -> bool:
        if self._hf_attempted:
            return self._hf_pipeline is not None
        self._hf_attempted = True
        try:
            from transformers import pipeline  # type: ignore

            self._hf_pipeline = pipeline(
                "zero-shot-classification",
                model=model_name,
            )
            logger.info("Loaded local BERT classifier pipeline: %s", model_name)
            return True
        except Exception as exc:
            logger.info("Local BERT pipeline unavailable (%s); using calibrated fallback.", exc)
            self._hf_pipeline = None
            return False

    async def classify_clauses(
        self, clauses: List[str]
    ) -> Tuple[List[Dict[str, object]], AgentStageStatus]:
        start = time.perf_counter()
        settings = get_settings()

        # Mode 1: remote BERT inference endpoint
        if settings.bert_classifier_endpoint.strip():
            try:
                async with httpx.AsyncClient(timeout=8.0) as client:
                    resp = await client.post(
                        settings.bert_classifier_endpoint,
                        json={"texts": clauses},
                    )
                    resp.raise_for_status()
                    data = resp.json()
                    predictions = data.get("predictions", [])
                    latency = int((time.perf_counter() - start) * 1000)
                    return predictions, AgentStageStatus(
                        stage="bert_classifier",
                        label="BERT Classifier",
                        mode="live",
                        status="ok",
                        latency_ms=latency,
                        detail=f"Remote endpoint classified {len(clauses)} clauses",
                    )
            except Exception as exc:
                logger.warning("Remote BERT endpoint failed (%s); falling back.", exc)

        # Mode 2: local HuggingFace transformers BERT model
        if settings.enable_bert and self._try_load_local_bert(settings.bert_model_name):
            labels = [c.value for c in RequirementCategory]
            preds: List[Dict[str, object]] = []
            try:
                for clause in clauses:
                    out = self._hf_pipeline(clause, candidate_labels=labels)
                    top_label = out["labels"][0]
                    top_score = float(out["scores"][0])
                    hedged = any(h in clause.lower() for h in _CERTAINTY_HEDGES)
                    preds.append(
                        {
                            "category": top_label,
                            "confidence": round(top_score, 2),
                            "hedged": hedged,
                            "label": f"{top_label}:{'unclear' if hedged else 'signal'}",
                        }
                    )
                latency = int((time.perf_counter() - start) * 1000)
                return preds, AgentStageStatus(
                    stage="bert_classifier",
                    label="BERT Classifier",
                    mode="live",
                    status="ok",
                    latency_ms=latency,
                    detail=f"{settings.bert_model_name} classified {len(clauses)} clauses",
                )
            except Exception as exc:
                logger.warning("Local BERT inference error (%s); falling back.", exc)

        # Mode 3: deterministic calibrated fallback
        preds = [self._heuristic_classify(c) for c in clauses]
        latency = int((time.perf_counter() - start) * 1000)
        return preds, AgentStageStatus(
            stage="bert_classifier",
            label="BERT Classifier",
            mode="fallback",
            status="ok",
            latency_ms=latency,
            detail=f"Calibrated lexical fallback ({len(clauses)} clauses triaged)",
        )

    def _heuristic_classify(self, clause: str) -> Dict[str, object]:
        lower = clause.lower()
        best_cat = RequirementCategory.SCOPE
        best_hits = 0

        for category, keywords in _CATEGORY_LEXICON.items():
            hits = sum(1 for kw in keywords if kw in lower)
            if hits > best_hits:
                best_hits = hits
                best_cat = category

        hedged = any(h in lower for h in _CERTAINTY_HEDGES)
        confidence = min(0.94, 0.52 + best_hits * 0.14) if best_hits > 0 else 0.45
        if hedged:
            confidence = max(0.35, confidence - 0.12)

        return {
            "category": best_cat.value,
            "confidence": round(confidence, 2),
            "hedged": hedged,
            "label": f"{best_cat.value}:{'unclear' if hedged else 'signal'}",
        }


bert_classifier = BertClassifierService()
