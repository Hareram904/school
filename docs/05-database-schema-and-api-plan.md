# Database Schema (Prisma + Supabase) & Backend API Plan

## 1. Database Architecture (`db/prisma/schema.prisma`)

### 1.1 Core Tables & Relationships
1. **`User` & `UserRoleAssignment`**
   - Synced with Supabase Auth (`authUserId`, `email`, `fullName`, `avatarUrl`, `isBlocked`, `blockedReason`)
   - `role`: `SCHOOL_ADMIN | TEACHER | STUDENT`
   - Supports pre-fixed role selection after login; links optionally to `Teacher` or `Student` profile.
2. **`SchoolSetting`** (Singleton row)
   - `name`, `regNo`
   - Nepal address JSON/columns: `province`, `district`, `localLevelType`, `localLevelName`, `wardNo`, `streetAddress`, `googleMapsUrl`
   - Contacts JSON arrays: `emails` (`[{label, value, isPrimary}]`), `phones` (`[{type, countryCode, number, label}]`), `whatsapps` (`[{label, countryCode, number}]`)
   - `clockFormat` (`"12h"`), `timezone` (`"Asia/Kathmandu"`), `currencyCode` (`"NPR"`), `currencySymbol` (`"Rs."`)
   - `logoUrl`, `signatureUrl`
3. **`AcademicYear`**
   - `id`, `label` (e.g., `"2083"` / `"2083-2084"`), `startDate` (AD), `endDate` (AD), `bsStartDate` (e.g., `"2083-01-01"`), `bsEndDate` (e.g., `"2083-12-30"`), `bsYearLabel` (e.g., `"2083"`), `status` (`DRAFT | ACTIVE | COMPLETED`), `isBlocked`, `blockedReason`, `createdAt`, `updatedAt`
   - **Invariant**: Partial unique index (`WHERE status = 'ACTIVE'`) + transactional check guaranteeing at most **one** row with `status = 'ACTIVE'`.
4. **`ClassSection`**
   - `id`, `name` (unique, e.g., `"A"`, `"B"`), `description`, `isBlocked`, `createdAt`, `updatedAt`
5. **`SchoolClass`**
   - `id`, `name`, `code` (unique), `sectionId` (FK → `ClassSection`), `capacity`, `classTeacherId` (nullable FK → `Teacher`), `classMonitorId` (nullable FK → `Student`), `isBlocked`, `createdAt`, `updatedAt`
   - Unique composite `(name, sectionId)` or unique `code`.
6. **`Subject`**
   - `id`, `name`, `code` (unique), `publication`, `subjectType`, `isBlocked`, `createdAt`, `updatedAt`
   - Join table `ClassSubject` (`classId`, `subjectId`) for "Assigned in Class".
7. **`FeeStructure`** (`ClassFee`)
   - `id`, `name`, `category`, `classId` (FK → `SchoolClass`), `academicYearId` (nullable FK → `AcademicYear`), `amount` (Decimal), `recurring` (`WEEKLY | MONTHLY | YEARLY | ONE_TIME`), `isBlocked`, `createdAt`, `updatedAt`
8. **`Student`**
   - `id`, `studentCode` (unique ID), `rollNo`, `fullName`, `classId` (FK → `SchoolClass`), `sectionId` (FK → `ClassSection`), `address`, `parentName`, `parentRelation`, `parentContact`, `photoUrl`, `dobCertificateUrl`, `userId` (nullable), `isBlocked`, `blockedReason`, `createdAt`, `updatedAt`
9. **`Teacher`**
   - `id`, `teacherCode` (unique ID), `fullName`, `address`, `contact`, `email`, `documentType` (`CITIZENSHIP | NID | PASSPORT | LICENSE`), `documentUrl`, `userId` (nullable), `isBlocked`, `blockedReason`, `createdAt`, `updatedAt`
   - Join table `TeacherSubject` (`teacherId`, `subjectId`).
10. **`CustomDropdownOption`**
    - `id`, `category` (e.g., `FEE_CATEGORY`, `SUBJECT_PUBLICATION`, `LOCAL_LEVEL_TYPE`, `TEACHER_DOC_TYPE`, `GUARDIAN_RELATION`), `label`, `value`, `sortOrder`, `isSystem`, `isBlocked`, `createdAt`, `updatedAt`

---

## 2. Supabase Storage Buckets
- `school-assets` — School Logo (`1:1`), Principal Signature (`3:1`)
- `student-documents` — Student Photos (`1:1` / `3:4`), DOB Certificates
- `teacher-documents` — Citizenship / NID documents

---

## 3. Backend REST API Endpoints (`/api/v1`)

### Auth & Session
- `GET /api/v1/auth/me` — Verify Supabase JWT, return user profile & pre-fixed allowed roles
- `POST /api/v1/auth/select-role` — Validate user has chosen role & issue active role session context

### Dashboards (Cached)
- `GET /api/v1/dashboard/admin`
- `GET /api/v1/dashboard/teacher`
- `GET /api/v1/dashboard/student`

### School Settings (Singleton)
- `GET /api/v1/settings`
- `PUT /api/v1/settings`

### Standard CRUD Pattern (applies to `academic-years`, `sections`, `classes`, `subjects`, `fees`, `students`, `teachers`, `custom-options`)
- `GET /api/v1/<resource>` — List with search, filters (`isBlocked`, `classId`, etc.), pagination
- `GET /api/v1/<resource>/:id` — View full detail (with relations)
- `POST /api/v1/<resource>` — Create new record (Zod validated)
- `PUT /api/v1/<resource>/:id` — Update existing record (same validation schema)
- `PATCH /api/v1/<resource>/:id/block` — Block / Unblock (`{ isBlocked: boolean, reason?: string }`)
- `DELETE /api/v1/<resource>/:id` — Delete record (with dependency checks)

### Dropdowns & Uploads
- `GET /api/v1/dropdowns/bundle` — Cached bundle of active Sections, Classes, Subjects, Academic Years, and Custom Options for fast form loading
- `POST /api/v1/uploads/sign` (or direct upload proxy) — Validates file type, size, and returns signed Supabase Storage upload/read URLs
