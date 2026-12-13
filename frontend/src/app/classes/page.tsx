"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, School, Search } from "lucide-react";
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

interface SchoolClass {
  id: string;
  name: string;
  code: string;
  sectionId: string;
  capacity: number;
  classTeacherId: string | null;
  classMonitorId: string | null;
  isBlocked: boolean;
  blockedReason: string | null;
  section: { id: string; name: string };
  classTeacher: { id: string; fullName: string; teacherCode: string } | null;
  classMonitor: { id: string; fullName: string; studentCode: string; rollNo: number } | null;
  subjects?: { subject: { id: string; name: string; code: string } }[];
  _count?: { students: number; fees: number };
}

const EMPTY_FORM = {
  name: "",
  code: "",
  sectionId: "",
  capacity: 40,
  classTeacherId: "",
  classMonitorId: "",
};

export default function ClassesPage() {
  const queryClient = useQueryClient();
  const isAdmin = getStoredActiveRole() !== "TEACHER" && getStoredActiveRole() !== "STUDENT";
  const { data: bundle, invalidate: invalidateBundle } = useDropdownBundle();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);
  const [viewing, setViewing] = useState<SchoolClass | null>(null);
  const [blocking, setBlocking] = useState<SchoolClass | null>(null);
  const [deleting, setDeleting] = useState<SchoolClass | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: items = [], isLoading } = useQuery<SchoolClass[]>({
    queryKey: ["classes", search],
    queryFn: () =>
      apiFetch<SchoolClass[]>(
        `/classes${search ? `?search=${encodeURIComponent(search)}` : ""}`
      ),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["classes"] });
    invalidateBundle();
    queryClient.invalidateQueries({ queryKey: ["dashboard-admin"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: typeof form) => {
      const body = {
        ...payload,
        classTeacherId: payload.classTeacherId || null,
        classMonitorId: payload.classMonitorId || null,
      };
      return editing
        ? apiFetch(`/classes/${editing.id}`, { method: "PUT", body: JSON.stringify(body) })
        : apiFetch("/classes", { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: () => {
      toast.success(editing ? "Class updated" : "Class created");
      setFormOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) =>
      apiFetch(`/classes/${id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked, reason }),
      }),
    onSuccess: () => {
      toast.success("Class status updated");
      setBlocking(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/classes/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Class deleted");
      setDeleting(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleQuickAddSection = async (name: string) => {
    const created = await apiFetch<{ id: string; name: string }>("/sections", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    invalidateBundle();
    setForm((prev) => ({ ...prev, sectionId: created.id }));
    toast.success(`Section "${created.name}" created & selected`);
  };

  const sectionOptions = (bundle?.sections ?? []).map((s) => ({
    label: `Section ${s.name}`,
    value: s.id,
  }));

  const teacherOptions = (bundle?.teachers ?? []).map((t) => ({
    label: t.fullName,
    value: t.id,
    sublabel: t.teacherCode,
  }));

  const monitorOptions = (bundle?.students ?? [])
    .filter((st) => !editing || st.classId === editing.id)
    .map((st) => ({
      label: `${st.fullName} (Roll #${st.rollNo})`,
      value: st.id,
      sublabel: st.studentCode,
    }));

  return (
    <AppShell
      title="Classes"
      subtitle="Manage classes, sections, capacity, and optional class teacher & monitor"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search class name or code..."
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
                  sectionId: bundle?.sections?.[0]?.id ?? "",
                });
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              <Plus className="h-4 w-4" /> Add Class
            </button>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Class &amp; Code</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Class Teacher</th>
                  <th className="px-4 py-3">Class Monitor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                      Loading classes...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                      No classes found.
                    </td>
                  </tr>
                ) : (
                  items.map((cls) => (
                    <tr key={cls.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <School className="h-4 w-4 text-indigo-700" />
                          <span>{cls.name}</span>
                        </div>
                        <div className="font-mono text-xs text-slate-500">{cls.code}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                          {cls.section.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {cls._count?.students ?? 0} / {cls.capacity}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {cls.classTeacher ? (
                          cls.classTeacher.fullName
                        ) : (
                          <span className="italic text-slate-400">Assign later</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {cls.classMonitor ? (
                          `${cls.classMonitor.fullName} (#${cls.classMonitor.rollNo})`
                        ) : (
                          <span className="italic text-slate-400">Assign later</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            cls.isBlocked
                              ? "bg-red-50 text-red-700"
                              : "bg-teal-50 text-teal-800"
                          }`}
                        >
                          {cls.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionButtons
                          canEdit={isAdmin}
                          isBlocked={cls.isBlocked}
                          onView={() => setViewing(cls)}
                          onEdit={() => {
                            setEditing(cls);
                            setForm({
                              name: cls.name,
                              code: cls.code,
                              sectionId: cls.sectionId,
                              capacity: cls.capacity,
                              classTeacherId: cls.classTeacherId || "",
                              classMonitorId: cls.classMonitorId || "",
                            });
                            setFormOpen(true);
                          }}
                          onToggleBlock={() => setBlocking(cls)}
                          onDelete={() => setDeleting(cls)}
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
        title={editing ? "Edit Class" : "Create Class"}
        subtitle="Class Teacher and Class Monitor are optional and can be assigned later."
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
                Class Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Grade 10"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Class Code <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. CLS-10A"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <SearchableSelect
              label="Section"
              required
              value={form.sectionId}
              onChange={(sectionId) => setForm({ ...form, sectionId })}
              options={sectionOptions}
              placeholder="Choose section..."
              quickAddLabel="New section name (e.g. C)"
              onQuickAdd={handleQuickAddSection}
            />
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Class Capacity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={500}
                required
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <SearchableSelect
              label="Class Teacher (Optional — Assign Later)"
              value={form.classTeacherId}
              onChange={(classTeacherId) => setForm({ ...form, classTeacherId })}
              options={teacherOptions}
              placeholder="Assign later..."
              allowClear
            />
            <SearchableSelect
              label="Class Monitor (Optional — Assign Later)"
              value={form.classMonitorId}
              onChange={(classMonitorId) => setForm({ ...form, classMonitorId })}
              options={monitorOptions}
              placeholder="Assign later..."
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
              {saveMutation.isPending ? "Saving..." : editing ? "Update Class" : "Create Class"}
            </button>
          </div>
        </form>
      </Modal>

      <DetailDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.name} — Section ${viewing.section.name}` : ""}
        subtitle={`Code: ${viewing?.code}`}
      >
        {viewing && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <div className="text-xs text-slate-500">Capacity</div>
                <div className="font-mono font-semibold">
                  {viewing._count?.students ?? 0} / {viewing.capacity}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Fee Plans</div>
                <div className="font-mono font-semibold">{viewing._count?.fees ?? 0}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Class Teacher</div>
                <div className="font-medium">
                  {viewing.classTeacher?.fullName || "Not assigned yet"}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Class Monitor</div>
                <div className="font-medium">
                  {viewing.classMonitor?.fullName || "Not assigned yet"}
                </div>
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-700">Assigned Subjects</div>
              {(viewing.subjects ?? []).length === 0 ? (
                <p className="text-xs text-slate-400">No subjects assigned yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {viewing.subjects?.map((cs) => (
                    <span
                      key={cs.subject.id}
                      className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800"
                    >
                      {cs.subject.name} ({cs.subject.code})
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DetailDrawer>

      <ConfirmBlockModal
        open={Boolean(blocking)}
        onClose={() => setBlocking(null)}
        entityName={blocking ? `${blocking.name} (${blocking.section.name})` : "Class"}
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
        entityName={deleting ? `${deleting.name} (${deleting.section.name})` : "Class"}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </AppShell>
  );
}
