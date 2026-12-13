"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarRange, School, UserCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiFetch } from "@/lib/api";

interface TeacherDashboardData {
  activeAcademicYear: { bsYearLabel: string; bsStartDate: string; bsEndDate: string } | null;
  profile: {
    teacherCode: string;
    fullName: string;
    contact: string;
    address: string;
  } | null;
  assignedClasses: {
    id: string;
    name: string;
    code: string;
    capacity: number;
    section: { name: string };
    _count: { students: number };
  }[];
  assignedSubjects: {
    id: string;
    name: string;
    code: string;
    publication: string;
    subjectType: string;
  }[];
}

export default function TeacherDashboardPage() {
  const { data, isLoading } = useQuery<TeacherDashboardData>({
    queryKey: ["dashboard-teacher"],
    queryFn: () => apiFetch<TeacherDashboardData>("/dashboard/teacher"),
  });

  return (
    <AppShell
      title="Teacher Dashboard"
      subtitle="Your assigned classes, subjects, and academic overview"
    >
      <div className="space-y-6">
        {data?.activeAcademicYear && (
          <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-teal-700 to-teal-800 p-5 text-white">
            <CalendarRange className="h-6 w-6" />
            <div>
              <div className="text-xs text-teal-100">Active Academic Year</div>
              <div className="text-lg font-bold">{data.activeAcademicYear.bsYearLabel}</div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-white p-6" />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Profile */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2.5 text-teal-700">
                <UserCheck className="h-5 w-5" />
                <h2 className="text-sm font-bold text-slate-900">Teacher Profile</h2>
              </div>
              {data?.profile ? (
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Full Name</dt>
                    <dd className="font-semibold text-slate-900">{data.profile.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Teacher ID</dt>
                    <dd className="font-mono text-slate-800">{data.profile.teacherCode}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Contact</dt>
                    <dd className="font-mono text-slate-800">{data.profile.contact}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Address</dt>
                    <dd className="text-slate-700">{data.profile.address}</dd>
                  </div>
                </dl>
              ) : (
                <p className="text-xs text-slate-400">No linked teacher profile found.</p>
              )}
            </div>

            {/* Assigned Classes */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2.5 text-indigo-700">
                <School className="h-5 w-5" />
                <h2 className="text-sm font-bold text-slate-900">Class Teacher Assignments</h2>
              </div>
              <div className="space-y-2.5">
                {(data?.assignedClasses ?? []).length === 0 ? (
                  <p className="text-xs text-slate-400">No homeroom classes assigned yet.</p>
                ) : (
                  data?.assignedClasses.map((cls) => (
                    <div
                      key={cls.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {cls.name} — Section {cls.section.name}
                        </div>
                        <div className="font-mono text-xs text-slate-500">{cls.code}</div>
                      </div>
                      <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 shadow-2xs">
                        {cls._count.students}/{cls.capacity}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Assigned Subjects */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2.5 text-violet-700">
                <BookOpen className="h-5 w-5" />
                <h2 className="text-sm font-bold text-slate-900">Assigned Subjects</h2>
              </div>
              <div className="space-y-2.5">
                {(data?.assignedSubjects ?? []).length === 0 ? (
                  <p className="text-xs text-slate-400">No subjects assigned yet.</p>
                ) : (
                  data?.assignedSubjects.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900">{sub.name}</span>
                        <span className="font-mono text-xs text-indigo-700">{sub.code}</span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {sub.publication} • {sub.subjectType}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
