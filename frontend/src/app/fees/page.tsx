"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Coins, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { DetailDrawer, Modal } from "@/components/ui/ModalDrawer";
import {
  ActionButtons,
  ConfirmBlockModal,
  ConfirmDeleteModal,
} from "@/components/ui/ActionButtons";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { useDropdownBundle } from "@/hooks/useDropdownBundle";
import { apiFetch, getStoredActiveRole } from "@/lib/api";
import { formatNPR } from "@/lib/nepal-data";

interface FeeStructure {
  id: string;
  name: string;
  category: string;
  classId: string;
  academicYearId: string | null;
  amount: string | number;
  recurring: "WEEKLY" | "MONTHLY" | "YEARLY" | "ONE_TIME";
  isBlocked: boolean;
  blockedReason: string | null;
  schoolClass: { id: string; name: string; code: string; section?: { name: string } };
  academicYear: { id: string; bsYearLabel: string } | null;
}

const EMPTY_FORM = {
  name: "",
  category: "Tuition",
  classId: "",
  academicYearId: "",
  amount: 4500,
  recurring: "MONTHLY" as "WEEKLY" | "MONTHLY" | "YEARLY" | "ONE_TIME",
};

export default function FeesPage() {
  const queryClient = useQueryClient();
  const isAdmin = getStoredActiveRole() === "SCHOOL_ADMIN" || !getStoredActiveRole();
  const { data: bundle, invalidate: invalidateBundle } = useDropdownBundle();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FeeStructure | null>(null);
  const [viewing, setViewing] = useState<FeeStructure | null>(null);
  const [blocking, setBlocking] = useState<FeeStructure | null>(null);
  const [deleting, setDeleting] = useState<FeeStructure | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: items = [], isLoading } = useQuery<FeeStructure[]>({
    queryKey: ["fees", search],
    queryFn: () =>
      apiFetch<FeeStructure[]>(
        `/fees${search ? `?search=${encodeURIComponent(search)}` : ""}`
      ),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["fees"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-admin"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: typeof form) =>
      editing
        ? apiFetch(`/fees/${editing.id}`, {
            method: "PUT",
            body: JSON.stringify({
              ...payload,
              academicYearId: payload.academicYearId || null,
            }),
          })
        : apiFetch("/fees", {
            method: "POST",
            body: JSON.stringify({
              ...payload,
              academicYearId: payload.academicYearId || null,
            }),
          }),
    onSuccess: () => {
      toast.success(editing ? "Fee structure updated" : "Fee structure created");
      setFormOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) =>
      apiFetch(`/fees/${id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked, reason }),
      }),
    onSuccess: () => {
      toast.success("Fee status updated");
      setBlocking(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/fees/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Fee record deleted");
      setDeleting(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const quickAddCategory = async (label: string) => {
    await apiFetch("/custom-options", {
      method: "POST",
      body: JSON.stringify({ category: "FEE_CATEGORY", label, value: label, sortOrder: 99 }),
    });
    invalidateBundle();
    setForm((prev) => ({ ...prev, category: label }));
    toast.success(`Added category "${label}"`);
  };

  const categoryOptions = (
    bundle?.customOptions?.FEE_CATEGORY ?? [
      { label: "Tuition Fee", value: "Tuition" },
      { label: "Examination Fee", value: "Examination" },
    ]
  ).map((o) => ({ label: o.label, value: o.value }));

  const classOptions = (bundle?.classes ?? []).map((c) => ({
    label: `${c.name} (${c.section.name})`,
    value: c.id,
    sublabel: c.code,
  }));

  const yearOptions = (bundle?.academicYears ?? []).map((y) => ({
    label: y.bsYearLabel,
    value: y.id,
    sublabel: y.status,
  }));

  return (
    <AppShell
      title="Class Fees"
      subtitle="Manage class fees in NPR (Rs.) with Weekly, Monthly, Yearly, and One Time schedules"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search fee name..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                const activeYr = bundle?.academicYears?.find((y) => y.status === "ACTIVE");
                setForm({
                  ...EMPTY_FORM,
                  classId: bundle?.classes?.[0]?.id ?? "",
                  academicYearId: activeYr?.id ?? "",
                });
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              <Plus className="h-4 w-4" /> Add Class Fee
            </button>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Fee Name</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Recurring</th>
                  <th className="px-4 py-3">Amount (NPR)</th>
                  <th className="px-4 py-3">Academic Year</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                      Loading class fees...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                      No fee structures found.
                    </td>
                  </tr>
                ) : (
                  items.map((fee) => (
                    <tr key={fee.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <Coins className="h-4 w-4 text-amber-600" />
                          <span>{fee.name}</span>
                        </div>
                        <div className="text-xs text-slate-500">{fee.category}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {fee.schoolClass.name}
                        {fee.schoolClass.section ? ` (${fee.schoolClass.section.name})` : ""}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                          {fee.recurring.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">
                        {formatNPR(fee.amount)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {fee.academicYear?.bsYearLabel || "All Years"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            fee.isBlocked
                              ? "bg-red-50 text-red-700"
                              : "bg-teal-50 text-teal-800"
                          }`}
                        >
                          {fee.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionButtons
                          canEdit={isAdmin}
                          isBlocked={fee.isBlocked}
                          onView={() => setViewing(fee)}
                          onEdit={() => {
                            setEditing(fee);
                            setForm({
                              name: fee.name,
                              category: fee.category,
                              classId: fee.classId,
                              academicYearId: fee.academicYearId || "",
                              amount: Number(fee.amount),
                              recurring: fee.recurring,
                            });
                            setFormOpen(true);
                          }}
                          onToggleBlock={() => setBlocking(fee)}
                          onDelete={() => setDeleting(fee)}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Class Fee" : "Create Class Fee"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate(form);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Fee Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Monthly Tuition Fee"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <SearchableSelect
              label="Fee Category"
              required
              value={form.category}
              onChange={(category) => setForm({ ...form, category })}
              options={categoryOptions}
              quickAddLabel="Add fee category..."
              onQuickAdd={quickAddCategory}
            />
            <SearchableSelect
              label="Class"
              required
              value={form.classId}
              onChange={(classId) => setForm({ ...form, classId })}
              options={classOptions}
            />
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Recurring Cycle <span className="text-red-500">*</span>
              </label>
              <select
                value={form.recurring}
                onChange={(e) =>
                  setForm({
                    ...form,
                    recurring: e.target.value as "WEEKLY" | "MONTHLY" | "YEARLY" | "ONE_TIME",
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
                <option value="ONE_TIME">One Time</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Amount (NPR / Rs.) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min={1}
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <SearchableSelect
              label="Academic Year (Optional)"
              value={form.academicYearId}
              onChange={(academicYearId) => setForm({ ...form, academicYearId })}
              options={yearOptions}
              allowClear
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="rounded-xl bg-indigo-900 px-5 py-2 text-sm font-semibold text-white"
            >
              {saveMutation.isPending ? "Saving..." : editing ? "Update Fee" : "Create Fee"}
            </button>
          </div>
        </form>
      </Modal>

      <DetailDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name || "Fee Details"}
        subtitle={viewing?.category}
      >
        {viewing && (
          <dl className="space-y-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Amount</div>
              <div className="font-mono text-xl font-bold text-slate-900">
                {formatNPR(viewing.amount)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-xs text-slate-500">Class</dt>
                <dd className="font-medium">{viewing.schoolClass.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Recurring</dt>
                <dd className="font-medium">{viewing.recurring.replace("_", " ")}</dd>
              </div>
            </div>
          </dl>
        )}
      </DetailDrawer>

      <ConfirmBlockModal
        open={Boolean(blocking)}
        onClose={() => setBlocking(null)}
        entityName={blocking?.name || "Fee"}
        currentlyBlocked={Boolean(blocking?.isBlocked)}
        loading={blockMutation.isPending}
        onConfirm={(reason) =>
          blocking &&
          blockMutation.mutate({
            id: blocking.id,
            isBlocked: !blocking.isBlocked,
            reason,
          })
        }
      />

      <ConfirmDeleteModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        entityName={deleting?.name || "Fee"}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </AppShell>
  );
}
