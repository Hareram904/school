"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { BS_MONTHS, adToBsString, bsToAdIsoString } from "@/lib/nepal-data";

interface BsAdDatePickerProps {
  label: string;
  bsDate: string; // YYYY-MM-DD
  adDate: string; // YYYY-MM-DD
  onChange: (next: { bsDate: string; adDate: string }) => void;
  error?: string;
}

const BS_YEARS = Array.from({ length: 15 }, (_, i) => 2078 + i); // 2078 - 2092 BS
const BS_DAYS = Array.from({ length: 32 }, (_, i) => i + 1);

export function BsAdDatePicker({
  label,
  bsDate,
  adDate,
  onChange,
  error,
}: BsAdDatePickerProps) {
  const [bsY, bsM, bsD] = (bsDate || "2083-01-01").split("-").map(Number);

  const handleBsPartChange = (year: number, month: number, day: number) => {
    const safeDay = Math.min(day, 30);
    const nextBs = `${year}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
    try {
      const nextAd = bsToAdIsoString(nextBs);
      onChange({ bsDate: nextBs, adDate: nextAd });
    } catch {
      const fallbackBs = `${year}-${String(month).padStart(2, "0")}-28`;
      onChange({ bsDate: fallbackBs, adDate: bsToAdIsoString(fallbackBs) });
    }
  };

  const handleAdChange = (val: string) => {
    if (!val) return;
    try {
      const nextBs = adToBsString(val);
      onChange({ bsDate: nextBs, adDate: val });
    } catch {
      onChange({ bsDate, adDate: val });
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Calendar className="h-3.5 w-3.5 text-indigo-700" />
          {label} (BS &amp; AD Synced)
        </span>
        <span className="font-mono text-[11px] text-slate-500">
          BS: {bsDate} ↔ AD: {adDate}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {/* BS Picker */}
        <div className="grid grid-cols-3 gap-1.5">
          <select
            value={bsY || 2083}
            onChange={(e) => handleBsPartChange(Number(e.target.value), bsM || 1, bsD || 1)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            {BS_YEARS.map((y) => (
              <option key={y} value={y}>
                {y} BS
              </option>
            ))}
          </select>
          <select
            value={bsM || 1}
            onChange={(e) => handleBsPartChange(bsY || 2083, Number(e.target.value), bsD || 1)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            {BS_MONTHS.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={bsD || 1}
            onChange={(e) => handleBsPartChange(bsY || 2083, bsM || 1, Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            {BS_DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* AD Picker */}
        <input
          type="date"
          value={adDate}
          onChange={(e) => handleAdChange(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
        />
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
