"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { DetailDrawer, Modal } from "@/components/ui/ModalDrawer";
import {
  ActionButtons,
  ConfirmBlockModal,
  ConfirmDeleteModal,
} from "@/components/ui/ActionButtons";
import { apiFetch } from "@/lib/api";

interface CustomOption {
  id: string;
  category: string;
  label: string;
  value: string;
  sortOrder: number;
  isSystem: boolean;
  isBlocked: boolean;
  blockedReason: string | null;
}

const CATEGORIES = [
  { key: "FEE_CATEGORY", label: "Fee Categories" },
  { key: "SUBJECT_PUBLICATION", label: "Subject Publications" },
  { key: "SUBJECT_TYPE", label: "Subject Types" },
  { key: "LOCAL_LEVEL_TYPE", label: "Local Level Types" },
  { key: "GUARDIAN_RELATION", label: "Guardian Relations" },
  { key: "TEACHER_DOC_TYPE", label: "Teacher Documents" },
  { key: "CONTACT_LABEL", label: "Contact Labels" },
];

export default function CustomizeDropdownsPage() {
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState("FEE_CATEGORY");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CustomOption | null>(null);
  const [viewing, setViewing] = useState<CustomOption | null>(null);
  const [blocking, setBlocking] = useState<CustomOption | null>(null);
  const [deleting, setDeleting] = useState<CustomOption | null>(null);
  const [form, setForm] = useState({
    category: "FEE_CATEGORY",
    label: "",
    value: "",
    sortOrder: 10,
  });

  const { data: items = [], isLoading } = useQuery<CustomOption[]>({
    queryKey: ["custom-options", selectedCategory],
    queryFn: () =>
      apiFetch<CustomOption[]>(
        `/custom-options?category=${encodeURIComponent(selectedCategory)}`
      ),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["custom-options"] });
    queryClient.invalidateQueries({ queryKey: ["dropdown-bundle"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: typeof form) =>
      editing
        ? apiFetch(`/custom-options/${editing.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : apiFetch("/custom-options", {
            method: "POST",
            body: JSON.stringify(payload),
          }),
    onSuccess: () => {
      toast.success(editing ? "Option updated" : "Option added");
      setFormOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) =>
      apiFetch(`/custom-options/${id}/block`, {
        method: "PATCH",
        body: JSON.stringify({ isBlocked, reason }),
      }),
    onSuccess: () => {
      toast.success("Option status updated");
      setBlocking(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/custom-options/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Option deleted");
      setDeleting(null);
      invalidate();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <AppShell
      title="Customize Dropdowns"
      subtitle="Add, edit, block/unblock, or delete custom dropdown values across all forms"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(cat.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedCategory === cat.key
                    ? "bg-indigo-900 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({
                category: selectedCategory,
                label: "",
                value: "",
                sortOrder: items.length + 1,
              });
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
          >
            <Plus className="h-4 w-4" /> Add Option
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Display Label</th>
                <th className="px-4 py-3">Stored Value</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400">
                    Loading options...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-400">
                    No options found in this category.
                  </td>
                </tr>
              ) : (
                items.map((opt) => (
                  <tr key={opt.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-700" />
                        {opt.label}
                        {opt.isSystem && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                            Default
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{opt.value}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{opt.sortOrder}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          opt.isBlocked
                            ? "bg-red-50 text-red-700"
                            : "bg-teal-50 text-teal-800"
                        }`}
                      >
                        {opt.isBlocked ? "Blocked" : "Active"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ActionButtons
                        isBlocked={opt.isBlocked}
                        onView={() => setViewing(opt)}
                        onEdit={() => {
                          setEditing(opt);
                          setForm({
                            category: opt.category,
                            label: opt.label,
                            value: opt.value,
                            sortOrder: opt.sortOrder,
                          });
                          setFormOpen(true);
                        }}
                        onToggleBlock={() => setBlocking(opt)}
                        onDelete={opt.isSystem ? undefined : () => setDeleting(opt)}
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
        title={editing ? "Edit Dropdown Option" : "Add Dropdown Option"}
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
              Label <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={form.label}
              onChange={(e) =>
                setForm({
                  ...form,
                  label: e.target.value,
                  value: editing ? form.value : e.target.value,
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Value <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Sort Order
            </label>
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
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
              {saveMutation.isPending ? "Saving..." : editing ? "Update" : "Add Option"}
            </button>
          </div>
        </form>
      </Modal>

      <DetailDrawer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.label || "Option Details"}
        subtitle={viewing?.category}
      >
        {viewing && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Stored Value</dt>
              <dd className="font-mono">{viewing.value}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Sort Order</dt>
              <dd className="font-mono">{viewing.sortOrder}</dd>
            </div>
          </dl>
        )}
      </DetailDrawer>

      <ConfirmBlockModal
        open={Boolean(blocking)}
        onClose={() => setBlocking(null)}
        entityName={blocking?.label || "Option"}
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
        entityName={deleting?.label || "Option"}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </AppShell>
  );
}
