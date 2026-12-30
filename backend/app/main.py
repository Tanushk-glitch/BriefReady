"""BriefReady FastAPI application entrypoint."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .auth import get_current_user
from .config import get_settings
from .database import repo
from .routers import analyze, demo, projects
from .schemas import AuthenticatedUser
from .services.demo_seed import ensure_demo_workspace_seeded

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await repo.connect()
    if get_settings().demo_mode_enabled:
        await ensure_demo_workspace_seeded()
    try:
        yield
    finally:
        await repo.close()


settings = get_settings()

app = FastAPI(
    title="BriefReady API",
    description="Clarity Before Commitment. Evidence-backed client request analysis & brief builder.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list or ["http://localhost:5173"],
    allow_origin_regex=settings.cors_origin_regex.strip() or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

app.include_router(demo.router)
app.include_router(analyze.router)
app.include_router(projects.router)


@app.get("/api/health", tags=["system"])
async def health_check() -> dict:
    return {
        "status": "ok",
        "service": "BriefReady API",
        "tagline": "Clarity Before Commitment.",
        "database_mode": repo.mode,
        "clerk_configured": settings.clerk_configured,
        "demo_mode_enabled": settings.demo_mode_enabled,
        "llm_configured": settings.llm_configured,
        "llm_provider": settings.llm_provider,
    }


@app.get("/api/me", response_model=AuthenticatedUser, tags=["auth"])
async def get_me(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return user
