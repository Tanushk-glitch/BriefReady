# BriefReady Deployment Guide (Vercel + Railway)

This guide covers deploying **BriefReady** using:
- **Database**: MongoDB on **Railway**
- **Backend**: FastAPI on **Railway** (`backend/`)
- **Frontend**: React + Vite on **Vercel** (`frontend/`)

---

## 1. Deploy MongoDB on Railway

1. Create a new project in [Railway](https://railway.app/).
2. Click **+ Create** → **Database** → **Add MongoDB**.
3. Once provisioned, copy or reference its connection string (`MONGO_URL` / `MONGODB_URL`).

---

## 2. Deploy Backend on Railway (`backend/`)

1. In the same Railway project, click **+ Create** → **GitHub Repo** and select `Tanushk-glitch/BriefReady`.
2. Open the service **Settings** → set **Root Directory** to `backend`.
   - Railway will automatically use `backend/railway.json` (healthcheck `/api/health`, start command `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`) and `backend/.python-version` (`3.11`).
3. Add the following **Environment Variables** in Railway:

| Variable | Value / Notes |
|---|---|
| `APP_ENV` | `production` |
| `MONGODB_URI` | `${{MongoDB.MONGO_URL}}` (or `${{MongoDB.MONGODB_URL}}` depending on your Railway MongoDB service variable name; `MONGO_URL` is also auto-detected if linked) |
| `MONGODB_DB_NAME` | `briefready` |
| `CORS_ORIGINS` | `https://<your-vercel-domain>.vercel.app` (comma-separated if multiple) |
| `CORS_ORIGIN_REGEX` | Optional, e.g. `https://.*\.vercel\.app` to allow Vercel preview deployments |
| `CLERK_ISSUER` | `https://<your-instance>.clerk.accounts.dev` (required in production) |
| `CLERK_JWKS_URL` | `https://<your-instance>.clerk.accounts.dev/.well-known/jwks.json` (required in production) |
| `CLERK_SECRET_KEY` | `sk_live_...` or `sk_test_...` |
| `ALLOW_DEV_AUTH_FALLBACK` | `false` |
| `DEMO_MODE_ENABLED` | `true` (or `false` to disable demo mode) |
| `DEMO_SESSION_SECRET` | Long random secret (e.g. `openssl rand -hex 32`) |
| `LLM_PROVIDER` | `gemini` (or `openai`) |
| `GEMINI_API_KEY` | Your Gemini API key (optional; falls back to heuristic engine if unset) |
| `GEMINI_MODEL` | `gemini-2.0-flash` |

4. Generate a public domain in Railway (**Settings** → **Networking** → **Generate Domain**), e.g. `https://briefready-api.up.railway.app`.
5. Verify `GET https://<your-railway-domain>/api/health` returns `200 OK` with `"database_mode": "mongodb"`.

---

## 3. Deploy Frontend on Vercel (`frontend/`)

1. Import `Tanushk-glitch/BriefReady` in [Vercel](https://vercel.com/).
2. Set **Root Directory** to `frontend`.
3. Vercel will detect **Vite** (`frontend/vercel.json` handles SPA rewrites):
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add **Environment Variables** in Vercel:

| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://<your-railway-domain>` (no trailing slash) |
| `VITE_CLERK_PUBLISHABLE_KEY` | `pk_live_...` or `pk_test_...` |

5. Deploy and verify the live Vercel URL loads, connects to `/api/health`, and signs in via Clerk (or Demo Mode).
