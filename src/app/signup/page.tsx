"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeSlash, GoogleLogo } from "@phosphor-icons/react";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { ThemedSelect } from "@/components/ThemedSelect";

function SignupFormContent() {
  const router = useRouter();
  const params = useSearchParams();
  const initialPlan = params.get("plan") || "quarterly";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    age: "",
    weightKg: "",
    whatsappNumber: "",
    planSlug: initialPlan,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        setError(data.error || "Unable to register.");
      } else {
        router.push(data.redirectTo || "/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] px-3.5 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-[#B4F224] focus:outline-none focus:ring-2 focus:ring-[#B4F224]/25 transition";

  return (
    <AuthSplitShell
      imageSrc="/images/generated/hero-gym.jpg"
      imageAlt="Strength athlete training inside Panesar Gym"
      imageFocus="55% center"
      maxWidthClass="max-w-[440px]"
    >
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-[34px] font-extrabold tracking-tight text-[#FFFFFF]">
          Create Account
        </h1>
        <p className="text-sm text-[#9B9BA4]">
          Already a member?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#B4F224] hover:underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>

      <form onSubmit={handleSignup} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#9B9BA4] mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Harpreet Kaur"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9B9BA4] mb-1">
              WhatsApp Number *
            </label>
            <input
              type="tel"
              required
              value={form.whatsappNumber}
              onChange={(e) =>
                setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
              }
              placeholder="+91 98554 71618"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#9B9BA4] mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="you@email.com"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9B9BA4] mb-1">
              Password (6+ chars) *
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Create password"
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9B9BA4] hover:text-[#B4F224] p-1"
              >
                {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#9B9BA4] mb-1">
              Age
            </label>
            <input
              type="number"
              min={14}
              max={90}
              value={form.age}
              onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
              placeholder="24"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#9B9BA4] mb-1">
              Weight (kg)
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
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#9B9BA4] mb-1">
            Preferred Membership Plan
          </label>
          <ThemedSelect
            value={form.planSlug}
            onChange={(val) => setForm((p) => ({ ...p, planSlug: val }))}
            triggerClassName="!bg-[#16161B]"
            options={[
              { value: "monthly", label: "Monthly Grind — ₹1,200 (30 Days)" },
              {
                value: "quarterly",
                label: "Quarterly Transformation — ₹3,000 (3 Months • Popular)",
              },
              { value: "yearly", label: "Annual Elite — ₹11,000 (12 Months)" },
              { value: "", label: "Decide Later / Ask at Gym Reception" },
            ]}
          />
        </div>

        {error && (
          <p className="rounded-xl border border-[#B4F224]/35 bg-[#16161B] px-3.5 py-2.5 text-xs font-medium text-[#B4F224]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#B4F224] py-3.5 text-sm font-extrabold text-[#0E0E11] hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[#B4F224]/50 active:scale-[0.99] transition disabled:opacity-60"
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>
      </form>

      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-[#9B9BA4]/20" />
        <span className="mx-3 text-xs font-medium text-[#9B9BA4]">or</span>
        <div className="flex-grow border-t border-[#9B9BA4]/20" />
      </div>

      <a
        href="/api/auth/google"
        className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#9B9BA4]/30 bg-[#16161B] py-3 text-sm font-semibold text-[#FFFFFF] hover:border-[#B4F224] hover:text-[#B4F224] transition"
      >
        <GoogleLogo size={18} weight="bold" className="text-[#B4F224]" />
        Continue with Google
      </a>

      <p className="text-center text-[11px] text-[#9B9BA4]">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="underline text-[#FFFFFF] hover:text-[#B4F224]">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline text-[#FFFFFF] hover:text-[#B4F224]">
          Privacy Policy
        </Link>
        .
      </p>
    </AuthSplitShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0E0E11]" />}>
      <SignupFormContent />
    </Suspense>
  );
}
