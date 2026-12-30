"""MongoDB (Motor async) persistence layer with owner_id isolation.

Falls back cleanly to an in-memory repository when MONGODB_URI is empty or unreachable
in local development, so the app runs immediately out-of-the-box without crashing.
"""

from __future__ import annotations

import logging
import re
from typing import Any, Dict, List, Optional

from .config import get_settings
from .schemas import ProjectDocument, utc_now

logger = logging.getLogger(__name__)


class ProjectRepository:
    """Async repository enforcing strict `owner_id` scoping on every read/write."""

    def __init__(self) -> None:
        self._client: Any = None
        self._db: Any = None
        self._collection: Any = None
        self._rag_collection: Any = None
        self._memory_projects: Dict[str, dict] = {}
        self._memory_rag: List[dict] = _default_rag_templates()
        self._mode: str = "memory"

    @property
    def mode(self) -> str:
        return self._mode

    @property
    def is_mongo(self) -> bool:
        return self._mode == "mongodb"

    async def connect(self) -> None:
        settings = get_settings()
        is_prod = settings.app_env.strip().lower() in ("production", "prod")
        uri = settings.effective_mongodb_uri
        if not uri:
            if is_prod:
                raise RuntimeError(
                    "MONGODB_URI must be configured in production — in-memory fallback is disabled."
                )
            logger.info("MONGODB_URI not set — using in-memory repository fallback.")
            self._mode = "memory"
            return

        try:
            from motor.motor_asyncio import AsyncIOMotorClient

            client = AsyncIOMotorClient(uri, serverSelectionTimeoutMS=5000)
            await client.admin.command("ping")
            db = client[settings.mongodb_db_name]
            self._client = client
            self._db = db
            self._collection = db["projects"]
            self._rag_collection = db["rag_knowledge"]

            await self._collection.create_index([("owner_id", 1), ("updated_at", -1)])
            await self._collection.create_index([("owner_id", 1), ("id", 1)], unique=True)
            await self._rag_collection.create_index([("owner_id", 1), ("tags", 1)])

            # Seed domain templates once if empty.
            count = await self._rag_collection.count_documents({"owner_id": "__global__"})
            if count == 0:
                await self._rag_collection.insert_many(_default_rag_templates())

            self._mode = "mongodb"
            logger.info("Connected to MongoDB database '%s'.", settings.mongodb_db_name)
        except Exception as exc:
            if is_prod:
                logger.error("MongoDB connection failed in production: %s", exc)
                raise RuntimeError(f"MongoDB connection failed in production: {exc}") from exc
            logger.warning(
                "MongoDB connection failed (%s) — falling back to in-memory store.", exc
            )
            self._client = None
            self._db = None
            self._collection = None
            self._rag_collection = None
            self._mode = "memory"

    async def close(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None

    async def list_projects(self, owner_id: str, search: Optional[str] = None) -> List[ProjectDocument]:
        if self.is_mongo:
            query: Dict[str, Any] = {"owner_id": owner_id}
            if search and search.strip():
                safe_term = re.escape(search.strip())
                regex = {"$regex": safe_term, "$options": "i"}
                query["$or"] = [
                    {"title": regex},
                    {"client_name": regex},
                    {"raw_request": regex},
                ]
            cursor = self._collection.find(query, {"_id": 0}).sort("updated_at", -1)
            docs = await cursor.to_list(length=200)
            return [ProjectDocument.model_validate(d) for d in docs]

        term = (search or "").strip().lower()
        results = []
        for raw in self._memory_projects.values():
            if raw.get("owner_id") != owner_id:
                continue
            if term:
                haystack = f"{raw.get('title','')} {raw.get('client_name','')} {raw.get('raw_request','')}".lower()
                if term not in haystack:
                    continue
            results.append(ProjectDocument.model_validate(raw))
        results.sort(key=lambda p: p.updated_at, reverse=True)
        return results

    async def get_project(self, owner_id: str, project_id: str) -> Optional[ProjectDocument]:
        if self.is_mongo:
            doc = await self._collection.find_one(
                {"owner_id": owner_id, "id": project_id}, {"_id": 0}
            )
            return ProjectDocument.model_validate(doc) if doc else None

        raw = self._memory_projects.get(f"{owner_id}:{project_id}")
        return ProjectDocument.model_validate(raw) if raw else None

    async def save_project(self, project: ProjectDocument) -> ProjectDocument:
        project.updated_at = utc_now()
        payload = project.model_dump(mode="json")

        if self.is_mongo:
            await self._collection.replace_one(
                {"owner_id": project.owner_id, "id": project.id},
                payload,
                upsert=True,
            )
        else:
            self._memory_projects[f"{project.owner_id}:{project.id}"] = payload

        return project

    async def delete_project(self, owner_id: str, project_id: str) -> bool:
        if self.is_mongo:
            result = await self._collection.delete_one(
                {"owner_id": owner_id, "id": project_id}
            )
            return result.deleted_count > 0

        key = f"{owner_id}:{project_id}"
        if key in self._memory_projects:
            del self._memory_projects[key]
            return True
        return False

    async def fetch_rag_docs(
        self, owner_id: str, keywords: List[str], limit: int = 4
    ) -> List[dict]:
        """Retrieve relevant brief risk/template snippets scoped to global + owner_id."""
        lower_kw = {k.lower() for k in keywords if len(k) >= 3}

        if self.is_mongo:
            cursor = self._rag_collection.find(
                {"owner_id": {"$in": ["__global__", owner_id]}}, {"_id": 0}
            )
            candidates = await cursor.to_list(length=50)
        else:
            candidates = [
                d
                for d in self._memory_rag
                if d.get("owner_id") in ("__global__", owner_id)
            ]

        scored = []
        for doc in candidates:
            doc_tags = {t.lower() for t in doc.get("tags", [])}
            text_blob = f"{doc.get('title', '')} {doc.get('content', '')}".lower()
            overlap = len(lower_kw & doc_tags)
            text_hits = sum(1 for kw in lower_kw if kw in text_blob)
            score = overlap * 3 + text_hits
            scored.append((score, doc))

        scored.sort(key=lambda pair: pair[0], reverse=True)
        return [doc for _, doc in scored[:limit]]

    def clear_memory(self) -> None:
        """Helper for unit tests."""
        self._memory_projects.clear()


def _default_rag_templates() -> List[dict]:
    return [
        {
            "id": "rag_web_mvp",
            "owner_id": "__global__",
            "title": "Web App / SaaS MVP Checklist",
            "tags": ["web", "app", "saas", "dashboard", "portal", "login", "auth", "mvp"],
            "content": (
                "Standard discovery items for web MVPs: authentication method & roles, "
                "data ownership/privacy, hosting environment, mobile responsiveness, "
                "analytics events, launch deadline drivers, and post-launch support."
            ),
        },
        {
            "id": "rag_ecommerce",
            "owner_id": "__global__",
            "title": "E-commerce & Payments Risk Playbook",
            "tags": ["shop", "store", "checkout", "payment", "stripe", "ecommerce", "cart", "product"],
            "content": (
                "Typical hidden scope in commerce builds: payment gateway fees & currencies, "
                "tax/VAT calculation, refund & cancellation flows, shipping providers, "
                "inventory sync, and PCI/invoice compliance."
            ),
        },
        {
            "id": "rag_design_vague",
            "owner_id": "__global__",
            "title": "Subjective Design Terms Guidance",
            "tags": ["modern", "premium", "clean", "simple", "sleek", "luxury", "minimal", "design", "ui"],
            "content": (
                "Terms like 'modern', 'premium', and 'simple' are subjective. Always request "
                "2-3 reference URLs, brand guidelines, color/font preferences, and explicit "
                "device/accessibility targets before locking estimates."
            ),
        },
        {
            "id": "rag_timeline_budget",
            "owner_id": "__global__",
            "title": "Timeline vs Scope Tension Check",
            "tags": ["asap", "urgent", "week", "budget", "deadline", "launch", "cheap", "fast"],
            "content": (
                "Flag conflicts when aggressive deadlines ('ASAP', 'next week', '2 weeks') "
                "pair with multi-platform apps, custom integrations, or constrained budgets. "
                "Recommend phased MVP delivery and explicit change-request rules."
            ),
        },
        {
            "id": "rag_ai_integration",
            "owner_id": "__global__",
            "title": "AI / API Integration Requirements",
            "tags": ["ai", "llm", "chatbot", "api", "crm", "erp", "webhook", "sync", "integration"],
            "content": (
                "Integration projects need documented API access, rate limits, fallback "
                "behavior on downtime, data residency constraints, and evaluation criteria "
                "for AI outputs before quoting effort."
            ),
        },
    ]


repo = ProjectRepository()
