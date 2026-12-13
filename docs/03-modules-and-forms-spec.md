# Modules, Forms, Dropdown Customization & CRUD Specification

Every module below follows the **Unified CRUD Pattern**:
- **Create / Add** & **Edit / Update** share the **same form component** (mode: `'create' | 'edit'`).
- **View Detail** opens a read-only detail drawer/modal with formatted fields, previews, and audit timestamps.
- **Block / Unblock** toggles `isBlocked` (with optional reason & confirmation) so records can be suspended without data loss.
- **Delete** removes or soft-deletes a record after confirmation (with relational safety checks).
- **Customize & Dropdowns**: Dynamic options are stored in DB (`custom_options` / master tables) and exposed in searchable dropdowns with an inline **"+ Customize / Add Option"** trigger where permitted for Admins.

---

## 1. Authentication & Role Selection

### 1.1 Login Page (`/login`)
- **Sign in with Google** button (Supabase OAuth)
- **Email & Password** form:
  - `Email` (required, valid email)
  - `Password` (required, show/hide toggle)
- Clean error states (invalid credentials, blocked account message)

### 1.2 Choose Role Page (`/select-role`)
- Shown immediately after login when the user authenticates.
- Displays 3 **pre-fixed role cards**:
  1. **School Admin** — Manage school settings, academics, users, fees, & customization
  2. **Teacher** — View assigned classes, subjects, student roster, & schedule
  3. **Student** — View class, subjects, fee structure, & personal profile
- Only roles authorized for the logged-in user (or enabled in user profile) can be entered; unauthorized role cards appear locked with a clear indicator.
- Users with a single role can either confirm on this screen or click **Continue**; switching roles later is available from the profile menu (if authorized).

### 1.3 Role-Specific Dashboards
- **School Admin Dashboard**:
  - Active Academic Year banner (or warning if none is active)
  - Summary KPI cards: Total Students, Total Teachers, Active Classes, Subjects, Fee Plans, Blocked Accounts
  - Quick Actions: `+ Add Student`, `+ Add Teacher`, `+ Add Class`, `School Settings`
  - Recent Activity / Newly Added Students & Teachers
- **Teacher Dashboard**:
  - Assigned Classes & Sections cards (with capacity & student count)
  - Assigned Subjects list (with publication & class mapping)
  - Quick student roster view for assigned classes
- **Student Dashboard**:
  - Enrolled Class, Section, Roll No, Student ID, Active Academic Year
  - Assigned Subjects list
  - Applicable Class Fees (`Weekly`, `Monthly`, `Yearly`, `One Time` in `NPR / Rs.`)
  - Profile & uploaded DOB document status

---

## 2. School Settings (`/settings`)
Singleton/school-level configuration form (Edit + View Preview):

### 2.1 Basic Info
| Field | Type | Rules / Notes |
|---|---|---|
| **School Name** | Text | Required |
| **Registration No. (`Reg. No.`)** | Text | Required, unique school registration number |

### 2.2 Nepal Hierarchical Address
| Field | Type | Rules / Notes |
|---|---|---|
| **Province** | Searchable Dropdown | Province 1 (Koshi), Madhesh, Bagmati, Gandaki, Lumbini, Karnali, Sudurpashchim (customizable) |
| **District** | Searchable Dropdown | Filtered by selected Province (customizable) |
| **Local Level Type** | Dropdown (Customizable) | `Rural Municipality`, `Municipality`, `Sub-Metropolitan`, `Metropolitan` |
| **Local Level Name** | Text / Dropdown | Name of Gaupalika / Nagarpalika |
| **Ward No.** | Number / Dropdown | `1` – `35` |
| **City / Town / Street** | Text | Tole / Street / Landmark |
| **Google Maps Location** | URL / Coordinates | Valid Google Maps URL + "Open in Maps" preview link |

### 2.3 Multi-Entry Contact Information
- **Email List** (`+ Add Email` button):
  - Label dropdown (`Primary`, `Secondary`, `Admissions`, `Accounts`, or custom) + Email input
  - Minimum 1 Primary email required
- **Phone / Telephone List** (`+ Add Phone` button):
  - Type dropdown (`Mobile (+977)`, `Telephone (Landline)`)
  - **Mobile rule**: Country code fixed `+977`, 10 digits starting with `98` or `97` (`98xxxxxxxx` / `97xxxxxxxx`)
  - **Telephone rule**: Country code `+977` + area code + landline digits (e.g., `01-xxxxxxx`)
  - Tag (`Primary`, `Secondary`, `Office`)
- **WhatsApp List** (`+ Add WhatsApp` button):
  - Label (`Primary`, `Secondary`, custom) + `+977` 10-digit number

### 2.4 Regional & Display Preferences
| Field | Type | Default / Options |
|---|---|---|
| **Clock Format** | Select (Pre-fixed / Customizable) | `12-Hour (hh:mm AM/PM)` (default) |
| **Timezone** | Select (Pre-fixed / Customizable) | `Asia/Kathmandu (Nepal Standard Time, UTC+05:45)` |
| **Currency Symbol** | Select (Pre-fixed / Customizable) | `Rs. (NPR — Nepali Rupee)` |

### 2.5 Media Assets (Fixed Ratio, Size & File Type)
| Asset | Aspect Ratio | Max Size | Allowed Formats |
|---|---|---|---|
| **School Logo** | `1:1` (Square, e.g., 512×512) | `2 MB` | `PNG`, `JPG/JPEG`, `WEBP` |
| **Authorized Signature** | `3:1` (Landscape, e.g., 600×200) | `1 MB` | `PNG` (transparent preferred), `JPG/JPEG`, `WEBP` |

- Live aspect-ratio validator + cropper/preview before upload.

---

## 3. Academic Years (`/academic-years`)
- **Calendar & Date Mapping**: Supports **BS (Bikram Sambat) calendar picker + automatic AD (Gregorian) mapping** (and vice versa) so Nepali schools can pick BS dates (e.g., `2083-01-01` to `2083-12-30`) while storing exact AD `DateTime` + BS date strings in PostgreSQL.
- **Form Fields (Create / Edit)**:
  - `From Date (BS & AD)` (BS calendar picker synced with AD date)
  - `To Date (BS & AD)` (BS calendar picker synced with AD date, must be `> From Date`)
  - `Display Year Label` (Auto-generated year-only string e.g. `2083` or `2083 - 2084`, with optional AD subtitle)
  - `Status` Dropdown: `Draft` | `Running / Active` | `Completed`
- **Strict Business Rule**:
  - **Only ONE Academic Year can be `Running / Active` at any time.**
  - Both frontend validation and backend DB/Prisma transaction enforce this rule: attempting to activate a second year either blocks with a clear error message or offers an explicit "Complete current active year and activate this one" confirmation.
- **Table Columns**: Year Label, From–To (Year only / full date tooltip), Status Badge (`Active`, `Draft`, `Completed`), Blocked Status, Actions (`View`, `Edit`, `Block/Unblock`, `Delete`).

---

## 4. Class Sections (`/sections` or `/classes/sections`)
- Master table for reusable sections so Classes always pull from a clean, customizable dropdown.
- **Form Fields (Create / Edit)**:
  - `Section Name` (e.g., `A`, `B`, `C`, `Rose`, `Everest`) — unique
  - `Description` (optional)
- **Actions**: Create, Edit, View Detail, Block/Unblock (blocked sections hidden from new class creation dropdowns), Delete.

---

## 5. Classes (`/classes`)
- **Form Fields (Create / Edit)**:
  - `Class Name` (e.g., `Grade 1`, `Class 10`, `Nursery`)
  - `Class Code` (unique, e.g., `CLS-10`, `G1`)
  - `Section` (**Dropdown** populated from active Class Sections + quick `+ Add Section` shortcut)
  - `Class Capacity` (Positive integer, e.g., `40`)
  - `Class Teacher` (**Optional Dropdown** from active Teachers — includes `"Assign Later"` option)
  - `Class Monitor` (**Optional Dropdown** from active Students in that class — includes `"Assign Later"` option)
- **Table & View Detail**: Shows Name, Code, Section badge, Capacity (`enrolled / capacity`), Assigned Teacher (or *Not Assigned*), Assigned Monitor (or *Not Assigned*), Blocked badge, and CRUD actions.

---

## 6. Subjects (`/subjects`)
- **Form Fields (Create / Edit)**:
  - `Subject Name` (e.g., `Mathematics`, `Science`, `Nepali`)
  - `Subject Code` (unique, e.g., `MATH-101`)
  - `Publication` (Text or customizable Dropdown of publishers, e.g., `Janak Education`, `Asmita`, `Readmore`)
  - `Subject Type` (Customizable Dropdown: `Compulsory`, `Optional / Elective`, `Extra`)
  - `Assigned in Classes` (**Multi-Select Dropdown** of active Classes)
- **Actions**: Create, Edit, View Detail (lists assigned classes & teachers), Block/Unblock, Delete.

---

## 7. Fees / Class Fee (`/fees`)
- **Form Fields (Create / Edit)**:
  - `Fee Name` (e.g., `Monthly Tuition Fee`, `Exam Fee`, `Admission Fee`, `Bus Fee`)
  - `Fee Category` (Customizable Dropdown: `Tuition`, `Examination`, `Transport`, `Library`, `Lab`, `Miscellaneous`)
  - `Class` (**Dropdown** of active Classes — or `"All Classes"` batch option if desired)
  - `Amount` (Numeric in `NPR / Rs.`, formatted with `Rs.` prefix)
  - `Recurring Cycle` (**Dropdown**: `Weekly`, `Monthly`, `Yearly`, `One Time`)
  - `Academic Year` (Defaults to Active Academic Year)
- **Actions**: Create, Edit, View Detail, Block/Unblock, Delete.

---

## 8. Students (`/students`)
- **Form Fields (Create / Edit)**:
  - `Full Name` (required)
  - `Student ID` (auto-generated suggestion like `STU-2026-001` or manual unique)
  - `Roll No.` (integer, unique within Class + Section + Academic Year)
  - `Class` (**Dropdown** of active Classes)
  - `Section` (**Dropdown** filtered by selected Class's available sections)
  - `Address` (Nepal address fields or full address input + customizable quick fields)
  - `Parent / Guardian Name` (required)
  - `Parent / Guardian Contact` (`+977` 10-digit mobile validation + relation dropdown: `Father`, `Mother`, `Guardian`)
  - `Student Photo` (Image upload: **Fixed Ratio `1:1` or `3:4`**, max `2 MB`, `JPG/PNG/WEBP`, preview & crop)
  - `Documents — Date of Birth (DOB) Certificate` (Image upload: **Fixed Ratio `4:3` or `A4`**, max `5 MB`, `JPG/PNG/WEBP`, preview & lightbox in View Detail)
  - `Login Account Link` (Optional email to link student portal login)
- **Actions**: Create, Edit, View Detail (Student ID card style header + DOB certificate viewer), Block/Unblock, Delete.

---

## 9. Teachers (`/teachers`)
- **Form Fields (Create / Edit)**:
  - `Full Name` (required)
  - `Teacher ID` (auto-generated suggestion like `TCH-2026-001` or manual unique)
  - `Address` (Street / Ward / District / Province)
  - `Contact` (`+977` 10-digit phone + optional Email)
  - `Subjects` (**Multi-Select Dropdown** of active Subjects)
  - `Documents — Citizenship / NID` (Customizable Document Type dropdown: `Citizenship (Front/Back)`, `National ID (NID)`, `Passport`, `Teaching License`; Image/PDF upload with **Fixed Ratio `1.6:1` (ID card ratio)** for image or fixed max `5 MB`, `JPG/PNG/WEBP/PDF`)
  - `Login Account Link` (Optional email to link teacher portal login)
- **Actions**: Create, Edit, View Detail (shows assigned classes/subjects & document preview), Block/Unblock, Delete.

---

## 10. Customization Center (`/settings/customize`)
Allows the **School Admin** to add, rename, reorder, block/unblock, or delete custom dropdown values used across the entire app without code changes:
- **Customizable Dropdown Categories**:
  1. `CLASS_SECTION` (e.g., A, B, C, D)
  2. `FEE_CATEGORY` (Tuition, Exam, Transport, Lab, Sports)
  3. `SUBJECT_PUBLICATION` (Janak, Asmita, Readmore, etc.)
  4. `SUBJECT_TYPE` (Compulsory, Optional)
  5. `ADDRESS_LOCAL_LEVEL_TYPE` (Rural Municipality, Municipality, Sub-Metropolitan, Metropolitan)
  6. `CONTACT_LABEL` (Primary, Secondary, Admissions, Office)
  7. `GUARDIAN_RELATION` (Father, Mother, Guardian)
  8. `TEACHER_DOC_TYPE` (Citizenship, NID, Teaching License)
- **Inline Customization**: Every customizable dropdown also includes a small `+ Add new ...` option right inside the dropdown menu for Admins.
