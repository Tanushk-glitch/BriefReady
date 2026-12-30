# BriefReady — Phase 3 Implementation Plan

> **Date:** 2026-12-30  
> **Working Directory:** `D:\BriefReady_Tanushk_Repo` (strict local-only copy; zero remote git operations)  
> **Recovery Branch:** `backup/pre-consolidation-20261230-013049` @ `ca21d8c`  
> **Backup Dir:** `D:\BriefReady_Backups\BriefReady_pre_consolidation_20261230-013049`

---

## 1. Phase 3A — Antigravity UI/UX Skills Installed (Strictly on `D:\`)

Antigravity natively discovers workspace skills under `<repo>/.agents/skills/<name>/SKILL.md` (verified via `agy-customizations/SKILL.md`). All five skills were installed locally inside **`D:\BriefReady_Tanushk_Repo\.agents\skills\`** using `npx skills add ... -a antigravity -y` (no `-g`, zero `C:` drive installs, npm/temp caches routed to `D:\DevCache\`):

| Skill | Source | Location (`D:`) | Security Scan | Purpose |
|---|---|---|---|---|
| `frontend-design` | `anthropics/skills` | `.agents/skills/frontend-design/SKILL.md` | Safe / 0 alerts | Studio-grade layout, typography, palette & copy direction |
| `web-design-guidelines` | `vercel-labs/agent-skills` | `.agents/skills/web-design-guidelines/SKILL.md` | Safe / 0 alerts | Accessibility, keyboard nav, contrast & UX audit |
| `vercel-react-best-practices` | `vercel-labs/agent-skills` | `.agents/skills/vercel-react-best-practices/SKILL.md` | Safe / 0 alerts | React render, data-fetching & bundle performance |
| `vercel-composition-patterns` | `vercel-labs/agent-skills` | `.agents/skills/vercel-composition-patterns/SKILL.md` | Safe / 0 alerts | Maintainable component architecture |
| `web-animation-design` | `vercel-labs/open-agents` | `.agents/skills/web-animation-design/SKILL.md` | Safe / 0 alerts | Subtle, GPU-accelerated `ease-out` micro-interactions + reduced motion |

---

## 2. Current State Findings (Pre-Phase 3)

- **UI Pain Points Identified:**
  - Dark obsidian 2-zone IDE layout feels technical and crowded for first-time users.
  - No public **Landing Page** explaining *BriefReady — Clarity Before Commitment.*
  - No **Dashboard** overview showing total projects, needing clarification, readiness summary, and recent briefs.
  - `AuthGate.jsx` renders Clerk `<SignIn />` only (no Sign-Up toggle, no **Try Demo** button).
  - No **one-click Judge Demo** experience (`DEMO MODE` badge + isolated read-only demo workspace).
  - Project creation uses a single cramped modal rather than a calm 3-step guided flow.
  - No UI to mark clarification questions **answered** or record client answer notes.
  - `EditableBrief` lacks explicit **Objectives, Scope, Responsibilities, Dependencies** fields.
  - `KpiStrip.jsx` hides the heuristic completeness disclaimer in a hover tooltip.
  - `LeftRail.jsx` deletes projects with zero confirmation; `"Client Share Link"` copies plain text.
  - Overlapping vague-term highlights are dropped in `src/lib/utils.js`.
  - Unused legacy files (`CenterPane.jsx`, `RightPane.jsx`, `PipelineTelemetry.jsx`) clutter `frontend/src/components/`.
- **Backend / Security Pain Points Identified:**
  - `POST /api/projects/{id}/reanalyze` wipes manual overrides, checked deliverables, and client answers.
  - `database.py:86` passes raw search text `q` into MongoDB `$regex` unescaped.
  - `database.py` silently falls back to in-memory storage even in `APP_ENV=production`.
  - `ProjectDocument` drops the `contradictions` list from `AnalyzeResponse`.
  - No deliverable edit/delete endpoints and no dedicated clarification answer endpoint.
  - No server-signed read-only demo session (`POST /api/demo/session`).

---

## 3. Design System & Information Architecture

### Visual Direction: Calm, Editorial Light SaaS
A crisp, approachable, daylight-first interface designed so a first-time user or hackathon judge immediately understands every screen without needing to learn AI jargon.

- **Palette (named hex tokens):**
  - Canvas background: `#F8F9FB` (cool porcelain)
  - Card surface: `#FFFFFF` (crisp white, `1px` `#E5E7EB` hairline border, subtle `0 1px 2px rgba(15,23,42,0.04)`)
  - Primary ink: `#0F172A` (high-contrast slate)
  - Secondary ink: `#475569` / muted `#64748B`
  - Primary brand accent: `#1D4ED8` (hover `#1E40AF`, soft `#EFF6FF`, border `#BFDBFE`)
  - Semantic statuses (strictly consistent, never decorative):
    - **Confirmed:** `#059669` on `#ECFDF5` (border `#A7F3D0`)
    - **Unclear / Needs Review:** `#B45309` on `#FFFBEB` (border `#FDE68A`)
    - **Missing / Risk:** `#BE123C` on `#FFF1F2` (border `#FECDD3`)
    - **Demo Mode:** `#6D28D9` on `#F5F3FF` (border `#DDD6FE`)
- **Typography:**
  - Primary UI & Display: `Plus Jakarta Sans` (geometric, warm, highly readable)
  - Quoted evidence / version tags: `JetBrains Mono`
  - Minimum readable body sizes: `13px–15px` (eliminating cramped `10px` micro-labels).
- **Motion (`web-animation-design`):**
  - `ease-out` `cubic-bezier(0.215, 0.61, 0.355, 1)` at `150–220ms` (`transform`/`opacity` only)
  - Subtle `:active` `scale(0.98)` on buttons
  - Full `@media (prefers-reduced-motion: reduce)` support

### Information Architecture & Navigation
- **Unauthenticated Views:**
  - **Landing Page** (`/`) — Hero, interactive brief preview snapshot, 3-step *How It Works*, core value pillars, **Get Started**, **Sign In**, and **Try Demo — Explore BriefReady**, clean footer.
  - **Auth Screen** — Sign-In / Sign-Up toggle (real Clerk `<SignIn />` / `<SignUp />` when configured; honest local notice + **Try Demo** when Clerk keys are not yet supplied).
- **Authenticated Workspace Shell (Left Sidebar + Main Content):**
  - Global Sidebar: **Overview** (Dashboard), **My Projects**, **Create Project**, **Settings** (+ profile / Sign Out / Demo Mode banner)
  - Mobile: Slide-over responsive drawer
- **Project Workspace Tabs (clear horizontal bar):**
  1. **Overview** — Executive readiness summary, visible disclaimer, status breakdown, quick next actions, original client request preview
  2. **Analysis** — Clickable highlighted source request (fixing overlapping vague-term spans!), Confirmed / Unclear / Missing / Vague Language / Risks & Contradictions sections, manual override preserving AI status
  3. **Clarification** — Prioritized questions, rationale, Copy Single / Copy All, client answer input & Mark as Answered persistence
  4. **Project Brief** — Structured editable brief (Overview, Objectives, Scope, Deliverables, Constraints, Responsibilities, Dependencies, Timeline, Items To Be Confirmed), Save Version, PDF & Markdown Export
  5. **Deliverables** — Requirement-linked checklist with progress bar, toggle, add, edit, delete
  6. **History** — Version timeline showing snapshots, authors, timestamps, counts, and brief changes

---

## 4. Authentication & One-Click Judge Demo Architecture

- **Clerk Primary Auth:**
  - Frontend supports both `<SignIn />` and `<SignUp />` via `ClerkProvider` when `VITE_CLERK_PUBLISHABLE_KEY` is configured, plus `<UserButton />` and clean sign-out.
  - Backend verifies RS256 Clerk JWTs via cached `PyJWKClient` (`CLERK_JWKS_URL` + `CLERK_ISSUER`).
  - `APP_ENV=production` fails closed with `503` if Clerk is unset (even if `ALLOW_DEV_AUTH_FALLBACK=true`).
- **Secure One-Click Judge Demo (`POST /api/demo/session`):**
  - Rate-limited per IP (sliding window).
  - Server signs a short-lived HMAC-SHA256 demo session token (`demo_jwt:<b64payload>.<sig>`, 2-hour TTL) using `DEMO_SESSION_SECRET` (or ephemeral CSPRNG secret at startup — zero hardcoded keys).
  - Binds strictly to dedicated isolated owner ID `"__briefready_demo__"` with `is_demo=True`.
  - Pre-seeded idempotently with 2 realistic demo projects (**SalesPulse B2B SaaS MVP** with contradictions, vague terms, answered & pending questions, manual override, checked deliverables, v2 history; and **Lumen Goods Storefront Redesign**).
  - **Strict Read-Only Protection:** Every mutating endpoint (`POST`/`PUT`/`PATCH`/`DELETE` on `/api/projects...`) runs `require_write_access(user)` and returns `403 Forbidden` for demo sessions, guaranteeing judges cannot alter or pollute real customer data.
  - Prominent **`DEMO MODE`** banner & header badge in the UI with a direct **Sign in to save your own** action.
  - *Note:* When real Clerk keys and a dedicated demo Clerk user ID are later provided, Clerk Sign-In Token generation can optionally be plugged in alongside this flow.

---

## 5. MongoDB Persistence & Data Model Upgrades

- **Hardening (`backend/app/database.py`):**
  - Escape search query `q` via `re.escape()` before MongoDB `$regex`.
  - Fail closed in `APP_ENV=production` when `MONGODB_URI` is missing or unreachable (raise startup error instead of silently falling back to memory).
  - Keep strict `owner_id` scoping on every read/write/delete and indexes: `(owner_id, updated_at desc)`, unique `(owner_id, id)`, `(owner_id, tags)`.
- **Schema Enhancements (`backend/app/schemas.py`):**
  - `EditableBrief`: add backward-compatible `objectives`, `scope_summary`, `responsibilities`, `dependencies` (explicitly marked `"To be confirmed"` when absent).
  - `ProjectDocument`: persist `contradictions` list.
  - `ProjectVersion`: add optional `requirements_snapshot` & `deliverables_snapshot`; record version on manual overrides too.
  - `AuthenticatedUser`: add `is_demo: bool = False`.
- **Re-analysis Preservation (`backend/app/routers/projects.py`):**
  - Preserve manual overrides (matched by normalized `source_quote`), checked deliverables (matched by normalized `title`), and saved clarification answers (matched by `gap_key` or normalized `source_quote`).
- **New Endpoints:**
  - `POST /api/demo/session` — issue short-lived read-only judge demo token
  - `PATCH /api/projects/{id}/questions/{question_id}` — update `answered` & `answer_note`
  - `PATCH /api/projects/{id}/deliverables/{deliverable_id}` — now supports editing `title`/`category`/`description` as well as toggling `completed`
  - `DELETE /api/projects/{id}/deliverables/{deliverable_id}` — delete deliverable item

---

## 6. Execution Sequence

1. **Phase 3A** *(done)*: Audit, install 5 official skills on `D:\`, write this plan.
2. **Phase 3B**: Backend upgrades (`config.py`, `schemas.py`, `database.py`, `auth.py`, `services/demo_seed.py`, `routers/demo.py`, `routers/projects.py`, `services/heuristic_analyzer.py`, `services/exporters.py`, `main.py`, expanded `tests/test_api.py`).
3. **Phase 3C**: Frontend design system (`index.html`, `tailwind.config.js`, `index.css`), API client, auth context (with Demo Mode), Landing Page, Auth Page, App Shell (Sidebar + Mobile Drawer), Dashboard Overview, My Projects, Settings.
4. **Phase 3D**: Guided 3-step Project Creation Flow, Project Workspace (Overview, Analysis with fixed overlapping highlights, Clarification Q&A tracking, Brief Editor with new fields, Deliverables CRUD, History timeline), Loading Skeletons, Error States, Delete Confirmation Modal, Toasts.
5. **Phase 3E**: Run backend `pytest`, frontend `vite build`, live API/proxy smoke tests (including Demo Mode isolation & read-only `403`, re-analysis preservation, exports), and browser inspection if Chrome debugging is enabled.
6. **Phase 3F**: Generate `PHASE_3_IMPLEMENTATION_REPORT.md` with honest `VERIFIED` / `PARTIALLY VERIFIED` / `BLOCKED` / `FAILED` statuses and stop for review.
