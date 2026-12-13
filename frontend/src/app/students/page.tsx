"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GraduationCap, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { DetailDrawer, Modal } from "@/components/ui/ModalDrawer";
import {
  ActionButtons,
  ConfirmBlockModal,
  ConfirmDeleteModal,
} from "@/components/ui/ActionButtons";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { ImageAspectUploader } from "@/components/ui/ImageAspectUploader";
import { useDropdownBundle } from "@/hooks/useDropdownBundle";
import { apiFetch, getStoredActiveRole } from "@/lib/api";

interface Student {
  id: string;
  studentCode: string;
  rollNo: number;
  fullName: string;
  classId: string;
  sectionId: string;
  address: string;
  parentName: string;
  parentRelation: string;
  parentContact: string;
  photoUrl: string | null;
  dobCertificateUrl: string | null;
  isBlocked: boolean;
  blockedReason: string | null;
  schoolClass: { id: string; name: string; code: string };
  section: { id: string; name: string };
  user: { id: string; email: string } | null;
}

const EMPTY_FORM = {
  studentCode: "",
  rollNo: 1,
  fullName: "",
  classId: "",
  sectionId: "",
  address: "",
  parentName: "",
  parentRelation: "Father",
  parentContact: "+977 ",
  photoUrl: null as string | null,
  dobCertificateUrl: null as string | null,
  loginEmail: "",
};

export default function StudentsPage() {
  const queryClient = useQueryClient();
  const isAdmin = getStoredActiveRole() === "SCHOOL_ADMIN" || !getStoredActiveRole();
  const { data: bundle, invalidate: invalidateBundle } = useDropdownBundle();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [viewing, setViewing] = useState<Student | null>(null);
  const [blocking, setBlocking] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: items = [], isLoading } = useQuery<Student[]>({
    queryKey: ["students", search],
    queryFn: () =>
      apiFetch<Student[]>(
        `/students${search ? `?search=${encodeURIComponent(search)}` : ""}`
      ),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["students"] });
    invalidateBundle();
    queryClient.invalidateQueries({ queryKey: ["dashboard-admin"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: typeof form) =>
      editing
        ? apiFetch(`/students/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) })
        : apiFetch("/students", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      toast.success(editing ? "Student updated" : "Student created");
      setFormOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) =>
      apiFetch(`/students/${id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked, reason }),
      }),
    onSuccess: () => {
      toast.success("Student status updated");
      setBlocking(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/students/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Student deleted");
      setDeleting(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const quickAddRelation = async (label: string) => {
    await apiFetch("/custom-options", {
      method: "POST",
      body: JSON.stringify({ category: "GUARDIAN_RELATION", label, value: label, sortOrder: 99 }),
    });
    invalidateBundle();
    setForm((prev) => ({ ...prev, parentRelation: label }));
  };

  const classOptions = (bundle?.classes ?? []).map((c) => ({
    label: `${c.name} (${c.section.name})`,
    value: c.id,
    sublabel: c.code,
  }));

  const sectionOptions = (bundle?.sections ?? []).map((s) => ({
    label: `Section ${s.name}`,
    value: s.id,
  }));

  const relationOptions = (
    bundle?.customOptions?.GUARDIAN_RELATION ?? [
      { label: "Father", value: "Father" },
      { label: "Mother", value: "Mother" },
      { label: "Guardian", value: "Guardian" },
    ]
  ).map((o) => ({ label: o.label, value: o.value }));

  return (
    <AppShell
      title="Students"
      subtitle="Manage students, roll numbers, parents, student photos (1:1), and DOB certificates"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, ID, parent..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                const firstCls = bundle?.classes?.[0];
                setForm({
                  ...EMPTY_FORM,
                  studentCode: `STU-2083-${String(items.length + 1).padStart(3, "0")}`,
                  classId: firstCls?.id ?? "",
                  sectionId: firstCls?.sectionId ?? bundle?.sections?.[0]?.id ?? "",
                });
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              <Plus className="h-4 w-4" /> Add Student
            </button>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Student &amp; ID</th>
                  <th className="px-4 py-3">Class / Roll</th>
                  <th className="px-4 py-3">Parent &amp; Contact</th>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      Loading students...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-400">
                      No students found.
                    </td>
                  </tr>
                ) : (
                  items.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <GraduationCap className="h-4 w-4 text-indigo-700" />
                          <span>{s.fullName}</span>
                        </div>
                        <div className="font-mono text-xs text-slate-500">{s.studentCode}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">
                          {s.schoolClass.name} ({s.section.name})
                        </div>
                        <div className="font-mono text-xs text-slate-500">Roll #{s.rollNo}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">
                          {s.parentName}{" "}
                          <span className="text-xs text-slate-400">({s.parentRelation})</span>
                        </div>
                        <div className="font-mono text-xs text-slate-500">{s.parentContact}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{s.address}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            s.isBlocked
                              ? "bg-red-50 text-red-700"
                              : "bg-teal-50 text-teal-800"
                          }`}
                        >
                          {s.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ActionButtons
                          canEdit={isAdmin}
                          isBlocked={s.isBlocked}
                          onView={() => setViewing(s)}
                          onEdit={() => {
                            setEditing(s);
                            setForm({
                              studentCode: s.studentCode,
                              rollNo: s.rollNo,
                              fullName: s.fullName,
                              classId: s.classId,
                              sectionId: s.sectionId,
                              address: s.address,
                              parentName: s.parentName,
                              parentRelation: s.parentRelation,
                              parentContact: s.parentContact,
                              photoUrl: s.photoUrl,
                              dobCertificateUrl: s.dobCertificateUrl,
                              loginEmail: s.user?.email || "",
                            });
                            setFormOpen(true);
                          }}
                          onToggleBlock={() => setBlocking(s)}
                          onDelete={() => setDeleting(s)}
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
        title={editing ? "Edit Student" : "Add Student"}
        subtitle="Fixed file ratio & format validation for Student Photo and DOB Certificate"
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
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Student ID <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  value={form.studentCode}
                  onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Roll No. <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.rollNo}
                  onChange={(e) => setForm({ ...form, rollNo: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <SearchableSelect
              label="Class"
              required
              value={form.classId}
              onChange={(classId) => {
                const cls = bundle?.classes?.find((c) => c.id === classId);
                setForm({
                  ...form,
                  classId,
                  sectionId: cls?.sectionId || form.sectionId,
                });
              }}
              options={classOptions}
            />
            <SearchableSelect
              label="Section"
              required
              value={form.sectionId}
              onChange={(sectionId) => setForm({ ...form, sectionId })}
              options={sectionOptions}
            />

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Address <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="e.g. Kathmandu-10, New Baneshwor"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Parent / Guardian Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.parentName}
                onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <SearchableSelect
              label="Relation"
              required
              value={form.parentRelation}
              onChange={(parentRelation) => setForm({ ...form, parentRelation })}
              options={relationOptions}
              quickAddLabel="Add relation..."
              onQuickAdd={quickAddRelation}
            />

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Parent Contact (+977 98/97xxxxxxxx) <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.parentContact}
                onChange={(e) => setForm({ ...form, parentContact: e.target.value })}
                placeholder="+977 9841000000"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Portal Login Email (Optional)
              </label>
              <input
                type="email"
                value={form.loginEmail}
                onChange={(e) => setForm({ ...form, loginEmail: e.target.value })}
                placeholder="student@school.edu.np"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ImageAspectUploader
              label="Student Photo"
              bucket="student-documents"
              value={form.photoUrl}
              onChange={(photoUrl) => setForm({ ...form, photoUrl })}
              aspectLabel="1:1 Passport"
              expectedRatio={1}
              tolerance={0.35}
              maxSizeMB={2}
            />
            <ImageAspectUploader
              label="Date of Birth Certificate"
              bucket="student-documents"
              value={form.dobCertificateUrl}
              onChange={(dobCertificateUrl) => setForm({ ...form, dobCertificateUrl })}
              aspectLabel="4:3 Document"
              expectedRatio={1.33}
              tolerance={0.5}
              maxSizeMB={5}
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
              {saveMutation.isPending ? "Saving..." : editing ? "Update Student" : "Create Student"}
            </button>
          </div>
        </form>
      </Modal>

      <DetailDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.fullName || "Student Profile"}
        subtitle={`${viewing?.studentCode} • Roll #${viewing?.rollNo}`}
      >
        {viewing && (
          <dl className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <dt className="text-xs text-slate-500">Class &amp; Section</dt>
                <dd className="font-semibold">
                  {viewing.schoolClass.name} ({viewing.section.name})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd className="font-semibold">
                  {viewing.isBlocked ? "Blocked" : "Active"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Parent / Guardian</dt>
                <dd className="font-medium">
                  {viewing.parentName} ({viewing.parentRelation})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Parent Contact</dt>
                <dd className="font-mono text-xs">{viewing.parentContact}</dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Address</dt>
              <dd className="text-slate-800">{viewing.address}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Portal Email</dt>
              <dd className="font-mono text-xs text-slate-700">
                {viewing.user?.email || "Not linked"}
              </dd>
            </div>
          </dl>
        )}
      </DetailDrawer>

      <ConfirmBlockModal
        open={Boolean(blocking)}
        onClose={() => setBlocking(null)}
        entityName={blocking?.fullName || "Student"}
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
        entityName={deleting?.fullName || "Student"}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </AppShell>
  );
}
