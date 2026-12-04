import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { autoCloseMissedPunchOuts } from "@/lib/attendance";
import { isValidGateQrToken } from "@/lib/gate-qr";
import { Attendance } from "@/models";
import { GatePunchClient } from "@/components/GatePunchClient";

export const dynamic = "force-dynamic";

export default async function AttendanceGatePage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const sp = await searchParams;
  const gateToken = (sp.t || "").trim();

  // 1. Validate the changeable Gate QR token first
  const validToken = await isValidGateQrToken(gateToken);
  if (!validToken) {
    return (
      <GatePunchClient
        isValidGate={false}
        gateToken=""
        userName=""
        userRole="member"
      />
    );
  }

  // 2. Require authentication (token is NEVER a login bypass)
  const session = await getSession();
  if (!session) {
    const nextUrl = `/attendance?t=${encodeURIComponent(gateToken)}`;
    redirect(`/login?next=${encodeURIComponent(nextUrl)}`);
  }

  if (!session.profileCompleted && session.role !== "owner") {
    redirect("/complete-profile");
  }

  await autoCloseMissedPunchOuts(session.userId);
  const [openDoc, recentDocs] = await Promise.all([
    Attendance.findOne({ userId: session.userId, punchOut: null })
      .sort({ punchIn: -1 })
      .lean(),
    Attendance.find({ userId: session.userId })
      .sort({ punchIn: -1 })
      .limit(10)
      .lean(),
  ]);

  const serialize = (doc: (typeof recentDocs)[number]) => ({
    _id: String(doc._id),
    dateKey: doc.dateKey,
    punchIn: doc.punchIn ? new Date(doc.punchIn).toISOString() : "",
    punchOut: doc.punchOut ? new Date(doc.punchOut).toISOString() : null,
    durationMinutes: doc.durationMinutes || 0,
    source: doc.source,
    autoClosedAt10PM: Boolean(doc.autoClosedAt10PM),
    batch: doc.batch,
  });

  return (
    <GatePunchClient
      isValidGate={true}
      gateToken={gateToken}
      userName={session.name}
      userRole={session.role}
      initialOpenSession={openDoc ? serialize(openDoc) : null}
      initialRecentSessions={recentDocs.map(serialize)}
    />
  );
}
