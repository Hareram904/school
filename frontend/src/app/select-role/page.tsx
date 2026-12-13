"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { SignOutButton, useUser } from "@clerk/nextjs";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Lock,
  LogOut,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, setStoredActiveRole, UserRole } from "@/lib/api";

interface MeResponse {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  roles: UserRole[];
  activeRole: UserRole | null;
  school: { name: string } | null;
}

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    role: "SCHOOL_ADMIN",
    title: "School Admin",
    description:
      "Manage school settings, academic years, classes, sections, fees, subjects, students, teachers, & dropdowns.",
    icon: ShieldCheck,
    accent: "from-indigo-800 to-indigo-950",
  },
  {
    role: "TEACHER",
    title: "Teacher",
    description:
      "Access your assigned classes, subjects, and view student rosters.",
    icon: UserCheck,
    accent: "from-teal-600 to-teal-800",
  },
  {
    role: "STUDENT",
    title: "Student",
    description:
      "View your enrolled class, subjects, class fee schedule, and profile.",
    icon: GraduationCap,
    accent: "from-violet-600 to-indigo-800",
  },
];

export default function SelectRolePage() {
  const router = useRouter();
  const { user } = useUser();

  const { data, isLoading, error } = useQuery<MeResponse>({
    queryKey: ["auth-me"],
    queryFn: () => apiFetch<MeResponse>("/auth/me"),
    retry: false,
  });

  const handleSelectRole = async (role: UserRole) => {
    try {
      const res = await apiFetch<{ activeRole: UserRole; redirectTo: string }>(
        "/auth/select-role",
        {
          method: "POST",
          body: JSON.stringify({ role }),
        }
      );
      setStoredActiveRole(res.activeRole);
      toast.success(`Signed in as ${ROLE_CARDS.find((r) => r.role === role)?.title}`);
      router.push(res.redirectTo);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not select role");
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-4xl">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            {data?.school?.name || "School Management Portal"}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Choose Your Role
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Signed in as{" "}
            <span className="font-medium text-slate-800">
              {user?.primaryEmailAddress?.emailAddress || data?.email}
            </span>
            . Select an authorized portal below.
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {error && (
              <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center shadow-xs">
                <div className="flex items-center justify-center gap-2 text-sm font-semibold text-amber-900">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span>Account Not Registered or Blocked</span>
                </div>
                <p className="mt-1 text-xs text-amber-800">
                  {error instanceof Error
                    ? error.message
                    : "Unable to verify your school account."}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {ROLE_CARDS.map((card, idx) => {
                const Icon = card.icon;
                const isAllowed = !error && (data?.roles.includes(card.role) ?? false);

                return (
                  <motion.button
                    key={card.role}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.06 }}
                    disabled={!isAllowed}
                    onClick={() => isAllowed && handleSelectRole(card.role)}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-6 text-left transition-all ${
                      isAllowed
                        ? "cursor-pointer border-slate-200 bg-white shadow-sm hover:-translate-y-1 hover:border-indigo-300 hover:shadow-lg"
                        : "cursor-not-allowed border-slate-200 bg-slate-100/70 opacity-60"
                    }`}
                  >
                    <div>
                      <div
                        className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${card.accent}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {card.title}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                        {card.description}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-3">
                      {isAllowed ? (
                        <>
                          <span className="text-xs font-semibold text-indigo-800">
                            Enter Portal
                          </span>
                          <ArrowRight className="h-4 w-4 text-indigo-800 transition-transform group-hover:translate-x-1" />
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-medium text-slate-400">
                            {error ? "Requires Admin Registration" : "Not Assigned"}
                          </span>
                          <Lock className="h-4 w-4 text-slate-400" />
                        </>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-8 flex justify-center">
          <SignOutButton>
            <button className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 shadow-xs hover:bg-slate-50">
              <LogOut className="h-3.5 w-3.5" />
              Sign out &amp; switch account
            </button>
          </SignOutButton>
        </div>
      </div>
    </div>
  );
}
