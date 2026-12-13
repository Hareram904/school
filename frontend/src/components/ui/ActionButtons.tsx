"use client";

import React, { useState } from "react";
import { Ban, Eye, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { Tooltip } from "./Tooltip";
import { Modal } from "./ModalDrawer";

interface ActionButtonsProps {
  isBlocked?: boolean;
  onView: () => void;
  onEdit?: () => void;
  onToggleBlock?: () => void;
  onDelete?: () => void;
  canEdit?: boolean;
}

export function ActionButtons({
  isBlocked = false,
  onView,
  onEdit,
  onToggleBlock,
  onDelete,
  canEdit = true,
}: ActionButtonsProps) {
  return (
    <div className="inline-flex items-center gap-1">
      <Tooltip content="View Details">
        <motion.button
          whileTap={{ scale: 0.92 }}
          type="button"
          onClick={onView}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
          aria-label="View details"
        >
          <Eye className="h-4 w-4" />
        </motion.button>
      </Tooltip>

      {canEdit && onEdit && (
        <Tooltip content="Edit / Update">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onEdit}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700"
            aria-label="Edit"
          >
            <Pencil className="h-4 w-4" />
          </motion.button>
        </Tooltip>
      )}

      {canEdit && onToggleBlock && (
        <Tooltip content={isBlocked ? "Unblock Record" : "Block Record"}>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onToggleBlock}
            className={`rounded-lg p-1.5 transition ${
              isBlocked
                ? "text-teal-600 hover:bg-teal-50 hover:text-teal-700"
                : "text-slate-500 hover:bg-amber-50 hover:text-amber-700"
            }`}
            aria-label={isBlocked ? "Unblock" : "Block"}
          >
            {isBlocked ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <Ban className="h-4 w-4" />
            )}
          </motion.button>
        </Tooltip>
      )}

      {canEdit && onDelete && (
        <Tooltip content="Delete">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onDelete}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
            aria-label="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </motion.button>
        </Tooltip>
      )}
    </div>
  );
}

interface ConfirmBlockModalProps {
  open: boolean;
  onClose: () => void;
  entityName: string;
  currentlyBlocked: boolean;
  loading?: boolean;
  onConfirm: (reason?: string) => void;
}

export function ConfirmBlockModal({
  open,
  onClose,
  entityName,
  currentlyBlocked,
  loading,
  onConfirm,
}: ConfirmBlockModalProps) {
  const [reason, setReason] = useState("");

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-md"
      title={currentlyBlocked ? `Unblock ${entityName}?` : `Block ${entityName}?`}
      subtitle={
        currentlyBlocked
          ? "This record will become active and selectable in dropdowns again."
          : "Blocked records are suspended from active dropdowns without losing history."
      }
    >
      <div className="space-y-4">
        {!currentlyBlocked && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Reason (optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Suspended temporarily or graduated"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              onConfirm(currentlyBlocked ? undefined : reason);
              setReason("");
            }}
            className={`rounded-xl px-4 py-2 text-sm font-medium text-white transition disabled:opacity-60 ${
              currentlyBlocked
                ? "bg-teal-600 hover:bg-teal-700"
                : "bg-amber-600 hover:bg-amber-700"
            }`}
          >
            {loading
              ? "Saving..."
              : currentlyBlocked
              ? "Unblock Now"
              : "Block Record"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

interface ConfirmDeleteModalProps {
  open: boolean;
  onClose: () => void;
  entityName: string;
  loading?: boolean;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  onClose,
  entityName,
  loading,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-md"
      title={`Delete ${entityName}?`}
      subtitle="This action cannot be undone. Dependent records may prevent deletion."
    >
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onConfirm}
          className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
        >
          {loading ? "Deleting..." : "Delete Permanently"}
        </button>
      </div>
    </Modal>
  );
}
