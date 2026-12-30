"""One-click Judge Demo session endpoint with per-IP rate limiting."""

from __future__ import annotations

import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import APIRouter, Depends, HTTPException, Request, status

from ..auth import issue_demo_token
from ..config import Settings, get_settings
from ..schemas import DemoSessionResponse
from ..services.demo_seed import ensure_demo_workspace_seeded

router = APIRouter(prefix="/api/demo", tags=["demo"])

_RATE_BUCKETS: Dict[str, Deque[float]] = defaultdict(deque)


def _check_rate_limit(client_ip: str, limit_per_min: int) -> None:
    now = time.monotonic()
    window = 60.0
    bucket = _RATE_BUCKETS[client_ip]
    while bucket and now - bucket[0] > window:
        bucket.popleft()
    if len(bucket) >= limit_per_min:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many demo session requests. Please wait a minute and try again.",
        )
    bucket.append(now)


@router.post("/session", response_model=DemoSessionResponse)
async def create_demo_session(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> DemoSessionResponse:
    """Issue a short-lived, read-only signed session scoped to the isolated demo workspace."""
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(client_ip, max(5, settings.demo_rate_limit_per_min))

    await ensure_demo_workspace_seeded()
    token, expires_at, user = issue_demo_token(settings)
    return DemoSessionResponse(
        token=token,
        expires_at=expires_at,
        read_only=True,
        user=user,
    )
