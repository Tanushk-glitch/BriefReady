# BriefReady — Existing Repository Audit Report

> **Audit Date:** 2026-12-30  
> **Repository:** `https://github.com/Tanushk-glitch/BriefReady`  
> **Cloned Location:** `D:\BriefReady_Tanushk_Repo`  
> **Branch / HEAD Commit:** `main` @ `ca21d8c` (`changes`, 2026-12-29)  
> **Audit Mode:** Strictly read-only (no source files modified, no packages installed, no secrets printed)

---

## 1. Current Project Overview

**BriefReady** (*"Clarity Before Commitment."*) is a full-stack Round 2 MVP web application that accepts a pasted unstructured client request (email, RFP note, Slack message) and produces an evidence-backed, editable project brief featuring:

- Verbatim source-quote highlighting and character-span grounding
- Deterministic vague-term detection and contradiction/risk alerts
- Confirmed / Unclear / Missing requirement classification with manual overrides preserving original `ai_status`
- Anchored clarification questions (copy single / copy all)
- Editable structured brief with basic version snapshots
- Interactive deliverables checklist
- Markdown and PDF exports (ReportLab with pure-Python PDF 1.4 fallback)
- Multi-project workspace with `owner_id` isolation (Clerk RS256 JWT + local dev fallback)
- MongoDB (Motor async) persistence with automatic in-memory fallback

### Critical Repository Anomaly: Duplicate Nested Directory

The repository currently contains **two separate copies of the entire application**:

1. **Root copy:** `D:\BriefReady_Tanushk_Repo\backend\` and `D:\BriefReady_Tanushk_Repo\frontend\` (older snapshot)
2. **Nested copy:** `D:\BriefReady_Tanushk_Repo\BriefReady\backend\` and `D:\BriefReady_Tanushk_Repo\BriefReady\frontend\` (**newer / active snapshot**)

#### Git History Explaining How This Happened

| Commit | Author | Date | Summary |
|---|---|---|---|
| `09ddb5e` | Tanushk Baranwal | 2026-12-29 | Initial commit (`README.md`) |
| `ece2756` | Tanushk-glitch | 2026-12-29 | Remove LangChain LLM stage and bypass orchestration |
| `d9c52aa` | Tanushk Baranwal | 2026-12-29 | Merge PR #1 (`chore/remove-langchain-pipeline`) |
| `964c859` | amaanshaikhh710-ux | 2026-12-29 | Added nested `BriefReady/` folder + stray root `package-lock.json` |
| `2f15da8` | amaanshaikhh710-ux | 2026-12-29 | Merge remote changes |
| `d489826` | amaanshaikhh710-ux | 2026-12-29 | Add all BriefReady files into nested `BriefReady/` |
| `ca21d8c` | amaanshaikhh710-ux | 2026-12-29 | **`changes` — UI redesign applied ONLY to `BriefReady/frontend/`** |

#### Exact Differences Between Root and Nested `BriefReady/`

- **Backend differences (2 files modified in nested copy):**
  - `BriefReady/backend/app/services/exporters.py` (18,058 B vs 16,804 B): Fixes `_export_pdf_minimal` (`13 TL` line leading, `/Encoding /WinAnsiEncoding`, Unicode punctuation normalization map, adds Technical Notes & Out of Scope fields, question rationales, answered marker, deliverables descriptions, and empty-state messages).
  - `BriefReady/backend/app/services/heuristic_analyzer.py` (52,489 B vs 51,538 B): Adds `"clunky"` vague term; fixes substring false positives using word-boundary regex `\b...\b` (preventing e.g. `"ai"` from matching `"email"` or `"detail"`); narrows `is_booking_fitness` by removing generic `"booking"`; filters `_visual_vague_terms`; improves integration question grammar.
- **Frontend differences (3 new files + 11 modified files in nested copy):**
  - **Only in `BriefReady/frontend/src/components/`:** `TopCommandBar.jsx`, `KpiStrip.jsx`, `RightIntelligenceSuite.jsx`.
  - **Modified in `BriefReady/frontend/`:** `index.html`, `tailwind.config.js`, `src/index.css`, `src/App.jsx`, `src/lib/constants.js`, `src/components/AuthGate.jsx`, `BrandLogo.jsx`, `EditableBriefPanel.jsx`, `LeftRail.jsx`, `NewProjectModal.jsx`, `RequirementCard.jsx`, `RiskAlertCards.jsx`, `SourceTraceView.jsx`.
  - **Root `frontend/`** retains the older Dark-Slate (`#0B1220`) 3-pane layout (`CenterPane.jsx`, `RightPane.jsx`, `PipelineTelemetry.jsx`).
  - **Nested `BriefReady/frontend/`** uses the newer Warm Obsidian (`#0C0B0E`) + Burnished Copper (`#E07A5F`) + Royal Amethyst (`#A78BFA`) 2-zone asymmetric layout.
- All other files (including `README.md`, `requirements.txt`, `package.json`, `auth.py`, `database.py`, `schemas.py`, `routers/*`, `langchain_pipeline.py`, `bert_classifier.py`, `rag_retriever.py`, `grounding.py`, `test_api.py`) are byte-for-byte identical between root and nested copies.

**Branches:** `main` (current), `origin/chore/remove-langchain-pipeline`.

---

## 2. Complete Technology Stack

| Layer | Technology | Version Constraint / Details |
|---|---|---|
| **Frontend Framework** | React + React DOM | `^18.3.1` (JSX, no TypeScript) |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^6.0.5` (proxies `/api` → `http://127.0.0.1:8000`) |
| **Styling** | Tailwind CSS + PostCSS + Autoprefixer | `^3.4.17` / `^8.4.49` / `^10.4.20` |
| **Icons** | `lucide-react` | `^0.468.0` |
| **Fonts** | Google Fonts (`Inter`, `JetBrains Mono`) | Loaded via CDN in `index.html` |
| **Frontend Auth SDK** | `@clerk/clerk-react` | `^5.15.0` |
| **Backend Framework** | FastAPI | `>=0.115.0,<1.0.0` (ASGI via `uvicorn[standard] >=0.30.0,<1.0.0`) |
| **Validation / Config** | Pydantic v2 + `pydantic-settings` + `python-dotenv` | `pydantic >=2.8.0,<3.0.0` |
| **Database** | MongoDB via `motor` (async) + `pymongo` | `motor >=3.5.0,<4.0.0` (with in-memory fallback) |
| **Backend Auth** | `PyJWT[crypto]` (RS256 JWKS verification) + `httpx` | `PyJWT[crypto] >=2.9.0,<3.0.0` |
| **PDF Export** | `reportlab` + pure-Python PDF 1.4 fallback | `reportlab >=4.2.0,<5.0.0` |
| **AI / Orchestration** | `langchain-core`, `langchain-google-genai`, `langchain-openai` | **Declared in `requirements.txt`, currently bypassed in code** |
| **NLP / Classifier** | Optional HuggingFace `transformers` + `torch` (commented out) or remote endpoint | Currently running deterministic lexical fallback (`lexical-calibrated-v2`) |
| **RAG** | Keyword-overlap retrieval over MongoDB `rag_knowledge` collection (5 seeded playbooks) | No embeddings / vector DB; in-memory fallback |
| **Testing** | `pytest` + FastAPI `TestClient` | Backend only (8 unit/API tests) |
| **Monitoring / Eval** | **None** | No Langfuse, no OpenTelemetry, no evaluation harness |

---

## 3. Existing Folder and File Structure

```text
D:\BriefReady_Tanushk_Repo\
├── .gitignore                              # Properly ignores .env, node_modules, .venv, __pycache__, dist
├── README.md                               # Architecture, Quick Start, endpoints, honesty principles
├── package-lock.json                       # Stray 95-byte empty stub
├── backend/                                # STALE root copy (see Section 1 diff)
│   ├── .env.example
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                         # FastAPI app, CORS, lifespan, /api/health, /api/me
│   │   ├── config.py                       # Pydantic Settings loader
│   │   ├── auth.py                         # Clerk RS256 JWKS verifier + dev-mode fallback
│   │   ├── database.py                     # Motor async MongoDB repo + in-memory fallback + 5 RAG seeds
│   │   ├── schemas.py                      # Pydantic v2 domain models + compute_completeness
│   │   ├── routers/
│   │   │   ├── analyze.py                  # POST /api/analyze, GET /api/pipeline/status
│   │   │   └── projects.py                 # CRUD, reanalyze, override, deliverables, exports
│   │   └── services/
│   │       ├── bert_classifier.py          # Remote / local HF / lexical-calibrated fallback
│   │       ├── rag_retriever.py            # Keyword-scored playbook retriever
│   │       ├── langchain_pipeline.py       # Pipeline orchestrator (LLM stage bypassed!)
│   │       ├── langchain_pipeline.py.bak   # Backup of pre-bypass pipeline (committed)
│   │       ├── heuristic_analyzer.py       # Deterministic rule-based analyzer (older)
│   │       ├── grounding.py                # Verbatim quote/span validator & cautious wording filter
│   │       └── exporters.py                # Markdown + PDF (ReportLab / minimal PDF 1.4, older)
│   └── tests/
│       └── test_api.py                     # 8 backend tests
├── frontend/                               # STALE root copy (Dark-Slate 3-pane UI)
│   ├── .env.example, index.html, package.json, package-lock.json, postcss.config.js, tailwind.config.js, vite.config.js
│   └── src/
│       ├── main.jsx, App.jsx, index.css
│       ├── hooks/useAuthContext.jsx
│       ├── lib/{api,constants,utils}.js
│       └── components/
│           ├── AuthGate.jsx, BrandLogo.jsx, CenterPane.jsx, EditableBriefPanel.jsx
│           ├── LeftRail.jsx, NewProjectModal.jsx, PipelineTelemetry.jsx
│           └── RequirementCard.jsx, RightPane.jsx, RiskAlertCards.jsx, SourceTraceView.jsx
└── BriefReady/                             # NEWER / ACTIVE nested copy (Warm Obsidian redesign + backend fixes)
    ├── .gitignore, README.md, package-lock.json
    ├── backend/                            # Newer exporters.py & heuristic_analyzer.py
    └── frontend/                           # Redesigned UI: adds TopCommandBar.jsx, KpiStrip.jsx, RightIntelligenceSuite.jsx
                                            # (retains unused CenterPane.jsx, RightPane.jsx, PipelineTelemetry.jsx)
```

---

## 4. Features Fully Implemented

Verified via source inspection and backend `pytest` execution (zero-key fallback mode):

1. **Multi-project workspace backend API (`owner_id` scoped)** — `GET /api/projects?q=`, `POST /api/projects`, `GET /api/projects/{id}`, `PUT /api/projects/{id}`, `POST /api/projects/{id}/reanalyze`, `DELETE /api/projects/{id}` (`backend/app/routers/projects.py`). Tested for cross-owner isolation (returns `404` for non-owners).
2. **Evidence-backed verbatim grounding validator** — `find_exact_span`, `ground_requirements`, `ground_vague_terms`, `ensure_cautious_wording` (`backend/app/services/grounding.py`). Downgrades ungrounded `confirmed` items to `unclear` with `grounded=False`.
3. **Deterministic requirement extraction & classification** — Splits sentences with exact character offsets, classifies into 12 categories (`RequirementCategory`), assigns `confirmed` / `unclear` / `missing`, appends missing essential fields (`Budget`, `Timeline`, `Audience`, `Success Metrics`, `Content`, and conditionally `Compliance`).
4. **Vague requirement / subjective term detection** — Detects 14 vague terms (15 in nested copy with `"clunky"`), attaches exact spans, reasons, cautious impact notes, and suggested clarifications.
5. **Heuristic contradiction & risk detection** — Detects aggressive-timeline vs complex-scope, tight-budget vs high-ambition, `"simple"` vs broad feature list, conflicting week counts, multiple budget figures, aggregate vague-term risk, and missing critical fields.
6. **Client-specific anchored clarification question generation** — Synthesizes prioritized questions (`CRITICAL`/`HIGH`/`MEDIUM`/`LOW`) anchored via `source_quote` or `gap_key`, deduplicated, and avoids generic boilerplate across unrelated briefs (verified by `test_questions_are_client_specific_and_anchored`).
7. **Manual status override preserving original AI classification** — `PATCH /api/projects/{id}/requirements/{reqId}/override` never mutates `ai_status`; updates `manual_override`, `override_note`, `override_updated_at`, and recalculates `HeuristicCompleteness`.
8. **Interactive deliverables checklist (backend + UI code)** — Toggle completion (`PATCH .../deliverables/{id}`) and add custom deliverable (`POST .../deliverables`), with progress bar calculation.
9. **Markdown & PDF export endpoints** — `GET /api/projects/{id}/export/markdown` and `GET /api/projects/{id}/export/pdf` include brief summary, risks, requirements with source quotes & override tags, open/unresolved items, clarification questions, deliverables, disclaimer, and verbatim original request appendix. Pure-Python PDF 1.4 fallback verified to produce valid `%PDF-` bytes.
10. **Client request input modal with unsaved draft persistence** — `NewProjectModal.jsx` saves draft to `localStorage` (`briefready_unsaved_request_draft`), never wipes input on error, and includes 3 sample requests.
11. **Dual-mode auth middleware (Clerk JWT + dev fallback)** — `auth.py` enforces RS256 JWKS verification when `CLERK_JWKS_URL` and `CLERK_ISSUER` are set (verified via unit test that dev header is blocked with `401` when Clerk is configured).
12. **Heuristic completeness score with honest disclaimer** — `compute_completeness()` calculates `((confirmed * 1.0) + (unclear * 0.4)) / total * 100` labeled *"Heuristic Completeness (indicative)"*.

---

## 5. Features Partially Implemented

1. **Frontend UI (needs dependency install & runtime verification)** — Complete React component tree exists (in two diverging copies!), responsive mobile drawer implemented in `BriefReady/frontend/src/App.jsx`, dark editorial design implemented — **not yet run or visually verified** because `node_modules` is not installed.
2. **Clerk authentication (login & registration)** — `AuthGate.jsx` renders Clerk `<SignIn />` only when `VITE_CLERK_PUBLISHABLE_KEY` is configured. There is **no dedicated Sign-Up / registration route or landing page**, and live Clerk integration has **not been verified** with real keys.
3. **MongoDB database persistence** — `database.py` implements Motor async CRUD and indexes (`owner_id`+`updated_at`, unique `owner_id`+`id`, `rag_knowledge` index), **but `motor`/`pymongo` are not installed and no MongoDB instance is running/configured**; the app runs on an ephemeral in-memory dictionary.
4. **AI / LLM & LangChain orchestration** — `_try_langchain_llm()` is written in `langchain_pipeline.py` (supports Gemini and OpenAI via `langchain_google_genai` / `langchain_openai` with JSON parsing, code-fence stripping, anchored question filtering, and a secondary question-refinement pass). **However, line 325 explicitly bypasses it** (`result, _fallback_reason = None, "Heuristic analyzer active (LangChain LLM disabled)"`), making it dead code.
5. **BERT NLP classification** — `bert_classifier.py` supports remote HTTP endpoint (`BERT_CLASSIFIER_ENDPOINT`), local HuggingFace `zero-shot-classification` (`ENABLE_BERT=true`), and lexical fallback. Neither `transformers` nor `torch` is installed, no fine-tuned BERT model weights exist in the repo, and `ENABLE_BERT=false` by default; only the keyword lexicon fallback runs.
6. **RAG retrieval** — `rag_retriever.py` retrieves from 5 hardcoded playbook documents using basic word-overlap scoring (`overlap * 3 + text_hits`). There are **no embeddings, no vector store, no semantic search, and no API/UI to upload or manage custom knowledge documents**.
7. **Project version history / evolving briefs** — Backend records up to 30 `ProjectVersion` snapshots on `PUT /api/projects/{id}` and `POST .../reanalyze`. `EditableBriefPanel.jsx` renders a collapsible history list showing `vN`, change summary, author, timestamp, and C/U/M counts. **Missing:** diff comparison, restore/rollback, full-document snapshots (only `brief` + counts are stored, not `requirements`, `risks`, `questions`, `deliverables`, or `raw_request`), and version snapshots on manual overrides.
8. **Clarification questions tracking** — Schema supports `answered: bool` and `answer_note: Optional[str]`, and Markdown/PDF exporters print them, **but the frontend has zero UI controls to mark questions answered or record client answers**.
9. **Readiness assessment** — Only the simple weighted coverage ratio (`confirmed=1.0, unclear=0.4, missing=0.0`) plus a 3-tier status derivation (`derive_project_status`) exist. No AI-powered readiness judgment, no weighting by field criticality, and no contradiction penalty in the numeric percentage.
10. **PDF export** — Endpoint works via the minimal PDF 1.4 fallback, **but `reportlab` is not installed**, so the styled ReportLab layout (colors, typography, margins, crisp spacing) has **not been tested or verified**.

---

## 6. Features Not Implemented

- **Public marketing / landing page** (separate from auth gate / workspace empty state)
- **Dedicated registration / onboarding flow** (only Clerk `<SignIn />` widget when configured)
- **Real Client Share Link / read-only shareable URL** (the "Client Share Link" button only copies plain text to clipboard)
- **Scope creep detection / baseline-vs-change comparison** (`RiskKind.SCOPE_CREEP` enum exists in `schemas.py:47` but is never emitted)
- **Version diff viewer & rollback/restore**
- **Cross-version preservation of manual overrides / checked deliverables / answered questions during re-analysis**
- **Deliverable edit & delete endpoints/UI**
- **RAG document upload / ingestion / embedding-based vector search**
- **AI evaluation framework** (golden dataset, precision/recall/grounding benchmarks, prompt regression tests)
- **Langfuse monitoring / LLM tracing / cost & latency dashboards**
- **Product optimization loops** (feedback collection, A/B prompt testing, telemetry analytics)
- **Frontend automated tests** (unit, component, or E2E)
- **Deployment configuration** (no `Dockerfile`, `docker-compose.yml`, `vercel.json`, `render.yaml`, or GitHub Actions CI/CD workflows)

---

## 7. Frontend Status

| Area | Root `frontend/` (Stale) | Nested `BriefReady/frontend/` (Latest) |
|---|---|---|
| **Design System** | Dark-slate `#0B1220` / `#0F172A`, sky-blue accents | Warm Obsidian `#0C0B0E` / `#131217`, Burnished Copper `#E07A5F`, Royal Amethyst `#A78BFA` |
| **Layout** | 3-pane (`LeftRail` + `CenterPane` + `RightPane`), mobile tab bar | 2-zone asymmetric (`42% / 58%`) + slim `200px` `LeftRail` + `TopCommandBar` + `KpiStrip` + `RightIntelligenceSuite` |
| **Landing / Auth Gate** | `AuthGate.jsx` (Clerk `<SignIn />` only) | Redesigned `AuthGate.jsx` (Clerk `<SignIn />` only) |
| **Dashboard & Workspace** | Project list, search, delete, empty state with 3 sample cards | Same + breadcrumb, 3-step pill, KPI strip, mobile drawer |
| **Client Request Input** | `NewProjectModal.jsx` (create & reanalyze + `localStorage` draft) | Same + 3-step animated loading indicator |
| **Requirement Analysis UI** | `SourceTraceView.jsx` + `RiskAlertCards.jsx` + `RequirementCard.jsx` | Upgraded with line numbers, flat hairline rows, inline override drawer |
| **Brief Display & Editing** | `EditableBriefPanel.jsx` (toggled inline) | Inside Tab 3 (*Brief & Checklist*) with version history drawer |
| **Telemetry Widget** | `PipelineTelemetry.jsx` rendered in `LeftRail` | **Orphaned** — no longer rendered or fetched in `App.jsx` |
| **Responsiveness** | `lg:` grid + mobile bottom/top tab switch | `lg:` grid + mobile slide-over sidebar drawer + scrollable main area |
| **Runtime Status** | **Not runnable yet** (`node_modules` missing) | **Not runnable yet** (`node_modules` missing) |

---

## 8. Backend Status

- **Entrypoint:** `app/main.py` initializes `repo.connect()` inside FastAPI `lifespan`, configures CORS from `CORS_ORIGINS`, exposes `Content-Disposition` for downloads, mounts `analyze.router` and `projects.router`, and provides `/api/health` and `/api/me`.
- **API Endpoints (13 total):**
  - `GET /api/health` — runtime status & configured modes (no secrets)
  - `GET /api/me` — authenticated user identity
  - `GET /api/pipeline/status` — stage modes (no secrets)
  - `POST /api/analyze` — stateless analysis (does not persist)
  - `GET /api/projects?q=` — list owner-scoped projects with search
  - `POST /api/projects` — analyze & create versioned project (`201`)
  - `GET /api/projects/{id}` — get single owner-scoped project
  - `PUT /api/projects/{id}` — update brief/deliverables/questions & optionally increment version
  - `POST /api/projects/{id}/reanalyze` — re-analyze raw request & increment version
  - `DELETE /api/projects/{id}` — delete owner-scoped project (`204`)
  - `PATCH /api/projects/{id}/requirements/{reqId}/override` — manual override keeping `ai_status`
  - `PATCH /api/projects/{id}/deliverables/{deliverableId}` — toggle deliverable completion
  - `POST /api/projects/{id}/deliverables` — add custom deliverable
  - `GET /api/projects/{id}/export/markdown` — download `.md`
  - `GET /api/projects/{id}/export/pdf` — download `.pdf`
  *(Note: 15 routes total including health, me, and pipeline status.)*
- **Validation & Error Handling:** Pydantic v2 enforces `min_length`/`max_length` constraints, enums, score bounds (`0–100`), and confidence bounds (`0.0–1.0`). Non-owned or missing resources return `404`. Auth errors return `401`/`503`.
- **Runtime Verification:** Tested with `PYTHONDONTWRITEBYTECODE=1 python -m pytest -p no:cacheprovider -v` on **both** `backend/` and `BriefReady/backend/` — **8/8 tests PASSED in 0.69s** (with 1 warning about `asyncio_default_fixture_loop_scope` because `pytest-asyncio` is not installed). Smoke-tested FastAPI lifespan (`TestClient(app)`): `/api/health`, `/api/me`, and `/api/pipeline/status` all returned HTTP `200 OK` in fallback/memory mode.

---

## 9. Database and Authentication Status

### Database
- **Implementation:** `database.py` defines `ProjectRepository` using `motor.motor_asyncio.AsyncIOMotorClient` with `serverSelectionTimeoutMS=2500`.
- **Collections:** `projects` (indexed on `(owner_id, updated_at desc)` and unique `(owner_id, id)`) and `rag_knowledge` (indexed on `(owner_id, tags)`).
- **Data Models (`schemas.py`):** `ProjectDocument`, `ProjectSummary`, `ProjectVersion`, `EditableBrief`, `RequirementItem`, `SourceSpan`, `VagueTermFlag`, `RiskAlert`, `ClarificationQuestion`, `DeliverableItem`, `HeuristicCompleteness`, `PipelineTelemetry`, `AgentStageStatus`.
- **Current Environment Status:** `motor` and `pymongo` are **NOT installed**, no `mongod` binary or Windows service was found, and no `.env` file exists. Running the backend silently falls back to `self._memory_projects` (in-memory dict — **all data disappears on server restart**).

### Authentication
- **Implementation:** `auth.py` implements Clerk RS256 JWT verification via `PyJWKClient` (cached, `lifespan=3600`, `leeway=10`, optional `audience` verification, trailing-slash issuer normalization).
- **Dev Fallback:** Active only when Clerk URLs are unset AND `ALLOW_DEV_AUTH_FALLBACK=true`. Accepts `X-Dev-User-Id` header or `Bearer dev:<id>` token; defaults to `dev_user_local`. `DevAuthBridge` in `useAuthContext.jsx` lets developers toggle between 2 local accounts (`dev_user_local`, `dev_user_pm`) to verify workspace isolation.
- **Security Check:** When Clerk IS configured, dev fallback is strictly blocked (`401`). No `.env` files or secret keys are committed in the repository.

---

## 10. AI/ML Implementation Status

| Component | File | Current Reality |
|---|---|---|
| **BERT Classifier** | `services/bert_classifier.py` | 3-tier adapter: remote endpoint → local HF `zero-shot-classification` (`distilbert-base-uncased`) → lexical keyword fallback (`lexical-calibrated-v2`). **Only the lexical fallback runs today.** No fine-tuned model weights exist. |
| **RAG Retriever** | `services/rag_retriever.py` | Keyword-overlap scorer over 5 hardcoded playbook templates (`rag_web_mvp`, `rag_ecommerce`, `rag_design_vague`, `rag_timeline_budget`, `rag_ai_integration`). No embeddings or vector search. **Note:** Because the LLM stage is bypassed, retrieved RAG docs are returned in `rag_context_used` metadata **but are NOT actually used by `run_heuristic_analysis()`!** |
| **LangChain + LLM Pipeline** | `services/langchain_pipeline.py` | `_try_langchain_llm()` supports Gemini & OpenAI with strict JSON prompt rules, markdown-fence stripping, Pydantic validation, `_ensure_anchored_questions()`, and a second-pass question refiner. **HOWEVER, it is completely bypassed at line 325.** Backup file `langchain_pipeline.py.bak` still exists. |
| **Heuristic Analyzer** | `services/heuristic_analyzer.py` | **Active primary engine** (`briefready-heuristic-v2`). Rule-based clause classification, 14–15 vague term rules, 6 contradiction/risk rules, domain-branched question synthesis, deliverables generator, brief builder. |
| **Evidence Grounding Validator** | `services/grounding.py` | Active. Exact → case-insensitive → whitespace-normalized regex substring verification, plus cautious-wording prefixer. |
| **Langfuse / AI Evaluation** | — | **Not implemented.** |

---

## 11. Missing Dependencies and Configuration

### Installed vs. Missing Python Packages (System Python 3.12.10)

> *Note: System Python resides on `C:\Users\Asus\AppData\Local\Programs\Python\Python312\python.exe` (pre-existing OS install; nothing was installed during this audit). Per project rules, a dedicated `.venv` and pip cache should be created on **`D:\`** before installing packages.*

| Package | Required by `requirements.txt` | Status |
|---|---|---|
| `fastapi` | `>=0.115.0,<1.0.0` | Installed: `0.165.0` |
| `uvicorn` | `>=0.30.0,<1.0.0` | Installed: `0.54.0` |
| `pydantic` | `>=2.8.0,<3.0.0` | Installed: `2.14.4` *(exceeds `<3`? No, ok; note fast-moving majors)* |
| `pydantic-settings` | `>=2.4.0,<3.0.0` | Installed: `2.2.1` *(older than `>=2.4.0` floor!)* |
| `python-dotenv` | `>=1.0.1` | Installed: `1.0.1` |
| `PyJWT` | `>=2.9.0,<3.0.0` | Installed: `2.14.0` |
| `cryptography` | (extra for `PyJWT[crypto]`) | Installed: `42.0.8` |
| `httpx` | `>=0.27.0,<1.0.0` | Installed: `0.28.1` |
| `pytest` | `>=8.3.0,<9.0.0` | Installed: `9.1.1` *(exceeds `<9.0.0` cap)* |
| `motor` | `>=3.5.0,<4.0.0` | **MISSING** |
| `pymongo` | `>=4.8.0,<5.0.0` | **MISSING** |
| `reportlab` | `>=4.2.0,<5.0.0` | **MISSING** |
| `langchain-core` | `>=0.3.0,<1.0.0` | **MISSING** |
| `langchain-google-genai` | `>=2.0.0,<3.0.0` | **MISSING** |
| `langchain-openai` | `>=0.2.0,<1.0.0` | **MISSING** |
| `transformers` | optional (commented out) | **MISSING** |
| `torch` | optional (commented out) | **MISSING** |
| `langfuse` | Round 3 (not in requirements) | **MISSING** |
| `pytest-asyncio` | implied by `pytest.ini` | **MISSING** (causes `PytestConfigWarning`) |

### Frontend Environment & Dependencies
- **Node.js:** `v24.19.0`, **npm:** `11.17.0`
- **`node_modules`:** **MISSING** in both `frontend/` and `BriefReady/frontend/`
- **Required packages (when installed on D:):** `react`, `react-dom`, `@clerk/clerk-react`, `lucide-react`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `postcss`, `autoprefixer`

### Required Environment Variables (Currently No `.env` Files Exist)

**Backend (`.env` from `.env.example`):**
- App: `APP_ENV`, `APP_HOST`, `APP_PORT`, `CORS_ORIGINS`
- MongoDB: `MONGODB_URI`, `MONGODB_DB_NAME`
- Clerk: `CLERK_SECRET_KEY`, `CLERK_ISSUER`, `CLERK_JWKS_URL`, `CLERK_AUDIENCE`, `ALLOW_DEV_AUTH_FALLBACK`
- LLM: `LLM_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `OPENAI_API_KEY`, `OPENAI_MODEL`
- BERT: `ENABLE_BERT`, `BERT_MODEL_NAME`, `BERT_CLASSIFIER_ENDPOINT`
- RAG: `ENABLE_RAG`, `RAG_MAX_DOCS`

**Frontend (`.env` from `.env.example`):**
- `VITE_API_BASE_URL`
- `VITE_CLERK_PUBLISHABLE_KEY`

### External Services Needed for Full Live Mode
- **MongoDB** (local service or MongoDB Atlas cluster)
- **Clerk** instance (publishable key, issuer, JWKS URL)
- **Google Gemini API** (or OpenAI API) — once LLM bypass is re-enabled
- **Optional:** Remote BERT inference server or local HuggingFace model download (cache on D:!)
- **Round 3:** Langfuse (cloud or self-hosted)

### Drive Space Snapshot (D: Drive Rule)
- **D: Drive:** `15.59 GB` free / `360.41 GB` used
- **C: Drive:** `11.81 GB` free / `88.19 GB` used  
*(All venvs, `node_modules`, npm/pip/HuggingFace caches, and model weights should explicitly target `D:\` — e.g., `HF_HOME`, `TORCH_HOME`, `PIP_CACHE_DIR`, `npm_config_cache`.)*

---

## 12. Known Bugs and Technical Issues

1. **Duplicate Diverging Repo (`BriefReady/` nested inside root):** Latest commit (`ca21d8c`) updated only `BriefReady/frontend/` and earlier commits touched `BriefReady/backend/`. Running the root copy gives stale UI and older backend bugs.
2. **Invalid Default Gemini Model in `config.py:36`:** `gemini_model: str = "gemini-3.8-flash"` conflicts with `.env.example` (`gemini-2.0-flash`) and does not match a valid Gemini model ID.
3. **LangChain LLM Stage Completely Bypassed (`langchain_pipeline.py:325`):** Hardcoded `None` disables Gemini/OpenAI even when valid API keys are provided. Committed `.bak` file (`langchain_pipeline.py.bak`) remains in both backend folders.
4. **RAG Context Unused in Active Mode:** `retrieve_rag_context()` runs on every request and returns titles in `rag_context_used`, but `run_heuristic_analysis()` ignores `rag_docs` completely.
5. **Unescaped MongoDB Regex Search (`database.py:86`):** `{"$regex": search.strip(), "$options": "i"}` passes raw user input to MongoDB regex — special characters like `[` or `(` can trigger query errors or slow ReDoS patterns.
6. **Re-analyze Destroys User Work (`routers/projects.py:165-197`):** `POST /api/projects/{id}/reanalyze` overwrites `requirements`, `deliverables`, and `clarification_questions`, erasing manual overrides, checked deliverables, and saved answers.
7. **Overlapping Highlight Spans Dropped (`frontend/src/lib/utils.js:90-99`):** Greedy non-overlapping sort (`cand.start >= cursor`) drops vague-term highlights whenever a vague term sits inside a requirement clause span.
8. **Misleading "Client Share Link" Label (`BriefReady/frontend/src/components/RightIntelligenceSuite.jsx:206`):** Calls `handleShare()`, which copies a plain text summary to clipboard — no shareable URL is generated.
9. **Heuristic Completeness Disclaimer Hidden in Tooltip (`BriefReady/frontend/src/components/KpiStrip.jsx:22`):** The newer redesign moved the *"not a guarantee"* disclaimer to an HTML `title` hover attribute (invisible on touch/mobile and easy to miss).
10. **No Delete Confirmation (`LeftRail.jsx:127-134`):** Clicking the trash icon immediately deletes the project without confirmation or undo.
11. **`ProjectDocument` Drops `contradictions` List:** `AnalyzeResponse` splits `risks` and `contradictions`, but `ProjectDocument` only stores `risks`.
12. **`RiskKind.SCOPE_CREEP` Never Emitted:** Defined in `schemas.py:47`, unused anywhere in logic.
13. **Version Snapshots Are Incomplete:** `ProjectVersion` stores only `brief` and counts — not `requirements`, `risks`, `clarification_questions`, `deliverables`, or `raw_request`.
14. **Manual Overrides Not Versioned:** `PATCH .../override` does not append a `ProjectVersion` entry.
15. **Stray Files & Orphaned Components:** Root `package-lock.json` (95 B), `langchain_pipeline.py.bak` (x2), and unused `CenterPane.jsx`, `RightPane.jsx`, `PipelineTelemetry.jsx` inside `BriefReady/frontend/src/components/`.
16. **Minor `pytest` Config Warning:** `pytest.ini` specifies `asyncio_default_fixture_loop_scope = function` without `pytest-asyncio` installed.

---

## 13. Current Application Run Instructions

> **Reminder:** Follow the D: drive rule before installing anything — set `PIP_CACHE_DIR`, `npm_config_cache`, and virtual environments under `D:\`.

### What Runs RIGHT NOW (No Installs, No Source Changes)
- **Backend pytest suite (both copies pass 8/8):**
  ```powershell
  $env:PYTHONDONTWRITEBYTECODE = "1"
  cd D:\BriefReady_Tanushk_Repo\BriefReady\backend
  python -m pytest -p no:cacheprovider -v
  ```
- **Backend API dev server (in-memory fallback mode, dev auth, lexical BERT, heuristic analyzer, PDF 1.4 fallback):**
  ```powershell
  cd D:\BriefReady_Tanushk_Repo\BriefReady\backend
  uvicorn app.main:app --reload --port 8000
  ```
  Verify at `http://127.0.0.1:8000/api/health` and `http://127.0.0.1:8000/docs`.

### What Cannot Run Yet (Missing Dependencies)
- **Frontend (`npm run dev`):** Requires installing `node_modules` inside `D:\BriefReady_Tanushk_Repo\BriefReady\frontend` (with `npm_config_cache=D:\...`).
- **Live MongoDB, Clerk, ReportLab, LangChain/LLM, Local BERT:** Require creating a `.venv` on `D:\`, installing packages from `requirements.txt`, configuring `.env` files, and providing external service credentials.

---

## 14. Comparison Against Agreed BriefReady Scope (Round 2 & Round 3)

### Round 2 — Core Product

| Feature | Status | Evidence (Files / Routes / Functions) |
|---|---|---|
| **Clerk authentication** | `PARTIALLY IMPLEMENTED` | `backend/app/auth.py` (`_verify_clerk_token`, `get_current_user`), `frontend/src/main.jsx` (`ClerkProvider`), `frontend/src/hooks/useAuthContext.jsx`, `AuthGate.jsx`. Unit-tested with synthetic RS256 JWT; no live keys verified, no Sign-Up route/landing page. |
| **React, Vite & Tailwind CSS frontend** | `PARTIALLY IMPLEMENTED` | `BriefReady/frontend/package.json`, `vite.config.js`, `tailwind.config.js`, `src/App.jsx`, redesigned Warm Obsidian components. Complete code exists, but `node_modules` not installed and app not visually verified. Also duplicated across root and nested folders. |
| **Python FastAPI backend** | `COMPLETE` | `backend/app/main.py`, `routers/analyze.py`, `routers/projects.py`, `schemas.py`. 15 endpoints verified with `pytest` (8/8 passing) and `TestClient` lifespan smoke check. |
| **MongoDB database** | `PARTIALLY IMPLEMENTED` | `backend/app/database.py` (`ProjectRepository`, Motor async CRUD, indexes, `rag_knowledge` seed). Code is complete, but `motor`/`pymongo` are missing and no MongoDB instance is running — currently runs on ephemeral in-memory fallback. |
| **Multiple projects & user workspace** | `COMPLETE` | `owner_id`-scoped CRUD + search in `routers/projects.py` & `database.py`, `LeftRail.jsx` project list/search/switcher, `test_owner_id_isolation_and_crud_lifecycle` passing. *(Note: unescaped MongoDB regex bug & missing delete confirmation.)* |
| **Client request input** | `COMPLETE` | `NewProjectModal.jsx` (create & reanalyze modes, `localStorage` draft preservation, sample requests, error handling) + `POST /api/analyze` & `POST /api/projects`. *(Frontend runtime still needs visual verification after `npm install`.)* |
| **Requirement extraction** | `PARTIALLY IMPLEMENTED` | `heuristic_analyzer.py` (`_build_requirements_from_clauses`, `_add_missing_requirements`) extracts requirements deterministically via sentence splitting and regex. Works reliably in tests, but LLM-based extraction (`_try_langchain_llm` in `langchain_pipeline.py`) is bypassed. |
| **Confirmed / Unclear / Missing classification** | `COMPLETE` | `RequirementStatus` enum in `schemas.py`, heuristic rules in `heuristic_analyzer.py`, grounding downgrade in `grounding.py`, manual override preserving `ai_status` via `PATCH .../override`, UI badges & filter chips. |
| **Evidence-linked requirements** | `COMPLETE` | `SourceSpan` model, `find_exact_span()` & `ground_requirements()` in `grounding.py`, `SourceTraceView.jsx` line-numbered clickable highlight view, `RequirementCard.jsx` verbatim quote chip. *(Minor bug: overlapping vague terms dropped in `utils.js`.)* |
| **Vague requirement detection** | `COMPLETE` | `_VAGUE_TERM_RULES` & `_detect_vague_terms()` in `heuristic_analyzer.py` (15 terms in nested copy, 14 in root), `VagueTermFlag` schema, `ground_vague_terms()`, displayed in `SourceTraceView.jsx` strip. |
| **AI clarification-question generation** | `PARTIALLY IMPLEMENTED` | `_build_questions()` in `heuristic_analyzer.py` generates strong context-anchored, non-boilerplate questions (verified by `test_questions_are_client_specific_and_anchored`), and UI offers Copy/Copy All. However, it is **deterministic rule-based (not live AI/LLM)** because `langchain_pipeline.py:325` bypasses `_try_langchain_llm()`, and UI cannot mark questions answered. |
| **Structured editable project brief** | `COMPLETE` | `EditableBrief` schema (8 fields), `PUT /api/projects/{id}`, `EditableBriefPanel.jsx` with dirty tracking, change summary, and history drawer. *(Needs visual check after `npm install`.)* |
| **Deliverables checklist** | `COMPLETE` | `_build_deliverables()`, `DeliverableItem`, `PATCH .../deliverables/{id}`, `POST .../deliverables`, UI checklist with progress bar & add form in `RightIntelligenceSuite.jsx` / `RightPane.jsx`. *(No edit/delete deliverable yet.)* |
| **PDF export** | `PARTIALLY IMPLEMENTED` | `GET /api/projects/{id}/export/pdf` and `services/exporters.py`. Verified `%PDF-` output via minimal PDF 1.4 fallback (improved in nested copy), **but `reportlab` is missing** so rich styled PDF rendering is unverified. |

### Round 3 — Three Major Improvements

| Improvement | Status | Evidence / Gap Analysis |
|---|---|---|
| **1. Advanced project intelligence** *(scope creep, contradictions, risks & readiness assessment)* | `PARTIALLY IMPLEMENTED` | **Implemented:** Heuristic contradiction & risk detection (`_detect_risks_and_contradictions()` in `heuristic_analyzer.py`, `RiskAlertCards.jsx`), indicative coverage score (`compute_completeness()`). **Missing / Partial:** `RiskKind.SCOPE_CREEP` enum exists in `schemas.py:47` but is **never emitted**; no baseline-vs-change scope creep tracker; no LLM semantic contradiction analysis; readiness score is a simple unweighted coverage formula rather than a criticality/risk-aware readiness assessment. |
| **2. Evolving briefs & version management** | `PARTIALLY IMPLEMENTED` | **Implemented:** `ProjectVersion` list (capped at 30) updated on `PUT /api/projects/{id}` and `POST .../reanalyze`; `EditableBriefPanel.jsx` collapsible version history showing `vN`, author, timestamp, change summary, and C/U/M counts. **Missing:** No version diff viewer, no rollback/restore endpoint or UI, snapshots omit `requirements`/`risks`/`questions`/`deliverables`/`raw_request`, manual overrides don't create versions, and re-analysis overwrites prior overrides/checked deliverables. |
| **3. AI evaluation, Langfuse monitoring & product optimisation** | `NOT IMPLEMENTED` | Zero evidence of Langfuse SDK, LLM tracing, evaluation datasets, automated quality/grounding/hallucination benchmarks, prompt versioning, A/B testing, or product analytics. Only basic in-request latency/stage telemetry (`PipelineTelemetry`) exists (and is orphaned in `BriefReady/frontend/`). |

---

## 15. Recommended Next Steps (For Team Review Before Coding)

1. **Consolidate the duplicate repository layout (Priority 1):** Promote the newer nested `BriefReady/` contents to the repo root (`backend/` and `frontend/`), delete the duplicate nested folder and stray root `package-lock.json`, remove `langchain_pipeline.py.bak`, and clean up unused legacy components (`CenterPane.jsx`, `RightPane.jsx`, `PipelineTelemetry.jsx` — or restore `PipelineTelemetry` inside the new UI).
2. **Set up isolated D: drive dev environment:** Create `D:\BriefReady_Tanushk_Repo\.venv` (with `PIP_CACHE_DIR=D:\...`), install `backend/requirements.txt` (plus `pytest-asyncio` and upgrade `pydantic-settings >=2.4.0`), and run `npm install` on `D:` for the frontend (`npm_config_cache=D:\...`).
3. **Verify full runtime & visual UI:** Launch FastAPI + Vite locally, verify the Warm Obsidian redesigned UI, test both minimal PDF 1.4 and ReportLab PDF exports visually, and connect a MongoDB instance (local or Atlas) so persistence is no longer ephemeral.
4. **Fix high-impact bugs discovered in audit:**
   - Fix `gemini_model` default in `config.py` (`gemini-3.8-flash` → valid model name matching `.env.example`).
   - Escape regex special chars in `database.py:86` MongoDB search.
   - Decide whether to re-enable `_try_langchain_llm()` in `langchain_pipeline.py` (and feed `rag_docs` into analysis) once API keys are ready.
   - Preserve manual overrides, deliverables, and question answers during `reanalyze`.
   - Fix misleading "Client Share Link" button wording or build a real read-only share link.
   - Restore a visible heuristic completeness disclaimer on `KpiStrip.jsx` and fix overlapping vague-term highlights in `utils.js`.
   - Add UI controls for marking clarification questions answered and saving answer notes.
5. **Plan Round 3 architecture:**
   - Store full snapshots per version + add diff & restore endpoints + real scope-creep detection between versions.
   - Upgrade readiness assessment to factor in critical missing fields and unresolved contradictions.
   - Integrate Langfuse tracing (when LLM stage is re-enabled) and build a golden evaluation suite measuring quote grounding, classification accuracy, and contradiction recall.
