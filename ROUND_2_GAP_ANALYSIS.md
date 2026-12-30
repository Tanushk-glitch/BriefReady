# BriefReady — Round 2 Implementation Audit & Gap Analysis

> **Audit Date:** 2026-12-30  
> **Repository:** `D:\BriefReady_Tanushk_Repo` (`main` @ `ca21d8c`)  
> **Audit Mode:** Read-only inspection and planning (no source files modified, no packages installed, no secrets printed)  
> **Note:** An earlier general audit ([PROJECT_AUDIT_REPORT.md](file:///D:/BriefReady_Tanushk_Repo/PROJECT_AUDIT_REPORT.md)) already exists untracked in the repo root; this report specifically audits against the agreed **Round 2 development requirements**.

---

## 1. Executive Summary

BriefReady (*"Clarity Before Commitment."*) has a strong, well-structured **fallback-capable MVP skeleton** on both backend and frontend. Its deterministic heuristic analyzer, verbatim evidence grounding validator, owner-isolated project API, manual override preservation, clarification question synthesizer, deliverables checklist, and PDF/Markdown exports all work reliably in backend unit and smoke tests.

However, **BriefReady is NOT yet Round 2 complete** due to five critical blockers:

1. **Duplicate, Diverged Repository Layout:** A newer copy of the app lives inside `D:\BriefReady_Tanushk_Repo\BriefReady\` (`backend/` + `frontend/`), while stale copies remain at the repo root (`backend/` + `frontend/`). Latest UI redesign (`ca21d8c`) and 2 backend bug fixes exist only inside the nested `BriefReady/` folder.
2. **Real AI/ML Stack Is Inactive / Unintegrated:** The LangChain + Gemini/OpenAI stage is **explicitly bypassed** in `langchain_pipeline.py:325`, BERT runs only a **lexical keyword fallback**, RAG is **keyword overlap over 5 hardcoded templates** (and unused by the active heuristic analyzer), and **Langfuse is completely absent**.
3. **Database & Dependencies Not Installed / Configured:** No `.env` files exist anywhere. `motor`, `pymongo`, `reportlab`, `langchain-*`, `transformers`, `torch`, `langfuse`, and frontend `node_modules` are all missing. No MongoDB binary or service is available locally, so the backend runs solely on an **ephemeral in-memory dictionary**.
4. **Unverified Frontend & Live Clerk Auth:** The React/Vite UI has never been installed or visually verified in this environment, lacks a dedicated Sign-Up / registration flow, and Clerk live authentication has not been tested against real keys.
5. **Round 2 Feature Gaps:** No explicit **responsibilities or dependencies** extraction; no **objectives/scope/deliverables** sections inside `EditableBrief` itself (deliverables are separate); no UI to mark clarification questions answered or save client replies; no delete confirmation; misleading `"Client Share Link"` button (copies plain text, not a URL); re-analysis overwrites manual overrides, checked deliverables, and question answers.

**Estimated Round 2 Completion Level:** **~55–60%** overall  
- **Core Backend Logic (fallback mode):** ~80% complete (tested 8/8 passing)  
- **Frontend UI Code:** ~75% drafted (0% runtime-verified in this environment)  
- **Database & Auth Live Integration:** ~35% (code written, unconfigured/unverified)  
- **Intended AI/ML Pipeline (BERT, RAG, LangChain, LLM, Langfuse):** ~20% (wrappers/stubs exist; live AI bypassed or missing)

---

## 2. Existing Architecture

### 2.1 Critical Layout Anomaly (Root vs. Nested `BriefReady/`)

Before doing any development, the team must resolve the split-brain folder structure:

| Location | Status | Key Differences |
|---|---|---|
| `D:\BriefReady_Tanushk_Repo\backend\` & `frontend\` | **Stale** | Older Dark-Slate (`#0B1220`) 3-pane UI; older `exporters.py` and `heuristic_analyzer.py` |
| `D:\BriefReady_Tanushk_Repo\BriefReady\backend\` & `frontend\` | **Active / Latest** | Warm Obsidian (`#0C0B0E`) + Burnished Copper (`#E07A5F`) + Royal Amethyst (`#A78BFA`) 2-zone redesign (`ca21d8c`); adds `TopCommandBar.jsx`, `KpiStrip.jsx`, `RightIntelligenceSuite.jsx`; fixes PDF minimal encoding/layout (`exporters.py`) and regex word-boundary false positives (`heuristic_analyzer.py`) |

> All file references below point to the **active nested copy (`BriefReady/...`)** unless explicitly noting the root copy.

### 2.2 Frontend Architecture (`BriefReady/frontend/`)
- **Stack:** React `^18.3.1`, Vite `^6.0.5` (proxies `/api` → `http://127.0.0.1:8000`), Tailwind CSS `^3.4.17`, `lucide-react`, `@clerk/clerk-react ^5.15.0`. No TypeScript, no automated frontend tests.
- **Entrypoint:** `src/main.jsx` wraps `<App />` in `<ClerkProvider>` + `<ClerkAuthBridge>` if `VITE_CLERK_PUBLISHABLE_KEY` is set; otherwise wraps in `<DevAuthBridge>` (local multi-user switcher: `dev_user_local`, `dev_user_pm`).
- **Main Shell:** `src/App.jsx` renders a 2-zone asymmetric layout (`42%` left / `58%` right) with a slim `200px` `LeftRail`, `TopCommandBar`, `KpiStrip`, mobile slide-over drawer, modal (`NewProjectModal`), and toast feedback.
- **API Client:** `src/lib/api.js` injects Clerk Bearer JWT (or `X-Dev-User-Id` / `X-Dev-User-Name` headers in dev mode) and handles JSON/error parsing + Blob file downloads for PDF/Markdown exports.
- **Key Components (Active):** `LeftRail.jsx`, `TopCommandBar.jsx`, `KpiStrip.jsx`, `SourceTraceView.jsx`, `RiskAlertCards.jsx`, `RightIntelligenceSuite.jsx`, `RequirementCard.jsx`, `EditableBriefPanel.jsx`, `NewProjectModal.jsx`, `AuthGate.jsx`, `BrandLogo.jsx`.
- **Orphaned Legacy Components:** `CenterPane.jsx`, `RightPane.jsx`, `PipelineTelemetry.jsx` (still present in `BriefReady/frontend/src/components/` but not imported/rendered in `App.jsx`).

### 2.3 Backend Architecture (`BriefReady/backend/`)
- **Stack:** FastAPI `>=0.115.0,<1.0.0`, Uvicorn, Pydantic v2, `pydantic-settings`, `python-dotenv`, `PyJWT[crypto]`, `httpx`, `pytest`. (Missing from local env: `motor`, `pymongo`, `reportlab`, `langchain-core`, `langchain-google-genai`, `langchain-openai`, `transformers`, `torch`, `langfuse`, `pytest-asyncio`.)
- **Entrypoint:** `app/main.py` initializes `repo.connect()` in FastAPI `lifespan`, enables CORS from `CORS_ORIGINS` (exposing `Content-Disposition`), mounts `analyze.router` and `projects.router`, and exposes `/api/health` and `/api/me`.
- **API Surface (15 routes):**
  - System/Auth: `GET /api/health`, `GET /api/me`, `GET /api/pipeline/status`
  - Analysis: `POST /api/analyze`
  - Projects: `GET /api/projects?q=`, `POST /api/projects`, `GET /api/projects/{id}`, `PUT /api/projects/{id}`, `POST /api/projects/{id}/reanalyze`, `DELETE /api/projects/{id}`
  - Requirements & Deliverables: `PATCH /api/projects/{id}/requirements/{reqId}/override`, `PATCH /api/projects/{id}/deliverables/{deliverableId}`, `POST /api/projects/{id}/deliverables`
  - Exports: `GET /api/projects/{id}/export/markdown`, `GET /api/projects/{id}/export/pdf`

### 2.4 Database & Schema Architecture (`app/database.py`, `app/schemas.py`)
- **Repository:** `ProjectRepository` using `motor.motor_asyncio.AsyncIOMotorClient` (`serverSelectionTimeoutMS=2500`). Silently falls back to in-memory dicts (`_memory_projects`, `_memory_rag`) if `MONGODB_URI` is empty or connection fails.
- **Collections & Indexes (defined in `connect()`):**
  - `projects` — indexed on `(owner_id, updated_at desc)` and unique `(owner_id, id)`
  - `rag_knowledge` — indexed on `(owner_id, tags)` and seeded with 5 `__global__` playbook docs
- **Domain Models (`schemas.py`):** `ProjectDocument`, `ProjectSummary`, `ProjectVersion`, `EditableBrief`, `RequirementItem`, `SourceSpan`, `VagueTermFlag`, `RiskAlert`, `ClarificationQuestion`, `DeliverableItem`, `HeuristicCompleteness`, `PipelineTelemetry`, `AgentStageStatus`, `AuthenticatedUser`.
- **Isolation:** Every repository read/write scopes queries by `owner_id` (`user.user_id`). Cross-owner access returns `404`.

### 2.5 Authentication Architecture (`app/auth.py`)
- **Production Mode:** Triggered when both `CLERK_JWKS_URL` and `CLERK_ISSUER` start with `https://`. Verifies RS256 JWTs via cached `PyJWKClient` (`lifespan=3600`, `leeway=10`, optional `audience` verification, trailing-slash issuer normalization). Strictly rejects dev headers with `401`.
- **Dev Fallback Mode:** Triggered when Clerk URLs are unset AND `ALLOW_DEV_AUTH_FALLBACK=true` (both are true by default!). Accepts `Bearer dev:<id>` or `X-Dev-User-Id` header, defaulting to `dev_user_local`.

### 2.6 AI/ML Pipeline Verification (Phase 3)

| Technology | Expected Responsibility | Integrated? | Where Implemented | Genuinely Used? | Functional? | Placeholders / Mock / Fallback? | Outputs Validated? |
|---|---|---|---|---|---|---|---|
| **BERT** | Requirement classification & NLP | **Partial (Adapter Only)** | `BriefReady/backend/app/services/bert_classifier.py` | Only fallback is used | Lexical fallback works; real BERT **unverified** | **Yes** — defaults to `_heuristic_classify()` (`lexical-calibrated-v2`). `ENABLE_BERT=false`, `transformers`/`torch` commented out & uninstalled, no fine-tuned model weights exist. | Basic dict keys (`category`, `confidence`, `hedged`, `label`); no Pydantic schema on remote endpoint response. |
| **RAG** | Context retrieval & enrichment | **Partial (Playbook Overlap)** | `BriefReady/backend/app/services/rag_retriever.py` + `database.py` | **No** (retrieved docs are ignored by active analyzer!) | Keyword overlap runs; **no enrichment occurs** | **Yes** — 5 hardcoded templates in `_default_rag_templates()`; no embeddings, no vector DB, no semantic search, no upload API. `run_heuristic_analysis()` ignores `rag_docs` completely. | No schema validation on retrieved `rag_knowledge` dicts beyond `.get()`. |
| **LangChain** | AI workflow orchestration | **Written, Bypassed** | `BriefReady/backend/app/services/langchain_pipeline.py` (backup: `.bak`) | **No** — bypassed at line `325` | **No** (`langchain-*` not installed & line `325` hardcodes `result = None`) | **Yes** — line `325`: `result, _fallback_reason = None, "Heuristic analyzer active (LangChain LLM disabled)"`. Also omitted from `GET /api/pipeline/status`. | `_try_langchain_llm()` validates parsed JSON with Pydantic v2 (`RequirementItem`, etc.) + `_ensure_anchored_questions()` + `ground_requirements()`, but code is dead. |
| **Generative Model API** | Brief & question generation | **Written, Bypassed** | `_try_langchain_llm()` in `langchain_pipeline.py` (`config.py:34-38`) | **No** — bypassed at line `325` | **No** — no API keys configured, packages uninstalled, invalid default model `gemini-3.8-flash` | **Yes** — heuristic rule engine (`briefready-heuristic-v2`) generates all briefs, requirements, risks, questions, and deliverables instead of an LLM. | Inside dead code: JSON fence stripping + Pydantic validation + anchor check. No retry/repair loop if JSON is malformed. |
| **Langfuse** | AI tracing & evaluation | **Not Integrated** | None (`requirements.txt` and codebase have zero references) | **No** | **No** | N/A — completely absent. Only in-memory `PipelineTelemetry` per response exists (and `PipelineTelemetry.jsx` is orphaned in the UI). | N/A |

---

## 3. Feature Status Matrix

Statuses strictly restricted to: `COMPLETE`, `PARTIALLY IMPLEMENTED`, `NOT IMPLEMENTED`, `NEEDS VERIFICATION`.

### A. Authentication and User Workspace

| Feature | Status | Evidence / File Path | What's Missing |
|---|---|---|---|
| Clerk login and registration | `PARTIALLY IMPLEMENTED` | `BriefReady/backend/app/auth.py`, `BriefReady/frontend/src/main.jsx`, `BriefReady/frontend/src/components/AuthGate.jsx` | No dedicated Sign-Up / registration flow or route (only `<SignIn />` widget when configured); no `.env` keys; live Clerk flow untested. |
| User session management | `NEEDS VERIFICATION` | `BriefReady/frontend/src/hooks/useAuthContext.jsx`, `BriefReady/backend/app/auth.py` | Clerk token refresh, expiry handling, and sign-out cannot be verified without live Clerk credentials and installed `node_modules`. Dev-mode switcher works only via `localStorage` + `X-Dev-User-Id`. |
| User-specific dashboard | `NEEDS VERIFICATION` | `BriefReady/frontend/src/App.jsx`, `BriefReady/frontend/src/components/LeftRail.jsx`, `BriefReady/frontend/src/components/KpiStrip.jsx` | Full UI code exists in nested copy, but `node_modules` is missing and frontend has never been rendered/verified in this environment. |
| Create, view, edit and delete projects | `PARTIALLY IMPLEMENTED` | `BriefReady/backend/app/routers/projects.py`, `BriefReady/frontend/src/App.jsx`, `LeftRail.jsx`, `EditableBriefPanel.jsx` | Backend CRUD verified by pytest/smoke test. Frontend lacks **delete confirmation/undo**, cannot edit title/client directly from sidebar (only inside Tab 3), and UI is unverified at runtime. |
| Multiple projects per user | `COMPLETE` | `BriefReady/backend/app/database.py`, `routers/projects.py`, `tests/test_api.py` | Verified in-memory multi-project CRUD + search (`GET /api/projects?q=`). Note unescaped MongoDB regex bug when Mongo is active. |
| MongoDB persistence | `PARTIALLY IMPLEMENTED` | `BriefReady/backend/app/database.py` | Motor async repo and indexes are coded, **but `motor`/`pymongo` are not installed and no MongoDB instance/URI is configured**. Runs on ephemeral in-memory dict today. |
| User-level data isolation | `COMPLETE` | `BriefReady/backend/app/database.py` (`owner_id` scoping), `routers/projects.py`, `test_owner_id_isolation_and_crud_lifecycle` | Verified via pytest (`owner_b` gets `[]` on list and `404` on GET/DELETE of `owner_a`'s project). Still needs live re-verification against MongoDB + real Clerk JWTs. |

### B. Client Request Input

| Feature | Status | Evidence / File Path | What's Missing |
|---|---|---|---|
| Input form for client project requests | `NEEDS VERIFICATION` | `BriefReady/frontend/src/components/NewProjectModal.jsx` | Code supports create & reanalyze modes, optional title/client, char count, and 3 sample requests; runtime UI unverified (`node_modules` missing). |
| Original request preservation | `COMPLETE` | `BriefReady/backend/app/schemas.py` (`raw_request`), `routers/projects.py`, `SourceTraceView.jsx`, `exporters.py` | `raw_request` is stored verbatim, rendered line-numbered, and appended to Markdown/PDF exports. *(Note: `ProjectVersion` does not snapshot `raw_request` across re-analyses.)* |
| Project creation and request association | `COMPLETE` | `BriefReady/backend/app/routers/projects.py` (`POST /api/projects`) | Verified: creates `ProjectDocument` associating `owner_id`, `raw_request`, analysis results, and v1 snapshot. |
| Input validation and error handling | `COMPLETE` | `BriefReady/backend/app/schemas.py` (`min_length=10, max_length=25000`), `NewProjectModal.jsx` (`localStorage` draft preserved on error) | Backend Pydantic validation active; frontend preserves unsaved draft in `localStorage` and shows error banner on failure. |

### C. Requirement Extraction and Intelligence

| Feature | Status | Evidence / File Path | What's Missing |
|---|---|---|---|
| Extraction of features and requirements | `PARTIALLY IMPLEMENTED` | `BriefReady/backend/app/services/heuristic_analyzer.py`, `langchain_pipeline.py` | Deterministic clause-splitting extractor works and passes tests, but **LLM-based semantic extraction is bypassed** (`langchain_pipeline.py:325`). Complex multi-feature sentences become single coarse clauses. |
| Deliverables identification | `PARTIALLY IMPLEMENTED` | `BriefReady/backend/app/services/heuristic_analyzer.py` (`_build_deliverables`) | Rule-based builder emits up to ~9 deliverables tied to requirement categories. No LLM-driven deliverable decomposition. |
| Constraints and deadline extraction | `PARTIALLY IMPLEMENTED` | `heuristic_analyzer.py` (`_CONCRETE_DATE_RE`, `_BUDGET_NUM_RE`, `TIMELINE`/`BUDGET`/`COMPLIANCE` categories) | Extracts basic numeric budgets/dates and timeline/budget risks heuristically. Misses nuanced non-financial/non-date constraints (e.g., vendor lock-in, browser matrix, regulatory specifics) without live LLM. |
| Responsibilities and dependencies where explicitly stated | `NOT IMPLEMENTED` | `BriefReady/backend/app/schemas.py` (no category/field), `heuristic_analyzer.py`, `langchain_pipeline.py` | Zero dedicated schema model, `RequirementCategory`, prompt rule, or heuristic extractor for stakeholder responsibilities or task/external dependencies (only a generic missing-content question asks who supplies assets). |
| Confirmed / Unclear / Missing classification | `COMPLETE` | `schemas.py` (`RequirementStatus`), `heuristic_analyzer.py`, `grounding.py`, `RequirementCard.jsx`, `PATCH .../override` | Works reliably with manual overrides strictly preserving original `ai_status`. Verified by `test_manual_override_preserves_original_ai_status`. |
| Evidence/source phrase associated with requirements | `COMPLETE` | `BriefReady/backend/app/services/grounding.py` (`find_exact_span`, `ground_requirements`), `SourceTraceView.jsx`, `RequirementCard.jsx` | Exact/case-insensitive/whitespace-normalized substring verification; downgrades ungrounded `confirmed` items to `unclear`. *(Minor UI bug: overlapping vague-term spans dropped in `utils.js:90-99`.)* |
| Vague language detection and explanation | `COMPLETE` | `heuristic_analyzer.py` (`_VAGUE_TERM_RULES` — 15 terms incl. `"clunky"`), `ground_vague_terms`, `SourceTraceView.jsx` | Verified on sample prompts (`modern`, `premium`, `simple`, `asap`, etc.) with exact span, reason, cautious impact note, and suggested clarification. *(Limited to 15 static keywords without live LLM.)* |

### D. Clarification Question Generation

| Feature | Status | Evidence / File Path | What's Missing |
|---|---|---|---|
| Generate questions from unclear requirements | `PARTIALLY IMPLEMENTED` | `BriefReady/backend/app/services/heuristic_analyzer.py` (`_build_questions`) | Generates strong anchored questions from unclear items, contradictions, and vague terms deterministically — **not via live AI/LLM** (`langchain_pipeline.py:325` bypassed). |
| Identify missing information | `COMPLETE` | `heuristic_analyzer.py` (`_add_missing_requirements`, `missing_fields`) | Explicitly checks Budget, Timeline, Audience, Success Metrics, Content, and conditional Compliance. |
| Prioritise questions | `COMPLETE` | `schemas.py` (`QuestionPriority`), `heuristic_analyzer.py` (sorts `CRITICAL` → `LOW`) | Verified sorting & badge rendering (`PRIORITY_META`). |
| Avoid redundant questions | `COMPLETE` | `heuristic_analyzer.py` (`seen_gap_keys`, `covered_vague_terms`), `langchain_pipeline.py` (`_ensure_anchored_questions`), `test_questions_are_client_specific_and_anchored` | Deduplicates by `gap_key` / related field and prevents overlap between contradictions, unclear items, and vague terms. |
| Copy questions for sharing with clients | `PARTIALLY IMPLEMENTED` | `BriefReady/frontend/src/components/RightIntelligenceSuite.jsx`, `src/lib/utils.js` (`copyToClipboard`) | Copy single & Copy All exist in UI code (unverified visually). **Missing:** `"Client Share Link"` button is misleading (copies plain text summary, not a real URL), and **zero UI exists to mark questions answered or enter `answer_note`** (even though schema & exporters support them). |

### E. Structured Project Brief Generation

| Feature | Status | Evidence / File Path | What's Missing |
|---|---|---|---|
| Generate a structured project brief | `PARTIALLY IMPLEMENTED` | `heuristic_analyzer.py` (`_build_editable_brief`), `schemas.py` (`EditableBrief`), `langchain_pipeline.py` | Heuristic builder populates brief by concatenating up to 2 verbatim quotes per category — functional fallback, **not a rich AI-synthesized narrative brief** because LLM is bypassed. |
| Include confirmed requirements | `PARTIALLY IMPLEMENTED` | `EditableBrief`, `exporters.py` (full requirements matrix exported) | Confirmed requirements appear in the Requirements tab & exported Matrix, but `EditableBrief` itself only summarizes counts + 2 quotes per category rather than listing confirmed requirements cleanly inside the brief body. |
| Mark unresolved information as "To be confirmed" | `COMPLETE` | `heuristic_analyzer.py:1032-1042`, `exporters.py` (`or 'To be confirmed'`) | Missing audience/timeline/budget default to `"To be confirmed..."` in both heuristic output and Markdown/PDF exports. |
| Include project objectives, deliverables, scope and constraints | `PARTIALLY IMPLEMENTED` | `schemas.py` (`EditableBrief`), `EditableBriefPanel.jsx` | Has `executive_summary`, `target_audience`, `timeline_summary`, `budget_summary`, `technical_notes`, `constraints_and_assumptions`, `out_of_scope`. **Missing dedicated editable fields for explicit Objectives, In-Scope summary, Responsibilities/Dependencies, and inline Deliverables summary inside `EditableBrief`.** |
| Editable brief interface | `NEEDS VERIFICATION` | `BriefReady/frontend/src/components/EditableBriefPanel.jsx` | Form code exists with dirty tracking, save version button, change summary, and collapsible history drawer — runtime UI unverified (`node_modules` missing). |
| Ensure unsupported assumptions are not presented as confirmed facts | `COMPLETE` | `grounding.py` (`ground_requirements`, `ensure_cautious_wording`), `heuristic_analyzer.py`, `schemas.py` | Ungrounded items downgraded to `unclear` (`grounded=False`); cautious wording enforced on impact notes; indicative completeness disclaimer included in API/exports. *(Minor UI issue: `KpiStrip.jsx:22` hides disclaimer in a hover `title` tooltip.)* |

### F. Deliverables Checklist

| Feature | Status | Evidence / File Path | What's Missing |
|---|---|---|---|
| Generate checklist items from project requirements | `COMPLETE` | `heuristic_analyzer.py` (`_build_deliverables`), `schemas.py` (`DeliverableItem`) | Generates kickoff, design (if design/vague), up to 4 requirement-linked items (`source_requirement_id`), compliance (if applicable), and QA/handoff. |
| Display checklist within the project | `NEEDS VERIFICATION` | `BriefReady/frontend/src/components/RightIntelligenceSuite.jsx` (Tab 3) | UI code exists with progress bar, category pill, status dot, and add form; runtime UI unverified (`node_modules` missing). |
| Allow users to mark tasks as completed | `COMPLETE` | `routers/projects.py` (`PATCH .../deliverables/{id}`), `RightIntelligenceSuite.jsx` | Backend toggle verified by `test_deliverables_and_exports_markdown_pdf`. *(No edit/delete deliverable endpoints or UI yet.)* |
| Persist checklist progress | `PARTIALLY IMPLEMENTED` | `routers/projects.py` (`repo.save_project`), `database.py` | Persists during server uptime in memory dict; **does NOT survive server restarts until MongoDB is installed & configured**. Also **wiped on `reanalyze`**. |

### G. PDF Export and Project Management

| Feature | Status | Evidence / File Path | What's Missing |
|---|---|---|---|
| Export project briefs as PDF | `PARTIALLY IMPLEMENTED` | `BriefReady/backend/app/services/exporters.py`, `GET /api/projects/{id}/export/pdf` | Minimal pure-Python PDF 1.4 fallback verified (`200 OK`, `application/pdf`, valid `%PDF-` bytes, 8,595 B). **`reportlab` is NOT installed**, so styled ReportLab PDF rendering is unverified. *(Visual inspection of rendered PDF pages not yet done.)* |
| Save briefs against the correct project | `COMPLETE` | `routers/projects.py` (`PUT /api/projects/{id}`), `database.py` | Verified: brief updates, versions, overrides, and deliverables save against `(owner_id, project_id)`. |
| Edit project details | `PARTIALLY IMPLEMENTED` | `routers/projects.py` (`PUT /api/projects/{id}`), `EditableBriefPanel.jsx` | Backend supports updating `title`, `client_name`, `brief`, `deliverables`, `clarification_questions`. UI allows editing `title`/`client_name`/`brief` only in Tab 3 (no quick inline rename from sidebar). |
| Maintain project data after logout and login | `NEEDS VERIFICATION` | `database.py`, `auth.py`, `App.jsx` | **Cannot pass persistently today**: without MongoDB (`motor`/`pymongo` + live `MONGODB_URI`), data is lost whenever the backend restarts. Logout/login with live Clerk is also unverified. |
| Ensure users cannot access other users' projects | `COMPLETE` | `database.py` (`owner_id` query filter), `routers/projects.py`, `test_owner_id_isolation_and_crud_lifecycle` | Verified via unit test (`404` on cross-owner GET/DELETE, empty list). Requires re-verification against live MongoDB + Clerk JWTs. |

---

## 4. Working Features (Verified This Audit)

All checks executed on **`D:\BriefReady_Tanushk_Repo\BriefReady\backend`** using system Python `3.12.10` with `PYTHONDONTWRITEBYTECODE=1` and `-p no:cacheprovider` (zero source modifications, zero installs):

- **`pytest` suite:** **8/8 tests PASSED in 0.66s** (1 config warning: `asyncio_default_fixture_loop_scope` unknown because `pytest-asyncio` is absent):
  - `test_health_endpoint` — PASSED
  - `test_analyze_exact_quotes_vague_terms_and_contradictions` — PASSED
  - `test_owner_id_isolation_and_crud_lifecycle` — PASSED
  - `test_manual_override_preserves_original_ai_status` — PASSED
  - `test_deliverables_and_exports_markdown_pdf` — PASSED
  - `test_clerk_configured_blocks_dev_fallback_and_verifies_rs256_jwt` — PASSED (with synthetic RS256 key)
  - `test_invalid_gemini_key_falls_back_cleanly` — PASSED (verified API key never leaks & falls back cleanly)
  - `test_questions_are_client_specific_and_anchored` — PASSED
- **FastAPI `TestClient(app)` lifespan smoke checks (in-memory/dev fallback mode):**
  - `GET /api/health` → `200 OK` (`database_mode: memory`, `clerk_configured: false`, `llm_configured: false`)
  - `GET /api/me` → `200 OK` (`auth_mode: dev_fallback`, `user_id: dev_user_local`)
  - `GET /api/pipeline/status` → `200 OK` (`bert_classifier: fallback`, `rag_retriever: fallback`, `grounding_validator: live`)
  - `POST /api/projects` → `201 Created` (`6` requirements extracted, `engine: heuristic_fallback`)
  - `GET /api/projects/{id}/export/pdf` → `200 OK`, `application/pdf`, `8,595 bytes`, starts with `%PDF-`
  - `GET /api/projects/{id}/export/markdown` → `200 OK`, `8,875 bytes`
  - `DELETE /api/projects/{id}` → `204 No Content`

### Not Tested / Marked `NEEDS VERIFICATION`
- **Frontend rendering, interactivity, and responsiveness** — `node_modules` is missing in both `frontend/` and `BriefReady/frontend/` (no installs permitted during audit).
- **MongoDB live connection, indexing, and cross-restart persistence** — `motor`/`pymongo` missing, no `mongod` service/binary, no `.env` / `MONGODB_URI`.
- **Live Clerk login, registration, token refresh, and logout** — no `.env` / Clerk keys configured.
- **ReportLab styled PDF output** — `reportlab` is missing (only pure-Python PDF 1.4 fallback executed).
- **Live Gemini/OpenAI brief & question generation via LangChain** — packages missing, no API keys, stage explicitly bypassed in code.
- **Local or remote BERT inference** — `transformers`/`torch` missing, `ENABLE_BERT=false`, no endpoint configured.

---

## 5. Incomplete and Broken Features

1. **LangChain + Generative Model Pipeline Bypassed (`BriefReady/backend/app/services/langchain_pipeline.py:325`):**  
   `result, _fallback_reason = None, "Heuristic analyzer active (LangChain LLM disabled)"` disables Gemini and OpenAI even when valid API keys are provided. Also `config.py:36` defaults `gemini_model` to `"gemini-3.8-flash"` (invalid model ID vs. `.env.example`'s `"gemini-2.0-flash"`).
2. **RAG Context Retrieved But Discarded (`langchain_pipeline.py:319-337`):**  
   `retrieve_rag_context()` executes on every request and returns titles in `rag_context_used`, but `run_heuristic_analysis()` ignores `rag_docs` completely.
3. **Re-analysis Destroys User Work (`BriefReady/backend/app/routers/projects.py:165-197`):**  
   `POST /api/projects/{id}/reanalyze` replaces `requirements`, `deliverables`, and `clarification_questions` wholesale, wiping manual overrides, checked deliverable progress, and saved answers.
4. **Overlapping Highlight Spans Dropped (`BriefReady/frontend/src/lib/utils.js:90-99`):**  
   Greedy non-overlapping loop (`cand.start >= cursor`) drops vague-term highlights whenever a vague term sits inside a requirement clause span.
5. **Misleading `"Client Share Link"` Button (`BriefReady/frontend/src/components/RightIntelligenceSuite.jsx:206`):**  
   Calls `handleShare()` which copies plain text to the clipboard — no shareable URL is created.
6. **Clarification Question Answer UI Missing (`RightIntelligenceSuite.jsx`):**  
   Schema (`ClarificationQuestion.answered`, `answer_note`) and exporters support recorded client answers, but the frontend has zero UI controls to check them off or add notes.
7. **Heuristic Completeness Disclaimer Hidden in Tooltip (`BriefReady/frontend/src/components/KpiStrip.jsx:22`):**  
   The redesign hides the *"indicative, not a guarantee"* disclaimer in a hover `title` attribute (invisible on mobile/touch).
8. **No Project Delete Confirmation (`BriefReady/frontend/src/components/LeftRail.jsx:127-134`):**  
   Trash button deletes the project immediately with no confirmation modal or undo.
9. **Incomplete Version Snapshots & Unversioned Overrides (`schemas.py`, `routers/projects.py`):**  
   `ProjectVersion` stores only `brief` and counts — omitting `raw_request`, `requirements`, `risks`, `clarification_questions`, and `deliverables`. `PATCH .../override` does not create a version snapshot.
10. **Unescaped MongoDB Regex Search (`BriefReady/backend/app/database.py:86`):**  
    `{"$regex": search.strip(), "$options": "i"}` passes raw user input directly into MongoDB regex (vulnerable to query crashes on `[`, `(`, `\` and potential ReDoS).
11. **`ProjectDocument` Drops `contradictions` List (`schemas.py`, `routers/projects.py:106`):**  
    `AnalyzeResponse` returns separate `risks` and `contradictions` arrays, but `ProjectDocument` stores only `risks`.
12. **Orphaned Telemetry & Legacy Components:**  
    `PipelineTelemetry.jsx`, `CenterPane.jsx`, and `RightPane.jsx` sit unused inside `BriefReady/frontend/src/components/`. `App.jsx` never calls `api.getPipelineStatus()`.

---

## 6. Missing Round 2 Features

1. **Dedicated Responsibilities & Dependencies Extraction** (schema category/model, prompt rule, heuristic extractor, UI display, and export section).
2. **Explicit Brief Sections in `EditableBrief`** for Project Objectives, In-Scope summary, Responsibilities/Dependencies, and inline Deliverables summary.
3. **Clerk Sign-Up / Registration Flow** (dedicated Sign-Up link/mode in `AuthGate.jsx` alongside `<SignIn />`).
4. **Live MongoDB Persistence & `.env` Configuration** (Atlas or local MongoDB + installed `motor`/`pymongo`).
5. **Live AI/ML Stack Activation:**
   - Re-enabled LangChain + valid Gemini/OpenAI model invocation
   - Real BERT model inference (remote endpoint or local HuggingFace model cached on `D:\`)
   - True semantic RAG retrieval (embeddings/vector search + playbook management or actual enrichment of analysis)
   - **Langfuse** tracing/monitoring integration (currently 0% implemented)
6. **Clarification Question Answer Recording UI** (`answered` toggle + `answer_note` input persisted via API).
7. **Deliverable Edit & Delete Actions** (backend endpoints + UI buttons).
8. **Project Delete Confirmation Dialog** and quick rename/edit metadata affordance.
9. **True Shareable Client Link** (or honest relabeling to *"Copy Summary for Client"* if public links are out of Round 2 scope).
10. **Frontend Automated Tests & CI Setup** (currently zero frontend tests, zero Dockerfile/CI config).

---

## 7. Technical Issues

### Repository & Hygiene
- **Split-brain repo:** Top-level `backend/` & `frontend/` vs. nested `BriefReady/backend/` & `BriefReady/frontend/`.
- **Stray/backup files:** Root `package-lock.json` (95 B), `langchain_pipeline.py.bak` (x2), untracked `PROJECT_AUDIT_REPORT.md`, 3 unused legacy frontend components in `BriefReady/frontend/src/components/`.

### Dependencies & Environment (Verified Locally)
- **System Python `3.12.10`** is installed on `C:\` (pre-existing). Missing packages: `motor`, `pymongo`, `reportlab`, `langchain-core`, `langchain-google-genai`, `langchain-openai`, `transformers`, `torch`, `langfuse`, `pytest-asyncio`.
- **Version mismatches:** Installed `pydantic-settings` is `2.2.1` (below `requirements.txt`'s `>=2.4.0`); installed `pytest` is `9.1.1` (above `<9.0.0` cap).
- **Node.js `v24.19.0` / npm `11.17.0`** installed, but `node_modules` is missing in both frontend folders.
- **No `.env` files** exist in backend or frontend.
- **Drive space:** `D:` has **15.59 GB free** (adequate for venv, `node_modules`, and caches — avoid giant local PyTorch CUDA images if CPU-only or remote endpoint suffices); `C:` has **11.81 GB free**. Remember to set `PIP_CACHE_DIR`, `npm_config_cache`, `HF_HOME`, and `TORCH_HOME` to `D:\`.

### API, Database & Config Bugs
- `config.py:36`: `gemini_model = "gemini-3.8-flash"` (invalid default; `.env.example` specifies `gemini-2.0-flash`).
- `config.py:72`: Allows Gemini keys starting with `AQ.` or `AIza`, whereas error log message in `langchain_pipeline.py:114` only mentions `AIza...`.
- `database.py:86`: Unescaped MongoDB `$regex` from query parameter `q`.
- `database.py:42-76`: Silent fallback from MongoDB to in-memory store hides DB outages in production (no hard-fail flag for `APP_ENV=production`).
- `pytest.ini`: `asyncio_default_fixture_loop_scope = function` triggers warning without `pytest-asyncio`.

### Security Concerns
- **Permissive Dev Auth Default (`config.py:31`, `.env.example:21`):** `allow_dev_auth_fallback: bool = True` means if Clerk env vars are accidentally omitted in staging/production, any caller can impersonate any user via `X-Dev-User-Id` or `Bearer dev:<id>`. Should default to `False` outside `APP_ENV=development` (or hard-fail startup if `APP_ENV=production` and Clerk is unset).
- **CORS:** `allow_methods=["*"]`, `allow_headers=["*"]` with `allow_credentials=True` — fine for dev, tighten for production.
- **Unauthenticated Rate Limiting / Input Cost Protection:** Once live LLM is re-enabled, `/api/analyze` and `/api/projects` have no rate limits (risk of API quota exhaustion).
- **Positive Security Finding:** No `.env` files or secret keys are committed in git; `test_invalid_gemini_key_falls_back_cleanly` confirms API keys are not leaked in error responses.

---

## 8. Development Priority

### P0 — Critical (Required for Core Product to Work)
1. **Consolidate duplicate repo layout** — promote `BriefReady/backend/` and `BriefReady/frontend/` to repo root, delete nested duplicate, stray root `package-lock.json`, `.bak` files, and resolve unused legacy components.
2. **Create isolated `D:\` dev environment & install dependencies** — Python `.venv` on `D:\` with `requirements.txt` (+ `pytest-asyncio`, upgrade `pydantic-settings >=2.4.0`), and `npm install` for frontend (caches on `D:\`).
3. **Configure `.env` files & live MongoDB persistence** — verify real CRUD persistence across backend restarts (Atlas or local MongoDB).
4. **Configure & verify Clerk authentication (Login + Sign-Up)** — add registration option in `AuthGate.jsx`, harden `allow_dev_auth_fallback` when `APP_ENV=production`, test login/logout/session/isolation with real keys.
5. **Re-enable & validate LangChain + Generative Model API** — remove line `325` bypass in `langchain_pipeline.py`, fix `gemini_model` default (`gemini-2.0-flash` or current valid model), ensure valid JSON/Pydantic output and honest telemetry in `/api/pipeline/status`.

### P1 — High (Essential Round 2 Functionality)
6. **Add Responsibilities & Dependencies extraction** — extend `RequirementCategory` / `EditableBrief` / prompts / heuristic fallback / UI / exporters.
7. **Complete `EditableBrief` sections** — add explicit Objectives, Scope, Responsibilities/Dependencies, and inline Confirmed Requirements / Deliverables view.
8. **Preserve user work on `reanalyze`** — merge/preserve manual overrides, checked deliverables, and answered questions instead of overwriting.
9. **Clarification Question answer UI** — allow toggling `answered` and saving `answer_note` in `RightIntelligenceSuite.jsx`.
10. **Verify ReportLab styled PDF export** — visually inspect generated PDFs for layout, wrapping, page breaks, and all Round 2 sections.
11. **Fix high-impact bugs:** escape MongoDB `$regex` (`database.py:86`), fix overlapping vague-term highlights (`utils.js:90`), add delete confirmation (`LeftRail.jsx`), restore visible completeness disclaimer (`KpiStrip.jsx`), and fix/relabel `"Client Share Link"`.

### P2 — Medium (Important Supporting Functionality)
12. **Integrate genuine BERT classification** — choose remote inference endpoint or lightweight local HuggingFace model (cached on `D:\`), validate output schema, and benchmark against lexical fallback.
13. **Upgrade RAG enrichment** — feed retrieved `rag_docs` into active analysis (including fallback notes if helpful), add embedding/semantic search or structured MongoDB tag+text indexing, and validate schema.
14. **Integrate Langfuse tracing & evaluation** — wrap LangChain/LLM calls with Langfuse callbacks/traces, log latency, token usage, fallback events, and grounding pass rate.
15. **Deliverable edit & delete endpoints/UI** + quick project title/client editing from sidebar.
16. **Add full version snapshots** (include `requirements`, `risks`, `clarification_questions`, `deliverables`, `raw_request`) and snapshot manual overrides.

### P3 — Optional (Only If Time Permits)
17. **True read-only Client Share Link URL** (tokenized public share route).
18. **Frontend component/E2E tests** (Vitest / Playwright) and CI pipeline.
19. **Scope creep (`RiskKind.SCOPE_CREEP`) baseline-vs-change detection** & version diff/rollback UI (bridges into Round 3).
20. **Production deployment configs** (`Dockerfile`, `docker-compose.yml`, hosting manifests).

---

## 9. Recommended Implementation Sequence

1. **Step 1 — Repo Consolidation (Day 1 morning):** Promote `BriefReady/` to root, delete duplicate copy & stray `.bak`/`package-lock.json`, commit clean baseline.
2. **Step 2 — Environment & Smoke Run (Day 1 afternoon):** Set up `D:\` `.venv` + `node_modules` + `.env.example` copies; verify backend + frontend run together locally and visually inspect the redesigned UI.
3. **Step 3 — MongoDB + Clerk Hardening (Day 2):** Install/connect MongoDB, fix `$regex` escaping and `allow_dev_auth_fallback` guard, add Clerk Sign-Up mode, verify login → create → logout → login persistence and cross-user isolation.
4. **Step 4 — Schema & Backend Core Fixes (Day 3):** Add Responsibilities & Dependencies fields/categories, complete `EditableBrief` fields, preserve user edits during `reanalyze`, add deliverable edit/delete endpoints, fix `gemini_model` default.
5. **Step 5 — Re-enable AI/ML Pipeline (Days 3–4):** Restore LangChain + LLM stage in `langchain_pipeline.py`, wire `rag_docs` into prompts (and semantic retrieval), decide BERT deployment mode (remote vs. local HF), update `/api/pipeline/status`, and test fallback + live modes.
6. **Step 6 — Frontend Completion & Bug Fixes (Day 4–5):** Wire question `answered`/`answer_note` UI, new brief fields, delete confirmation, visible completeness disclaimer, overlapping vague-term highlight fix, relabel/implement share link, restore `PipelineTelemetry` display if desired.
7. **Step 7 — Langfuse & ReportLab QA (Day 5–6):** Wire Langfuse tracing on live LLM runs, verify ReportLab styled PDF exports visually, run full end-to-end QA checklist across real sample client requests.

---

## 10. Team Task Allocation

> Tasks exclude already-verified working functionality (e.g., verbatim grounding logic, owner-scoped backend CRUD, manual override API preservation, heuristic vague-term & contradiction rules, baseline Markdown/PDF 1.4 export).

### Tanushk Baranwal — Backend & Database
- Consolidate duplicate repository layout (`BriefReady/` → root) and clean up `.bak`/stray files.
- Provision MongoDB (Atlas or local), set up `D:\` Python `.venv` & install missing backend deps (`motor`, `pymongo`, `reportlab`, `langchain-*`, `pytest-asyncio`, upgrade `pydantic-settings`).
- Escape MongoDB `$regex` search (`database.py:86`) and fail closed on missing Clerk/Mongo configs when `APP_ENV=production`.
- Update `schemas.py` & `routers/projects.py`: add Responsibilities/Dependencies fields, `EditableBrief` Objectives/Scope/Deliverables fields, preserve overrides/deliverables/answers on `reanalyze`, add deliverable edit/delete endpoints, and persist `contradictions` on `ProjectDocument`.
- Verify ReportLab styled PDF output and cross-restart MongoDB persistence with real Clerk JWTs.

### Amaan Shaikh — Frontend & UI/UX
- Install `node_modules` on `D:\` and visually verify the Warm Obsidian redesigned workspace (desktop + mobile drawer).
- Add Clerk Sign-Up / registration flow in `AuthGate.jsx` and test login/logout/session flows.
- Build UI controls for clarification question `answered` checkbox + `answer_note` persistence.
- Add UI fields in `EditableBriefPanel.jsx` for Objectives, Scope, Responsibilities, Dependencies; add deliverable edit/delete buttons.
- Fix UI issues: add project delete confirmation (`LeftRail.jsx`), restore visible completeness disclaimer (`KpiStrip.jsx`), fix overlapping vague-term highlights (`utils.js`), relabel `"Client Share Link"` accurately (or wire real share URL), remove or re-integrate orphaned `CenterPane.jsx` / `RightPane.jsx` / `PipelineTelemetry.jsx`.

### Nihal Mishra — AI/ML & Prompt Engineering
- Fix `gemini_model` default in `config.py` and re-enable `_try_langchain_llm()` in `langchain_pipeline.py` (update `/api/pipeline/status` to report LLM stage honestly).
- Refine system/user prompts and JSON schemas to extract **Responsibilities, Dependencies, Objectives, Constraints, Deadlines, and Deliverables** while preserving strict verbatim `source_quote` grounding and zero hallucinated facts.
- Implement JSON validation/retry handling and verify graceful degradation to heuristic fallback when API keys fail or quota runs out.
- Replace/upgrade keyword-only RAG with meaningful domain retrieval (embeddings/vector search or enriched MongoDB RAG) and ensure retrieved context actually influences brief & question generation.
- Stand up genuine BERT classification (lightweight local HF model cached on `D:\` or remote endpoint) and integrate **Langfuse** tracing/evaluation callbacks.

### Jamshed Shaikh — Product Research, QA & Documentation
- Update `README.md` and setup guide after repo consolidation (strict `D:\` drive instructions, `.env` setup for MongoDB, Clerk, Gemini/OpenAI, BERT, Langfuse).
- Define and curate an end-to-end Round 2 QA test dataset (10+ realistic client requests covering vague terms, contradictions, explicit responsibilities/dependencies, clean requests, and missing fields).
- Execute manual E2E QA matrix: Clerk Sign-Up/Login/Logout, multi-project isolation (2 real accounts), persistence across restart, re-analyze preservation, override auditing, question copy/answer flow, checklist persistence, and visual ReportLab PDF inspection.
- Audit AI outputs vs. heuristic fallback outputs for hallucinated assumptions, redundant questions, and *"To be confirmed"* accuracy; log defects for backend/frontend/AI owners.
- Document Round 2 demo script & finalize `ROUND_2_GAP_ANALYSIS.md` checklist sign-offs.

---

## 11. Final Round 2 Completion Checklist

### Repo & Environment
- [ ] Single unified `backend/` + `frontend/` at `D:\BriefReady_Tanushk_Repo` (nested duplicate removed)
- [ ] Stray root `package-lock.json`, `langchain_pipeline.py.bak`, and unused legacy components cleaned up
- [ ] Python `.venv` created on `D:\` with all `requirements.txt` deps + `pytest-asyncio` installed
- [ ] `node_modules` installed on `D:\` and Vite frontend builds (`npm run build`) & runs cleanly
- [ ] `backend/.env` and `frontend/.env` configured locally (never committed to git)

### Auth, Workspace & Persistence
- [ ] Clerk Sign-In & Sign-Up both functional with real keys
- [ ] `ALLOW_DEV_AUTH_FALLBACK` disabled/guarded when `APP_ENV=production`
- [ ] Live MongoDB connected (`database_mode: "mongodb"` in `/api/health`)
- [ ] MongoDB `$regex` search properly escaped
- [ ] Projects, overrides, answers, and checklist progress persist across backend restarts and logout/login
- [ ] Two real Clerk accounts verified unable to view, edit, export, or delete each other's projects
- [ ] Project delete confirmation dialog added in UI

### Core Round 2 Features
- [ ] Responsibilities and Dependencies explicitly extracted, stored, displayed, and exported
- [ ] `EditableBrief` includes Objectives, Scope, Confirmed Requirements, Deliverables, Constraints, Responsibilities/Dependencies, and `"To be confirmed"` markers
- [ ] Clarification question UI supports marking questions answered & saving client notes
- [ ] Re-analysis preserves existing manual overrides, checked deliverables, and question answers
- [ ] Deliverables support add, toggle, edit, and delete with persisted progress
- [ ] `"Client Share Link"` either generates a real read-only URL or is relabeled accurately
- [ ] Overlapping vague-term highlights render cleanly in `SourceTraceView.jsx`
- [ ] Heuristic completeness disclaimer is visibly shown (not hidden only in tooltip)

### AI/ML Pipeline & Monitoring
- [ ] LangChain + Gemini/OpenAI stage re-enabled (bypass removed) with valid default model ID
- [ ] Genuine BERT classifier active (remote or local `D:\`-cached model) or documented fallback mode with honest telemetry
- [ ] RAG context genuinely feeds into LLM prompt / analysis and is verified in outputs
- [ ] Grounding validator rejects/downgrades ungrounded LLM claims before display/export
- [ ] Langfuse tracing captures LLM calls, latency, token usage, and fallback events

### Export & Final QA
- [ ] ReportLab installed and styled PDF export visually verified (page breaks, wrapping, quotes, disclaimers, open questions, deliverables)
- [ ] Full backend `pytest` passes with 0 warnings + frontend production build succeeds
- [ ] E2E QA completed across 10+ real sample client requests with zero critical defects
- [ ] `README.md` updated with accurate architecture and verified startup steps
