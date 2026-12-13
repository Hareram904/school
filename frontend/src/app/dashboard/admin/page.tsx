"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  CalendarRange,
  Coins,
  GraduationCap,
  Plus,
  School,
  Settings,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiFetch } from "@/lib/api";

interface AdminDashboardData {
  activeAcademicYear: {
    id: string;
    label: string;
    bsYearLabel: string;
    bsStartDate: string;
    bsEndDate: string;
  } | null;
  stats: {
    totalStudents: number;
    blockedStudents: number;
    totalTeachers: number;
    blockedTeachers: number;
    totalClasses: number;
    totalSubjects: number;
    totalFees: number;
  };
  recentStudents: {
    id: string;
    studentCode: string;
    fullName: string;
    rollNo: number;
    isBlocked: boolean;
    schoolClass: { name: string; code: string };
    section: { name: string };
  }[];
  recentTeachers: {
    id: string;
    teacherCode: string;
    fullName: string;
    contact: string;
    isBlocked: boolean;
    subjects: { subject: { name: string } }[];
  }[];
}

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery<AdminDashboardData>({
    queryKey: ["dashboard-admin"],
    queryFn: () => apiFetch<AdminDashboardData>("/dashboard/admin"),
  });

  const kpis = [
    {
      label: "Active Students",
      value: data?.stats.totalStudents ?? 0,
      icon: GraduationCap,
      color: "bg-indigo-50 text-indigo-800",
      href: "/students",
    },
    {
      label: "Active Teachers",
      value: data?.stats.totalTeachers ?? 0,
      icon: UserCheck,
      color: "bg-teal-50 text-teal-800",
      href: "/teachers",
    },
    {
      label: "Classes",
      value: data?.stats.totalClasses ?? 0,
      icon: School,
      color: "bg-blue-50 text-blue-800",
      href: "/classes",
    },
    {
      label: "Subjects",
      value: data?.stats.totalSubjects ?? 0,
      icon: BookOpen,
      color: "bg-violet-50 text-violet-800",
      href: "/subjects",
    },
    {
      label: "Fee Plans",
      value: data?.stats.totalFees ?? 0,
      icon: Coins,
      color: "bg-amber-50 text-amber-800",
      href: "/fees",
    },
    {
      label: "Blocked Accounts",
      value: (data?.stats.blockedStudents ?? 0) + (data?.stats.blockedTeachers ?? 0),
      icon: ShieldAlert,
      color: "bg-red-50 text-red-700",
      href: "/students",
    },
  ];

  return (
    <AppShell
      title="School Admin Dashboard"
      subtitle="Overview of academic year, classes, fees, students, and teachers"
    >
      <div className="space-y-6">
        {/* Active Academic Year Banner */}
        {data?.activeAcademicYear ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-900 to-indigo-800 p-5 text-white shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <CalendarRange className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs font-medium text-indigo-200">
                  Running / Active Academic Year
                </div>
                <div className="text-lg font-bold">
                  {data.activeAcademicYear.bsYearLabel}{" "}
                  <span className="font-mono text-xs font-normal text-indigo-200">
                    ({data.activeAcademicYear.bsStartDate} → {data.activeAcademicYear.bsEndDate})
                  </span>
                </div>
              </div>
            </div>
            <Link
              href="/academic-years"
              className="rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
            >
              Manage Academic Years
            </Link>
          </div>
        ) : !isLoading ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              No Academic Year is currently Active. Activate one to run academic operations.
            </div>
            <Link
              href="/academic-years"
              className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Set Active Year
            </Link>
          </div>
        ) : null}

        {/* KPI Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Link
                key={kpi.label}
                href={kpi.href}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                <div className={`mb-3 inline-flex rounded-xl p-2.5 ${kpi.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="font-mono text-2xl font-bold text-slate-900">
                  {isLoading ? "—" : kpi.value}
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-500 group-hover:text-indigo-800">
                  {kpi.label}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/students"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-800"
          >
            <Plus className="h-4 w-4" /> Manage Students
          </Link>
          <Link
            href="/teachers"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" /> Manage Teachers
          </Link>
          <Link
            href="/classes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <School className="h-4 w-4" /> Classes &amp; Sections
          </Link>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" /> School Settings
          </Link>
        </div>

        {/* Recent Records */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Recent Students</h2>
              <Link href="/students" className="text-xs font-medium text-indigo-700 hover:underline">
                View all
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.recentStudents ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No students recorded yet</p>
              ) : (
                data?.recentStudents.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <div className="font-medium text-slate-900">{s.fullName}</div>
                      <div className="font-mono text-xs text-slate-500">
                        {s.studentCode} • {s.schoolClass.name} ({s.section.name}) • Roll #{s.rollNo}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        s.isBlocked
                          ? "bg-red-50 text-red-700"
                          : "bg-teal-50 text-teal-700"
                      }`}
                    >
                      {s.isBlocked ? "Blocked" : "Active"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Recent Teachers</h2>
              <Link href="/teachers" className="text-xs font-medium text-indigo-700 hover:underline">
                View all
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.recentTeachers ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No teachers recorded yet</p>
              ) : (
                data?.recentTeachers.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <div className="font-medium text-slate-900">{t.fullName}</div>
                      <div className="font-mono text-xs text-slate-500">
                        {t.teacherCode} • {t.contact}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        t.isBlocked
                          ? "bg-red-50 text-red-700"
                          : "bg-teal-50 text-teal-700"
                      }`}
                    >
                      {t.isBlocked ? "Blocked" : "Active"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
