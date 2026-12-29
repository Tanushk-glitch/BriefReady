"""Clerk JWT verification dependency with explicit local dev-mode fallback.

Production: verifies RS256 Clerk session JWTs against CLERK_JWKS_URL + CLERK_ISSUER.
Local dev: when Clerk keys are not configured and ALLOW_DEV_AUTH_FALLBACK=true,
accepts an explicit `X-Dev-User-Id` header or falls back to a stable local owner ID.
"""

from __future__ import annotations

import logging
from functools import lru_cache
from typing import Optional

import jwt
from fastapi import Depends, Header, HTTPException, status
from jwt import PyJWKClient

from .config import Settings, get_settings
from .schemas import AuthenticatedUser

logger = logging.getLogger(__name__)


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

    # If Clerk is properly configured, always enforce real JWT verification.
    if settings.clerk_configured:
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing Clerk Bearer token.",
            )
        return _verify_clerk_token(token, settings)

    # Otherwise only allow fallback when explicitly permitted in config.
    if not settings.allow_dev_auth_fallback:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Clerk auth is not configured and dev fallback is disabled.",
        )

    # Support dev token format "dev:<user_id>" or X-Dev-User-Id header for multi-user testing.
    dev_id = "dev_user_local"
    if token and token.startswith("dev:"):
        candidate = token.split(":", 1)[1].strip()
        if candidate:
            dev_id = candidate
    elif x_dev_user_id and x_dev_user_id.strip():
        dev_id = x_dev_user_id.strip()

    return AuthenticatedUser(
        user_id=dev_id,
        email=f"{dev_id}@local.briefready.dev",
        name=x_dev_user_name.strip() if x_dev_user_name else "Local Workspace Lead",
        auth_mode="dev_fallback",
    )
