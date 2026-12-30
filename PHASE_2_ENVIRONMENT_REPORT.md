# BriefReady — Phase 2 Environment Setup & Live Integration Report

> **Date:** 2026-12-30  
> **Working Directory:** `D:\BriefReady_Tanushk_Repo`  
> **Branch:** `main` @ `ca21d8c` (local-only; zero remote commands executed)  
> **Recovery Branch:** `backup/pre-consolidation-20261230-013049` @ `ca21d8c`  
> **Filesystem Backup:** `D:\BriefReady_Backups\BriefReady_pre_consolidation_20261230-013049`  
> **Dev Servers Running:** Backend `http://127.0.0.1:8000` | Frontend `http://127.0.0.1:5173/`

---

## A. Environment

| Item | Value / Path | Status |
|---|---|---|
| **Python version** | `3.12.10` | `VERIFIED` |
| **Virtual environment** | `D:\BriefReady_Tanushk_Repo\.venv` (gitignored) | `VERIFIED` |
| **pip version** | `25.0.1` (notice available: `26.3.1`; not upgraded unnecessarily) | `VERIFIED` |
| **Pip cache** | `D:\DevCache\pip` (verified via `PIP_CACHE_DIR` & `.venv\pip.ini`) | `VERIFIED` |
| **Temp directory (used for installs)** | `D:\DevCache\temp` | `VERIFIED` |
| **Node.js version** | `v24.19.0` | `VERIFIED` |
| **npm version** | `11.17.0` | `VERIFIED` |
| **npm cache** | `D:\DevCache\npm` | `VERIFIED` |
| **HF / PyTorch caches (unused this phase)** | `D:\AI-Models\huggingface`, `D:\AI-Models\torch` | `VERIFIED` |
| **PyTorch / transformers / large models** | Intentionally NOT installed | `VERIFIED` |
| **Real `.env` files present** | None (`backend/.env.example` and `frontend/.env.example` preserved untouched) | `VERIFIED` |
| **Hardcoded secrets scan** | None found in `backend/app/` or `frontend/src/` | `VERIFIED` |
| **Backend dependency installation** | Installed `backend/requirements.txt` + `pytest-asyncio` into `.venv` (`pip check`: `No broken requirements found.`) | `VERIFIED` |
| **Frontend dependency installation** | `npm ci --cache D:\DevCache\npm --no-audit` (`added 141 packages in 7s`, exit code `0`, lockfile unchanged) | `VERIFIED` |

---

## B. Backend

### Installed Core Dependencies (inside `.venv`)
All packages from `backend/requirements.txt` plus `pytest-asyncio` resolved with zero conflicts (`pip check`: `No broken requirements found.`):

| Package | Installed Version | Constraint |
|---|---|---|
| `fastapi` | `0.170.3` | `>=0.115.0,<1.0.0` |
| `uvicorn` | `0.58.0` | `>=0.30.0,<1.0.0` |
| `pydantic` | `2.14.4` | `>=2.8.0,<3.0.0` |
| `pydantic-settings` | `2.16.4` | `>=2.4.0,<3.0.0` |
| `python-dotenv` | `1.2.5` | `>=1.0.1` |
| `motor` | `3.7.1` | `>=3.5.0,<4.0.0` |
| `pymongo` | `4.20.3` | `>=4.8.0,<5.0.0` |
| `dnspython` | `2.9.2` | (auto-installed with `pymongo` for `mongodb+srv://` Atlas URIs) |
| `PyJWT` | `2.15.1` | `>=2.9.0,<3.0.0` |
| `cryptography` | `51.0.1` | (`PyJWT[crypto]`) |
| `httpx` | `0.29.0` | `>=0.27.0,<1.0.0` |
| `reportlab` | `4.5.1` | `>=4.2.0,<5.0.0` |
| `langchain-core` | `0.3.86` | `>=0.3.0,<1.0.0` |
| `langchain-google-genai` | `2.1.12` | `>=2.0.0,<3.0.0` |
| `langchain-openai` | `0.3.35` | `>=0.2.0,<1.0.0` |
| `pytest` | `8.4.2` | `>=8.3.0,<9.0.0` |
| `pytest-asyncio` | `1.5.0` | (added to resolve `pytest.ini` warning) |

*(Optional `transformers` and `torch` remain commented out and uninstalled. `langfuse` is not installed.)*

### Test Results (`.venv\Scripts\python.exe -m pytest -p no:cacheprovider -v`)
- **Baseline & Post-Guard Result:** **8 passed, 0 warnings in 0.62s** (exit code `0`)
  - `test_health_endpoint` — PASSED
  - `test_analyze_exact_quotes_vague_terms_and_contradictions` — PASSED
  - `test_owner_id_isolation_and_crud_lifecycle` — PASSED
  - `test_manual_override_preserves_original_ai_status` — PASSED
  - `test_deliverables_and_exports_markdown_pdf` — PASSED
  - `test_clerk_configured_blocks_dev_fallback_and_verifies_rs256_jwt` — PASSED
  - `test_invalid_gemini_key_falls_back_cleanly` — PASSED
  - `test_questions_are_client_specific_and_anchored` — PASSED
- **ReportLab PDF Export Check:** Verified live via `.venv` (`reportlab 4.5.1`, `200 OK`, `application/pdf`, `6,864 bytes`, `%PDF-` header, `has_reportlab_marker: True`).
- **Markdown Export Check:** Verified live (`200 OK`, `8,560 bytes` direct / `9,253 bytes` via proxy).

### API Startup Status
- Running as daemon via `D:\BriefReady_Tanushk_Repo\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload`.
- Startup log: `MONGODB_URI not set — using in-memory repository fallback.` → `Application startup complete.`
- Verified live endpoints:
  - `GET http://127.0.0.1:8000/api/health` → `200 OK` (`database_mode: "memory"`, `clerk_configured: false`, `llm_configured: false`, `llm_provider: "gemini"`)
  - `GET http://127.0.0.1:5173/api/health` (Vite proxy) → `200 OK` (exact match)
  - `GET http://127.0.0.1:5173/api/me` (`X-Dev-User-Id: owner_smoke_a`) → `200 OK` (`auth_mode: "dev_fallback"`)
  - `POST http://127.0.0.1:5173/api/projects` → `201 Created` (`6` requirements, `8` questions, `4` deliverables, `engine: "heuristic_fallback"`)
  - `GET http://127.0.0.1:5173/api/projects` (`owner_smoke_a`: count `1` | `owner_smoke_b`: count `0`)
  - `GET http://127.0.0.1:5173/api/projects/{id}/export/pdf` → `200 OK`, `7,843 bytes`, `%PDF-`
  - `GET http://127.0.0.1:5173/api/projects/{id}/export/markdown` → `200 OK`, `9,253 bytes`
  - `DELETE http://127.0.0.1:5173/api/projects/{id}` → `204 No Content`

### Errors and Warnings
- Zero runtime errors during backend startup, tests, or API proxy smoke checks.
- One minor `pip` notice (`25.0.1 -> 26.3.1` available; intentionally ignored).
- **Important security fix applied (surgical, verified):** Previously, `APP_ENV=production` with unset Clerk URLs and the default `ALLOW_DEV_AUTH_FALLBACK=true` allowed spoofing any user (`GET /api/me` with `X-Dev-User-Id: spoofed` returned `200 OK`). Updated [auth.py](file:///D:/BriefReady_Tanushk_Repo/backend/app/auth.py#L95-L105) to fail closed with `503 Service Unavailable` whenever `APP_ENV` is `production` / `prod` and Clerk is not configured. Re-verified with `pytest` (**8/8 passed**) and explicit prod check (**`503`**).

---

## C. Frontend

### Dependency Installation (`npm ci`)
- **Command:** `npm ci --cache D:\DevCache\npm --no-audit` inside `D:\BriefReady_Tanushk_Repo\frontend`
- **Result:** Exit code `0`, `added 141 packages in 7s` (lockfile preserved unchanged).
- **Warnings (non-blocking):**
  - `npm warn deprecated @clerk/clerk-react@5.61.12: This package is no longer supported. Please use @clerk/react instead.` (Do NOT upgrade in Phase 2; track for future Clerk v3 migration if desired.)
  - `npm warn allow-scripts`: 2 packages have install scripts not covered by allowScripts (`@clerk/shared@3.48.1`, `esbuild@0.25.12`).

### Build Results (`npm run build`)
- **Result:** Exit code `0`, built in `2.56s` (`1652` modules transformed)
  - `dist/index.html` — `0.87 kB` (gzip `0.49 kB`)
  - `dist/assets/index-C7sTyMP0.css` — `28.48 kB` (gzip `5.94 kB`)
  - `dist/assets/index-Ds3hjwUn.js` — `296.77 kB` (gzip `85.13 kB`)

### Lint Results
- No lint script is configured in `frontend/package.json` (`scripts`: `{"dev":"vite","build":"vite build","preview":"vite preview"}`).

### Dev Server & Browser Startup Status
- **Vite dev server:** Running as daemon at `http://127.0.0.1:5173/` (`ready in 285 ms`). HTTP `GET http://127.0.0.1:5173/` returns `200 OK` (`1,023 bytes`, contains `id="root"`), and Vite `/api` proxy to `127.0.0.1:8000` is `VERIFIED`.
- **Interactive Browser Smoke Test:** `BLOCKED` — Chrome remote debugging is not active.
  - Exact error from browser subagent:
    `Could not connect to Chrome. Check if Chrome is running and remote debugging is enabled by going to chrome://inspect/#remote-debugging.`
    `Cause: ENOENT: no such file or directory, open 'C:\Users\Asus\AppData\Local\Google\Chrome\User Data\DevToolsActivePort'`
  - **To unblock:** Launch Google Chrome, enable remote debugging at `chrome://inspect/#remote-debugging`, and re-run the browser verification (accepting the "Allow remote debugging?" dialog if shown).

---

## D. MongoDB

| Check | Status | Details |
|---|---|---|
| **Driver compatibility (`motor` / `pymongo` / `dnspython`)** | `VERIFIED` | `motor 3.7.1`, `pymongo 4.20.3`, `dnspython 2.9.2` installed; `AsyncIOMotorClient` instantiates cleanly. *(Live Atlas handshake still requires `MONGODB_URI` to verify full `motor 3.7.1` + `pymongo 4.20.3` runtime compatibility.)* |
| **Unavailable DB error handling** | `VERIFIED` | Tested unreachable URI (`mongodb://127.0.0.1:27099`): times out cleanly after `2.5s`, logs warning, and falls back to `memory` mode without crashing. *(Note: consider failing closed in `APP_ENV=production` in a later phase.)* |
| **In-memory CRUD & owner isolation** | `VERIFIED` | Verified via `pytest` and live proxy smoke test (`owner_smoke_a` sees `1`, `owner_smoke_b` sees `0`). |
| **Configuration & live connection (`MONGODB_URI`)** | `BLOCKED` | No `backend/.env` exists, no local `mongod` service is installed, and no Atlas connection string has been provided. |
| **Live MongoDB CRUD, indexes & persistence across restarts** | `BLOCKED` | Cannot test without real `MONGODB_URI`. |
| **Known code issue (not changed in Phase 2)** | Noted | `backend/app/database.py:86` passes unescaped search input `q` directly into MongoDB `$regex`. |

### Required Credentials to Unblock MongoDB Atlas
Create `D:\BriefReady_Tanushk_Repo\backend\.env` (copied from `backend/.env.example`) and set:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DB_NAME=briefready
```
*(Ensure Atlas Network Access permits your current IP address.)*

---

## E. Clerk

| Check | Status | Details |
|---|---|---|
| **Production fail-safe guard** | `VERIFIED` | Patched [auth.py](file:///D:/BriefReady_Tanushk_Repo/backend/app/auth.py#L95-L105) so `APP_ENV=production`/`prod` returns `503 Service Unavailable` when Clerk is unset, even if `ALLOW_DEV_AUTH_FALLBACK=true`. |
| **Backend RS256 JWKS verification logic (unit test)** | `VERIFIED` | Verified with synthetic RSA keypair in `test_clerk_configured_blocks_dev_fallback_and_verifies_rs256_jwt` (also verifies dev header is blocked with `401` when Clerk is configured). |
| **Clerk configuration (real keys)** | `BLOCKED` | Neither `backend/.env` nor `frontend/.env` exists; no Clerk publishable key, secret key, issuer, or JWKS URL provided. |
| **Frontend Sign-In / Sign-Up UI** | `PARTIALLY VERIFIED` | `AuthGate.jsx` renders Clerk `<SignIn />` when `VITE_CLERK_PUBLISHABLE_KEY` is set; **no dedicated Sign-Up / registration route or mode exists yet** (Clerk `<SignIn />` only shows a sign-up link if enabled in the Clerk dashboard). Untested live. |
| **Live login, logout, session persistence & JWKS verification** | `BLOCKED` | Requires real Clerk keys and active browser verification. |

### Required Credentials to Unblock Clerk Live Verification
In `D:\BriefReady_Tanushk_Repo\backend\.env`:
```env
CLERK_SECRET_KEY=sk_test_...
CLERK_ISSUER=https://<your-instance>.clerk.accounts.dev
CLERK_JWKS_URL=https://<your-instance>.clerk.accounts.dev/.well-known/jwks.json
CLERK_AUDIENCE=
ALLOW_DEV_AUTH_FALLBACK=false
```
In `D:\BriefReady_Tanushk_Repo\frontend\.env`:
```env
VITE_API_BASE_URL=http://localhost:8000
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

---

## F. Git and Repository Safety

- **Current branch:** `main` @ `ca21d8c` (`ca21d8c99f8b5f67cc7f726fd9411d142ba04bbb`)
- **Recovery branch:** `backup/pre-consolidation-20261230-013049` @ `ca21d8c` (intact, untouched)
- **Backup directory:** `D:\BriefReady_Backups\BriefReady_pre_consolidation_20261230-013049` (intact, untouched)
- **Files modified during Phase 2:**
  - `backend/app/auth.py` (5-line production fail-safe guard when Clerk is unset)
  - Created `PHASE_2_ENVIRONMENT_REPORT.md`
  - Installed `.venv/` and `frontend/node_modules/` + `frontend/dist/` (all gitignored on `D:`)
- **Remote safety confirmation:**
  - **NO** `git push`, `git pull`, `git fetch`, or remote sync command was executed.
  - **NO** files were modified outside `D:\BriefReady_Tanushk_Repo` (caches used: `D:\DevCache\pip`, `D:\DevCache\npm`, `D:\DevCache\temp`).
  - **NO** changes were made to the original GitHub repository.
- **Git working tree:** Contains Phase 1 consolidation changes (unstaged), `M backend/app/auth.py`, `?? PROJECT_AUDIT_REPORT.md`, `?? ROUND_2_GAP_ANALYSIS.md`, `?? PHASE_2_ENVIRONMENT_REPORT.md`, and the 3 new frontend components (`KpiStrip.jsx`, `RightIntelligenceSuite.jsx`, `TopCommandBar.jsx`).

---

## G. Final Status Summary

| Area | Status | Notes / Exact Next Step |
|---|---|---|
| **Local D: Environment (`.venv`, `node_modules`, caches)** | `VERIFIED` | All dependencies installed on `D:`; no PyTorch/BERT models downloaded. |
| **Backend Dependencies & `pytest` Baseline** | `VERIFIED` | `pip check` clean; **8/8 passed, 0 warnings** in `0.62s`. |
| **ReportLab Styled PDF & Markdown Exports** | `VERIFIED` | `reportlab 4.5.1` active; valid `%PDF-` output verified via API & Vite proxy. |
| **Frontend `npm ci` & Production Build** | `VERIFIED` | `141` packages installed; `vite build` clean in `2.56s`. *(No lint script configured.)* |
| **Backend & Frontend Dev Servers + Vite `/api` Proxy** | `VERIFIED` | Running at `http://127.0.0.1:8000` and `http://127.0.0.1:5173/`; full CRUD/isolation/export smoke test passed via proxy. |
| **Production Auth Fail-Safe Guard** | `VERIFIED` | `APP_ENV=production` with unset Clerk returns `503` (patched in `auth.py`). |
| **Interactive Browser UI Inspection** | `BLOCKED` | Chrome remote debugging disabled (`ENOENT ... DevToolsActivePort`). Enable at `chrome://inspect/#remote-debugging` to run. |
| **Live MongoDB Atlas Persistence & Indexes** | `BLOCKED` | Missing `backend/.env` with real `MONGODB_URI` & `MONGODB_DB_NAME`. |
| **Live Clerk Sign-Up / Login / Session / JWKS** | `BLOCKED` | Missing `backend/.env` (`CLERK_*`) and `frontend/.env` (`VITE_CLERK_PUBLISHABLE_KEY`). |
| **AI/ML Stack (LangChain/LLM, BERT, RAG, Langfuse)** | `PARTIALLY VERIFIED` | Packages installed for LangChain/Gemini/OpenAI, **but unchanged per Phase 2 rules**: LLM stage still bypassed (`langchain_pipeline.py:325`), `gemini-3.8-flash` default still invalid, BERT lexical fallback active, RAG hardcoded, Langfuse absent. |
