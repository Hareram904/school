"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CalendarRange, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { DetailDrawer, Modal } from "@/components/ui/ModalDrawer";
import {
  ActionButtons,
  ConfirmBlockModal,
  ConfirmDeleteModal,
} from "@/components/ui/ActionButtons";
import { BsAdDatePicker } from "@/components/ui/BsAdDatePicker";
import { apiFetch } from "@/lib/api";

interface AcademicYear {
  id: string;
  label: string;
  bsYearLabel: string;
  bsStartDate: string;
  bsEndDate: string;
  startDate: string;
  endDate: string;
  status: "DRAFT" | "ACTIVE" | "COMPLETED";
  isBlocked: boolean;
  blockedReason: string | null;
  createdAt: string;
}

const INITIAL_FORM = {
  label: "2083",
  bsYearLabel: "2083 BS",
  bsStartDate: "2083-01-01",
  bsEndDate: "2083-12-30",
  startDate: "2026-04-14",
  endDate: "2027-04-13",
  status: "DRAFT" as "DRAFT" | "ACTIVE" | "COMPLETED",
  replaceCurrentActive: false,
};

export default function AcademicYearsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicYear | null>(null);
  const [viewing, setViewing] = useState<AcademicYear | null>(null);
  const [blocking, setBlocking] = useState<AcademicYear | null>(null);
  const [deleting, setDeleting] = useState<AcademicYear | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const { data: items = [], isLoading } = useQuery<AcademicYear[]>({
    queryKey: ["academic-years", search],
    queryFn: () =>
      apiFetch<AcademicYear[]>(
        `/academic-years${search ? `?search=${encodeURIComponent(search)}` : ""}`
      ),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["academic-years"] });
    queryClient.invalidateQueries({ queryKey: ["dropdown-bundle"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-admin"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: typeof form) =>
      editing
        ? apiFetch(`/academic-years/${editing.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : apiFetch("/academic-years", {
            method: "POST",
            body: JSON.stringify(payload),
          }),
    onSuccess: () => {
      toast.success(editing ? "Academic year updated" : "Academic year created");
      setFormOpen(false);
      setEditing(null);
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) =>
      apiFetch(`/academic-years/${id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked, reason }),
      }),
    onSuccess: () => {
      toast.success("Academic year status updated");
      setBlocking(null);
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/academic-years/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Academic year deleted");
      setDeleting(null);
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setFormOpen(true);
  };

  const openEdit = (item: AcademicYear) => {
    setEditing(item);
    setForm({
      label: item.label,
      bsYearLabel: item.bsYearLabel,
      bsStartDate: item.bsStartDate,
      bsEndDate: item.bsEndDate,
      startDate: item.startDate.slice(0, 10),
      endDate: item.endDate.slice(0, 10),
      status: item.status,
      replaceCurrentActive: false,
    });
    setFormOpen(true);
  };

  const activeExisting = items.find((y) => y.status === "ACTIVE" && y.id !== editing?.id);

  return (
    <AppShell
      title="Academic Years"
      subtitle="BS & AD synced academic years • Strictly one Active/Running year at a time"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search academic year..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-800"
          >
            <Plus className="h-4 w-4" /> Add Academic Year
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Year Display</th>
                  <th className="px-4 py-3">From → To (BS)</th>
                  <th className="px-4 py-3">From → To (AD)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Access</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      Loading academic years...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      No academic years found.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <CalendarRange className="h-4 w-4 text-indigo-700" />
                          <span>{item.bsYearLabel}</span>
                          <span className="font-mono text-xs text-slate-400">({item.label})</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {item.bsStartDate} → {item.bsEndDate}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {item.startDate.slice(0, 10)} → {item.endDate.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.status === "ACTIVE"
                              ? "bg-teal-50 text-teal-800"
                              : item.status === "DRAFT"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {item.status === "ACTIVE" ? "Running / Active" : item.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            item.isBlocked
                              ? "bg-red-50 text-red-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {item.isBlocked ? "Blocked" : "Open"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionButtons
                          isBlocked={item.isBlocked}
                          onView={() => setViewing(item)}
                          onEdit={() => openEdit(item)}
                          onToggleBlock={() => setBlocking(item)}
                          onDelete={() => setDeleting(item)}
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

      {/* Unified Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Academic Year" : "Create Academic Year"}
        subtitle="Only one academic year can be Running / Active at a time."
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
                Year Only Label <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="e.g. 2083"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                BS Display Label <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.bsYearLabel}
                onChange={(e) => setForm({ ...form, bsYearLabel: e.target.value })}
                placeholder="e.g. 2083 BS"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <BsAdDatePicker
            label="From Date"
            bsDate={form.bsStartDate}
            adDate={form.startDate}
            onChange={({ bsDate, adDate }) => {
              const yr = bsDate.split("-")[0];
              setForm({
                ...form,
                bsStartDate: bsDate,
                startDate: adDate,
                label: editing ? form.label : yr,
                bsYearLabel: editing ? form.bsYearLabel : `${yr} BS`,
              });
            }}
          />

          <BsAdDatePicker
            label="To Date"
            bsDate={form.bsEndDate}
            adDate={form.endDate}
            onChange={({ bsDate, adDate }) =>
              setForm({ ...form, bsEndDate: bsDate, endDate: adDate })
            }
          />

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as "DRAFT" | "ACTIVE" | "COMPLETED",
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Running / Active</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          {form.status === "ACTIVE" && activeExisting && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">
                    &quot;{activeExisting.bsYearLabel}&quot; is currently Active.
                  </p>
                  <p className="mt-0.5">
                    Two academic years cannot run at the same time. Check below to mark the
                    previous year Completed automatically:
                  </p>
                  <label className="mt-2 inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={form.replaceCurrentActive}
                      onChange={(e) =>
                        setForm({ ...form, replaceCurrentActive: e.target.checked })
                      }
                    />
                    Complete &quot;{activeExisting.bsYearLabel}&quot; and activate this year
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="rounded-xl bg-indigo-900 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-60"
            >
              {saveMutation.isPending ? "Saving..." : editing ? "Update Year" : "Create Year"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Detail Drawer */}
      <DetailDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.bsYearLabel || "Academic Year Details"}
        subtitle={`Code: ${viewing?.label}`}
      >
        {viewing && (
          <dl className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <dt className="text-xs text-slate-500">BS From → To</dt>
                <dd className="font-mono font-semibold">
                  {viewing.bsStartDate} → {viewing.bsEndDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">AD From → To</dt>
                <dd className="font-mono text-slate-700">
                  {viewing.startDate.slice(0, 10)} → {viewing.endDate.slice(0, 10)}
                </dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Status</dt>
              <dd className="mt-1 font-semibold">{viewing.status}</dd>
            </div>
            {viewing.isBlocked && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                Blocked: {viewing.blockedReason || "No reason specified"}
              </div>
            )}
          </dl>
        )}
      </DetailDrawer>

      <ConfirmBlockModal
        open={Boolean(blocking)}
        onClose={() => setBlocking(null)}
        entityName={blocking?.bsYearLabel || "Academic Year"}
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
        entityName={deleting?.bsYearLabel || "Academic Year"}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </AppShell>
  );
}
