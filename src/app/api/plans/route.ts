import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { Plan } from "@/models";

export async function GET() {
  try {
    await connectDB();
    await ensureSeeded();
    const plans = await Plan.find({ isActive: true })
      .sort({ durationDays: 1 })
      .lean();
    return NextResponse.json({ plans });
  } catch (error) {
    console.error("Get plans error:", error);
    return NextResponse.json(
      { error: "Unable to load membership plans." },
      { status: 500 }
    );
  }
}
