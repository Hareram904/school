# School Management System — Project Overview

> **Status:** Planning & Documentation Phase  
> **Region & Localization:** Nepal (`Asia/Kathmandu`, 12-hour clock, `NPR / Rs.`, `+977` phone validation, Nepal Province → District → Local Level → Ward address structure)

---

## 1. Vision & Scope
A clean, modern, role-based **School Management System** with separated layers:
- `frontend/` — Web application UI (Next.js / React + TypeScript)
- `backend/` — REST API server, middleware, caching, proxy, Prisma ORM
- `db/` — Prisma schema, migrations, seed scripts, Supabase SQL/RLS/storage policies
- `docs/` — Complete system documentation, specs, UX guidelines, and API/DB plans

The design emphasizes **simplicity**, **unified CRUD workflows** (same clean form pattern for Create & Edit, dedicated View Detail, Block/Unblock, and Delete), **customizable dropdowns**, and **fast, responsive UI** across desktop and mobile.

---

## 2. User Roles & Authentication Flow

### 2.1 Sign-In Options
1. **Google OAuth** ("Continue with Google" via Supabase Auth)
2. **Email & Password** (Standard sign-in via Supabase Auth)

### 2.2 Post-Login Pre-Fixed Role Selection
After authentication:
- Users are routed to a **Choose Role** screen displaying pre-fixed roles assigned to their account (or selectable demo/pre-fixed role cards when configured):
  1. **School Admin** — Full access to School Settings, Academic Years, Classes, Sections, Fees, Subjects, Students, Teachers, Dropdown Customization, and User Access (Block/Unblock).
  2. **Teacher** — Teacher-focused dashboard showing assigned classes, assigned subjects, class schedule/roster, student list (read/academic view), and profile/documents.
  3. **Student** — Student-focused dashboard showing enrolled class & section, subjects, class fee breakdown, academic year status, and personal profile/documents.

> **Note:** Pre-fixed role verification ensures a user can only enter roles authorized for their account in the database (with an optional dev/demo role-switcher or multi-role support if a user holds more than one role, e.g., a Teacher who is also Admin).

---

## 3. Core Modules Summary

| # | Module | Key Capabilities |
|---|--------|-----------------|
| 1 | **School Settings** | School Name, Reg. No., Nepal Hierarchical Address + Google Maps link, Multi-entry Contacts (Email, `+977` Phone/Telephone, WhatsApp), 12h Clock & `Asia/Kathmandu` Timezone, `NPR (Rs.)` Currency, Logo & Principal Signature upload (fixed ratio/size/type) |
| 2 | **Academic Years** | Create with From–To dates (displaying year range), Status (`Draft`, `Running / Active`, `Completed`), strict single-active-year constraint, full CRUD + Block/Unblock |
| 3 | **Class Sections** | Master list of reusable sections (e.g., `A`, `B`, `C`), customizable & shown in dropdowns, full CRUD + Block/Unblock |
| 4 | **Classes** | Class Name, Code, Section (dropdown), Capacity, optional Class Monitor & Class Teacher ("Assign Later"), full CRUD + Block/Unblock |
| 5 | **Subjects** | Subject Name, Code, Publication, Assigned Classes (multi-select), full CRUD + Block/Unblock |
| 6 | **Fees (Class Fee)** | Fee Name, Linked Class, Amount (`NPR`), Recurring cycle (`Weekly`, `Monthly`, `Yearly`, `One Time`), full CRUD + Block/Unblock |
| 7 | **Students** | Name, Student ID, Roll No, Class & Section dropdowns, Address, Parents Name & Contact, Student Photo & DOB Certificate upload (fixed ratio/size/format), full CRUD + Block/Unblock |
| 8 | **Teachers** | Name, Teacher ID, Address, Contact (`+977`), Subjects (multi-select dropdown), Citizenship / NID document upload (fixed ratio/size/format), full CRUD + Block/Unblock |
| 9 | **Customization / Dropdowns** | Manage customizable dropdown options across forms (Sections, Fee Categories, Local Level Types, Document Types, Theme/Font presets) |

---

## 4. Universal CRUD & Record Lifecycle
Every primary entity supports a consistent set of actions:
- **Create / Add** (`+ Add ...`) — Opens the unified form modal/drawer.
- **Edit / Update** (`Edit` icon) — Opens the **exact same form** pre-populated with existing values.
- **View Detail** (`Eye` icon) — Opens a clean read-only detail drawer/view showing all fields, relations, uploaded image previews, timestamps, and status badges.
- **Block / Unblock** (`Ban` / `CheckCircle` icon) — Toggles `isBlocked` / `status` without losing historical records (with optional block reason & confirmation dialog). Blocked items are visually badged and excluded from active assignment dropdowns.
- **Delete** (`Trash` icon) — Confirmation dialog (with dependency warnings, e.g., preventing hard delete if students/fees depend on a class, or performing safe delete).
