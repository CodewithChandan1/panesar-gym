"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, WhatsappLogo } from "@phosphor-icons/react";
import { BrandLogo } from "@/components/BrandLogo";

export default function CompleteProfilePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    age: "",
    weightKg: "",
    whatsappNumber: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data: { user?: { name?: string; age?: number; weightKg?: number; whatsappNumber?: string; profileCompleted?: boolean; role?: string } | null }) => {
        if (!data.user) {
          router.replace("/login");
          return;
        }
        if (data.user.profileCompleted) {
          router.replace(data.user.role === "owner" ? "/owner" : "/dashboard");
          return;
        }
        setForm({
          name: data.user.name || "",
          age: data.user.age ? String(data.user.age) : "",
          weightKg: data.user.weightKg ? String(data.user.weightKg) : "",
          whatsappNumber: data.user.whatsappNumber || "",
        });
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/auth/complete-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        setError(data.error || "Please enter your name and WhatsApp number.");
      } else {
        router.push(data.redirectTo || "/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error while saving your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0E0E11] flex items-center justify-center text-[#9B9BA4]">
        Loading your Panesar Gym profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF] flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <BrandLogo />

        <div className="rounded-3xl border border-[#B4F224]/30 bg-[#16161B] p-7 sm:p-8 space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B4F224]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B4F224]">
              One-Time Setup
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
              Complete Your Profile
            </h1>
            <p className="mt-1 text-sm text-[#9B9BA4]">
              Confirm your details before entering your dashboard. Your WhatsApp number is used
              for renewal reminders and gym updates.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                Full Name (Editable) *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-3 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                  Age
                </label>
                <input
                  type="number"
                  min={14}
                  max={90}
                  value={form.age}
                  onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
                  placeholder="25"
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-3 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                  Weight in kg (Optional)
                </label>
                <input
                  type="number"
                  min={30}
                  max={250}
                  value={form.weightKg}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, weightKg: e.target.value }))
                  }
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-3 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B4F224] mb-1.5">
                <WhatsappLogo size={15} weight="fill" />
                WhatsApp Number (Required) *
              </label>
              <input
                type="tel"
                required
                value={form.whatsappNumber}
                onChange={(e) =>
                  setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                }
                placeholder="+91 98554 71618"
                className="w-full rounded-xl border border-[#B4F224]/40 bg-[#0E0E11] px-4 py-3 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-[#B4F224]">{error}</p>}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B4F224] py-3.5 text-sm font-extrabold uppercase tracking-wider text-[#0E0E11] hover:brightness-105 transition disabled:opacity-60"
            >
              <CheckCircle size={18} weight="bold" />
              {saving ? "Saving Profile..." : "Continue to Dashboard"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
