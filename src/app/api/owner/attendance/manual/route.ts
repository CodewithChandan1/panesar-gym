import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getIstDateKey, getIstHour } from "@/lib/attendance";
import { Attendance, User } from "@/models";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json(
        { error: "Owner/Admin access required for manual attendance." },
        { status: 403 }
      );
    }

    await connectDB();
    const body = (await req.json()) as {
      memberId?: string;
      action?: "mark_present" | "mark_absent";
      dateKey?: string;
      punchInTime?: string; // optional override; defaults to submit time
      punchOutTime?: string; // optional override
      manualNote?: string;
    };

    if (!body.memberId) {
      return NextResponse.json(
        { error: "Member is required." },
        { status: 400 }
      );
    }

    const member = await User.findById(body.memberId);
    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const now = new Date();
    const todayKey = getIstDateKey(now);
    const targetDateKey = (body.dateKey || todayKey).trim();

    if (body.action === "mark_absent") {
      await Attendance.deleteMany({
        userId: member._id,
        dateKey: targetDateKey,
      });
      return NextResponse.json({
        ok: true,
        present: false,
        dateKey: targetDateKey,
        attendance: null,
      });
    }

    // Determine Morning vs Evening: from entered punchInTime if provided, else submit button click time (IST)
    const istHour = body.punchInTime
      ? Number(body.punchInTime.split(":")[0] || getIstHour(now))
      : getIstHour(now);
    const batch = istHour < 13 ? "morning" : "evening";

    let punchIn: Date;
    if (body.punchInTime) {
      punchIn = new Date(`${targetDateKey}T${body.punchInTime}:00+05:30`);
      if (Number.isNaN(punchIn.getTime())) {
        return NextResponse.json({ error: "Invalid Punch In time." }, { status: 400 });
      }
    } else if (targetDateKey === todayKey) {
      punchIn = now;
    } else {
      // Preserve current IST HH:mm on chosen dateKey
      const istTimeStr = new Date(now.getTime() + 330 * 60 * 1000)
        .toISOString()
        .slice(11, 16);
      punchIn = new Date(`${targetDateKey}T${istTimeStr}:00+05:30`);
    }

    let punchOut: Date | null = null;
    let durationMinutes = 0;
    if (body.punchOutTime) {
      punchOut = new Date(`${targetDateKey}T${body.punchOutTime}:00+05:30`);
      if (Number.isNaN(punchOut.getTime()) || punchOut <= punchIn) {
        return NextResponse.json(
          { error: "Punch Out time must be after Punch In time." },
          { status: 400 }
        );
      }
      durationMinutes = Math.max(
        1,
        Math.round((punchOut.getTime() - punchIn.getTime()) / 60000)
      );
    }

    const created = await Attendance.create({
      userId: member._id,
      dateKey: targetDateKey,
      punchIn,
      punchOut,
      durationMinutes,
      source: "Manual",
      manualNote: (body.manualNote || "Marked present manually by Admin").trim(),
      recordedByAdmin: session.name,
      batch,
    });

    return NextResponse.json(
      { ok: true, present: true, attendance: created },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin manual attendance error:", error);
    return NextResponse.json(
      { error: "Failed to save manual attendance." },
      { status: 500 }
    );
  }
}
