import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { normalizeWhatsAppNumber } from "@/lib/constants";
import { sendWhatsAppFollowup } from "@/lib/whatsapp";
import { Enquiry } from "@/models";

export async function POST(req: Request) {
  try {
    await connectDB();
    await ensureSeeded();

    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      goal?: string;
      message?: string;
    };

    const name = (body.name || "").trim();
    const phone = normalizeWhatsAppNumber(body.phone || "");
    const goal = (body.goal || "General Fitness").trim();
    const message = (body.message || "").trim();

    if (!name || !phone || phone.length < 10) {
      return NextResponse.json(
        { error: "Name and a valid 10-digit phone number are required." },
        { status: 400 }
      );
    }

    const enquiry = await Enquiry.create({
      name,
      phone,
      goal,
      message,
      status: "new",
    });

    const reqUrl = new URL(req.url);
    const origin = process.env.NEXT_PUBLIC_APP_URL || reqUrl.origin;
    const waResult = await sendWhatsAppFollowup({
      recipientName: name,
      whatsappNumber: phone,
      triggerType: "enquiry_auto",
      variables: {
        name,
        goal,
        plansUrl: `${origin}/#plans`,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        enquiry,
        whatsappChannel: waResult.channel,
        whatsappStatus: waResult.deliveryStatus,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Enquiry submit error:", error);
    return NextResponse.json(
      { error: "Unable to submit enquiry right now." },
      { status: 500 }
    );
  }
}
