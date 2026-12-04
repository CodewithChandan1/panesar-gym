import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { WhatsAppFollowupLog } from "@/models";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const expected =
    process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || "panesar_gym_verify_token";

  if (mode === "subscribe" && token === expected && challenge) {
    return new Response(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(req: Request) {
  try {
    const payload = (await req.json()) as {
      entry?: Array<{
        changes?: Array<{
          value?: {
            statuses?: Array<{
              id: string;
              status: "sent" | "delivered" | "read" | "failed";
            }>;
          };
        }>;
      }>;
    };

    await connectDB();
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        for (const st of change.value?.statuses || []) {
          if (st.id && st.status) {
            await WhatsAppFollowupLog.findOneAndUpdate(
              { providerMessageId: st.id },
              { $set: { deliveryStatus: st.status } }
            );
          }
        }
      }
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json({ received: false }, { status: 500 });
  }
}
