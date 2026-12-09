import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { autoCloseMissedPunchOuts, getIstDateKey } from "@/lib/attendance";
import { Attendance, User } from "@/models";

type ReportMode = "week" | "month" | "year";

function parseUtcDate(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

function formatUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function resolveRange(mode: ReportMode, rawValue: string | null) {
  const todayKey = getIstDateKey();

  if (mode === "week") {
    const baseKey =
      rawValue && /^\d{4}-\d{2}-\d{2}$/.test(rawValue) ? rawValue : todayKey;
    const baseDate = parseUtcDate(baseKey);
    const dayOfWeek = baseDate.getUTCDay(); // 0=Sun, 1=Mon ... 6=Sat
    const diffToMonday = (dayOfWeek + 6) % 7;

    const startDate = new Date(baseDate.getTime() - diffToMonday * 86400000);
    const endDate = new Date(startDate.getTime() + 6 * 86400000);
    return {
      value: baseKey,
      startKey: formatUtcDateKey(startDate),
      endKey: formatUtcDateKey(endDate),
      totalDaysInRange: 7,
    };
  }

  if (mode === "year") {
    const yearStr =
      rawValue && /^\d{4}$/.test(rawValue) ? rawValue : todayKey.slice(0, 4);
    const yearNum = Number(yearStr);
    const isLeap =
      (yearNum % 4 === 0 && yearNum % 100 !== 0) || yearNum % 400 === 0;
    return {
      value: yearStr,
      startKey: `${yearStr}-01-01`,
      endKey: `${yearStr}-12-31`,
      totalDaysInRange: isLeap ? 366 : 365,
    };
  }

  // Default: month (YYYY-MM)
  const monthStr =
    rawValue && /^\d{4}-(0[1-9]|1[0-2])$/.test(rawValue)
      ? rawValue
      : todayKey.slice(0, 7);
  const [yStr, mStr] = monthStr.split("-");
  const yearNum = Number(yStr);
  const monthNum = Number(mStr);
  const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();

  return {
    value: monthStr,
    startKey: `${monthStr}-01`,
    endKey: `${monthStr}-${String(daysInMonth).padStart(2, "0")}`,
    totalDaysInRange: daysInMonth,
  };
}

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json(
        { error: "Owner access required" },
        { status: 403 }
      );
    }

    const url = new URL(req.url);
    const memberId = (url.searchParams.get("memberId") || "").trim();
    const rawMode = (url.searchParams.get("mode") || "month").trim();
    const mode: ReportMode =
      rawMode === "week" || rawMode === "year" ? rawMode : "month";
    const rawValue = url.searchParams.get("value");

    if (!memberId || !mongoose.Types.ObjectId.isValid(memberId)) {
      return NextResponse.json(
        { error: "Valid memberId is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const member = await User.findById(memberId)
      .select("name email whatsappNumber role")
      .lean();
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    await autoCloseMissedPunchOuts(memberId);

    const range = resolveRange(mode, rawValue);

    const records = await Attendance.find({
      userId: memberId,
      dateKey: { $gte: range.startKey, $lte: range.endKey },
    })
      .sort({ dateKey: -1, punchIn: -1 })
      .lean();

    const distinctDays = new Set<string>();
    let totalMinutes = 0;
    let morningCount = 0;
    let eveningCount = 0;
    let qrCount = 0;
    let manualCount = 0;

    const monthBucket = new Map<
      string,
      { days: Set<string>; checkIns: number; totalMinutes: number }
    >();

    for (const rec of records) {
      distinctDays.add(rec.dateKey);
      const mins = Number(rec.durationMinutes || 0);
      totalMinutes += mins;

      if (rec.batch === "morning") morningCount += 1;
      else eveningCount += 1;

      if (rec.source === "Manual") manualCount += 1;
      else qrCount += 1;

      const monthKey = rec.dateKey.slice(0, 7);
      let entry = monthBucket.get(monthKey);
      if (!entry) {
        entry = { days: new Set<string>(), checkIns: 0, totalMinutes: 0 };
        monthBucket.set(monthKey, entry);
      }
      entry.days.add(rec.dateKey);
      entry.checkIns += 1;
      entry.totalMinutes += mins;
    }

    const monthlyBreakdown =
      mode === "year"
        ? Array.from({ length: 12 }, (_, idx) => {
            const monthKey = `${range.value}-${String(idx + 1).padStart(2, "0")}`;
            const bucket = monthBucket.get(monthKey);
            return {
              monthKey,
              presentDays: bucket ? bucket.days.size : 0,
              checkIns: bucket ? bucket.checkIns : 0,
              totalMinutes: bucket ? bucket.totalMinutes : 0,
            };
          })
        : [];

    return NextResponse.json({
      member: {
        id: String(member._id),
        name: member.name,
        email: member.email,
        whatsappNumber: member.whatsappNumber || "",
      },
      mode,
      value: range.value,
      startKey: range.startKey,
      endKey: range.endKey,
      totalDaysInRange: range.totalDaysInRange,
      summary: {
        presentDays: distinctDays.size,
        totalCheckIns: records.length,
        totalMinutes,
        morningCount,
        eveningCount,
        qrCount,
        manualCount,
      },
      monthlyBreakdown,
      records: records.map((r) => ({
        _id: String(r._id),
        userId: String(r.userId),
        dateKey: r.dateKey,
        punchIn: r.punchIn,
        punchOut: r.punchOut,
        durationMinutes: r.durationMinutes,
        source: r.source,
        manualNote: r.manualNote || "",
        recordedByAdmin: r.recordedByAdmin || "",
        autoClosedAt10PM: Boolean(r.autoClosedAt10PM),
        batch: r.batch,
      })),
    });
  } catch (error) {
    console.error("Owner member attendance lookup error:", error);
    return NextResponse.json(
      { error: "Failed to load member attendance history" },
      { status: 500 }
    );
  }
}
