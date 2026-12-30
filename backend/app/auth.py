"""Clerk JWT verification dependency with isolated read-only demo sessions and local dev fallback.

Production:
  - Verifies RS256 Clerk session JWTs against CLERK_JWKS_URL + CLERK_ISSUER.
  - Strictly disables dev-mode fallback even if ALLOW_DEV_AUTH_FALLBACK=true.
Judge Demo Mode:
  - Issues short-lived HMAC-SHA256 signed tokens bound ONLY to the isolated,
    read-only demo workspace owner ID (`DEMO_OWNER_ID`).
  - Mutating routes call `require_write_access(user)` which rejects demo sessions (403).
Local dev:
  - Only when Clerk is unconfigured, APP_ENV is not production, and ALLOW_DEV_AUTH_FALLBACK=true.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import secrets
import time
from datetime import datetime, timezone
from functools import lru_cache
from typing import Optional

import jwt
from fastapi import Depends, Header, HTTPException, status
from jwt import PyJWKClient

from .config import Settings, get_settings
from .schemas import AuthenticatedUser

logger = logging.getLogger(__name__)

# Ephemeral process-local secret generated automatically when DEMO_SESSION_SECRET is unset.
_EPHEMERAL_DEMO_SECRET = secrets.token_urlsafe(32)
DEMO_TOKEN_PREFIX = "demo_jwt:"


def _get_demo_secret(settings: Settings) -> bytes:
    configured = settings.demo_session_secret.strip()
    raw = configured if configured else _EPHEMERAL_DEMO_SECRET
    return raw.encode("utf-8")


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def issue_demo_token(settings: Settings) -> tuple[str, datetime, AuthenticatedUser]:
    """Mint a short-lived server-signed token scoped solely to the read-only demo workspace."""
    if not settings.demo_mode_enabled:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo mode is currently disabled.",
        )
    now_ts = int(time.time())
    ttl_seconds = max(300, min(86400, int(settings.demo_session_ttl_minutes) * 60))
    exp_ts = now_ts + ttl_seconds
    payload = {
        "sub": settings.demo_owner_id,
        "mode": "demo_session",
        "read_only": True,
        "iat": now_ts,
        "exp": exp_ts,
        "jti": secrets.token_hex(8),
    }
    payload_b64 = _b64url_encode(
        json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    )
    sig = hmac.new(
        _get_demo_secret(settings), payload_b64.encode("ascii"), hashlib.sha256
    ).digest()
    token = f"{DEMO_TOKEN_PREFIX}{payload_b64}.{_b64url_encode(sig)}"
    expires_at = datetime.fromtimestamp(exp_ts, tz=timezone.utc)
    user = AuthenticatedUser(
        user_id=settings.demo_owner_id,
        email="demo@briefready.app",
        name="Judge Demo Workspace",
        auth_mode="demo_session",
        is_demo=True,
    )
    return token, expires_at, user


def _verify_demo_token(raw_token: str, settings: Settings) -> AuthenticatedUser:
    if not settings.demo_mode_enabled:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo mode is currently disabled.",
        )
    body = raw_token[len(DEMO_TOKEN_PREFIX) :]
    parts = body.split(".")
    if len(parts) != 2:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed demo session token.",
        )
    payload_b64, sig_b64 = parts
    expected_sig = hmac.new(
        _get_demo_secret(settings), payload_b64.encode("ascii"), hashlib.sha256
    ).digest()
    try:
        provided_sig = _b64url_decode(sig_b64)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid demo session signature.",
        ) from exc

    if not hmac.compare_digest(expected_sig, provided_sig):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid demo session signature.",
        )

    try:
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid demo session payload.",
        ) from exc

    if payload.get("mode") != "demo_session" or payload.get("sub") != settings.demo_owner_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized demo session scope.",
        )
    if int(payload.get("exp", 0)) < int(time.time()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Demo session expired. Click Try Demo to open a fresh workspace.",
        )

    return AuthenticatedUser(
        user_id=settings.demo_owner_id,
        email="demo@briefready.app",
        name="Judge Demo Workspace",
        auth_mode="demo_session",
        is_demo=True,
    )


@lru_cache(maxsize=4)
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True, lifespan=3600)


def _verify_clerk_token(token: str, settings: Settings) -> AuthenticatedUser:
    try:
        jwk_client = _get_jwk_client(settings.clerk_jwks_url_normalized)
        signing_key = jwk_client.get_signing_key_from_jwt(token)
        decode_kwargs = {
            "algorithms": ["RS256"],
            "issuer": settings.clerk_issuer_normalized,
            "leeway": 10,
            "options": {"verify_aud": bool(settings.clerk_audience)},
        }
        if settings.clerk_audience:
            decode_kwargs["audience"] = settings.clerk_audience

        payload = jwt.decode(token, signing_key.key, **decode_kwargs)
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session token expired. Please sign in again.",
        ) from exc
    except jwt.InvalidIssuerError as exc:
        logger.warning("Clerk JWT issuer mismatch: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token issuer.",
        ) from exc
    except Exception as exc:
        logger.warning("Clerk JWT verification failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        ) from exc

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing subject claim (sub).",
        )

    return AuthenticatedUser(
        user_id=str(user_id),
        email=payload.get("email"),
        name=payload.get("name") or payload.get("username"),
        auth_mode="clerk",
        is_demo=False,
    )


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    x_dev_user_id: Optional[str] = Header(default=None, alias="X-Dev-User-Id"),
    x_dev_user_name: Optional[str] = Header(default=None, alias="X-Dev-User-Name"),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    token: Optional[str] = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()

    # Check server-signed read-only demo session token first (strictly isolated scope).
    if token and token.startswith(DEMO_TOKEN_PREFIX):
        return _verify_demo_token(token, settings)

    # If Clerk is properly configured, always enforce real JWT verification.
    if settings.clerk_configured:
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing Clerk Bearer token.",
            )
        return _verify_clerk_token(token, settings)

    # Never allow dev auth fallback in production, even if ALLOW_DEV_AUTH_FALLBACK is true.
    is_production = settings.app_env.strip().lower() in ("production", "prod")
    if is_production or not settings.allow_dev_auth_fallback:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Clerk auth is not configured and dev fallback is disabled in production."
                if is_production
                else "Clerk auth is not configured and dev fallback is disabled."
            ),
        )

    # Support dev token format "dev:<user_id>" or X-Dev-User-Id header for local testing.
    dev_id = "dev_user_local"
    if token and token.startswith("dev:"):
        candidate = token.split(":", 1)[1].strip()
        if candidate:
            dev_id = candidate
    elif x_dev_user_id and x_dev_user_id.strip():
        candidate = x_dev_user_id.strip()
        # Prevent local dev headers from impersonating the isolated demo workspace.
        if candidate != settings.demo_owner_id:
            dev_id = candidate

    return AuthenticatedUser(
        user_id=dev_id,
        email=f"{dev_id}@local.briefready.dev",
        name=x_dev_user_name.strip() if x_dev_user_name else "Local Workspace Lead",
        auth_mode="dev_fallback",
        is_demo=False,
    )


def require_write_access(
    user: AuthenticatedUser = Depends(get_current_user),
) -> AuthenticatedUser:
    """Block mutations on the isolated read-only Judge Demo workspace."""
    if user.is_demo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo workspace is read-only. Create a free account or sign in to save your own projects.",
        )
    return user
