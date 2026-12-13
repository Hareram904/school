# UI/UX, Color Matching, Typography, Sidebar & Motion System

## 1. Visual Aesthetic & Color Palette
Designed for clarity, calm academic focus, and high readability across long admin sessions.

### 1.1 Color Tokens (Light Mode Primary + Dark Mode Ready)
| Token | Hex | Usage |
|---|---|---|
| **Primary Brand (Deep Indigo-Slate)** | `#1E3A8A` (hover `#1E40AF`) | Primary buttons, active nav indicators, focus rings |
| **Secondary Accent (Warm Teal)** | `#0D9488` | Positive status, active academic year badge, teacher highlights |
| **Warm Highlight (Amber Gold)** | `#D97706` | Warnings, draft status, fee reminders |
| **Danger / Blocked** | `#DC2626` | Delete actions, Blocked badges, validation errors |
| **App Background** | `#F8FAFC` | Main canvas background |
| **Card / Surface** | `#FFFFFF` | Forms, tables, detail drawers |
| **Sidebar Surface** | `#0F172A` (or `#FFFFFF` with `#E2E8F0` border — clean crisp light/slate option) | Navigation rail |
| **Primary Text** | `#0F172A` | Headings & data values |
| **Muted Text** | `#64748B` | Labels, helper text, secondary info |
| **Border / Divider** | `#E2E8F0` | Subtle 1px structural borders |

### 1.2 Role Accent Distinction (Subtle & Cohesive)
- **School Admin**: Indigo (`#1E3A8A`)
- **Teacher**: Emerald/Teal (`#0D9488`)
- **Student**: Violet/Sky (`#4F46E5`)

---

## 2. Typography & Fonts
Loaded via `next/font/google` for zero layout shift:
- **Headings / Display**: `Plus Jakarta Sans` (weights `600`, `700`) — clean geometric warmth for dashboard headings and card titles.
- **Body / UI Controls**: `Inter` (weights `400`, `500`, `600`) — ultra-legible for dense tables, forms, and dropdowns.
- **Monospace / Codes / IDs / Currency**: `JetBrains Mono` (weights `400`, `500`) — crisp alignment for `STU-2026-001`, `CLS-10`, `+977 98XXXXXXXX`, and `Rs. 4,500.00`.

---

## 3. Sidebar Specification (Collapsible, Resizable, Tooltips, Mobile Responsive)

### 3.1 Desktop Behavior
- **Expanded State**: Default width `256px` (user-resizable via drag handle between `200px` and `340px`, persisted in `localStorage`).
- **Drag-to-Resize Handle**:
  - A subtle vertical resize bar on the right edge of the sidebar (`cursor-col-resize`) with a `GripVertical` visual indicator on hover.
  - Dragging smoothly updates sidebar width; dragging below `140px` snaps cleanly into **Collapsed Mode**.
- **Collapse / Uncollapse Toggle**:
  - Dedicated toggle button (`PanelLeftClose` / `PanelLeftOpen`) in the sidebar header/edge + keyboard shortcut (`Ctrl + B` / `Cmd + B`).
- **Collapsed State (`72px` width)**:
  - Shows clean centered **navigation icons** only.
  - **Tooltip on Hover**: Every nav item wraps in a Radix/shadcn Tooltip (`side="right"`, `sideOffset={10}`) showing the page name and optional shortcut when collapsed!
  - Active academic year indicator shrinks to a compact status dot with tooltip.

### 3.2 Mobile & Tablet Responsive Behavior (`< 768px`)
- Sidebar hides off-canvas by default.
- Top header displays a hamburger menu button (`Menu` icon).
- Tapping opens a smooth **slide-over drawer** (`motion/react` spring transition + backdrop blur) with full labels, role badge, and tap-to-close on navigation.
- Tables automatically adapt with horizontal scroll + sticky action column, or compact card view on small screens.

---

## 4. Action Icons & Universal Table Controls
Every entity table uses consistent, accessible icon buttons with tooltips:

| Action | Icon (`lucide-react`) | Color / Hover | Tooltip |
|---|---|---|---|
| **Create / Add** | `Plus` | Primary `#1E3A8A` button | `Add New <Entity>` |
| **View Detail** | `Eye` | Slate -> Blue | `View Details` |
| **Edit / Update** | `Pencil` | Slate -> Amber/Indigo | `Edit` |
| **Block** | `Ban` | Slate -> Orange/Red | `Block Record` |
| **Unblock** | `ShieldCheck` | Emerald/Teal | `Unblock Record` |
| **Delete** | `Trash2` | Slate -> Red (`#DC2626`) | `Delete` |
| **Customize Dropdown** | `SlidersHorizontal` / `PlusCircle` | Indigo | `Customize Options` |

---

## 5. Motion & Micro-Interaction Effects (`motion/react`)
Kept snappy (`150ms–250ms`), purposeful, and respectful of `prefers-reduced-motion`:
1. **Sidebar Width & Label Transition**: Smooth spring/ease interpolation when toggling collapse (`72px ↔ 256px`), fading labels cleanly without text wrapping.
2. **Page & Card Stagger**: Subtle `opacity: 0, y: 8` → `opacity: 1, y: 0` entrance on dashboard KPI cards and route transitions.
3. **Drawer / Modal Spring**: Slide-over detail drawer and unified Create/Edit modal animate smoothly with backdrop blur.
4. **Action Feedback**: Subtle scale tap (`whileTap={{ scale: 0.97 }}`) on buttons and animated status badge transitions when toggling `Block / Unblock`.
5. **Toast Notifications**: Non-intrusive bottom-right/top-right notifications (`Sonner`) for Create, Update, Block, Unblock, and Delete confirmations.
