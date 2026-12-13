# Deployment Guide (Single Monorepo Root → Separate DB, Backend & Frontend)

You do **not** need to split `scl/` into separate Git repositories. Push this single repository (`scl/`) to GitHub, then deploy each folder (`db/`, `backend/`, `frontend/`) separately by pointing each hosting provider to its own **Root Directory**.

---

## Architecture in Production

```text
[User Browser / Mobile]
        │
        ├── Auth (Google / Email+Password) ──► [Clerk]
        │
        ▼
[Frontend: Next.js on Vercel]  (Root Directory: frontend)
        │  (/api/proxy/v1/* forwards Clerk JWT + X-Active-Role)
        ▼
[Backend: Express API on Render / Railway]  (Root Directory: backend)
        │
        ├──► [Supabase PostgreSQL]  (via DATABASE_URL pooler)
        └──► [Supabase Storage]     (school-assets, student-documents, teacher-documents)
```

---

## Step 1: Push Project Root to GitHub
Make sure `.gitignore` excludes `.env`, `.env.local`, `node_modules/`, `.next/`, and `dist/` (already configured in `.gitignore`).
```bash
git init
git add .
git commit -m "Initial School Management System"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## Step 2: Database (`db/`) — Supabase (Already Live)
Your Supabase project (`nhxejhgekasvczbpmzbz`) already has the schema, `setup.sql` (single-active academic year index + storage buckets), and seed data applied.

Whenever you change `db/prisma/schema.prisma` in the future:
```bash
cd db
npx prisma db push
# or for tracked migrations:
npx prisma migrate deploy
```

---

## Step 3: Backend (`backend/`) — Deploy to Vercel, Render, or Railway
Create a project connected to the **same GitHub repository** (`scl`).

### Option A: Deploying `backend/` on Vercel (Serverless)
- `backend/api/index.ts` and `backend/vercel.json` are included so Vercel routes all endpoints (`/health`, `/api/v1/*`) to the Express app.
- **Root Directory**: `backend`
- **Build Command**: `npm run build` *(runs `prisma generate --generator backendClient && tsc`)*
- **Important**: Go to **Project Settings → Deployment Protection → Vercel Authentication** and set it to **Disabled** (otherwise `/api/proxy` from `frontend` gets redirected to Vercel's SSO login page!).

### Option B: Deploying `backend/` on Render or Railway

### Service Settings (Render / Railway)
- **Root Directory**: Leave blank (repo root) **or** set `backend`
  - *Recommended if platform isolates Root Directory*: Keep Root Directory empty and use:
    - **Build Command**: `cd backend && npm install && npm run build`
    - **Start Command**: `cd backend && npm start`
  - *(Note: Keeping Root Directory at repo root ensures `../db/prisma/schema.prisma` is always reachable during `prisma generate`.)*
- **Health Check Path**: `/health`

### Backend Environment Variables
Copy from `backend/.env` with your production frontend URL in `CORS_ORIGIN`:
- `NODE_ENV=production`
- `PORT=5000` *(or let Render/Railway inject `PORT` automatically)*
- `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`
- `DATABASE_URL` (Supabase Transaction Pooler port `6543` with `?pgbouncer=true`)
- `DIRECT_URL` (Supabase Session Pooler port `5432`)
- `SUPABASE_URL` (`https://nhxejhgekasvczbpmzbz.supabase.co`)
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`

Verify after deploy: open `https://<your-backend-url>/health` → should return `{"success":true,"service":"scl-backend",...}`.

---

## Step 4: Frontend (`frontend/`) — Deploy to Vercel
Import the **same GitHub repository** (`scl`) into **Vercel**.

### Project Settings (Vercel)
- **Framework Preset**: `Next.js`
- **Root Directory**: `frontend`
- **Build Command**: `npm run build` *(default)*
- **Output Directory**: `.next` *(default)*

### Frontend Environment Variables (Vercel)
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`
- `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/select-role`
- `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/select-role`
- `NEXT_PUBLIC_SUPABASE_URL` (`https://nhxejhgekasvczbpmzbz.supabase.co`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `BACKEND_API_URL=https://<your-deployed-backend-url>` *(e.g. `https://scl-backend.onrender.com` — no trailing slash)*
- `NEXT_PUBLIC_API_URL=/api/proxy`

> **Important:** After Vercel assigns your live URL (e.g. `https://scl-portal.vercel.app`), update `CORS_ORIGIN` in Render/Railway to match that exact `https://...vercel.app` URL and redeploy/restart the backend.

---

## Step 5: Clerk Production Keys (When Ready for Custom Domain)
- Clerk **development keys** (`pk_test_...` / `sk_test_...`) work immediately on `vercel.app` for testing and staging.
- When moving to a real custom domain (e.g., `portal.yourschool.edu.np`):
  1. Click **Go to prod** in the Clerk Dashboard.
  2. Configure your custom domain DNS records in Clerk.
  3. Update `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_live_...`) and `CLERK_SECRET_KEY` (`sk_live_...`) in both **Vercel** and **Render/Railway**.
