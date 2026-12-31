"""Idempotent seed data for the isolated read-only Judge Demo workspace."""

from __future__ import annotations

import logging
from datetime import timedelta

from ..config import get_settings
from ..database import repo
from ..schemas import (
    ProjectDocument,
    ProjectVersion,
    RepoReferenceContext,
    RequirementStatus,
    compute_completeness,
    derive_project_status,
    utc_now,
)
from .langchain_pipeline import analyze_client_request

logger = logging.getLogger(__name__)

_DEMO_PROJECTS = [
    {
        "id": "demo_salespulse_saas",
        "title": "SalesPulse B2B SaaS MVP",
        "client_name": "Northstar Ops",
        "raw_request": (
            "Hi team, we need a modern, premium, and simple B2B sales analytics dashboard ASAP.\n"
            "Users should log in with Google SSO, manage team roles, and view live revenue funnels.\n"
            "We also need Stripe subscriptions, HubSpot CRM sync, an admin panel, and a companion mobile app for iOS and Android.\n"
            "Our internal marketing team will provide the brand kit and final dashboard copy. "
            "API access depends on HubSpot sandbox approval from IT.\n"
            "We're on a tight budget right now and need to launch in 2 weeks before our investor demo."
        ),
        "add_rich_state": True,
    },
    {
        "id": "demo_lumen_storefront",
        "title": "Lumen Goods Storefront Redesign",
        "client_name": "Lumen Botanicals",
        "raw_request": (
            "Looking to redesign our online store so it feels clean, sleek, and minimal while still looking premium.\n"
            "We want customers to filter products easily, subscribe to monthly refills via Stripe, and track orders.\n"
            "We'll send copy and photos later. Hopefully we can go live soon — maybe around 4 weeks or 8 weeks depending on cost."
        ),
        "add_rich_state": False,
    },
]


async def ensure_demo_workspace_seeded() -> None:
    """Populate the isolated `__briefready_demo__` workspace once so judges see real data."""
    settings = get_settings()
    demo_owner = settings.demo_owner_id

    try:
        existing = await repo.list_projects(owner_id=demo_owner)
        if existing:
            return

        for spec in _DEMO_PROJECTS:
            analysis = await analyze_client_request(
                owner_id=demo_owner,
                raw_request=spec["raw_request"],
                project_title=spec["title"],
            )
            now = utc_now()
            sample_repo = (
                RepoReferenceContext(
                    repo_url="https://github.com/Tanushk-glitch/BriefReady",
                    repo_slug="Tanushk-glitch/BriefReady",
                    branch="main",
                    status="linked",
                    status_detail="Linked (Tanushk-glitch/BriefReady @ main)",
                    description="Evidence-backed client request analyzer and brief builder.",
                    primary_language="Python",
                    topics=["fastapi", "react", "tailwindcss", "mongodb"],
                    file_paths=[
                        "backend/app/main.py",
                        "backend/app/schemas.py",
                        "backend/app/services/grounding.py",
                        "frontend/src/App.jsx",
                    ],
                    detected_stack=["Python", "FastAPI", "React", "Tailwind CSS"],
                )
                if spec["id"] == "demo_salespulse_saas"
                else None
            )
            if sample_repo and analysis.telemetry:
                analysis.telemetry.repo_context = sample_repo
            project = ProjectDocument(
                id=spec["id"],
                owner_id=demo_owner,
                title=analysis.project_title,
                client_name=spec["client_name"],
                status=derive_project_status(analysis.completeness, analysis.risks),
                raw_request=spec["raw_request"],
                brief=analysis.brief,
                requirements=analysis.requirements,
                vague_terms=analysis.vague_terms,
                risks=analysis.risks,
                contradictions=analysis.contradictions,
                missing_fields=analysis.missing_fields,
                repo_context=sample_repo,
                clarification_questions=analysis.clarification_questions,
                deliverables=analysis.deliverables,
                completeness=analysis.completeness,
                telemetry=analysis.telemetry,
                current_version=1,
                created_at=now - timedelta(hours=18),
                updated_at=now - timedelta(hours=2),
            )
            v1 = ProjectVersion(
                version=1,
                saved_at=now - timedelta(hours=18),
                saved_by="BriefReady Analyzer",
                change_summary="Initial evidence-backed analysis of client request",
                brief=project.brief.model_copy(deep=True),
                completeness_pct=project.completeness.score_pct,
                confirmed_count=project.completeness.confirmed_count,
                unclear_count=project.completeness.unclear_count,
                missing_count=project.completeness.missing_count,
                requirements_snapshot=[r.model_copy(deep=True) for r in project.requirements],
                deliverables_snapshot=[d.model_copy(deep=True) for d in project.deliverables],
            )
            project.versions.append(v1)

            if spec["add_rich_state"]:
                # Mark first deliverable complete to show progress tracking.
                if project.deliverables:
                    project.deliverables[0].completed = True
                # Answer one clarification question so judges see Q&A tracking in action.
                if project.clarification_questions:
                    q0 = project.clarification_questions[0]
                    q0.answered = True
                    q0.answer_note = (
                        "Client confirmed investor demo focuses on web dashboard + Stripe mock first; "
                        "iOS/Android app deferred to Phase 2."
                    )
                # Apply one transparent manual override preserving original ai_status.
                unclear_req = next(
                    (r for r in project.requirements if r.ai_status == RequirementStatus.UNCLEAR),
                    None,
                )
                if unclear_req:
                    unclear_req.manual_override = RequirementStatus.CONFIRMED
                    unclear_req.override_note = "Confirmed during discovery call — web MVP first."
                    unclear_req.override_updated_at = now - timedelta(hours=2)

                project.completeness = compute_completeness(project.requirements)
                project.status = derive_project_status(project.completeness, project.risks)
                project.current_version = 2
                project.versions.insert(
                    0,
                    ProjectVersion(
                        version=2,
                        saved_at=now - timedelta(hours=2),
                        saved_by="Discovery Review",
                        change_summary="Phased mobile app to Phase 2 & logged client answer on timeline",
                        brief=project.brief.model_copy(deep=True),
                        completeness_pct=project.completeness.score_pct,
                        confirmed_count=project.completeness.confirmed_count,
                        unclear_count=project.completeness.unclear_count,
                        missing_count=project.completeness.missing_count,
                        requirements_snapshot=[r.model_copy(deep=True) for r in project.requirements],
                        deliverables_snapshot=[d.model_copy(deep=True) for d in project.deliverables],
                    ),
                )

            await repo.save_project(project)
        logger.info("Seeded %d read-only demo projects under '%s'.", len(_DEMO_PROJECTS), demo_owner)
    except Exception as exc:
        logger.warning("Could not seed demo workspace: %s", exc)
