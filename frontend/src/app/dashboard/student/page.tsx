"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarRange, Coins, GraduationCap } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiFetch } from "@/lib/api";
import { formatNPR } from "@/lib/nepal-data";

interface StudentDashboardData {
  activeAcademicYear: { bsYearLabel: string; bsStartDate: string; bsEndDate: string } | null;
  profile: {
    studentCode: string;
    fullName: string;
    rollNo: number;
    address: string;
    parentName: string;
    parentRelation: string;
    parentContact: string;
    schoolClass: {
      name: string;
      code: string;
      section: { name: string };
      classTeacher: { fullName: string; contact: string } | null;
    };
  } | null;
  subjects: {
    id: string;
    name: string;
    code: string;
    publication: string;
    subjectType: string;
  }[];
  fees: {
    id: string;
    name: string;
    category: string;
    amount: string | number;
    recurring: string;
  }[];
}

export default function StudentDashboardPage() {
  const { data, isLoading } = useQuery<StudentDashboardData>({
    queryKey: ["dashboard-student"],
    queryFn: () => apiFetch<StudentDashboardData>("/dashboard/student"),
  });

  return (
    <AppShell
      title="Student Dashboard"
      subtitle="Your enrolled class, subjects, and applicable class fees"
    >
      <div className="space-y-6">
        {data?.activeAcademicYear && (
          <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-violet-700 to-indigo-800 p-5 text-white">
            <CalendarRange className="h-6 w-6" />
            <div>
              <div className="text-xs text-violet-100">Active Academic Year</div>
              <div className="text-lg font-bold">{data.activeAcademicYear.bsYearLabel}</div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="h-44 animate-pulse rounded-2xl bg-white p-6" />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Student Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2.5 text-violet-700">
                <GraduationCap className="h-5 w-5" />
                <h2 className="text-sm font-bold text-slate-900">Student Profile</h2>
              </div>
              {data?.profile ? (
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Student Name</dt>
                    <dd className="font-semibold text-slate-900">{data.profile.fullName}</dd>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <dt className="text-xs text-slate-500">Student ID</dt>
                      <dd className="font-mono text-xs text-slate-800">{data.profile.studentCode}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Roll No.</dt>
                      <dd className="font-mono text-xs text-slate-800">#{data.profile.rollNo}</dd>
                    </div>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Class &amp; Section</dt>
                    <dd className="font-medium text-indigo-800">
                      {data.profile.schoolClass.name} — Section {data.profile.schoolClass.section.name}
                    </dd>
                  </div>
                  {data.profile.schoolClass.classTeacher && (
                    <div>
                      <dt className="text-xs text-slate-500">Class Teacher</dt>
                      <dd className="text-slate-700">
                        {data.profile.schoolClass.classTeacher.fullName}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs text-slate-500">Guardian</dt>
                    <dd className="text-slate-700">
                      {data.profile.parentName} ({data.profile.parentRelation}) •{" "}
                      <span className="font-mono text-xs">{data.profile.parentContact}</span>
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-xs text-slate-400">No linked student profile found.</p>
              )}
            </div>

            {/* Subjects */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2.5 text-indigo-700">
                <BookOpen className="h-5 w-5" />
                <h2 className="text-sm font-bold text-slate-900">Class Subjects</h2>
              </div>
              <div className="space-y-2.5">
                {(data?.subjects ?? []).length === 0 ? (
                  <p className="text-xs text-slate-400">No subjects assigned to your class yet.</p>
                ) : (
                  data?.subjects.map((sub) => (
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

            {/* Fees */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2.5 text-amber-600">
                <Coins className="h-5 w-5" />
                <h2 className="text-sm font-bold text-slate-900">Class Fee Structure</h2>
              </div>
              <div className="space-y-2.5">
                {(data?.fees ?? []).length === 0 ? (
                  <p className="text-xs text-slate-400">No fees configured for your class.</p>
                ) : (
                  data?.fees.map((fee) => (
                    <div
                      key={fee.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{fee.name}</div>
                        <div className="text-xs text-slate-500">
                          {fee.category} • {fee.recurring.replace("_", " ")}
                        </div>
                      </div>
                      <div className="font-mono text-sm font-bold text-slate-900">
                        {formatNPR(fee.amount)}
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
