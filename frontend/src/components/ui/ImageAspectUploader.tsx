"use client";

import React, { useState } from "react";
import { FileCheck2, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";

interface ImageAspectUploaderProps {
  label: string;
  bucket: "school-assets" | "student-documents" | "teacher-documents";
  value?: string | null;
  onChange: (urlOrPath: string | null) => void;
  aspectLabel: string; // e.g. "1:1", "3:1", "4:3", "1.6:1"
  expectedRatio: number; // width / height
  tolerance?: number;
  maxSizeMB?: number;
  allowPdf?: boolean;
  helperText?: string;
}

export function ImageAspectUploader({
  label,
  bucket,
  value,
  onChange,
  aspectLabel,
  expectedRatio,
  tolerance = 0.45,
  maxSizeMB = 2,
  allowPdf = false,
  helperText,
}: ImageAspectUploaderProps) {
  const [uploading, setUploading] = useState(false);

  const validateImageDimensions = (file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      if (file.type === "application/pdf") {
        resolve(true);
        return;
      }
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        const ratio = img.width / img.height;
        URL.revokeObjectURL(objectUrl);
        if (Math.abs(ratio - expectedRatio) > tolerance) {
          toast.error(
            `Image ratio is ${ratio.toFixed(2)}:1. Expected around ${aspectLabel} (${expectedRatio}:1).`
          );
          resolve(false);
          return;
        }
        resolve(true);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        toast.error("Could not read image dimensions.");
        resolve(false);
      };
      img.src = objectUrl;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = allowPdf
      ? ["image/png", "image/jpeg", "image/webp", "application/pdf"]
      : ["image/png", "image/jpeg", "image/webp"];

    if (!allowed.includes(file.type)) {
      toast.error(`Invalid file format. Allowed: ${allowed.join(", ")}`);
      return;
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`File exceeds maximum size of ${maxSizeMB} MB.`);
      return;
    }

    const ratioOk = await validateImageDimensions(file);
    if (!ratioOk) return;

    setUploading(true);
    try {
      const signed = await apiFetch<{
        path: string;
        signedUrl: string;
        publicUrl: string | null;
      }>("/uploads/sign", {
        method: "POST",
        body: JSON.stringify({
          bucket,
          fileName: file.name,
          contentType: file.type,
          fileSizeBytes: file.size,
        }),
      });

      const uploadRes = await fetch(signed.signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error("Storage upload failed");
      }

      onChange(signed.publicUrl ?? signed.path);
      toast.success(`${label} uploaded successfully`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">{label}</span>
        <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[10px] text-slate-600">
          Ratio {aspectLabel} • Max {maxSizeMB}MB
        </span>
      </div>
      {helperText && <p className="mb-2 text-[11px] text-slate-500">{helperText}</p>}

      {value ? (
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {value.startsWith("http") && !value.endsWith(".pdf") ? (
              <img
                src={value}
                alt={label}
                className="h-11 w-11 rounded-lg border border-slate-100 object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <FileCheck2 className="h-5 w-5" />
              </div>
            )}
            <span className="truncate font-mono text-xs text-slate-600">{value}</span>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
            title="Remove file"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-4 text-xs font-medium text-slate-600 transition hover:border-indigo-400 hover:bg-indigo-50/30 hover:text-indigo-700">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Uploading to Supabase Storage...
            </>
          ) : (
            <>
              <ImagePlus className="h-4 w-4" />
              Choose {allowPdf ? "Image or PDF" : "Image"} ({aspectLabel})
            </>
          )}
          <input
            type="file"
            className="hidden"
            accept={allowPdf ? "image/png,image/jpeg,image/webp,application/pdf" : "image/png,image/jpeg,image/webp"}
            disabled={uploading}
            onChange={handleFileChange}
          />
        </label>
      )}
    </div>
  );
}
