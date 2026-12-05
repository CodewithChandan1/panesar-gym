import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getThemeAccent } from "@/lib/theme";
import { getSession } from "@/lib/auth";
import { getActiveGateQrSetting, regenerateGateQrToken } from "@/lib/gate-qr";

async function buildQrPayload(origin: string, token: string, generatedAt: Date, updatedBy: string) {
  const gateUrl = `${origin}/attendance?t=${encodeURIComponent(token)}`;
  const qrDataUrl = await QRCode.toDataURL(gateUrl, {
    margin: 2,
    width: 420,
    color: {
      dark: "#0E0E11",
      light: await getThemeAccent(),
    },
  });
  return {
    gateUrl,
    qrDataUrl,
    generatedAt,
    updatedBy,
    tokenLength: token.length,
  };
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }

  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  const setting = await getActiveGateQrSetting();
  const payload = await buildQrPayload(
    origin,
    setting?.token || "",
    setting.generatedAt,
    setting.updatedBy
  );
  return NextResponse.json(payload);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  }

  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  const setting = await regenerateGateQrToken(session.name);
  const payload = await buildQrPayload(
    origin,
    setting?.token || "",
    setting.generatedAt,
    setting.updatedBy
  );
  return NextResponse.json({ ...payload, regenerated: true });
}
