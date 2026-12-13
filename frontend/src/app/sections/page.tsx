"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Layers, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { DetailDrawer, Modal } from "@/components/ui/ModalDrawer";
import {
  ActionButtons,
  ConfirmBlockModal,
  ConfirmDeleteModal,
} from "@/components/ui/ActionButtons";
import { apiFetch } from "@/lib/api";

interface ClassSection {
  id: string;
  name: string;
  description: string | null;
  isBlocked: boolean;
  blockedReason: string | null;
  _count?: { classes: number; students: number };
}

export default function SectionsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClassSection | null>(null);
  const [viewing, setViewing] = useState<ClassSection | null>(null);
  const [blocking, setBlocking] = useState<ClassSection | null>(null);
  const [deleting, setDeleting] = useState<ClassSection | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });

  const { data: items = [], isLoading } = useQuery<ClassSection[]>({
    queryKey: ["sections", search],
    queryFn: () =>
      apiFetch<ClassSection[]>(
        `/sections${search ? `?search=${encodeURIComponent(search)}` : ""}`
      ),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["sections"] });
    queryClient.invalidateQueries({ queryKey: ["dropdown-bundle"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: typeof form) =>
      editing
        ? apiFetch(`/sections/${editing.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : apiFetch("/sections", {
            method: "POST",
            body: JSON.stringify(payload),
          }),
    onSuccess: () => {
      toast.success(editing ? "Section updated" : "Section created");
      setFormOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) =>
      apiFetch(`/sections/${id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked, reason }),
      }),
    onSuccess: () => {
      toast.success("Section status updated");
      setBlocking(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/sections/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Section deleted");
      setDeleting(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <AppShell
      title="Class Sections"
      subtitle="Master list of sections (shown in Class & Student dropdowns)"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search section..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({ name: "", description: "" });
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
          >
            <Plus className="h-4 w-4" /> Add Section
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Section Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Linked Classes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400">
                    Loading...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400">
                    No sections found.
                  </td>
                </tr>
              ) : (
                items.map((sec) => (
                  <tr key={sec.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        <Layers className="h-4 w-4 text-indigo-700" />
                        Section {sec.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{sec.description || "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {sec._count?.classes ?? 0} classes • {sec._count?.students ?? 0} students
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          sec.isBlocked
                            ? "bg-red-50 text-red-700"
                            : "bg-teal-50 text-teal-800"
                        }`}
                      >
                        {sec.isBlocked ? "Blocked" : "Active"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ActionButtons
                        isBlocked={sec.isBlocked}
                        onView={() => setViewing(sec)}
                        onEdit={() => {
                          setEditing(sec);
                          setForm({ name: sec.name, description: sec.description || "" });
                          setFormOpen(true);
                        }}
                        onToggleBlock={() => setBlocking(sec)}
                        onDelete={() => setDeleting(sec)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        maxWidth="max-w-md"
        title={editing ? "Edit Section" : "Create Section"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate(form);
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Section Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. A, B, Rose, Everest"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Description
            </label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional description"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
              {saveMutation.isPending ? "Saving..." : editing ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      <DetailDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={`Section ${viewing?.name || ""}`}
      >
        {viewing && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Description</dt>
              <dd className="text-slate-800">{viewing.description || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Usage</dt>
              <dd className="font-mono text-xs">
                {viewing._count?.classes ?? 0} classes • {viewing._count?.students ?? 0} students
              </dd>
            </div>
          </dl>
        )}
      </DetailDrawer>

      <ConfirmBlockModal
        open={Boolean(blocking)}
        onClose={() => setBlocking(null)}
        entityName={`Section ${blocking?.name || ""}`}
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
        entityName={`Section ${deleting?.name || ""}`}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </AppShell>
  );
}
