import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Setting } from "@/models";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const doc = await Setting.findOne({ key: "payment_qr" }).select("qrImage");

    const rawData = doc?.qrImage?.data;
    if (!rawData) {
      return NextResponse.json({ error: "Payment QR not uploaded yet." }, { status: 404 });
    }

    let buf: Buffer;
    if (Buffer.isBuffer(rawData)) {
      buf = rawData;
    } else if (rawData && typeof rawData === "object" && "buffer" in rawData) {
      buf = Buffer.from((rawData as { buffer: Uint8Array }).buffer);
    } else {
      buf = Buffer.from(rawData as Uint8Array);
    }

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": doc?.qrImage?.contentType || "image/png",
        "Content-Length": String(buf.byteLength),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Serve Payment QR error:", error);
    return NextResponse.json(
      { error: "Unable to load payment QR image." },
      { status: 500 }
    );
  }
}
