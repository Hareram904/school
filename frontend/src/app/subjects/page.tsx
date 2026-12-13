"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { DetailDrawer, Modal } from "@/components/ui/ModalDrawer";
import {
  ActionButtons,
  ConfirmBlockModal,
  ConfirmDeleteModal,
} from "@/components/ui/ActionButtons";
import { MultiSelectDropdown, SearchableSelect } from "@/components/ui/SearchableSelect";
import { useDropdownBundle } from "@/hooks/useDropdownBundle";
import { apiFetch, getStoredActiveRole } from "@/lib/api";

interface Subject {
  id: string;
  name: string;
  code: string;
  publication: string;
  subjectType: string;
  isBlocked: boolean;
  blockedReason: string | null;
  classes: {
    schoolClass: { id: string; name: string; code: string; section: { name: string } };
  }[];
  _count?: { teachers: number };
}

const EMPTY_FORM = {
  name: "",
  code: "",
  publication: "",
  subjectType: "Compulsory",
  classIds: [] as string[],
};

export default function SubjectsPage() {
  const queryClient = useQueryClient();
  const isAdmin = getStoredActiveRole() === "SCHOOL_ADMIN" || !getStoredActiveRole();
  const { data: bundle, invalidate: invalidateBundle } = useDropdownBundle();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [viewing, setViewing] = useState<Subject | null>(null);
  const [blocking, setBlocking] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: items = [], isLoading } = useQuery<Subject[]>({
    queryKey: ["subjects", search],
    queryFn: () =>
      apiFetch<Subject[]>(
        `/subjects${search ? `?search=${encodeURIComponent(search)}` : ""}`
      ),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["subjects"] });
    invalidateBundle();
    queryClient.invalidateQueries({ queryKey: ["dashboard-admin"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: typeof form) =>
      editing
        ? apiFetch(`/subjects/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) })
        : apiFetch("/subjects", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      toast.success(editing ? "Subject updated" : "Subject created");
      setFormOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) =>
      apiFetch(`/subjects/${id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked, reason }),
      }),
    onSuccess: () => {
      toast.success("Subject status updated");
      setBlocking(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/subjects/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Subject deleted");
      setDeleting(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const quickAddOption = async (category: string, label: string, field: "publication" | "subjectType") => {
    await apiFetch("/custom-options", {
      method: "POST",
      body: JSON.stringify({ category, label, value: label, sortOrder: 99 }),
    });
    invalidateBundle();
    setForm((prev) => ({ ...prev, [field]: label }));
    toast.success(`Added "${label}"`);
  };

  const publicationOptions = (
    bundle?.customOptions?.SUBJECT_PUBLICATION ?? [
      { label: "Janak Education", value: "Janak Education" },
      { label: "Asmita Publication", value: "Asmita Publication" },
    ]
  ).map((o) => ({ label: o.label, value: o.value }));

  const typeOptions = (
    bundle?.customOptions?.SUBJECT_TYPE ?? [
      { label: "Compulsory", value: "Compulsory" },
      { label: "Optional", value: "Optional" },
    ]
  ).map((o) => ({ label: o.label, value: o.value }));

  const classOptions = (bundle?.classes ?? []).map((c) => ({
    label: `${c.name} (${c.section.name})`,
    value: c.id,
    sublabel: c.code,
  }));

  return (
    <AppShell
      title="Subjects"
      subtitle="Manage subject name, code, publication, type, and assigned classes"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, code, publication..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setForm({
                  ...EMPTY_FORM,
                  publication: publicationOptions[0]?.value ?? "Janak Education",
                });
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              <Plus className="h-4 w-4" /> Add Subject
            </button>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Subject &amp; Code</th>
                  <th className="px-4 py-3">Publication</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Assigned in Classes</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      Loading subjects...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      No subjects found.
                    </td>
                  </tr>
                ) : (
                  items.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <BookOpen className="h-4 w-4 text-indigo-700" />
                          <span>{sub.name}</span>
                        </div>
                        <div className="font-mono text-xs text-slate-500">{sub.code}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{sub.publication}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{sub.subjectType}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {sub.classes.length === 0 ? (
                            <span className="text-xs italic text-slate-400">Not assigned</span>
                          ) : (
                            sub.classes.map((cs) => (
                              <span
                                key={cs.schoolClass.id}
                                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                              >
                                {cs.schoolClass.name} ({cs.schoolClass.section.name})
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            sub.isBlocked
                              ? "bg-red-50 text-red-700"
                              : "bg-teal-50 text-teal-800"
                          }`}
                        >
                          {sub.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionButtons
                          canEdit={isAdmin}
                          isBlocked={sub.isBlocked}
                          onView={() => setViewing(sub)}
                          onEdit={() => {
                            setEditing(sub);
                            setForm({
                              name: sub.name,
                              code: sub.code,
                              publication: sub.publication,
                              subjectType: sub.subjectType,
                              classIds: sub.classes.map((c) => c.schoolClass.id),
                            });
                            setFormOpen(true);
                          }}
                          onToggleBlock={() => setBlocking(sub)}
                          onDelete={() => setDeleting(sub)}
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
        title={editing ? "Edit Subject" : "Create Subject"}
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
                Subject Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Compulsory Mathematics"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Subject Code <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. MATH-10"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <SearchableSelect
              label="Publication"
              required
              value={form.publication}
              onChange={(publication) => setForm({ ...form, publication })}
              options={publicationOptions}
              quickAddLabel="Add publication..."
              onQuickAdd={(lbl) => quickAddOption("SUBJECT_PUBLICATION", lbl, "publication")}
            />
            <SearchableSelect
              label="Subject Type"
              required
              value={form.subjectType}
              onChange={(subjectType) => setForm({ ...form, subjectType })}
              options={typeOptions}
              quickAddLabel="Add type..."
              onQuickAdd={(lbl) => quickAddOption("SUBJECT_TYPE", lbl, "subjectType")}
            />
          </div>

          <MultiSelectDropdown
            label="Assigned in Class(es)"
            values={form.classIds}
            onChange={(classIds) => setForm({ ...form, classIds })}
            options={classOptions}
            placeholder="Select classes..."
          />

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
              {saveMutation.isPending ? "Saving..." : editing ? "Update Subject" : "Create Subject"}
            </button>
          </div>
        </form>
      </Modal>

      <DetailDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name || "Subject Details"}
        subtitle={`Code: ${viewing?.code}`}
      >
        {viewing && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <div className="text-xs text-slate-500">Publication</div>
                <div className="font-semibold">{viewing.publication}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Subject Type</div>
                <div className="font-semibold">{viewing.subjectType}</div>
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-700">Assigned Classes</div>
              <div className="flex flex-wrap gap-1.5">
                {viewing.classes.map((cs) => (
                  <span
                    key={cs.schoolClass.id}
                    className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800"
                  >
                    {cs.schoolClass.name} ({cs.schoolClass.section.name})
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      <ConfirmBlockModal
        open={Boolean(blocking)}
        onClose={() => setBlocking(null)}
        entityName={blocking?.name || "Subject"}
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
        entityName={deleting?.name || "Subject"}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </AppShell>
  );
}
