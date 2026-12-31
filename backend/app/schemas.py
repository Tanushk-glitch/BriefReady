"""Pydantic v2 domain schemas for BriefReady.

Strict validation ensures:
- Every confirmed/unclear requirement carries evidence metadata (`source_quote`, spans)
- Manual overrides preserve the original `ai_status`
- Heuristic completeness metrics are explicitly flagged as indicative (not guarantees)
"""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Dict, List, Optional
from uuid import uuid4

from pydantic import BaseModel, Field


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str = "") -> str:
    short = uuid4().hex[:12]
    return f"{prefix}_{short}" if prefix else short


class RequirementStatus(str, Enum):
    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    MISSING = "missing"


class RiskSeverity(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class RiskKind(str, Enum):
    CONTRADICTION = "contradiction"
    VAGUE_TERM = "vague_term"
    MISSING_CRITICAL = "missing_critical"
    TIMELINE_RISK = "timeline_risk"
    BUDGET_RISK = "budget_risk"
    SCOPE_CREEP = "scope_creep"


class QuestionPriority(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class ProjectStatus(str, Enum):
    NEEDS_CLARIFICATION = "needs_clarification"
    IN_REVIEW = "in_review"
    READY_TO_CONFIRM = "ready_to_confirm"


class RequirementCategory(str, Enum):
    OBJECTIVE = "objective"
    SCOPE = "scope"
    AUDIENCE = "audience"
    FUNCTIONAL = "functional"
    DESIGN = "design"
    TIMELINE = "timeline"
    BUDGET = "budget"
    INTEGRATION = "integration"
    TECHNICAL = "technical"
    CONTENT = "content"
    COMPLIANCE = "compliance"
    SUCCESS_METRICS = "success_metrics"


class SourceSpan(BaseModel):
    start_char: int = Field(..., ge=0)
    end_char: int = Field(..., ge=0)
    text: str


class VagueTermFlag(BaseModel):
    id: str = Field(default_factory=lambda: new_id("vague"))
    term: str
    source_quote: str
    start_char: Optional[int] = None
    end_char: Optional[int] = None
    reason: str
    impact_note: str
    suggested_clarification: str


class RequirementItem(BaseModel):
    id: str = Field(default_factory=lambda: new_id("req"))
    title: str
    category: RequirementCategory = RequirementCategory.SCOPE
    summary: str
    ai_status: RequirementStatus
    manual_override: Optional[RequirementStatus] = None
    override_note: Optional[str] = None
    override_updated_at: Optional[datetime] = None
    source_quote: str = ""
    span: Optional[SourceSpan] = None
    grounded: bool = True
    bert_label: Optional[str] = None
    bert_confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    uncertainty_reason: Optional[str] = None
    impact_note: str
    vague_terms: List[str] = Field(default_factory=list)

    @property
    def effective_status(self) -> RequirementStatus:
        return self.manual_override if self.manual_override is not None else self.ai_status

    def model_dump_with_effective(self) -> dict:
        data = self.model_dump(mode="json")
        data["effective_status"] = self.effective_status.value
        return data


class RiskAlert(BaseModel):
    id: str = Field(default_factory=lambda: new_id("risk"))
    title: str
    kind: RiskKind
    severity: RiskSeverity
    description: str
    evidence_quotes: List[str] = Field(default_factory=list)
    impact_note: str
    related_requirement_ids: List[str] = Field(default_factory=list)


class ClarificationQuestion(BaseModel):
    id: str = Field(default_factory=lambda: new_id("q"))
    question: str
    priority: QuestionPriority
    rationale: str
    related_field: str = ""
    source_quote: Optional[str] = None
    gap_key: Optional[str] = None
    answered: bool = False
    answer_note: Optional[str] = None


class DeliverableItem(BaseModel):
    id: str = Field(default_factory=lambda: new_id("del"))
    title: str
    category: str = "Core"
    description: str = ""
    completed: bool = False
    status_hint: RequirementStatus = RequirementStatus.UNCLEAR
    source_requirement_id: Optional[str] = None


class EditableBrief(BaseModel):
    title: str = "Untitled Client Brief"
    executive_summary: str = ""
    objectives: str = ""
    scope_summary: str = ""
    target_audience: str = ""
    timeline_summary: str = ""
    budget_summary: str = ""
    technical_notes: str = ""
    responsibilities: str = ""
    dependencies: str = ""
    constraints_and_assumptions: str = ""
    out_of_scope: str = ""


class HeuristicCompleteness(BaseModel):
    """Explicitly labeled indicative metric — never a delivery or success guarantee."""

    score_pct: int = Field(..., ge=0, le=100)
    label: str = "Heuristic Completeness (indicative)"
    disclaimer: str = (
        "Indicative score computed from extracted brief-field coverage only. "
        "It does not guarantee project readiness, scope stability, or delivery outcomes."
    )
    confirmed_count: int = 0
    unclear_count: int = 0
    missing_count: int = 0
    overridden_count: int = 0
    total_count: int = 0


class AgentStageStatus(BaseModel):
    stage: str
    label: str
    mode: str  # "live" | "fallback" | "skipped" | "error"
    status: str  # "ok" | "degraded" | "idle"
    latency_ms: int = 0
    detail: str = ""


class RepoReferenceContext(BaseModel):
    repo_url: str
    repo_slug: str = ""
    branch: str = ""
    status: str = "not_attached"  # "linked" | "unreachable" | "invalid" | "not_attached"
    status_detail: str = "Not attached"
    description: str = ""
    primary_language: str = ""
    topics: List[str] = Field(default_factory=list)
    file_paths: List[str] = Field(default_factory=list)
    readme_excerpt: str = ""
    detected_stack: List[str] = Field(default_factory=list)


class PipelineTelemetry(BaseModel):
    engine: str  # "langchain+llm" | "heuristic_fallback"
    model_name: str
    rag_docs_used: int = 0
    total_latency_ms: int = 0
    analyzed_at: datetime = Field(default_factory=utc_now)
    stages: List[AgentStageStatus] = Field(default_factory=list)
    repo_context: Optional[RepoReferenceContext] = None


class AnalyzeRequest(BaseModel):
    raw_request: str = Field(..., min_length=10, max_length=25000)
    project_title: Optional[str] = Field(default=None, max_length=160)
    project_id: Optional[str] = None
    client_name: Optional[str] = Field(default=None, max_length=120)
    repo_url: Optional[str] = Field(default=None, max_length=300)
    repo_branch: Optional[str] = Field(default=None, max_length=120)


class AnalyzeResponse(BaseModel):
    project_title: str
    raw_request: str
    brief: EditableBrief
    requirements: List[RequirementItem]
    vague_terms: List[VagueTermFlag]
    risks: List[RiskAlert]
    contradictions: List[RiskAlert]
    missing_fields: List[str]
    clarification_questions: List[ClarificationQuestion]
    deliverables: List[DeliverableItem]
    completeness: HeuristicCompleteness
    telemetry: PipelineTelemetry
    rag_context_used: List[str] = Field(default_factory=list)
    repo_context: Optional[RepoReferenceContext] = None


class ProjectVersion(BaseModel):
    version: int
    saved_at: datetime = Field(default_factory=utc_now)
    saved_by: str
    change_summary: str
    brief: EditableBrief
    completeness_pct: int
    confirmed_count: int
    unclear_count: int
    missing_count: int
    requirements_snapshot: Optional[List[RequirementItem]] = None
    deliverables_snapshot: Optional[List[DeliverableItem]] = None


class ProjectDocument(BaseModel):
    id: str = Field(default_factory=lambda: new_id("proj"))
    owner_id: str
    title: str
    client_name: str = ""
    status: ProjectStatus = ProjectStatus.NEEDS_CLARIFICATION
    raw_request: str
    brief: EditableBrief
    requirements: List[RequirementItem] = Field(default_factory=list)
    vague_terms: List[VagueTermFlag] = Field(default_factory=list)
    risks: List[RiskAlert] = Field(default_factory=list)
    contradictions: List[RiskAlert] = Field(default_factory=list)
    missing_fields: List[str] = Field(default_factory=list)
    clarification_questions: List[ClarificationQuestion] = Field(default_factory=list)
    deliverables: List[DeliverableItem] = Field(default_factory=list)
    completeness: HeuristicCompleteness
    telemetry: Optional[PipelineTelemetry] = None
    repo_context: Optional[RepoReferenceContext] = None
    current_version: int = 1
    versions: List[ProjectVersion] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)


class ProjectSummary(BaseModel):
    id: str
    owner_id: str
    title: str
    client_name: str
    status: ProjectStatus
    completeness_pct: int
    confirmed_count: int
    unclear_count: int
    missing_count: int
    risk_count: int
    repo_slug: Optional[str] = None
    current_version: int
    updated_at: datetime


class ProjectCreateRequest(BaseModel):
    raw_request: str = Field(..., min_length=10, max_length=25000)
    title: Optional[str] = Field(default=None, max_length=160)
    client_name: Optional[str] = Field(default="", max_length=120)
    repo_url: Optional[str] = Field(default=None, max_length=300)
    repo_branch: Optional[str] = Field(default=None, max_length=120)


class ProjectUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=160)
    client_name: Optional[str] = Field(default=None, max_length=120)
    brief: Optional[EditableBrief] = None
    deliverables: Optional[List[DeliverableItem]] = None
    clarification_questions: Optional[List[ClarificationQuestion]] = None
    repo_url: Optional[str] = Field(default=None, max_length=300)
    repo_branch: Optional[str] = Field(default=None, max_length=120)
    clear_repo: bool = False
    change_summary: str = Field(default="Updated brief details", max_length=240)
    save_version: bool = True


class RequirementOverrideRequest(BaseModel):
    manual_override: Optional[RequirementStatus] = None
    override_note: Optional[str] = Field(default=None, max_length=500)


class DeliverableToggleRequest(BaseModel):
    completed: Optional[bool] = None
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    category: Optional[str] = Field(default=None, max_length=60)
    description: Optional[str] = Field(default=None, max_length=400)


class ClarificationAnswerRequest(BaseModel):
    answered: bool = True
    answer_note: Optional[str] = Field(default=None, max_length=2000)


class DeliverableAddRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    category: str = Field(default="Custom", max_length=60)
    description: str = Field(default="", max_length=400)


class AuthenticatedUser(BaseModel):
    user_id: str
    email: Optional[str] = None
    name: Optional[str] = None
    auth_mode: str = "clerk"  # "clerk" | "demo_session" | "dev_fallback"
    is_demo: bool = False


class DemoSessionResponse(BaseModel):
    token: str
    expires_at: datetime
    read_only: bool = True
    user: AuthenticatedUser


def compute_completeness(requirements: List[RequirementItem]) -> HeuristicCompleteness:
    confirmed = sum(1 for r in requirements if r.effective_status == RequirementStatus.CONFIRMED)
    unclear = sum(1 for r in requirements if r.effective_status == RequirementStatus.UNCLEAR)
    missing = sum(1 for r in requirements if r.effective_status == RequirementStatus.MISSING)
    overridden = sum(1 for r in requirements if r.manual_override is not None)
    total = len(requirements)

    if total == 0:
        score = 0
    else:
        # Weighted coverage: confirmed = 1.0, unclear = 0.4, missing = 0.0 (explicitly heuristic)
        raw_score = ((confirmed * 1.0) + (unclear * 0.4)) / total * 100
        score = max(0, min(100, round(raw_score)))

    return HeuristicCompleteness(
        score_pct=score,
        confirmed_count=confirmed,
        unclear_count=unclear,
        missing_count=missing,
        overridden_count=overridden,
        total_count=total,
    )


def derive_project_status(
    completeness: HeuristicCompleteness,
    risks: List[RiskAlert],
) -> ProjectStatus:
    has_critical_risk = any(r.severity == RiskSeverity.CRITICAL for r in risks)
    if completeness.missing_count >= 2 or has_critical_risk:
        return ProjectStatus.NEEDS_CLARIFICATION
    if completeness.unclear_count >= 2 or completeness.missing_count == 1:
        return ProjectStatus.IN_REVIEW
    return ProjectStatus.READY_TO_CONFIRM
