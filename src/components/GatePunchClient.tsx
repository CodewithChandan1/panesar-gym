"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle,
  Clock,
  QrCode,
  SignIn,
  SignOut,
  Warning,
} from "@phosphor-icons/react";
import { BrandLogo } from "./BrandLogo";
import {
  formatDateIN,
  formatDurationHours,
  formatTimeIN,
  GYM_INFO,
} from "@/lib/constants";

interface PunchRecord {
  _id: string;
  dateKey: string;
  punchIn: string;
  punchOut?: string | null;
  durationMinutes: number;
  source: "QR" | "Manual";
  autoClosedAt10PM?: boolean;
  batch: string;
}

export function GatePunchClient({
  isValidGate,
  gateToken,
  userName,
  userRole,
  initialOpenSession = null,
  initialRecentSessions = [],
}: {
  isValidGate: boolean;
  gateToken: string;
  userName: string;
  userRole: "owner" | "member";
  initialOpenSession?: PunchRecord | null;
  initialRecentSessions?: PunchRecord[];
}) {
  const [openSession, setOpenSession] = useState<PunchRecord | null>(initialOpenSession);
  const [recentSessions, setRecentSessions] = useState<PunchRecord[]>(initialRecentSessions);
  const [loading, setLoading] = useState(false);
  const [tokenInvalid, setTokenInvalid] = useState(!isValidGate);
  const [submitting, setSubmitting] = useState<"punch_in" | "punch_out" | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    if (!isValidGate || !gateToken) return;
    try {
      const res = await fetch(
        `/api/attendance/punch?t=${encodeURIComponent(gateToken)}`,
        { cache: "no-store" }
      );
      if (res.status === 403) {
        setTokenInvalid(true);
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as {
        openSession: PunchRecord | null;
        recentSessions: PunchRecord[];
      };
      setOpenSession(json.openSession);
      setRecentSessions(json.recentSessions || []);
    } finally {
      setLoading(false);
    }
  }, [isValidGate, gateToken]);

  useEffect(() => {
    if (!isValidGate || !gateToken) return;
    let active = true;
    fetch(`/api/attendance/punch?t=${encodeURIComponent(gateToken)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 403) {
          setTokenInvalid(true);
          return;
        }
        if (!res.ok) return;
        const json = (await res.json()) as {
          openSession: PunchRecord | null;
          recentSessions: PunchRecord[];
        };
        setOpenSession(json.openSession);
        setRecentSessions(json.recentSessions || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isValidGate, gateToken]);

  async function handlePunch(action: "punch_in" | "punch_out") {
    setSubmitting(action);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/attendance/punch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, token: gateToken }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        session?: PunchRecord;
      };
      if (res.status === 403) {
        setTokenInvalid(true);
        return;
      }
      if (!res.ok) {
        setError(json.error || "Unable to record punch.");
      } else {
        setFeedback(
          action === "punch_in"
            ? `Punched IN at ${formatTimeIN(json.session?.punchIn)} — Have a great workout!`
            : `Punched OUT at ${formatTimeIN(json.session?.punchOut)} (${formatDurationHours(json.session?.durationMinutes)}).`
        );
        await loadState();
      }
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF] flex flex-col justify-center px-4 py-10">
      <div className="max-w-lg w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <BrandLogo />
          </Link>
          <Link
            href={userName ? (userRole === "owner" ? "/owner" : "/dashboard") : "/login"}
            className="rounded-full border border-[#9B9BA4]/30 px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:border-[#B4F224] hover:text-[#B4F224]"
          >
            {userName ? "Open Dashboard →" : "Member Login →"}
          </Link>
        </div>

        <div className="rounded-3xl border border-[#B4F224]/35 bg-[#16161B] p-6 sm:p-8 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B4F224]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B4F224]">
              <QrCode size={14} weight="bold" />
              Gate QR Attendance
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
              {userName ? `Sat Sri Akal, ${userName}` : "Panesar Gym Gate Check-In"}
            </h1>
            <p className="mt-1 text-xs text-[#9B9BA4]">
              {GYM_INFO.fullName} • Open sessions auto-close at 10:00 PM daily.
            </p>
          </div>

          {tokenInvalid ? (
            <div className="rounded-2xl border border-[#B4F224]/45 bg-[#0E0E11] p-6 space-y-3 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#B4F224]/15 text-[#B4F224]">
                <Warning size={24} weight="fill" />
              </div>
              <h2 className="font-display text-xl font-extrabold text-[#FFFFFF]">
                QR Code Expired / Invalid
              </h2>
              <p className="text-sm font-medium text-[#B4F224] leading-relaxed">
                Ye QR code purana ho gaya hai. Kripya gym ke gate par laga naya QR scan karein.
              </p>
              <p className="text-xs text-[#9B9BA4]">
                For security, only the latest Gate QR poster placed inside Panesar Gym works for Punch In and Punch Out.
              </p>
            </div>
          ) : loading ? (
            <div className="h-36 rounded-2xl bg-[#0E0E11] animate-pulse" />
          ) : (
            <>
              {/* Current Open Status Banner */}
              <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Clock
                    size={22}
                    weight="bold"
                    className={openSession ? "text-[#B4F224]" : "text-[#9B9BA4]"}
                  />
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#9B9BA4]">
                      Current Status
                    </p>
                    <p className="text-sm font-bold text-[#FFFFFF]">
                      {openSession
                        ? `Checked In since ${formatTimeIN(openSession.punchIn)}`
                        : "Ready to Punch In"}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold uppercase ${
                    openSession
                      ? "bg-[#B4F224] text-[#0E0E11]"
                      : "bg-[#16161B] text-[#9B9BA4]"
                  }`}
                >
                  {openSession ? "Inside Gym" : "Checked Out"}
                </span>
              </div>

              {/* Two Big Action Buttons: PUNCH IN & PUNCH OUT */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  disabled={Boolean(openSession) || submitting !== null}
                  onClick={() => handlePunch("punch_in")}
                  className={`flex flex-col items-center justify-center gap-2 rounded-3xl py-7 px-5 text-center transition active:scale-[0.98] ${
                    !openSession
                      ? "bg-[#B4F224] text-[#0E0E11] shadow-[0_14px_32px_rgba(180,242,36,0.25)] hover:brightness-105"
                      : "border border-[#9B9BA4]/20 bg-[#0E0E11] text-[#9B9BA4] opacity-45 cursor-not-allowed"
                  }`}
                >
                  <SignIn size={28} weight="bold" />
                  <span className="font-display text-xl font-black uppercase tracking-wider">
                    {submitting === "punch_in" ? "Punching..." : "PUNCH IN"}
                  </span>
                  <span className="text-[11px] font-semibold opacity-80">
                    {openSession ? "Already Punched In" : "Tap when entering"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!openSession || submitting !== null}
                  onClick={() => handlePunch("punch_out")}
                  className={`flex flex-col items-center justify-center gap-2 rounded-3xl py-7 px-5 text-center transition active:scale-[0.98] ${
                    openSession
                      ? "bg-[#B4F224] text-[#0E0E11] shadow-[0_14px_32px_rgba(180,242,36,0.25)] hover:brightness-105"
                      : "border border-[#9B9BA4]/20 bg-[#0E0E11] text-[#9B9BA4] opacity-45 cursor-not-allowed"
                  }`}
                >
                  <SignOut size={28} weight="bold" />
                  <span className="font-display text-xl font-black uppercase tracking-wider">
                    {submitting === "punch_out" ? "Punching..." : "PUNCH OUT"}
                  </span>
                  <span className="text-[11px] font-semibold opacity-80">
                    {openSession ? "Tap when leaving" : "Punch In first"}
                  </span>
                </button>
              </div>
            </>
          )}

          {feedback && (
            <div className="rounded-2xl border border-[#B4F224] bg-[#B4F224]/10 p-4 flex items-center gap-2.5 text-sm font-semibold text-[#FFFFFF]">
              <CheckCircle size={18} weight="fill" className="text-[#B4F224] shrink-0" />
              {feedback}
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-[#9B9BA4]/40 bg-[#0E0E11] p-4 text-xs text-[#B4F224]">
              {error}
            </div>
          )}

          {/* Recent Punches */}
          {recentSessions.length > 0 && (
            <div className="border-t border-[#9B9BA4]/15 pt-5 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9B9BA4]">
                Your Recent Gate Punches
              </p>
              <div className="space-y-2">
                {recentSessions.slice(0, 4).map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between rounded-xl bg-[#0E0E11] px-4 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#FFFFFF] font-mono-num">
                        {formatDateIN(s.dateKey)}
                      </p>
                      <p className="text-[#9B9BA4] font-mono-num">
                        In: {formatTimeIN(s.punchIn)} • Out:{" "}
                        {s.punchOut ? formatTimeIN(s.punchOut) : "Open"}
                      </p>
                    </div>
                    <span className="font-mono-num font-bold text-[#B4F224]">
                      {s.punchOut ? formatDurationHours(s.durationMinutes) : "Active"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
