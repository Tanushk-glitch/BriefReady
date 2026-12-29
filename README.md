# BriefReady

**Clarity Before Commitment.**

BriefReady is a full-stack Round 2 MVP web app that turns one pasted unstructured client request into an editable, evidence-backed project brief — complete with verbatim source-quote highlighting, vague-term detection, contradiction alerts, prioritized clarification questions, manual overrides preserving original AI classifications, interactive deliverables checklist, versioned MongoDB persistence, and clean PDF & Markdown exports.

## Architecture & Folder Structure

```text
BriefReady/
├── backend/
│   ├── .env.example              # Server-side secrets (MongoDB, Clerk, LLM, BERT, RAG)
│   ├── requirements.txt          # Python dependencies
│   ├── app/
│   │   ├── main.py               # FastAPI entrypoint, CORS, lifespan, /api/health, /api/me
│   │   ├── config.py             # Pydantic Settings loader
│   │   ├── auth.py               # Clerk RS256 JWKS JWT verification + dev-mode fallback
│   │   ├── database.py           # Motor async MongoDB repo (owner_id scoped) + in-memory fallback
│   │   ├── schemas.py            # Pydantic v2 domain models & heuristic completeness calculator
│   │   ├── routers/
│   │   │   ├── analyze.py        # POST /api/analyze & GET /api/pipeline/status
│   │   │   └── projects.py       # Multi-project CRUD, overrides, deliverables, versions, PDF/MD exports
│   │   └── services/
│   │       ├── bert_classifier.py    # BERT classifier (remote endpoint / local Transformers / lexical fallback)
│   │       ├── rag_retriever.py      # MongoDB RAG playbook retrieval (global + owner_id)
│   │       ├── langchain_pipeline.py # LangChain + Gemini/OpenAI orchestration + graceful fallback
│   │       ├── heuristic_analyzer.py # Deterministic evidence-backed analyzer fallback
│   │       ├── grounding.py          # Verbatim substring validator, span locator & cautious wording filter
│   │       └── exporters.py          # Markdown & PDF (ReportLab + built-in PDF 1.4 fallback)
│   └── tests/
│       └── test_api.py           # Pytest suite (grounding, contradictions, owner isolation, overrides, exports)
└── frontend/
    ├── .env.example              # VITE_API_BASE_URL & VITE_CLERK_PUBLISHABLE_KEY
    ├── package.json
    ├── vite.config.js            # Dev proxy /api -> http://127.0.0.1:8000
    ├── tailwind.config.js
    └── src/
        ├── main.jsx              # Optional ClerkProvider wrapper (dev-session fallback when unset)
        ├── App.jsx               # 3-pane desktop command center (responsive tabs on mobile)
        ├── hooks/useAuthContext.jsx
        ├── lib/{api,constants,utils}.js
        └── components/
            ├── BrandLogo.jsx
            ├── LeftRail.jsx          # Logo, + New Project, searchable list, profile, telemetry
            ├── CenterPane.jsx        # Source Trace, heuristic coverage bar, risks, filters, cards, editor
            ├── RightPane.jsx         # Clarification questions (Copy/Copy All), deliverables, PDF/MD export
            ├── SourceTraceView.jsx   # Read-only verbatim request with color-coded clickable spans
            ├── RiskAlertCards.jsx    # Dynamic Risk & Contradiction Engine
            ├── RequirementCard.jsx   # Source quote, uncertainty reason, cautious impact, manual override
            ├── EditableBriefPanel.jsx# Editable brief fields + save version + history drawer
            ├── NewProjectModal.jsx   # Client request input (never wiped on error; localStorage draft)
            ├── PipelineTelemetry.jsx # Compact agent stage telemetry
            └── AuthGate.jsx          # Clerk Sign-In screen
```

## Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
cp .env.example .env
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- Works out-of-the-box with **zero external keys** using the in-memory store, dev-session auth fallback (with multi-owner switching), calibrated BERT lexical fallback, and deterministic evidence-backed heuristic analyzer.
- Configure `MONGODB_URI`, `CLERK_JWKS_URL` + `CLERK_ISSUER`, `GEMINI_API_KEY` (or `OPENAI_API_KEY`), and optionally `ENABLE_BERT=true` in `backend/.env` to activate live integrations. **All API keys remain server-side.**

### 2. Frontend (React + Vite + Tailwind)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173. Leave `VITE_CLERK_PUBLISHABLE_KEY` blank to run in local owner-scoped dev mode, or set it to enable real Clerk sign-in and JWT forwarding.

## Key Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Runtime configuration & DB mode |
| `GET` | `/api/me` | Authenticated user identity |
| `GET` | `/api/pipeline/status` | Agent stage mode telemetry (no secrets) |
| `POST` | `/api/analyze` | Pydantic-validated analysis with exact quotes & spans |
| `GET` | `/api/projects?q=` | List owner-scoped projects (searchable) |
| `POST` | `/api/projects` | Analyze request & persist new versioned project |
| `GET` | `/api/projects/{id}` | Fetch project (owner-isolated) |
| `PUT` | `/api/projects/{id}` | Update editable brief & save new version snapshot |
| `POST` | `/api/projects/{id}/reanalyze` | Re-analyze edited request & record new version |
| `DELETE` | `/api/projects/{id}` | Delete project (owner-isolated) |
| `PATCH` | `/api/projects/{id}/requirements/{reqId}/override` | Manual status override preserving original `ai_status` |
| `PATCH` | `/api/projects/{id}/deliverables/{delId}` | Toggle deliverable checkbox |
| `POST` | `/api/projects/{id}/deliverables` | Add custom deliverable item |
| `GET` | `/api/projects/{id}/export/markdown` | Export Markdown brief (incl. open questions & unresolved items) |
| `GET` | `/api/projects/{id}/export/pdf` | Export PDF brief (incl. open questions & unresolved items) |

## Design & Honesty Principles

- **Dark-slate command-center aesthetic:** `#0B1220` base, `#0F172A` / `#111827` surfaces, `1px` `#1E293B` borders.
- **Consistent status colors:** Emerald = Confirmed, Amber = Unclear, Rose = Missing / To Be Confirmed.
- **Evidence-first grounding:** Confirmed/Unclear items must map verbatim to the original client request.
- **No fabricated readiness guarantees:** Completeness is explicitly labeled *Heuristic Completeness (indicative)* with a clear disclaimer.
