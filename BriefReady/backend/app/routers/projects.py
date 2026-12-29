"""Multi-project CRUD, overrides, deliverables, versioning, and exports."""

from __future__ import annotations

import re
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from ..auth import get_current_user
from ..database import repo
from ..schemas import (
    AnalyzeRequest,
    AuthenticatedUser,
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

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _safe_filename(title: str, ext: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", title.lower()).strip("-")[:60] or "briefready-brief"
    return f"{slug}.{ext}"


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
    user: AuthenticatedUser = Depends(get_current_user),
) -> ProjectDocument:
    analysis = await analyze_client_request(
        owner_id=user.user_id,
        raw_request=payload.raw_request,
        project_title=payload.title,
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
        missing_fields=analysis.missing_fields,
        clarification_questions=analysis.clarification_questions,
        deliverables=analysis.deliverables,
        completeness=analysis.completeness,
        telemetry=analysis.telemetry,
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
    user: AuthenticatedUser = Depends(get_current_user),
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
    user: AuthenticatedUser = Depends(get_current_user),
) -> ProjectDocument:
    project = await _get_owned_project(user.user_id, project_id)
    analysis = await analyze_client_request(
        owner_id=user.user_id,
        raw_request=payload.raw_request,
        project_title=payload.project_title or project.title,
    )

    project.raw_request = payload.raw_request
    project.title = analysis.project_title
    project.brief = analysis.brief
    project.requirements = analysis.requirements
    project.vague_terms = analysis.vague_terms
    project.risks = analysis.risks
    project.missing_fields = analysis.missing_fields
    project.clarification_questions = analysis.clarification_questions
    project.deliverables = analysis.deliverables
    project.completeness = analysis.completeness
    project.telemetry = analysis.telemetry
    project.status = derive_project_status(project.completeness, project.risks)
    project.current_version += 1
    project.versions.insert(
        0,
        _snapshot_version(
            project, user.name or user.user_id, "Re-analyzed updated client request"
        ),
    )
    project.versions = project.versions[:30]
    return await repo.save_project(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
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
    user: AuthenticatedUser = Depends(get_current_user),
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
    return await repo.save_project(project)


@router.patch(
    "/{project_id}/deliverables/{deliverable_id}",
    response_model=ProjectDocument,
)
async def toggle_deliverable(
    project_id: str,
    deliverable_id: str,
    payload: DeliverableToggleRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> ProjectDocument:
    project = await _get_owned_project(user.user_id, project_id)
    target = next((d for d in project.deliverables if d.id == deliverable_id), None)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deliverable item not found.",
        )
    target.completed = payload.completed
    return await repo.save_project(project)


@router.post(
    "/{project_id}/deliverables",
    response_model=ProjectDocument,
)
async def add_deliverable(
    project_id: str,
    payload: DeliverableAddRequest,
    user: AuthenticatedUser = Depends(get_current_user),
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
