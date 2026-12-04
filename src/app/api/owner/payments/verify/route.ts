import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Membership, Payment, Plan } from "@/models";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required." }, { status: 403 });
    }

    const body = (await req.json()) as {
      paymentId?: string;
      action?: "approve" | "reject";
      reason?: string;
    };

    if (!body.paymentId || (body.action !== "approve" && body.action !== "reject")) {
      return NextResponse.json(
        { error: "paymentId and action (approve/reject) are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const payment = await Payment.findById(body.paymentId);
    if (!payment) {
      return NextResponse.json({ error: "Payment request not found." }, { status: 404 });
    }
    if (payment.status !== "pending") {
      return NextResponse.json(
        { error: `Payment request is already ${payment.status}.` },
        { status: 409 }
      );
    }

    const now = new Date();
    if (body.action === "reject") {
      payment.status = "rejected";
      payment.verifiedBy = session.name;
      payment.verifiedAt = now;
      if (body.reason) {
        payment.notes = `${payment.notes ? `${payment.notes} • ` : ""}Rejected: ${body.reason}`;
      }
      await payment.save();

      // Clear pending flag on membership without extending expiry
      const current = await Membership.findOne({ userId: payment.userId }).sort({
        expiryDate: -1,
      });
      if (current && current.feeStatus === "pending") {
        current.feeStatus = new Date(current.expiryDate) <= now ? "overdue" : "paid";
        await current.save();
      }

      return NextResponse.json({ ok: true, status: "rejected", payment });
    }

    // Approve: mark paid + activate/extend membership
    const plan = payment.planId ? await Plan.findById(payment.planId) : null;
    const durationDays = plan?.durationDays || 30;

    const current = await Membership.findOne({ userId: payment.userId }).sort({
      expiryDate: -1,
    });
    const baseStart =
      current && new Date(current.expiryDate) > now
        ? new Date(current.expiryDate)
        : now;
    const newExpiry = new Date(baseStart);
    newExpiry.setDate(newExpiry.getDate() + durationDays);

    let membership;
    if (current) {
      if (plan) {
        current.planId = plan._id;
        current.planName = plan.name;
        current.planSlug = plan.slug;
      }
      if (new Date(current.expiryDate) <= now) {
        current.startDate = now;
      }
      current.expiryDate = newExpiry;
      current.status = "active";
      current.feeStatus = "paid";
      current.amountDue = 0;
      membership = await current.save();
    } else {
      membership = await Membership.create({
        userId: payment.userId,
        planId: plan?._id || payment.planId,
        planName: plan?.name || payment.planName,
        planSlug: plan?.slug || "monthly",
        startDate: now,
        expiryDate: newExpiry,
        status: "active",
        feeStatus: "paid",
        amountDue: 0,
      });
    }

    payment.status = "paid";
    payment.membershipId = membership._id;
    payment.verifiedBy = session.name;
    payment.verifiedAt = now;
    payment.recordedBy = `Verified by ${session.name}`;
    payment.paidAt = now;
    await payment.save();

    return NextResponse.json({
      ok: true,
      status: "paid",
      payment,
      membership,
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json(
      { error: "Unable to process payment verification." },
      { status: 500 }
    );
  }
}
