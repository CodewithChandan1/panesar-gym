"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeSlash, GoogleLogo } from "@phosphor-icons/react";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { GYM_INFO, buildWaMeUrl } from "@/lib/constants";

function LoginFormContent() {
  const router = useRouter();
  const params = useSearchParams();
  const googleSetup = params.get("google_setup") === "1";
  const oauthError = params.get("error");
  const rawNext = params.get("next") || "";
  const safeNext = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        error?: string;
        redirectTo?: string;
      };
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
      } else {
        router.push(safeNext || data.redirectTo || "/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error while logging in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell
      imageSrc="/images/generated/gallery-2.jpg"
      imageAlt="Athlete training with battle ropes in Panesar Gym"
      imageFocus="35% center"
      maxWidthClass="max-w-[390px]"
    >
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-[34px] font-extrabold tracking-tight text-[#FFFFFF]">
          Welcome Back
        </h1>
        <p className="text-sm text-[#9B9BA4]">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#B4F224] hover:underline underline-offset-4"
          >
            Sign up
          </Link>
        </p>
      </div>

      {googleSetup && (
        <div className="rounded-xl border border-[#B4F224]/35 bg-[#16161B] p-3.5 text-xs text-[#9B9BA4]">
          <p className="font-bold text-[#B4F224]">Google Sign-In Setup Pending</p>
          <p className="mt-1">
            Configure <code className="text-[#FFFFFF]">GOOGLE_CLIENT_ID</code> &amp;{" "}
            <code className="text-[#FFFFFF]">GOOGLE_CLIENT_SECRET</code> to enable Google OAuth,
            or sign in with email &amp; password below.
          </p>
        </div>
      )}

      {oauthError && (
        <div className="rounded-xl border border-[#9B9BA4]/30 bg-[#16161B] p-3 text-xs text-[#FFFFFF]">
          Google sign-in could not complete ({oauthError}). Please try again or use email login.
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#9B9BA4] mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-3 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-[#B4F224] focus:outline-none focus:ring-2 focus:ring-[#B4F224]/25 transition"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#9B9BA4] mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] pl-4 pr-11 py-3 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-[#B4F224] focus:outline-none focus:ring-2 focus:ring-[#B4F224]/25 transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9B9BA4] hover:text-[#B4F224] p-1"
            >
              {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end text-xs">
          <a
            href={buildWaMeUrl(
              GYM_INFO.phoneRaw,
              "Namaste Panesar Gym! Mujhe apne member portal password reset karwana hai."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#9B9BA4] hover:text-[#B4F224] underline underline-offset-4"
          >
            Forgot password? Contact Desk
          </a>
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
          {loading ? "Signing In..." : "Sign In"}
        </button>
      </form>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#9B9BA4]/20" />
        <span className="mx-3 text-xs font-medium text-[#9B9BA4]">or</span>
        <div className="flex-grow border-t border-[#9B9BA4]/20" />
      </div>

      <a
        href={
          safeNext
            ? `/api/auth/google?next=${encodeURIComponent(safeNext)}`
            : "/api/auth/google"
        }
        className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#9B9BA4]/30 bg-[#16161B] py-3 text-sm font-semibold text-[#FFFFFF] hover:border-[#B4F224] hover:text-[#B4F224] transition"
      >
        <GoogleLogo size={18} weight="bold" className="text-[#B4F224]" />
        Continue with Google
      </a>

      <p className="text-center text-[11px] text-[#9B9BA4] pt-2">
        By signing in you agree to our{" "}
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

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0E0E11]" />}>
      <LoginFormContent />
    </Suspense>
  );
}
