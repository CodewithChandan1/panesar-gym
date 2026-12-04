import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Enquiry, TrialBooking } from "@/models";

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required" }, { status: 403 });
    }

    await connectDB();
    const body = (await req.json()) as {
      kind: "enquiry" | "trial";
      id: string;
      status: string;
    };

    if (body.kind === "enquiry") {
      const updated = await Enquiry.findByIdAndUpdate(
        body.id,
        { $set: { status: body.status } },
        { new: true }
      );
      return NextResponse.json({ ok: true, item: updated });
    }

    if (body.kind === "trial") {
      const updated = await TrialBooking.findByIdAndUpdate(
        body.id,
        { $set: { status: body.status } },
        { new: true }
      );
      return NextResponse.json({ ok: true, item: updated });
    }

    return NextResponse.json({ error: "Invalid lead type" }, { status: 400 });
  } catch (error) {
    console.error("Update lead status error:", error);
    return NextResponse.json(
      { error: "Failed to update lead status." },
      { status: 500 }
    );
  }
}
