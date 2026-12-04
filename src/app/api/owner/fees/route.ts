import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { generateQrToken, getSession, hashPassword } from "@/lib/auth";
import { normalizeWhatsAppNumber } from "@/lib/constants";
import { Membership, Payment, Plan, User } from "@/models";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required" }, { status: 403 });
    }

    await connectDB();
    const body = (await req.json()) as {
      mode?: "record_fee" | "add_member";
      memberId?: string;
      name?: string;
      email?: string;
      whatsappNumber?: string;
      age?: number | string;
      weightKg?: number | string;
      planId?: string;
      amountInr?: number | string;
      method?: "cash" | "upi" | "card" | "online";
      notes?: string;
    };

    const plan = await Plan.findById(body.planId);
    if (!plan) {
      return NextResponse.json({ error: "Select a valid plan." }, { status: 400 });
    }

    let user = body.memberId ? await User.findById(body.memberId) : null;

    if (!user && body.mode === "add_member") {
      const name = (body.name || "").trim();
      const whatsappNumber = normalizeWhatsAppNumber(body.whatsappNumber || "");
      const email =
        (body.email || "").trim().toLowerCase() ||
        `${name.toLowerCase().replace(/[^a-z0-9]/g, "")}.${Date.now().toString().slice(-4)}@panesargym.in`;

      if (!name || !whatsappNumber || whatsappNumber.length < 10) {
        return NextResponse.json(
          { error: "Member name and valid WhatsApp number are required." },
          { status: 400 }
        );
      }

      const existingEmail = await User.findOne({ email });
      if (existingEmail) {
        user = existingEmail;
      } else {
        const defaultHash = await hashPassword("Member@2026");
        user = await User.create({
          name,
          email,
          passwordHash: defaultHash,
          role: "member",
          age: body.age ? Number(body.age) : undefined,
          weightKg: body.weightKg ? Number(body.weightKg) : undefined,
          whatsappNumber,
          profileCompleted: true,
          qrToken: generateQrToken(name),
        });
      }
    }

    if (!user) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const now = new Date();
    const current = await Membership.findOne({ userId: user._id }).sort({
      expiryDate: -1,
    });

    const baseStart =
      current && new Date(current.expiryDate) > now
        ? new Date(current.expiryDate)
        : now;
    const newExpiry = new Date(baseStart);
    newExpiry.setDate(newExpiry.getDate() + plan.durationDays);

    let membership;
    if (current) {
      current.planId = plan._id;
      current.planName = plan.name;
      current.planSlug = plan.slug;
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
        userId: user._id,
        planId: plan._id,
        planName: plan.name,
        planSlug: plan.slug,
        startDate: now,
        expiryDate: newExpiry,
        status: "active",
        feeStatus: "paid",
        amountDue: 0,
      });
    }

    const amountInr = body.amountInr ? Number(body.amountInr) : plan.priceInr;
    const payment = await Payment.create({
      userId: user._id,
      membershipId: membership._id,
      planId: plan._id,
      planName: plan.name,
      amountInr,
      method: body.method || "cash",
      status: "paid",
      notes: body.notes || "Recorded at Panesar Gym reception",
      recordedBy: session.name,
      paidAt: now,
    });

    return NextResponse.json({ ok: true, user, membership, payment }, { status: 201 });
  } catch (error) {
    console.error("Owner fees entry error:", error);
    return NextResponse.json(
      { error: "Unable to record fee payment." },
      { status: 500 }
    );
  }
}
