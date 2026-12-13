"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  CalendarRange,
  ChevronRight,
  Coins,
  GraduationCap,
  GripVertical,
  LayoutDashboard,
  Layers,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  School,
  Settings,
  SlidersHorizontal,
  UserCheck,
  Users,
  X,
  ArrowLeftRight,
} from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";
import {
  UserRole,
  getStoredActiveRole,
  setStoredActiveRole,
} from "@/lib/api";
import { formatNepalClock12h } from "@/lib/nepal-data";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Admin Dashboard",
    href: "/dashboard/admin",
    icon: LayoutDashboard,
    roles: ["SCHOOL_ADMIN"],
  },
  {
    label: "Teacher Dashboard",
    href: "/dashboard/teacher",
    icon: LayoutDashboard,
    roles: ["TEACHER"],
  },
  {
    label: "Student Dashboard",
    href: "/dashboard/student",
    icon: LayoutDashboard,
    roles: ["STUDENT"],
  },
  {
    label: "Academic Years",
    href: "/academic-years",
    icon: CalendarRange,
    roles: ["SCHOOL_ADMIN"],
  },
  {
    label: "Class Sections",
    href: "/sections",
    icon: Layers,
    roles: ["SCHOOL_ADMIN"],
  },
  {
    label: "Classes",
    href: "/classes",
    icon: School,
    roles: ["SCHOOL_ADMIN", "TEACHER"],
  },
  {
    label: "Subjects",
    href: "/subjects",
    icon: BookOpen,
    roles: ["SCHOOL_ADMIN", "TEACHER", "STUDENT"],
  },
  {
    label: "Class Fees",
    href: "/fees",
    icon: Coins,
    roles: ["SCHOOL_ADMIN", "STUDENT"],
  },
  {
    label: "Students",
    href: "/students",
    icon: GraduationCap,
    roles: ["SCHOOL_ADMIN", "TEACHER"],
  },
  {
    label: "Teachers",
    href: "/teachers",
    icon: UserCheck,
    roles: ["SCHOOL_ADMIN"],
  },
  {
    label: "Customize Dropdowns",
    href: "/customize",
    icon: SlidersHorizontal,
    roles: ["SCHOOL_ADMIN"],
  },
  {
    label: "School Settings",
    href: "/settings",
    icon: Settings,
    roles: ["SCHOOL_ADMIN"],
  },
];

const ROLE_LABELS: Record<UserRole, { label: string; badge: string }> = {
  SCHOOL_ADMIN: {
    label: "School Admin",
    badge: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  TEACHER: {
    label: "Teacher",
    badge: "bg-teal-50 text-teal-800 border-teal-200",
  },
  STUDENT: {
    label: "Student",
    badge: "bg-violet-50 text-violet-800 border-violet-200",
  },
};

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();

  const [collapsed, setCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<UserRole>("SCHOOL_ADMIN");
  const [clock, setClock] = useState("");
  const isResizing = useRef(false);

  useEffect(() => {
    const savedWidth = localStorage.getItem("scl_sidebar_width");
    const savedCollapsed = localStorage.getItem("scl_sidebar_collapsed");
    if (savedWidth) setSidebarWidth(Math.min(340, Math.max(200, Number(savedWidth))));
    if (savedCollapsed === "true") setCollapsed(true);

    const role = getStoredActiveRole();
    if (role) {
      setActiveRole(role);
    } else if (pathname.includes("/dashboard/teacher")) {
      setActiveRole("TEACHER");
      setStoredActiveRole("TEACHER");
    } else if (pathname.includes("/dashboard/student")) {
      setActiveRole("STUDENT");
      setStoredActiveRole("STUDENT");
    }
  }, [pathname]);

  // Keyboard shortcut Ctrl+B to collapse/expand sidebar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleCollapse();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Live 12-hour Nepal clock (Asia/Kathmandu)
  useEffect(() => {
    setClock(formatNepalClock12h());
    const id = setInterval(() => setClock(formatNepalClock12h()), 1000);
    return () => clearInterval(id);
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("scl_sidebar_collapsed", String(next));
      return next;
    });
  };

  // Drag-to-resize sidebar handler
  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    isResizing.current = true;

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizing.current) return;
      const x = moveEvent.clientX;
      if (x < 140) {
        setCollapsed(true);
        localStorage.setItem("scl_sidebar_collapsed", "true");
        return;
      }
      setCollapsed(false);
      localStorage.setItem("scl_sidebar_collapsed", "false");
      const clamped = Math.min(340, Math.max(200, x));
      setSidebarWidth(clamped);
      localStorage.setItem("scl_sidebar_width", String(clamped));
    };

    const onMouseUp = () => {
      isResizing.current = false;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(activeRole)
  );

  const effectiveWidth = collapsed ? 72 : sidebarWidth;

  const renderSidebarContent = (isMobile = false) => {
    const isNarrow = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col bg-white">
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-3.5">
          <Link
            href={
              activeRole === "SCHOOL_ADMIN"
                ? "/dashboard/admin"
                : activeRole === "TEACHER"
                ? "/dashboard/teacher"
                : "/dashboard/student"
            }
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-900 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!isNarrow && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-slate-900">
                  Everest SMS
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  Nepal School Portal
                </div>
              </div>
            )}
          </Link>

          {!isMobile ? (
            <Tooltip
              content={collapsed ? "Expand Sidebar (Ctrl+B)" : "Collapse Sidebar (Ctrl+B)"}
              side="right"
            >
              <button
                type="button"
                onClick={toggleCollapse}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Toggle sidebar"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href + "/"));

            const linkEl = (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => isMobile && setMobileOpen(false)}
                className={`group flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isNarrow ? "justify-center" : "justify-between"
                } ${
                  active
                    ? "bg-indigo-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-white" : "text-slate-500 group-hover:text-slate-900"
                    }`}
                  />
                  {!isNarrow && <span className="truncate">{item.label}</span>}
                </div>
                {!isNarrow && active && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
                )}
              </Link>
            );

            return isNarrow ? (
              <div key={item.href} className="flex justify-center">
                <Tooltip content={item.label} side="right">
                  {linkEl}
                </Tooltip>
              </div>
            ) : (
              linkEl
            );
          })}
        </nav>

        {/* Bottom Role & Profile Bar */}
        <div className="border-t border-slate-100 p-3">
          {!isNarrow ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ROLE_LABELS[activeRole].badge}`}
                >
                  {ROLE_LABELS[activeRole].label}
                </span>
                <button
                  type="button"
                  onClick={() => router.push("/select-role")}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:underline"
                >
                  <ArrowLeftRight className="h-3 w-3" />
                  Switch Role
                </button>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2">
                <UserButton />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-slate-800">
                    {user?.fullName || "School Member"}
                  </div>
                  <div className="truncate text-[10px] text-slate-500">
                    {user?.primaryEmailAddress?.emailAddress || ""}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Tooltip content="Switch Role" side="right">
                <button
                  type="button"
                  onClick={() => router.push("/select-role")}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-700"
                >
                  <Users className="h-4 w-4" />
                </button>
              </Tooltip>
              <UserButton />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Collapsible & Resizable Sidebar */}
      <motion.aside
        animate={{ width: effectiveWidth }}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
        style={{ width: effectiveWidth }}
        className="relative hidden shrink-0 border-r border-slate-200 bg-white md:block"
      >
        <div className="sticky top-0 h-screen overflow-visible">
          {renderSidebarContent(false)}

          {/* Drag Resize Handle */}
          <div
            onMouseDown={startResize}
            title="Drag to resize sidebar"
            className="group absolute top-0 right-0 z-20 flex h-full w-2 cursor-col-resize items-center justify-center hover:bg-indigo-500/15"
          >
            <div className="hidden rounded bg-white py-1 shadow-sm ring-1 ring-slate-200 group-hover:flex">
              <GripVertical className="h-3.5 w-3.5 text-slate-400" />
            </div>
          </div>
        </div>
      </motion.aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 h-full w-72 border-r border-slate-200 bg-white shadow-2xl"
            >
              {renderSidebarContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              {title && (
                <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="truncate text-xs text-slate-500">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {clock && (
              <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700 sm:flex">
                <span className="h-2 w-2 rounded-full bg-teal-500" />
                <span>NPT {clock}</span>
              </div>
            )}
            <span
              className={`hidden rounded-full border px-2.5 py-1 text-xs font-semibold sm:inline-flex ${ROLE_LABELS[activeRole].badge}`}
            >
              {ROLE_LABELS[activeRole].label}
            </span>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
