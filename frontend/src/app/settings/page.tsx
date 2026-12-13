"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { ImageAspectUploader } from "@/components/ui/ImageAspectUploader";
import { useDropdownBundle } from "@/hooks/useDropdownBundle";
import { apiFetch } from "@/lib/api";
import { NEPAL_PROVINCES } from "@/lib/nepal-data";

interface EmailEntry {
  label: string;
  value: string;
  isPrimary: boolean;
}

interface PhoneEntry {
  type: "MOBILE" | "TELEPHONE";
  countryCode: string;
  number: string;
  label: string;
}

interface WhatsappEntry {
  label: string;
  countryCode: string;
  number: string;
}

interface SchoolSettingForm {
  name: string;
  regNo: string;
  province: string;
  district: string;
  localLevelType: string;
  localLevelName: string;
  wardNo: number;
  streetAddress: string;
  googleMapsUrl: string;
  emails: EmailEntry[];
  phones: PhoneEntry[];
  whatsapps: WhatsappEntry[];
  clockFormat: "12h" | "24h";
  timezone: string;
  currencyCode: string;
  currencySymbol: string;
  logoUrl: string | null;
  signatureUrl: string | null;
}

const DEFAULT_FORM: SchoolSettingForm = {
  name: "",
  regNo: "",
  province: "Bagmati Province",
  district: "Kathmandu",
  localLevelType: "Metropolitan",
  localLevelName: "",
  wardNo: 1,
  streetAddress: "",
  googleMapsUrl: "",
  emails: [{ label: "Primary", value: "", isPrimary: true }],
  phones: [{ type: "MOBILE", countryCode: "+977", number: "", label: "Primary" }],
  whatsapps: [{ label: "Primary", countryCode: "+977", number: "" }],
  clockFormat: "12h",
  timezone: "Asia/Kathmandu",
  currencyCode: "NPR",
  currencySymbol: "Rs.",
  logoUrl: null,
  signatureUrl: null,
};

export default function SchoolSettingsPage() {
  const queryClient = useQueryClient();
  const { data: bundle, invalidate: invalidateBundle } = useDropdownBundle();
  const [form, setForm] = useState<SchoolSettingForm>(DEFAULT_FORM);

  const { data, isLoading } = useQuery<SchoolSettingForm | null>({
    queryKey: ["school-settings"],
    queryFn: () => apiFetch<SchoolSettingForm | null>("/settings"),
  });

  useEffect(() => {
    if (data) {
      setForm({
        ...DEFAULT_FORM,
        ...data,
        googleMapsUrl: data.googleMapsUrl || "",
        emails: data.emails?.length ? data.emails : DEFAULT_FORM.emails,
        phones: data.phones?.length ? data.phones : DEFAULT_FORM.phones,
        whatsapps: data.whatsapps?.length ? data.whatsapps : DEFAULT_FORM.whatsapps,
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (payload: SchoolSettingForm) =>
      apiFetch<SchoolSettingForm>("/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast.success("School settings updated!");
      queryClient.invalidateQueries({ queryKey: ["school-settings"] });
      queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleQuickAddOption = async (category: string, label: string) => {
    await apiFetch("/custom-options", {
      method: "POST",
      body: JSON.stringify({ category, label, value: label, sortOrder: 99 }),
    });
    invalidateBundle();
    toast.success(`Added "${label}" to dropdown`);
  };

  const provinces = Object.keys(NEPAL_PROVINCES).map((p) => ({ label: p, value: p }));
  const districts = (NEPAL_PROVINCES[form.province] ?? []).map((d) => ({
    label: d,
    value: d,
  }));

  const localLevelTypes = (
    bundle?.customOptions?.LOCAL_LEVEL_TYPE ?? [
      { label: "Rural Municipality", value: "Rural Municipality" },
      { label: "Municipality", value: "Municipality" },
      { label: "Sub-Metropolitan", value: "Sub-Metropolitan" },
      { label: "Metropolitan", value: "Metropolitan" },
    ]
  ).map((o) => ({ label: o.label, value: o.value }));

  const contactLabels = (
    bundle?.customOptions?.CONTACT_LABEL ?? [
      { label: "Primary", value: "Primary" },
      { label: "Secondary", value: "Secondary" },
      { label: "Admissions", value: "Admissions" },
    ]
  ).map((o) => ({ label: o.label, value: o.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  if (isLoading) {
    return (
      <AppShell title="School Settings">
        <div className="h-96 animate-pulse rounded-2xl bg-white p-6" />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="School Settings"
      subtitle="Identity, Nepal hierarchical address, multi-entry contacts, timezone/currency, logo & signature"
    >
      <form onSubmit={handleSubmit} className="mx-auto max-w-5xl space-y-6">
        {/* 1. Identity */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-slate-900">
            1. School Identity
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                School Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Everest Horizon Academy"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Registration No. <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.regNo}
                onChange={(e) => setForm({ ...form, regNo: e.target.value })}
                placeholder="e.g. NEP-MOE-2083-0142"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* 2. Nepal Address */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-slate-900">
            2. Address (Nepal Structure)
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SearchableSelect
              label="Province"
              required
              value={form.province}
              onChange={(province) => {
                const firstDist = NEPAL_PROVINCES[province]?.[0] ?? "";
                setForm({ ...form, province, district: firstDist });
              }}
              options={provinces}
            />
            <SearchableSelect
              label="District"
              required
              value={form.district}
              onChange={(district) => setForm({ ...form, district })}
              options={districts}
            />
            <SearchableSelect
              label="Local Level Type"
              required
              value={form.localLevelType}
              onChange={(localLevelType) => setForm({ ...form, localLevelType })}
              options={localLevelTypes}
              quickAddLabel="Custom level type..."
              onQuickAdd={(lbl) => handleQuickAddOption("LOCAL_LEVEL_TYPE", lbl)}
            />
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Rural Mun. / Municipality Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.localLevelName}
                onChange={(e) => setForm({ ...form, localLevelName: e.target.value })}
                placeholder="e.g. Kathmandu"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Ward No. (1–35) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={35}
                required
                value={form.wardNo}
                onChange={(e) => setForm({ ...form, wardNo: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                City / Town / Street <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.streetAddress}
                onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                placeholder="e.g. New Baneshwor, Shankhamul Marg"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Google Maps Location URL
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={form.googleMapsUrl}
                  onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
                  placeholder="https://maps.google.com/?q=27.6881,85.3358"
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                {form.googleMapsUrl && (
                  <a
                    href={form.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-slate-50"
                  >
                    Open <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Multi-Entry Contacts */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-slate-900">
            3. Contact Details (+977 Nepal Validation &amp; Multi-Entry)
          </h2>

          {/* Emails */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Emails</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    emails: [...form.emails, { label: "Secondary", value: "", isPrimary: false }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add Email
              </button>
            </div>
            <div className="space-y-2">
              {form.emails.map((item, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <select
                    value={item.label}
                    onChange={(e) => {
                      const next = [...form.emails];
                      next[idx].label = e.target.value;
                      setForm({ ...form, emails: next });
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-3"
                  >
                    {contactLabels.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="email"
                    required
                    value={item.value}
                    onChange={(e) => {
                      const next = [...form.emails];
                      next[idx].value = e.target.value;
                      setForm({ ...form, emails: next });
                    }}
                    placeholder="info@school.edu.np"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-8"
                  />
                  {form.emails.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          emails: form.emails.filter((_, i) => i !== idx),
                        })
                      }
                      className="flex items-center justify-center rounded-xl border border-slate-200 text-red-500 hover:bg-red-50 sm:col-span-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Phones */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Phone / Telephone (+977: 98/97 + 8 digits or Landline 01-xxxxxxx)
              </span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    phones: [
                      ...form.phones,
                      { type: "MOBILE", countryCode: "+977", number: "", label: "Secondary" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add Phone
              </button>
            </div>
            <div className="space-y-2">
              {form.phones.map((item, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <select
                    value={item.type}
                    onChange={(e) => {
                      const next = [...form.phones];
                      next[idx].type = e.target.value as "MOBILE" | "TELEPHONE";
                      setForm({ ...form, phones: next });
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-3"
                  >
                    <option value="MOBILE">Mobile (+977)</option>
                    <option value="TELEPHONE">Telephone</option>
                  </select>
                  <select
                    value={item.label}
                    onChange={(e) => {
                      const next = [...form.phones];
                      next[idx].label = e.target.value;
                      setForm({ ...form, phones: next });
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-3"
                  >
                    {contactLabels.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center rounded-xl border border-slate-200 bg-white sm:col-span-5">
                    <span className="border-r border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">
                      +977
                    </span>
                    <input
                      required
                      value={item.number}
                      onChange={(e) => {
                        const next = [...form.phones];
                        next[idx].number = e.target.value;
                        setForm({ ...form, phones: next });
                      }}
                      placeholder={item.type === "MOBILE" ? "9841000001" : "01-4781234"}
                      className="w-full rounded-r-xl px-3 py-2 font-mono text-sm focus:outline-none"
                    />
                  </div>
                  {form.phones.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          phones: form.phones.filter((_, i) => i !== idx),
                        })
                      }
                      className="flex items-center justify-center rounded-xl border border-slate-200 text-red-500 hover:bg-red-50 sm:col-span-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* WhatsApp */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">WhatsApp Numbers</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    whatsapps: [
                      ...form.whatsapps,
                      { label: "Secondary", countryCode: "+977", number: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add WhatsApp
              </button>
            </div>
            <div className="space-y-2">
              {form.whatsapps.map((item, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <select
                    value={item.label}
                    onChange={(e) => {
                      const next = [...form.whatsapps];
                      next[idx].label = e.target.value;
                      setForm({ ...form, whatsapps: next });
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-3"
                  >
                    {contactLabels.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center rounded-xl border border-slate-200 bg-white sm:col-span-8">
                    <span className="border-r border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">
                      +977
                    </span>
                    <input
                      value={item.number}
                      onChange={(e) => {
                        const next = [...form.whatsapps];
                        next[idx].number = e.target.value;
                        setForm({ ...form, whatsapps: next });
                      }}
                      placeholder="9841000001"
                      className="w-full rounded-r-xl px-3 py-2 font-mono text-sm focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        whatsapps: form.whatsapps.filter((_, i) => i !== idx),
                      })
                    }
                    className="flex items-center justify-center rounded-xl border border-slate-200 text-red-500 hover:bg-red-50 sm:col-span-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Regional & Media */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-slate-900">
            4. Clock, Timezone, Currency &amp; Official Branding
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Clock Format
              </label>
              <select
                value={form.clockFormat}
                onChange={(e) =>
                  setForm({ ...form, clockFormat: e.target.value as "12h" | "24h" })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="12h">12-Hour (hh:mm AM/PM)</option>
                <option value="24h">24-Hour</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Timezone
              </label>
              <input
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Currency (Nepali Rupee)
              </label>
              <input
                value={`${form.currencySymbol} (${form.currencyCode})`}
                readOnly
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ImageAspectUploader
              label="School Logo"
              bucket="school-assets"
              value={form.logoUrl}
              onChange={(logoUrl) => setForm({ ...form, logoUrl })}
              aspectLabel="1:1 Square"
              expectedRatio={1}
              tolerance={0.35}
              maxSizeMB={2}
              helperText="PNG, JPG, or WEBP • Square ratio (1:1)"
            />
            <ImageAspectUploader
              label="Principal / Authorized Signature"
              bucket="school-assets"
              value={form.signatureUrl}
              onChange={(signatureUrl) => setForm({ ...form, signatureUrl })}
              aspectLabel="3:1 Landscape"
              expectedRatio={3}
              tolerance={1.0}
              maxSizeMB={1}
              helperText="PNG (transparent preferred) • Landscape ratio (3:1)"
            />
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saveMutation.isPending ? "Saving..." : "Save School Settings"}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
