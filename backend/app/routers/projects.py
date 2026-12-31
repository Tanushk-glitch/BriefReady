"""Multi-project CRUD, overrides, Q&A answers, deliverables, versioning, and exports."""

from __future__ import annotations

import re
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from ..auth import get_current_user, require_write_access
from ..database import repo
from ..schemas import (
    AnalyzeRequest,
    AuthenticatedUser,
    ClarificationAnswerRequest,
    DeliverableAddRequest,
    DeliverableItem,
    DeliverableToggleRequest,
    ProjectCreateRequest,
    ProjectDocument,
    ProjectSummary,
    ProjectUpdateRequest,
    ProjectVersion,
    RequirementOverrideRequest,
    compute_completeness,
    derive_project_status,
    utc_now,
)
from ..services.exporters import export_markdown, export_pdf
from ..services.langchain_pipeline import analyze_client_request
from ..services.repo_context import fetch_repo_context

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _safe_filename(title: str, ext: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", title.lower()).strip("-")[:60] or "briefready-brief"
    return f"{slug}.{ext}"


def _norm_key(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().lower())


def _to_summary(p: ProjectDocument) -> ProjectSummary:
    return ProjectSummary(
        id=p.id,
        owner_id=p.owner_id,
        title=p.title,
        client_name=p.client_name,
        status=p.status,
        completeness_pct=p.completeness.score_pct,
        confirmed_count=p.completeness.confirmed_count,
        unclear_count=p.completeness.unclear_count,
        missing_count=p.completeness.missing_count,
        risk_count=len(p.risks),
        repo_slug=p.repo_context.repo_slug if p.repo_context and p.repo_context.repo_slug else None,
        current_version=p.current_version,
        updated_at=p.updated_at,
    )


def _snapshot_version(project: ProjectDocument, saved_by: str, summary: str) -> ProjectVersion:
    return ProjectVersion(
        version=project.current_version,
        saved_at=utc_now(),
        saved_by=saved_by,
        change_summary=summary,
        brief=project.brief.model_copy(deep=True),
        completeness_pct=project.completeness.score_pct,
        confirmed_count=project.completeness.confirmed_count,
        unclear_count=project.completeness.unclear_count,
        missing_count=project.completeness.missing_count,
        requirements_snapshot=[r.model_copy(deep=True) for r in project.requirements],
        deliverables_snapshot=[d.model_copy(deep=True) for d in project.deliverables],
    )


async def _get_owned_project(owner_id: str, project_id: str) -> ProjectDocument:
    project = await repo.get_project(owner_id, project_id)
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found in your workspace.",
        )
    return project


@router.get("", response_model=List[ProjectSummary])
async def list_projects(
    q: Optional[str] = Query(default=None, max_length=120),
    user: AuthenticatedUser = Depends(get_current_user),
) -> List[ProjectSummary]:
    projects = await repo.list_projects(owner_id=user.user_id, search=q)
    return [_to_summary(p) for p in projects]


@router.post("", response_model=ProjectDocument, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreateRequest,
    user: AuthenticatedUser = Depends(require_write_access),
) -> ProjectDocument:
    analysis = await analyze_client_request(
        owner_id=user.user_id,
        raw_request=payload.raw_request,
        project_title=payload.title,
        repo_url=payload.repo_url,
        repo_branch=payload.repo_branch,
    )
    proj_status = derive_project_status(analysis.completeness, analysis.risks)
    project = ProjectDocument(
        owner_id=user.user_id,
        title=analysis.project_title,
        client_name=(payload.client_name or "").strip(),
        status=proj_status,
        raw_request=payload.raw_request,
        brief=analysis.brief,
        requirements=analysis.requirements,
        vague_terms=analysis.vague_terms,
        risks=analysis.risks,
        contradictions=analysis.contradictions,
        missing_fields=analysis.missing_fields,
        clarification_questions=analysis.clarification_questions,
        deliverables=analysis.deliverables,
        completeness=analysis.completeness,
        telemetry=analysis.telemetry,
        repo_context=analysis.repo_context,
        current_version=1,
    )
    project.versions.append(
        _snapshot_version(project, user.name or user.user_id, "Initial AI-analyzed brief")
    )
    return await repo.save_project(project)


@router.get("/{project_id}", response_model=ProjectDocument)
async def get_project(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> ProjectDocument:
    return await _get_owned_project(user.user_id, project_id)


@router.put("/{project_id}", response_model=ProjectDocument)
async def update_project(
    project_id: str,
    payload: ProjectUpdateRequest,
    user: AuthenticatedUser = Depends(require_write_access),
) -> ProjectDocument:
    project = await _get_owned_project(user.user_id, project_id)

    if payload.title is not None and payload.title.strip():
        project.title = payload.title.strip()
        project.brief.title = project.title
    if payload.client_name is not None:
        project.client_name = payload.client_name.strip()
    if payload.brief is not None:
        project.brief = payload.brief
        if payload.brief.title.strip():
            project.title = payload.brief.title.strip()
    if payload.deliverables is not None:
        project.deliverables = payload.deliverables
    if payload.clarification_questions is not None:
        project.clarification_questions = payload.clarification_questions
    if payload.clear_repo:
        project.repo_context = None
        if project.telemetry is not None:
            project.telemetry.repo_context = None
    elif payload.repo_url is not None:
        repo_ctx = await fetch_repo_context(payload.repo_url, payload.repo_branch)
        project.repo_context = repo_ctx
        if project.telemetry is not None:
            project.telemetry.repo_context = repo_ctx

    project.completeness = compute_completeness(project.requirements)
    project.status = derive_project_status(project.completeness, project.risks)

    if payload.save_version:
        project.current_version += 1
        project.versions.insert(
            0,
            _snapshot_version(
                project, user.name or user.user_id, payload.change_summary
            ),
        )
        project.versions = project.versions[:30]

    return await repo.save_project(project)


@router.post("/{project_id}/reanalyze", response_model=ProjectDocument)
async def reanalyze_project(
    project_id: str,
    payload: AnalyzeRequest,
    user: AuthenticatedUser = Depends(require_write_access),
) -> ProjectDocument:
    """Re-analyze an updated client request while preserving overrides, answers & checklist progress."""
    project = await _get_owned_project(user.user_id, project_id)

    # Capture existing user work prior to re-analysis so nothing is silently lost.
    prev_overrides = {
        _norm_key(r.source_quote): (r.manual_override, r.override_note, r.override_updated_at)
        for r in project.requirements
        if r.manual_override is not None and r.source_quote.strip()
    }
    prev_missing_overrides = {
        _norm_key(r.title): (r.manual_override, r.override_note, r.override_updated_at)
        for r in project.requirements
        if r.manual_override is not None and not r.source_quote.strip()
    }
    prev_del_done = {
        _norm_key(d.title): d.completed for d in project.deliverables
    }
    prev_custom_dels = [
        d for d in project.deliverables if d.category.lower() == "custom"
    ]
    prev_q_by_gap = {
        _norm_key(q.gap_key): (q.answered, q.answer_note)
        for q in project.clarification_questions
        if (q.answered or (q.answer_note or "").strip()) and q.gap_key
    }
    prev_q_by_quote = {
        _norm_key(q.source_quote): (q.answered, q.answer_note)
        for q in project.clarification_questions
        if (q.answered or (q.answer_note or "").strip()) and q.source_quote
    }

    effective_repo_url = payload.repo_url
    effective_repo_branch = payload.repo_branch
    if effective_repo_url is None and project.repo_context is not None:
        effective_repo_url = project.repo_context.repo_url
        effective_repo_branch = effective_repo_branch or project.repo_context.branch

    analysis = await analyze_client_request(
        owner_id=user.user_id,
        raw_request=payload.raw_request,
        project_title=payload.project_title or project.title,
        repo_url=effective_repo_url,
        repo_branch=effective_repo_branch,
    )

    # Restore matching manual overrides (never mutate ai_status).
    for req in analysis.requirements:
        match = None
        if req.source_quote.strip():
            match = prev_overrides.get(_norm_key(req.source_quote))
        else:
            match = prev_missing_overrides.get(_norm_key(req.title))
        if match:
            req.manual_override, req.override_note, req.override_updated_at = match

    # Restore matching deliverable completion + custom deliverables.
    existing_titles = set()
    for d in analysis.deliverables:
        key = _norm_key(d.title)
        existing_titles.add(key)
        if key in prev_del_done:
            d.completed = prev_del_done[key]
    for cd in prev_custom_dels:
        if _norm_key(cd.title) not in existing_titles:
            analysis.deliverables.append(cd)

    # Restore matching clarification answers.
    for q in analysis.clarification_questions:
        ans = None
        if q.gap_key:
            ans = prev_q_by_gap.get(_norm_key(q.gap_key))
        if ans is None and q.source_quote:
            ans = prev_q_by_quote.get(_norm_key(q.source_quote))
        if ans:
            q.answered, q.answer_note = ans

    project.raw_request = payload.raw_request
    project.title = analysis.project_title
    if payload.client_name is not None:
        project.client_name = payload.client_name.strip()
    project.brief = analysis.brief
    project.requirements = analysis.requirements
    project.vague_terms = analysis.vague_terms
    project.risks = analysis.risks
    project.contradictions = analysis.contradictions
    project.missing_fields = analysis.missing_fields
    project.repo_context = analysis.repo_context
    if analysis.telemetry is not None:
        project.telemetry = analysis.telemetry
    project.clarification_questions = analysis.clarification_questions
    project.deliverables = analysis.deliverables
    project.completeness = compute_completeness(project.requirements)
    project.telemetry = analysis.telemetry
    project.status = derive_project_status(project.completeness, project.risks)
    project.current_version += 1
    project.versions.insert(
        0,
        _snapshot_version(
            project,
            user.name or user.user_id,
            "Re-analyzed updated request (preserved matching edits & answers)",
        ),
    )
    project.versions = project.versions[:30]
    return await repo.save_project(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: str,
    user: AuthenticatedUser = Depends(require_write_access),
) -> Response:
    deleted = await repo.delete_project(user.user_id, project_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found in your workspace.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.patch(
    "/{project_id}/requirements/{req_id}/override",
    response_model=ProjectDocument,
)
async def override_requirement_status(
    project_id: str,
    req_id: str,
    payload: RequirementOverrideRequest,
    user: AuthenticatedUser = Depends(require_write_access),
) -> ProjectDocument:
    """Apply or clear a manual status override while strictly preserving `ai_status`."""
    project = await _get_owned_project(user.user_id, project_id)
    target = next((r for r in project.requirements if r.id == req_id), None)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Requirement item not found.",
        )

    # Never mutate target.ai_status — preserve original AI classification!
    target.manual_override = payload.manual_override
    target.override_note = payload.override_note
    target.override_updated_at = utc_now() if payload.manual_override is not None else None

    project.completeness = compute_completeness(project.requirements)
    project.status = derive_project_status(project.completeness, project.risks)
    project.current_version += 1
    action_desc = (
        f"Manually marked '{target.title[:48]}' as {payload.manual_override.value}"
        if payload.manual_override is not None
        else f"Restored AI status for '{target.title[:48]}'"
    )
    project.versions.insert(
        0,
        _snapshot_version(project, user.name or user.user_id, action_desc),
    )
    project.versions = project.versions[:30]
    return await repo.save_project(project)


@router.patch(
    "/{project_id}/questions/{question_id}",
    response_model=ProjectDocument,
)
async def update_question_answer(
    project_id: str,
    question_id: str,
    payload: ClarificationAnswerRequest,
    user: AuthenticatedUser = Depends(require_write_access),
) -> ProjectDocument:
    """Persist answered status and client response note for a clarification question."""
    project = await _get_owned_project(user.user_id, project_id)
    target = next((q for q in project.clarification_questions if q.id == question_id), None)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Clarification question not found.",
        )
    target.answered = payload.answered
    target.answer_note = payload.answer_note.strip() if payload.answer_note else None
    return await repo.save_project(project)


@router.patch(
    "/{project_id}/deliverables/{deliverable_id}",
    response_model=ProjectDocument,
)
async def update_deliverable(
    project_id: str,
    deliverable_id: str,
    payload: DeliverableToggleRequest,
    user: AuthenticatedUser = Depends(require_write_access),
) -> ProjectDocument:
    """Toggle completion or edit title/category/description of a deliverable item."""
    project = await _get_owned_project(user.user_id, project_id)
    target = next((d for d in project.deliverables if d.id == deliverable_id), None)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deliverable item not found.",
        )
    if payload.completed is not None:
        target.completed = payload.completed
    if payload.title is not None and payload.title.strip():
        target.title = payload.title.strip()
    if payload.category is not None and payload.category.strip():
        target.category = payload.category.strip()
    if payload.description is not None:
        target.description = payload.description.strip()
    return await repo.save_project(project)


@router.post(
    "/{project_id}/deliverables",
    response_model=ProjectDocument,
)
async def add_deliverable(
    project_id: str,
    payload: DeliverableAddRequest,
    user: AuthenticatedUser = Depends(require_write_access),
) -> ProjectDocument:
    project = await _get_owned_project(user.user_id, project_id)
    project.deliverables.append(
        DeliverableItem(
            title=payload.title.strip(),
            category=payload.category.strip() or "Custom",
            description=payload.description.strip(),
            completed=False,
        )
    )
    return await repo.save_project(project)


@router.delete(
    "/{project_id}/deliverables/{deliverable_id}",
    response_model=ProjectDocument,
)
async def delete_deliverable(
    project_id: str,
    deliverable_id: str,
    user: AuthenticatedUser = Depends(require_write_access),
) -> ProjectDocument:
    project = await _get_owned_project(user.user_id, project_id)
    before = len(project.deliverables)
    project.deliverables = [d for d in project.deliverables if d.id != deliverable_id]
    if len(project.deliverables) == before:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deliverable item not found.",
        )
    return await repo.save_project(project)


@router.get("/{project_id}/export/markdown")
async def export_project_markdown(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> Response:
    project = await _get_owned_project(user.user_id, project_id)
    content = export_markdown(project)
    filename = _safe_filename(project.title, "md")
    return Response(
        content=content,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{project_id}/export/pdf")
async def export_project_pdf(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> Response:
    project = await _get_owned_project(user.user_id, project_id)
    pdf_bytes = export_pdf(project)
    filename = _safe_filename(project.title, "pdf")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
