"use client";

import React, { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, PlusCircle, Search, X } from "lucide-react";

export interface SelectOption {
  label: string;
  value: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  allowClear?: boolean;
  onQuickAdd?: (newLabel: string) => Promise<void> | void;
  quickAddLabel?: string;
  error?: string;
  required?: boolean;
}

export function SearchableSelect({
  label,
  value,
  onChange,
  options,
  placeholder = "Select an option...",
  allowClear = false,
  onQuickAdd,
  quickAddLabel = "Add custom option",
  error,
  required,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [newVal, setNewVal] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selected = options.find((o) => o.value === value);
  const filtered = options.filter(
    (o) =>
      o.label.toLowerCase().includes(search.toLowerCase()) ||
      (o.sublabel && o.sublabel.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAdd = async () => {
    if (!newVal.trim() || !onQuickAdd) return;
    setAdding(true);
    try {
      await onQuickAdd(newVal.trim());
      setNewVal("");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`flex w-full items-center justify-between rounded-xl border bg-white px-3 py-2 text-left text-sm transition ${
          error
            ? "border-red-400 focus:border-red-500"
            : "border-slate-200 hover:border-slate-300 focus:border-indigo-500"
        }`}
      >
        <span className={selected ? "text-slate-900" : "text-slate-400"}>
          {selected ? selected.label : placeholder}
        </span>
        <div className="flex items-center gap-1">
          {allowClear && value && (
            <span
              role="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </div>
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center border-b border-slate-100 px-3 py-2">
            <Search className="mr-2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              autoFocus
            />
          </div>

          <div className="max-h-52 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-400">No matches found</div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                    opt.value === value
                      ? "bg-indigo-50 font-medium text-indigo-800"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <div>{opt.label}</div>
                    {opt.sublabel && (
                      <div className="text-[11px] text-slate-400">{opt.sublabel}</div>
                    )}
                  </div>
                  {opt.value === value && <Check className="h-4 w-4 text-indigo-700" />}
                </button>
              ))
            )}
          </div>

          {onQuickAdd && (
            <div className="border-t border-slate-100 bg-slate-50/70 p-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newVal}
                  onChange={(e) => setNewVal(e.target.value)}
                  placeholder={quickAddLabel}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={adding || !newVal.trim()}
                  onClick={handleAdd}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-800 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-900 disabled:opacity-50"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

interface MultiSelectDropdownProps {
  label?: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: SelectOption[];
  placeholder?: string;
}

export function MultiSelectDropdown({
  label,
  values,
  onChange,
  options,
  placeholder = "Select one or more...",
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const toggle = (val: string) => {
    if (values.includes(val)) {
      onChange(values.filter((v) => v !== val));
    } else {
      onChange([...values, val]);
    }
  };

  const selectedLabels = options.filter((o) => values.includes(o.value));
  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex min-h-[40px] w-full flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left text-sm hover:border-slate-300"
      >
        <div className="flex flex-wrap gap-1.5">
          {selectedLabels.length === 0 ? (
            <span className="text-slate-400">{placeholder}</span>
          ) : (
            selectedLabels.map((item) => (
              <span
                key={item.value}
                className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800"
              >
                {item.label}
                <X
                  className="h-3 w-3 cursor-pointer hover:text-indigo-950"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(item.value);
                  }}
                />
              </span>
            ))
          )}
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center border-b border-slate-100 px-3 py-2">
            <Search className="mr-2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter options..."
              className="w-full text-sm focus:outline-none"
            />
          </div>
          <div className="max-h-52 overflow-y-auto p-1">
            {filtered.map((opt) => {
              const checked = values.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggle(opt.value)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                    checked
                      ? "bg-indigo-50 font-medium text-indigo-800"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <div>{opt.label}</div>
                    {opt.sublabel && (
                      <div className="text-[11px] text-slate-400">{opt.sublabel}</div>
                    )}
                  </div>
                  {checked && <Check className="h-4 w-4 text-indigo-700" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
