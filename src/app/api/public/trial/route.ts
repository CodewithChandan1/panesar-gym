import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSession } from "@/lib/auth";
import {
  buildWaMeUrl,
  formatDateIN,
  GYM_INFO,
  normalizeWhatsAppNumber,
} from "@/lib/constants";
import { sendWhatsAppFollowup } from "@/lib/whatsapp";
import { TrialBooking } from "@/models";

export async function POST(req: Request) {
  try {
    await connectDB();
    await ensureSeeded();
    const session = await getSession();

    const body = (await req.json()) as {
      name?: string;
      whatsappNumber?: string;
      preferredDate?: string;
      preferredBatch?: "morning" | "evening";
      goal?: string;
    };

    const name = (body.name || "").trim();
    const whatsappNumber = normalizeWhatsAppNumber(body.whatsappNumber || "");
    const preferredDate = (body.preferredDate || "").trim();
    const preferredBatch =
      body.preferredBatch === "morning" ? "morning" : "evening";
    const goal = (body.goal || "General Fitness").trim();

    if (!name || !whatsappNumber || whatsappNumber.length < 10 || !preferredDate) {
      return NextResponse.json(
        {
          error:
            "Please provide your name, a valid WhatsApp number, and preferred date.",
        },
        { status: 400 }
      );
    }

    const booking = await TrialBooking.create({
      name,
      whatsappNumber,
      preferredDate,
      preferredBatch,
      goal,
      status: "booked",
      bookedByUserId: session?.userId || undefined,
      confirmationSent: true,
    });

    const formattedDate = formatDateIN(preferredDate);
    const waResult = await sendWhatsAppFollowup({
      recipientName: name,
      whatsappNumber,
      triggerType: "trial_confirm",
      variables: {
        name,
        date: formattedDate,
        batch:
          preferredBatch === "morning"
            ? "Morning (5:30 AM – 11:00 AM)"
            : "Evening (4:00 PM – 10:00 PM)",
        goal,
      },
    });

    const visitorMessage = `Namaste Panesar Gym team! I just booked my Free Trial.\nName: ${name}\nDate: ${formattedDate}\nBatch: ${preferredBatch}\nGoal: ${goal}\nPlease confirm my slot!`;

    return NextResponse.json(
      {
        ok: true,
        booking,
        whatsappChannel: waResult.channel,
        whatsappStatus: waResult.deliveryStatus,
        whatsappConfirmationPreview: waResult.messagePreview,
        waMeLink: buildWaMeUrl(GYM_INFO.phoneRaw, visitorMessage),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Free trial booking error:", error);
    return NextResponse.json(
      { error: "Unable to book free trial right now." },
      { status: 500 }
    );
  }
}
