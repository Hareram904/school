# Recommended Tech Stack & System Architecture

## 1. Folder Structure

```text
scl/
├── docs/                  # Architecture, UI/UX, Forms, API & DB documentation
├── db/                    # Prisma schema, migrations, seeds, Supabase SQL & storage setup
├── backend/               # Node.js + TypeScript REST API, middleware, proxy, cache
└── frontend/              # Next.js (App Router) + TypeScript + Tailwind + Motion UI
```

---

## 2. Recommended Tech Stack

### 2.1 Frontend (`frontend/`)
| Layer | Recommended Choice | Why It Fits This Project |
|---|---|---|
| **Framework** | **Next.js 15 (App Router) + React 19 + TypeScript** | Fast SSR/CSR hybrid, clean file-based routing for `/login`, `/select-role`, `/dashboard/admin`, `/dashboard/teacher`, `/dashboard/student`, and API proxy support via `next.config` or route handlers. |
| **Styling** | **Tailwind CSS v4 + CSS Variables** | Effortless color-matching tokens, light/dark surface consistency, and responsive mobile utilities. |
| **Component Primitives** | **Radix UI / shadcn/ui pattern** | Accessible Dialogs, Drawers, Dropdowns, Select, Combobox (searchable dropdowns with inline "+ Add new"), Tooltips (essential for collapsed sidebar!), Popovers, and Badges. |
| **Motion & Effects** | **Motion (`motion/react` / Framer Motion)** | Smooth sidebar collapse/expand width transitions, subtle page entrance fades, modal/drawer spring physics, micro-interactions on action buttons, and tab indicator slides. |
| **Icons** | **Lucide React (`lucide-react`)** | Crisp, uniform 1.75px stroke icons for navigation, collapsed sidebar tooltips, and table action icons (`Eye`, `Pencil`, `Ban`, `ShieldCheck`, `Trash2`, `Plus`, `GripVertical`). |
| **Forms & Validation** | **React Hook Form + Zod** | Shared Zod schemas with backend; handles complex multi-entry fields (emails, `+977` phones, WhatsApp), file aspect-ratio/size checks, and unified Create/Edit form states. |
| **Data Fetching & Tables** | **TanStack Query (React Query) + TanStack Table** | Automatic caching, optimistic updates for Block/Unblock, pagination, sorting, search, and clean loading skeletons. |
| **Image Cropping / Ratio Check** | **Browser Canvas / `react-easy-crop` (lightweight)** | Enforces fixed aspect ratios for School Logo, Signature, Student Photo, DOB Certificate, and Teacher Citizenship/NID before upload. |

### 2.2 Backend (`backend/`)
| Layer | Recommended Choice | Why It Fits This Project |
|---|---|---|
| **Runtime & Framework** | **Express.js (or Fastify) + TypeScript** | Mature, straightforward, clean modular routers (`/api/v1/settings`, `/academic-years`, `/classes`, etc.), easy middleware & proxy pipeline. |
| **ORM & Database Access** | **Prisma ORM** | Type-safe queries, clean migrations in `db/prisma`, enforces unique constraints and transactions (e.g., ensuring only 1 Academic Year can be `ACTIVE` at a time). |
| **Validation** | **Zod** | Strict request body/query validation matching frontend forms (`+977` 10-digit regex, image MIME/size metadata, date range validation). |
| **Auth Verification** | **Supabase Auth JWT Verification (`@supabase/supabase-js` / `jose`)** | Validates Supabase access tokens (issued via Google OAuth or Email/Password) in auth middleware, attaches user + allowed roles to `req.user`. |
| **Caching Layer** | **In-Memory LRU / `node-cache` (with optional Redis adapter)** | Caches hot read endpoints (`school-settings`, `dropdown-options`, `active-academic-year`, `dashboard-summary`) and invalidates automatically on mutations (`POST`/`PATCH`/`DELETE`). |
| **Proxy & Security Middleware** | **Helmet, CORS, Express Rate Limit, `http-proxy-middleware` (optional Supabase Storage/Edge proxy), Compression, Morgan/Pino** | Secures endpoints, prevents brute force, logs latency, and proxies/signs storage uploads cleanly. |

### 2.3 Database, Auth & Storage (`db/` + Supabase + Clerk)
| Layer | Recommended Choice | Why It Fits This Project |
|---|---|---|
| **Database** | **Supabase PostgreSQL** | Managed Postgres with connection pooling (`DATABASE_URL` pooled + `DIRECT_URL` for Prisma migrations). |
| **Authentication** | **Clerk (`@clerk/nextjs` + `@clerk/backend`)** | Native **Google OAuth** + **Email & Password** out of the box, verified on the backend and synced with `User` / `UserRoleAssignment` tables in Postgres. |
| **File Storage** | **Supabase Storage** | Dedicated buckets (`school-assets`, `student-documents`, `teacher-documents`) with signed URLs and file type/size policies. |

---

## 3. High-Level Request & Middleware Architecture

```text
[Browser / Next.js Frontend]
        │
        ├── Auth (Google / Email+Password) ──► [Supabase Auth] ──► JWT Token
        │
        ▼ (Authorization: Bearer <JWT> + X-Active-Role)
[Frontend API Proxy / Backend Express Server]
        │
        ├── 1. Security Headers (Helmet) & CORS
        ├── 2. Request Logger & Request ID
        ├── 3. Rate Limiter Middleware
        ├── 4. Auth Middleware (Verify Supabase JWT + Check User Not Blocked)
        ├── 5. Role Guard Middleware (SCHOOL_ADMIN | TEACHER | STUDENT)
        ├── 6. Cache Middleware (GET routes: hit -> return cached; miss -> controller + set TTL)
        ├── 7. Zod Request Validation Middleware
        └── 8. Route Controller ──► Prisma ORM ──► [Supabase PostgreSQL]
                                      │
                                      └──► Cache Invalidation on Write
```

---

## 4. Caching & Proxy Strategy
- **API Proxy**: Frontend Next.js rewrites `/api/backend/*` (or uses a dedicated BFF proxy route) to forward requests cleanly to the backend server, avoiding CORS friction in production and keeping backend URLs abstracted.
- **Read Caching**:
  - `GET /settings` → cached 5 min (invalidated on `PUT /settings`)
  - `GET /dropdowns/*` → cached 5 min (invalidated on create/update/block/delete of sections, classes, subjects, custom options)
  - `GET /academic-years/active` → cached 5 min (invalidated on any academic year mutation)
  - `GET /dashboard/:role` → cached 60 sec per user/role (invalidated on relevant entity mutations)
- **HTTP Cache Headers**: `Cache-Control: private, max-age=0, must-revalidate` for sensitive student/teacher endpoints; `ETag` support for static school metadata.
