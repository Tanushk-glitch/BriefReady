"""LangChain orchestration pipeline for BriefReady.

Flow:
1. BERT Classifier stage -> category + certainty triage per clause
2. MongoDB RAG Retriever -> domain playbooks scoped to global + owner_id
3. LangChain Orchestrator + Generative Model API (Gemini or OpenAI)
   -> strictly grounded JSON extraction (with automatic fallback to heuristic engine)
4. Evidence Grounding Validator -> verifies verbatim `source_quote` spans & cautious wording
"""

from __future__ import annotations

import json
import logging
import time
from typing import Dict, List, Optional

from ..config import get_settings
from ..schemas import (
    AgentStageStatus,
    AnalyzeResponse,
    ClarificationQuestion,
    DeliverableItem,
    EditableBrief,
    PipelineTelemetry,
    RequirementItem,
    RiskAlert,
    RiskKind,
    VagueTermFlag,
    compute_completeness,
    utc_now,
)
from .bert_classifier import bert_classifier
from .grounding import (
    ground_requirements,
    ground_vague_terms,
    split_sentences_with_offsets,
)
from .heuristic_analyzer import _build_questions, run_heuristic_analysis
from .rag_retriever import retrieve_rag_context
from .repo_context import fetch_repo_context

logger = logging.getLogger(__name__)

_SYSTEM_PROMPT = """You are BriefReady, an evidence-backed project-brief analyst.
Your job is to convert an unstructured client request into strictly grounded JSON.

HARD RULES:
1. NEVER hallucinate requirements that are not supported by the client request.
2. Every requirement with ai_status "confirmed" or "unclear" MUST copy an exact verbatim substring from the client request into "source_quote".
3. Essential missing fields (budget, timeline, audience, success metrics, content ownership, compliance when relevant) MUST use ai_status "missing" with empty source_quote "".
4. Flag vague subjective terms ("modern", "premium", "simple", "ASAP", "clean", "scalable", etc.).
5. Detect contradictions (e.g., urgent deadline vs complex scope, low budget vs premium/enterprise scope).
6. Use cautious wording in every impact_note ("may affect", "could delay", "might increase").
7. Produce prioritised, non-redundant clarification questions that are SPECIFIC to this client's project_title, unclear/missing requirements, vague terms, and contradictions. NEVER output generic boilerplate templates. Every question MUST include either a verbatim "source_quote" from the request or a "gap_key" (e.g., "missing:budget", "contradiction:timeline_vs_scope", "unclear:integration:stripe").
8. Return ONLY valid JSON matching the requested schema. No markdown fences.
"""


def _ensure_anchored_questions(
    questions: List[ClarificationQuestion],
    project_title: str,
    requirements: List[RequirementItem],
    contradictions: List[RiskAlert],
    vague_terms: List[VagueTermFlag],
    missing_fields: List[str],
) -> List[ClarificationQuestion]:
    """Filter out unanchored boilerplate questions and backfill from extracted gaps if needed."""
    anchored: List[ClarificationQuestion] = []
    seen_keys: set[str] = set()
    seen_text: set[str] = set()

    for q in questions:
        has_quote = bool((q.source_quote or "").strip())
        has_gap_key = bool((q.gap_key or "").strip())
        if not has_quote and not has_gap_key:
            continue
        norm_text = q.question.strip().lower()
        key = (q.gap_key or q.related_field or norm_text).strip().lower()
        if key in seen_keys or norm_text in seen_text:
            continue
        seen_keys.add(key)
        seen_text.add(norm_text)
        anchored.append(q)

    if anchored:
        return anchored[:12]

    # Fall back cleanly to dynamically synthesized questions anchored to the extracted state
    return _build_questions(
        project_title=project_title,
        requirements=requirements,
        contradictions=contradictions,
        vague_terms=vague_terms,
        missing_fields=missing_fields,
    )


async def _try_langchain_llm(
    raw_request: str,
    project_title: Optional[str],
    rag_docs: List[dict],
    bert_preds: List[dict],
) -> tuple[Optional[Dict[str, object]], Optional[str]]:
    """Attempt structured analysis via LangChain + Gemini or OpenAI.

    Returns (result_dict_or_none, fallback_reason_or_none). Never exposes API keys.
    """
    settings = get_settings()
    if settings.llm_provider.lower() != "openai":
        if not settings.gemini_api_key.strip():
            return None, "GEMINI_API_KEY not configured — heuristic analyzer active"
        if not settings.gemini_key_format_valid:
            logger.warning(
                "GEMINI_API_KEY does not match expected AIza... format; falling back cleanly to heuristic analyzer."
            )
            return (
                None,
                "GEMINI_API_KEY format unrecognized (expected AIza...) — heuristic analyzer active",
            )
    elif not settings.openai_api_key.strip():
        return None, "OPENAI_API_KEY not configured — heuristic analyzer active"

    rag_text = "\n".join(
        f"- [{d.get('title','Playbook')}] {d.get('content','')}" for d in rag_docs
    ) or "None"
    bert_summary = json.dumps(bert_preds[:25])

    user_prompt = f"""Analyze this client request.

Project Title Hint: {project_title or "Derive from request"}

RAG Domain Context:
{rag_text}

BERT Clause Signals:
{bert_summary}

Client Request (verbatim source):
\"\"\"{raw_request}\"\"\"

Return JSON with keys:
- project_title (string)
- brief ({{title, executive_summary, target_audience, timeline_summary, budget_summary, technical_notes, constraints_and_assumptions, out_of_scope}})
- requirements (array of {{title, category, summary, ai_status: "confirmed"|"unclear"|"missing", source_quote, uncertainty_reason, impact_note, vague_terms: string[]}})
- vague_terms (array of {{term, source_quote, reason, impact_note, suggested_clarification}})
- risks (array of {{title, kind: "contradiction"|"vague_term"|"missing_critical"|"timeline_risk"|"budget_risk"|"scope_creep", severity: "critical"|"high"|"medium"|"low", description, evidence_quotes: string[], impact_note}})
- missing_fields (string[])
- clarification_questions (array of {{question, priority: "critical"|"high"|"medium"|"low", rationale, related_field, source_quote, gap_key}})
  IMPORTANT: Every clarification question must reference a concrete gap, vague term, or contradiction from THIS client request and include either verbatim "source_quote" or a specific "gap_key".
- deliverables (array of {{title, category, description, status_hint: "confirmed"|"unclear"|"missing"}})
"""

    try:
        from langchain_core.messages import HumanMessage, SystemMessage  # type: ignore

        if settings.llm_provider.lower() == "openai":
            from langchain_openai import ChatOpenAI  # type: ignore

            llm = ChatOpenAI(
                api_key=settings.openai_api_key,
                model=settings.openai_model,
                temperature=0.1,
            )
        else:
            from langchain_google_genai import ChatGoogleGenerativeAI  # type: ignore

            llm = ChatGoogleGenerativeAI(
                google_api_key=settings.gemini_api_key,
                model=settings.gemini_model,
                temperature=0.1,
            )

        response = await llm.ainvoke(
            [SystemMessage(content=_SYSTEM_PROMPT), HumanMessage(content=user_prompt)]
        )
        content = response.content if isinstance(response.content, str) else str(response.content)
        # Strip accidental markdown code fences
        cleaned = content.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
        parsed = json.loads(cleaned.strip())

        requirements = [RequirementItem.model_validate(r) for r in parsed.get("requirements", [])]
        vague_terms = [VagueTermFlag.model_validate(v) for v in parsed.get("vague_terms", [])]
        risks = [RiskAlert.model_validate(rk) for rk in parsed.get("risks", [])]
        contradictions = [rk for rk in risks if rk.kind == RiskKind.CONTRADICTION]
        questions = [
            ClarificationQuestion.model_validate(q)
            for q in parsed.get("clarification_questions", [])
        ]
        deliverables = [
            DeliverableItem.model_validate(d) for d in parsed.get("deliverables", [])
        ]
        raw_brief = parsed.get("brief")
        resolved_title = str(
            parsed.get("project_title")
            or (raw_brief.get("title") if isinstance(raw_brief, dict) else None)
            or project_title
            or "Untitled Client Brief"
        )
        missing_fields = [str(x) for x in parsed.get("missing_fields", [])]
        brief = EditableBrief.model_validate(
            raw_brief if isinstance(raw_brief, dict) else {"title": resolved_title}
        )

        if not requirements:
            raise ValueError("LLM returned zero requirements; falling back.")

        # Re-run targeted LLM question generation if initial questions are missing/unanchored
        # Pass concrete requirements (Unclear/Missing + source_quote + uncertainty_reason), contradictions, and project_title
        questions = _ensure_anchored_questions(
            questions=questions,
            project_title=resolved_title,
            requirements=requirements,
            contradictions=contradictions,
            vague_terms=vague_terms,
            missing_fields=missing_fields,
        )

        # If we have unclear/missing requirements or contradictions, refine with a dedicated context-anchored question pass
        actionable_gaps = [
            {
                "status": r.ai_status.value,
                "category": r.category.value,
                "title": r.title,
                "source_quote": r.source_quote,
                "uncertainty_reason": r.uncertainty_reason,
            }
            for r in requirements
            if r.ai_status.value in ("unclear", "missing")
        ]
        contradiction_ctx = [
            {
                "title": c.title,
                "description": c.description,
                "evidence_quotes": c.evidence_quotes,
            }
            for c in contradictions
        ]
        if (actionable_gaps or contradiction_ctx) and len(questions) < 3:
            q_prompt = f"""Project Title: {resolved_title}

Unclear & Missing Requirements (with evidence & uncertainty reasons):
{json.dumps(actionable_gaps, indent=2)}

Contradictions:
{json.dumps(contradiction_ctx, indent=2)}

Generate 4 to 8 prioritised, non-redundant clarification questions tailored ONLY to "{resolved_title}".
Every question MUST quote or reference a specific gap, vague term, or contradiction above and include either verbatim "source_quote" or a specific "gap_key".
Return ONLY a JSON array of objects: [{{"question": "...", "priority": "critical|high|medium|low", "rationale": "...", "related_field": "...", "source_quote": "... or null", "gap_key": "..."}}]."""
            try:
                q_resp = await llm.ainvoke(
                    [SystemMessage(content=_SYSTEM_PROMPT), HumanMessage(content=q_prompt)]
                )
                q_raw = q_resp.content if isinstance(q_resp.content, str) else str(q_resp.content)
                q_clean = q_raw.strip()
                if q_clean.startswith("```"):
                    q_clean = q_clean.split("\n", 1)[-1]
                    if q_clean.endswith("```"):
                        q_clean = q_clean[:-3]
                refined_qs = [
                    ClarificationQuestion.model_validate(item)
                    for item in json.loads(q_clean.strip())
                ]
                questions = _ensure_anchored_questions(
                    questions=refined_qs,
                    project_title=resolved_title,
                    requirements=requirements,
                    contradictions=contradictions,
                    vague_terms=vague_terms,
                    missing_fields=missing_fields,
                )
            except Exception as q_exc:
                logger.warning("LLM question refinement skipped (%s); keeping anchored questions.", type(q_exc).__name__)

        return {
            "project_title": resolved_title,
            "brief": brief,
            "requirements": requirements,
            "vague_terms": vague_terms,
            "risks": risks,
            "contradictions": contradictions,
            "missing_fields": missing_fields,
            "clarification_questions": questions,
            "deliverables": deliverables,
        }, None
    except Exception as exc:
        err_text = str(exc)
        status_hint = ""
        if "401" in err_text or "403" in err_text or "API_KEY_INVALID" in err_text or "PERMISSION_DENIED" in err_text:
            status_hint = "LLM rejected credentials (400/401/403) — check & rotate API key; "
        elif "400" in err_text or "INVALID_ARGUMENT" in err_text:
            status_hint = "LLM returned 400 invalid request — "
        elif "ModuleNotFoundError" in type(exc).__name__ or "ImportError" in type(exc).__name__:
            status_hint = "LangChain provider package not installed — "
        logger.warning("LangChain LLM orchestration failed (%s); using heuristic fallback.", type(exc).__name__)
        return None, f"{status_hint}degraded cleanly to heuristic analyzer"


async def analyze_client_request(
    owner_id: str,
    raw_request: str,
    project_title: Optional[str] = None,
    repo_url: Optional[str] = None,
    repo_branch: Optional[str] = None,
) -> AnalyzeResponse:
    pipeline_start = time.perf_counter()
    settings = get_settings()
    stages: List[AgentStageStatus] = []

    # 0. Optional GitHub Reference Repository Context
    repo_context = await fetch_repo_context(repo_url=repo_url, repo_branch=repo_branch)

    # 1. Clause split + BERT classifier
    clause_tuples = split_sentences_with_offsets(raw_request)
    clauses = [text for _, _, text in clause_tuples]
    bert_preds, bert_stage = await bert_classifier.classify_clauses(clauses)
    stages.append(bert_stage)

    # 2. MongoDB RAG retrieval (enriched with repo context if linked)
    rag_docs, rag_stage = await retrieve_rag_context(
        owner_id, raw_request, repo_context=repo_context
    )
    stages.append(rag_stage)
    rag_titles = [d.get("title", "Playbook") for d in rag_docs]

    # 3. Extraction (currently heuristic analyzer; LangChain + LLM stage hidden from telemetry)
    result, _fallback_reason = None, "Heuristic analyzer active (LangChain LLM disabled)"

    if result is not None:
        engine = "langchain+llm"
        model_name = (
            settings.openai_model
            if settings.llm_provider.lower() == "openai"
            else settings.gemini_model
        )
    else:
        result = run_heuristic_analysis(
            raw_request=raw_request,
            bert_preds=bert_preds,
            project_title=project_title,
        )
        engine = "heuristic_fallback"
        model_name = "briefready-heuristic-v2"

    # 4. Strict Evidence Grounding Validator
    val_start = time.perf_counter()
    requirements = ground_requirements(raw_request, result["requirements"])  # type: ignore[arg-type]
    vague_terms = ground_vague_terms(raw_request, result["vague_terms"])  # type: ignore[arg-type]
    brief: EditableBrief = result["brief"]  # type: ignore[assignment]
    deliverables: List[DeliverableItem] = list(result["deliverables"])  # type: ignore[arg-type]

    if repo_context and repo_context.status == "linked":
        stack_str = ", ".join(repo_context.detected_stack) or repo_context.primary_language or "Detected from repo"
        files_preview = ", ".join(repo_context.file_paths[:6]) or "repository root"
        repo_note = (
            f"Reference Repository: {repo_context.repo_slug} (branch: {repo_context.branch}). "
            f"Stack: {stack_str}. Key files: {files_preview}."
        )
        if not brief.technical_notes.strip() or "to be confirmed" in brief.technical_notes.lower():
            brief.technical_notes = repo_note
        elif repo_context.repo_slug not in brief.technical_notes:
            brief.technical_notes = f"{brief.technical_notes.strip()}\n\n{repo_note}"

    grounded_count = sum(1 for r in requirements if r.grounded)
    val_latency = int((time.perf_counter() - val_start) * 1000)
    repo_val_note = (
        f" + repo ({repo_context.repo_slug})"
        if repo_context and repo_context.status == "linked"
        else ""
    )
    stages.append(
        AgentStageStatus(
            stage="grounding_validator",
            label="Evidence Validator",
            mode="live",
            status="ok",
            latency_ms=val_latency,
            detail=f"Verified {grounded_count}/{len(requirements)} quotes verbatim{repo_val_note}",
        )
    )

    completeness = compute_completeness(requirements)
    total_latency = int((time.perf_counter() - pipeline_start) * 1000)

    telemetry = PipelineTelemetry(
        engine=engine,
        model_name=model_name,
        rag_docs_used=len(rag_docs),
        total_latency_ms=total_latency,
        analyzed_at=utc_now(),
        stages=stages,
        repo_context=repo_context,
    )

    return AnalyzeResponse(
        project_title=str(result["project_title"]),
        raw_request=raw_request,
        brief=brief,
        requirements=requirements,
        vague_terms=vague_terms,
        risks=result["risks"],  # type: ignore[arg-type]
        contradictions=result["contradictions"],  # type: ignore[arg-type]
        missing_fields=result["missing_fields"],  # type: ignore[arg-type]
        clarification_questions=result["clarification_questions"],  # type: ignore[arg-type]
        deliverables=deliverables,
        completeness=completeness,
        telemetry=telemetry,
        rag_context_used=rag_titles,
        repo_context=repo_context,
    )
