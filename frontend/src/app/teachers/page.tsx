"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { DetailDrawer, Modal } from "@/components/ui/ModalDrawer";
import {
  ActionButtons,
  ConfirmBlockModal,
  ConfirmDeleteModal,
} from "@/components/ui/ActionButtons";
import { MultiSelectDropdown, SearchableSelect } from "@/components/ui/SearchableSelect";
import { ImageAspectUploader } from "@/components/ui/ImageAspectUploader";
import { useDropdownBundle } from "@/hooks/useDropdownBundle";
import { apiFetch } from "@/lib/api";

interface Teacher {
  id: string;
  teacherCode: string;
  fullName: string;
  address: string;
  contact: string;
  email: string | null;
  documentType: string;
  documentUrl: string | null;
  isBlocked: boolean;
  blockedReason: string | null;
  subjects: { subject: { id: string; name: string; code: string } }[];
  assignedClasses: { id: string; name: string; code: string; section: { name: string } }[];
}

const EMPTY_FORM = {
  teacherCode: "",
  fullName: "",
  address: "",
  contact: "+977 ",
  email: "",
  documentType: "Citizenship",
  documentUrl: null as string | null,
  subjectIds: [] as string[],
};

export default function TeachersPage() {
  const queryClient = useQueryClient();
  const { data: bundle, invalidate: invalidateBundle } = useDropdownBundle();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [viewing, setViewing] = useState<Teacher | null>(null);
  const [blocking, setBlocking] = useState<Teacher | null>(null);
  const [deleting, setDeleting] = useState<Teacher | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: items = [], isLoading } = useQuery<Teacher[]>({
    queryKey: ["teachers", search],
    queryFn: () =>
      apiFetch<Teacher[]>(
        `/teachers${search ? `?search=${encodeURIComponent(search)}` : ""}`
      ),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["teachers"] });
    invalidateBundle();
    queryClient.invalidateQueries({ queryKey: ["dashboard-admin"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: typeof form) =>
      editing
        ? apiFetch(`/teachers/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) })
        : apiFetch("/teachers", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      toast.success(editing ? "Teacher updated" : "Teacher created");
      setFormOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) =>
      apiFetch(`/teachers/${id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked, reason }),
      }),
    onSuccess: () => {
      toast.success("Teacher status updated");
      setBlocking(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/teachers/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Teacher deleted");
      setDeleting(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const quickAddDocType = async (label: string) => {
    await apiFetch("/custom-options", {
      method: "POST",
      body: JSON.stringify({ category: "TEACHER_DOC_TYPE", label, value: label, sortOrder: 99 }),
    });
    invalidateBundle();
    setForm((prev) => ({ ...prev, documentType: label }));
  };

  const docTypeOptions = (
    bundle?.customOptions?.TEACHER_DOC_TYPE ?? [
      { label: "Citizenship Certificate", value: "Citizenship" },
      { label: "National ID (NID)", value: "NID" },
    ]
  ).map((o) => ({ label: o.label, value: o.value }));

  const subjectOptions = (bundle?.subjects ?? []).map((s) => ({
    label: s.name,
    value: s.id,
    sublabel: s.code,
  }));

  return (
    <AppShell
      title="Teachers"
      subtitle="Manage teacher profiles, +977 contacts, subjects, and Citizenship / NID documents"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teacher name, ID, contact..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({
                ...EMPTY_FORM,
                teacherCode: `TCH-2083-${String(items.length + 1).padStart(3, "0")}`,
              });
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
          >
            <Plus className="h-4 w-4" /> Add Teacher
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Teacher &amp; ID</th>
                  <th className="px-4 py-3">Contact &amp; Email</th>
                  <th className="px-4 py-3">Subjects</th>
                  <th className="px-4 py-3">Document</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      Loading teachers...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      No teachers found.
                    </td>
                  </tr>
                ) : (
                  items.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <UserCheck className="h-4 w-4 text-teal-700" />
                          <span>{t.fullName}</span>
                        </div>
                        <div className="font-mono text-xs text-slate-500">{t.teacherCode}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs text-slate-800">{t.contact}</div>
                        <div className="text-xs text-slate-500">{t.email || "—"}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {t.subjects.map((ts) => (
                            <span
                              key={ts.subject.id}
                              className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800"
                            >
                              {ts.subject.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {t.documentType}
                        {t.documentUrl ? " • Uploaded" : ""}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            t.isBlocked
                              ? "bg-red-50 text-red-700"
                              : "bg-teal-50 text-teal-800"
                          }`}
                        >
                          {t.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionButtons
                          isBlocked={t.isBlocked}
                          onView={() => setViewing(t)}
                          onEdit={() => {
                            setEditing(t);
                            setForm({
                              teacherCode: t.teacherCode,
                              fullName: t.fullName,
                              address: t.address,
                              contact: t.contact,
                              email: t.email || "",
                              documentType: t.documentType,
                              documentUrl: t.documentUrl,
                              subjectIds: t.subjects.map((s) => s.subject.id),
                            });
                            setFormOpen(true);
                          }}
                          onToggleBlock={() => setBlocking(t)}
                          onDelete={() => setDeleting(t)}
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
        title={editing ? "Edit Teacher" : "Add Teacher"}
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
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Teacher ID <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.teacherCode}
                onChange={(e) => setForm({ ...form, teacherCode: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Contact (+977 98/97xxxxxxxx) <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Portal Login Email (Optional)
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="teacher@school.edu.np"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Address <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <MultiSelectDropdown
            label="Teaching Subjects"
            values={form.subjectIds}
            onChange={(subjectIds) => setForm({ ...form, subjectIds })}
            options={subjectOptions}
            placeholder="Select subjects..."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SearchableSelect
              label="Document Type"
              required
              value={form.documentType}
              onChange={(documentType) => setForm({ ...form, documentType })}
              options={docTypeOptions}
              quickAddLabel="Add document type..."
              onQuickAdd={quickAddDocType}
            />
            <ImageAspectUploader
              label="Citizenship / NID Upload"
              bucket="teacher-documents"
              value={form.documentUrl}
              onChange={(documentUrl) => setForm({ ...form, documentUrl })}
              aspectLabel="1.6:1 Card or PDF"
              expectedRatio={1.6}
              tolerance={0.65}
              maxSizeMB={5}
              allowPdf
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
              {saveMutation.isPending ? "Saving..." : editing ? "Update Teacher" : "Create Teacher"}
            </button>
          </div>
        </form>
      </Modal>

      <DetailDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.fullName || "Teacher Profile"}
        subtitle={viewing?.teacherCode}
      >
        {viewing && (
          <dl className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <dt className="text-xs text-slate-500">Contact</dt>
                <dd className="font-mono text-xs font-semibold">{viewing.contact}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd className="text-xs">{viewing.email || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Document Type</dt>
                <dd className="font-medium">{viewing.documentType}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd className="font-semibold">
                  {viewing.isBlocked ? "Blocked" : "Active"}
                </dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Address</dt>
              <dd>{viewing.address}</dd>
            </div>
            <div>
              <dt className="mb-1.5 text-xs text-slate-500">Subjects</dt>
              <div className="flex flex-wrap gap-1.5">
                {viewing.subjects.map((s) => (
                  <span
                    key={s.subject.id}
                    className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800"
                  >
                    {s.subject.name} ({s.subject.code})
                  </span>
                ))}
              </div>
            </div>
          </dl>
        )}
      </DetailDrawer>

      <ConfirmBlockModal
        open={Boolean(blocking)}
        onClose={() => setBlocking(null)}
        entityName={blocking?.fullName || "Teacher"}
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
        entityName={deleting?.fullName || "Teacher"}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </AppShell>
  );
}
