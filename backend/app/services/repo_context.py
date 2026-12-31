"""Safe public GitHub repository reference fetcher for BriefReady.

Strictly validates `https://github.com/<owner>/<repo>` URLs (preventing SSRF),
fetches public metadata, file tree, and README excerpt with short timeouts and
graceful rate-limit/private-repo fallback.
"""

from __future__ import annotations

import base64
import logging
import re
from typing import List, Optional, Tuple
from urllib.parse import urlparse

import httpx

from ..schemas import RepoReferenceContext

logger = logging.getLogger(__name__)

_OWNER_REPO_RE = re.compile(r"^[A-Za-z0-9_.-]{1,100}$")
_BRANCH_RE = re.compile(r"^[A-Za-z0-9_./-]{1,120}$")
_IGNORED_PREFIXES = (
    "node_modules/",
    ".git/",
    "dist/",
    "build/",
    ".next/",
    "__pycache__/",
    ".venv/",
    "venv/",
    "coverage/",
)

_STACK_HINTS = {
    "package.json": "Node.js / JavaScript",
    "tsconfig.json": "TypeScript",
    "vite.config.js": "Vite",
    "vite.config.ts": "Vite",
    "next.config.js": "Next.js",
    "next.config.mjs": "Next.js",
    "tailwind.config.js": "Tailwind CSS",
    "requirements.txt": "Python",
    "pyproject.toml": "Python",
    "dockerfile": "Docker",
    "docker-compose.yml": "Docker Compose",
    "cargo.toml": "Rust",
    "go.mod": "Go",
    "pom.xml": "Java / Maven",
}


def parse_github_repo_url(
    raw_url: str, explicit_branch: Optional[str] = None
) -> Tuple[Optional[str], Optional[str], Optional[str], Optional[str]]:
    """Validate and parse a GitHub repository URL.

    Returns `(owner, repo, branch, error_message)`.
    Only `https://github.com/<owner>/<repo>` is permitted.
    """
    cleaned = (raw_url or "").strip()
    if not cleaned:
        return None, None, None, "Empty repository URL."

    try:
        parsed = urlparse(cleaned)
    except Exception:
        return None, None, None, "Invalid repository URL format."

    if parsed.scheme.lower() != "https" or parsed.netloc.lower() != "github.com":
        return (
            None,
            None,
            None,
            "Only public https://github.com/<owner>/<repo> URLs are supported.",
        )

    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        return None, None, None, "Repository URL must not contain credentials or query parameters."

    parts = [p for p in parsed.path.split("/") if p]
    if len(parts) < 2:
        return None, None, None, "URL must include both owner and repository name."

    owner = parts[0]
    repo = parts[1][:-4] if parts[1].endswith(".git") else parts[1]

    if not _OWNER_REPO_RE.match(owner) or not _OWNER_REPO_RE.match(repo):
        return None, None, None, "Invalid GitHub owner or repository name."

    branch = (explicit_branch or "").strip() or None
    if not branch and len(parts) >= 4 and parts[2] == "tree":
        branch = "/".join(parts[3:])

    if branch:
        if ".." in branch or not _BRANCH_RE.match(branch):
            return None, None, None, "Invalid branch name."

    return owner, repo, branch, None


def _detect_stack(paths: List[str], primary_language: str) -> List[str]:
    stack: List[str] = []
    if primary_language:
        stack.append(primary_language)
    lowered = {p.lower().rsplit("/", 1)[-1]: p for p in paths}
    for marker, label in _STACK_HINTS.items():
        if marker in lowered and label not in stack:
            stack.append(label)
    return stack[:8]


async def fetch_repo_context(
    repo_url: Optional[str],
    repo_branch: Optional[str] = None,
) -> Optional[RepoReferenceContext]:
    """Fetch public GitHub metadata, file tree, and README excerpt safely."""
    if not repo_url or not repo_url.strip():
        return None

    owner, repo_name, branch, err = parse_github_repo_url(repo_url, repo_branch)
    if err or not owner or not repo_name:
        return RepoReferenceContext(
            repo_url=repo_url.strip(),
            repo_slug="",
            branch=repo_branch or "",
            status="invalid",
            status_detail=err or "Invalid GitHub repository URL.",
        )

    slug = f"{owner}/{repo_name}"
    canonical_url = f"https://github.com/{slug}"
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "BriefReady-RepoGrounding/1.0",
    }

    try:
        async with httpx.AsyncClient(
            timeout=6.0, follow_redirects=False, headers=headers
        ) as client:
            meta_resp = await client.get(f"https://api.github.com/repos/{slug}")
            if meta_resp.status_code == 404:
                return RepoReferenceContext(
                    repo_url=canonical_url,
                    repo_slug=slug,
                    branch=branch or "",
                    status="unreachable",
                    status_detail=f"Repository {slug} not found or is private.",
                )
            if meta_resp.status_code in (403, 429):
                return RepoReferenceContext(
                    repo_url=canonical_url,
                    repo_slug=slug,
                    branch=branch or "",
                    status="unreachable",
                    status_detail="GitHub API rate limit reached; proceeding without repo context.",
                )
            if meta_resp.status_code >= 400:
                return RepoReferenceContext(
                    repo_url=canonical_url,
                    repo_slug=slug,
                    branch=branch or "",
                    status="unreachable",
                    status_detail=f"GitHub returned HTTP {meta_resp.status_code}.",
                )

            meta = meta_resp.json()
            resolved_branch = branch or meta.get("default_branch") or "main"
            description = (meta.get("description") or "").strip()
            primary_language = (meta.get("language") or "").strip()
            topics = [str(t) for t in (meta.get("topics") or [])[:8]]

            # Fetch file tree (best-effort)
            file_paths: List[str] = []
            tree_resp = await client.get(
                f"https://api.github.com/repos/{slug}/git/trees/{resolved_branch}",
                params={"recursive": "1"},
            )
            if tree_resp.status_code == 200:
                tree_data = tree_resp.json()
                for entry in tree_data.get("tree", []):
                    path = entry.get("path", "")
                    if not path or any(path.startswith(p) for p in _IGNORED_PREFIXES):
                        continue
                    if entry.get("type") == "blob":
                        file_paths.append(path)
                    if len(file_paths) >= 50:
                        break

            # Fetch README excerpt (best-effort)
            readme_excerpt = ""
            readme_resp = await client.get(
                f"https://api.github.com/repos/{slug}/readme",
                params={"ref": resolved_branch},
            )
            if readme_resp.status_code == 200:
                rdata = readme_resp.json()
                raw_b64 = rdata.get("content", "")
                if raw_b64:
                    try:
                        decoded = base64.b64decode(raw_b64).decode("utf-8", errors="ignore")
                        readme_excerpt = decoded.strip()[:1200]
                    except Exception:
                        readme_excerpt = ""

            detected_stack = _detect_stack(file_paths, primary_language)
            return RepoReferenceContext(
                repo_url=canonical_url,
                repo_slug=slug,
                branch=resolved_branch,
                status="linked",
                status_detail=f"Linked ({slug} @ {resolved_branch})",
                description=description,
                primary_language=primary_language,
                topics=topics,
                file_paths=file_paths,
                readme_excerpt=readme_excerpt,
                detected_stack=detected_stack,
            )
    except Exception as exc:
        logger.warning("GitHub repo fetch failed for %s: %s", slug, type(exc).__name__)
        return RepoReferenceContext(
            repo_url=canonical_url,
            repo_slug=slug,
            branch=branch or "",
            status="unreachable",
            status_detail="Could not reach GitHub API (timeout or network error); proceeding without repo context.",
        )
