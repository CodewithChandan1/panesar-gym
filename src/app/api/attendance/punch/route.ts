import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import {
  autoCloseMissedPunchOuts,
  getIstDateKey,
  getIstHour,
} from "@/lib/attendance";
import { EXPIRED_GATE_QR_MESSAGE, isValidGateQrToken } from "@/lib/gate-qr";
import { Attendance } from "@/models";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const token = (url.searchParams.get("t") || "").trim();
    if (!(await isValidGateQrToken(token))) {
      return NextResponse.json({ error: EXPIRED_GATE_QR_MESSAGE }, { status: 403 });
    }

    await connectDB();
    await autoCloseMissedPunchOuts(String(user._id));

    const openSession = await Attendance.findOne({
      userId: user._id,
      punchOut: null,
    })
      .sort({ punchIn: -1 })
      .lean();

    const todayKey = getIstDateKey();
    const recentSessions = await Attendance.find({ userId: user._id })
      .sort({ punchIn: -1 })
      .limit(10)
      .lean();

    return NextResponse.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
      },
      todayKey,
      openSession,
      recentSessions,
    });
  } catch (error) {
    console.error("Attendance punch GET error:", error);
    return NextResponse.json(
      { error: "Unable to load attendance state." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    await autoCloseMissedPunchOuts(String(user._id));

    const body = (await req.json()) as {
      action?: "punch_in" | "punch_out";
      token?: string;
    };

    if (!(await isValidGateQrToken(body.token || ""))) {
      return NextResponse.json({ error: EXPIRED_GATE_QR_MESSAGE }, { status: 403 });
    }

    const now = new Date();
    const todayKey = getIstDateKey(now);
    const istHour = getIstHour(now);
    const batch = istHour < 13 ? "morning" : "evening";

    const openSession = await Attendance.findOne({
      userId: user._id,
      punchOut: null,
    }).sort({ punchIn: -1 });

    if (body.action === "punch_in") {
      if (openSession) {
        return NextResponse.json(
          { error: "You already have an open Punch In session. Punch Out first." },
          { status: 409 }
        );
      }

      const created = await Attendance.create({
        userId: user._id,
        dateKey: todayKey,
        punchIn: now,
        punchOut: null,
        durationMinutes: 0,
        source: "QR",
        batch,
      });

      return NextResponse.json({ ok: true, isPunchedIn: true, session: created }, { status: 201 });
    }

    if (body.action === "punch_out") {
      if (!openSession) {
        return NextResponse.json(
          { error: "No active Punch In found. Please Punch In first." },
          { status: 409 }
        );
      }

      const durationMinutes = Math.max(
        1,
        Math.round((now.getTime() - new Date(openSession.punchIn).getTime()) / 60000)
      );
      openSession.punchOut = now;
      openSession.durationMinutes = durationMinutes;
      await openSession.save();

      return NextResponse.json({ ok: true, isPunchedIn: false, session: openSession });
    }

    return NextResponse.json({ error: "Invalid punch action." }, { status: 400 });
  } catch (error) {
    console.error("Attendance punch POST error:", error);
    return NextResponse.json(
      { error: "Unable to record attendance punch." },
      { status: 500 }
    );
  }
}
