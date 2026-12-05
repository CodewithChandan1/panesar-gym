import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { runDailyWhatsAppFollowupJob } from "@/lib/followups-job";

async function handleCron(req: Request) {
  const url = new URL(req.url);
  const authHeader = req.headers.get("authorization");
  // Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Without a configured
  // secret only a logged-in owner can trigger the job (dashboard "Run now").
  const secret =
    process.env.CRON_SECRET ||
    (process.env.NODE_ENV === "production" ? "" : "panesar-cron-secret");
  const querySecret = url.searchParams.get("secret");

  const hasCronSecret =
    !!secret && (authHeader === `Bearer ${secret}` || querySecret === secret);
  const session = await getSession();
  const isOwner = session?.role === "owner";

  if (!hasCronSecret && !isOwner) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  try {
    const summary = await runDailyWhatsAppFollowupJob();
    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    console.error("Daily follow-up job error:", error);
    return NextResponse.json(
      { error: "Follow-up job execution failed." },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  return handleCron(req);
}

export async function POST(req: Request) {
  return handleCron(req);
}
