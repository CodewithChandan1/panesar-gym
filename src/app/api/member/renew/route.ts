import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { Membership, Payment, Plan } from "@/models";

/**
 * Member renewal submits a PENDING payment verification alert for the Owner.
 * Membership expiry/active status NEVER advances until the Owner verifies & approves
 * the Cash or UPI payment in the Owner Dashboard.
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      planId?: string;
      method?: "cash" | "upi";
      utrNumber?: string;
      notes?: string;
    };

    await connectDB();
    const plan = await Plan.findById(body.planId);
    if (!plan) {
      return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    }

    // Prevent duplicate pending alerts for the same member
    const existingPending = await Payment.findOne({
      userId: user._id,
      status: "pending",
    });
    if (existingPending) {
      return NextResponse.json(
        {
          error:
            "You already have a pending payment alert waiting for Owner verification.",
        },
        { status: 409 }
      );
    }

    const method = body.method === "cash" ? "cash" : "upi";
    const utr = (body.utrNumber || "").trim();
    if (method === "upi" && !utr) {
      return NextResponse.json(
        {
          error:
            "Please enter your UPI Transaction / UTR ID after scanning the QR so the owner can verify quickly.",
        },
        { status: 400 }
      );
    }

    const current = await Membership.findOne({ userId: user._id }).sort({
      expiryDate: -1,
    });

    if (current) {
      current.feeStatus = "pending";
      current.amountDue = plan.priceInr;
      await current.save();
    }

    const payment = await Payment.create({
      userId: user._id,
      membershipId: current?._id,
      planId: plan._id,
      planName: plan.name,
      amountInr: plan.priceInr,
      method,
      status: "pending",
      utrNumber: utr,
      notes:
        (body.notes || "").trim() ||
        (method === "upi"
          ? "Member paid via Gym UPI QR — waiting for Owner verification"
          : "Member paying Cash at Gym Reception — waiting for Owner verification"),
      recordedBy: `${user.name} (Verification Alert)`,
      paidAt: new Date(),
    });

    return NextResponse.json(
      {
        ok: true,
        pendingVerification: true,
        payment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Member renewal alert error:", error);
    return NextResponse.json(
      { error: "Unable to submit payment verification alert." },
      { status: 500 }
    );
  }
}
