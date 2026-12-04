import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Setting } from "@/models";

export const PAYMENT_QR_KEY = "payment_qr";
const MAX_QR_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required." }, { status: 403 });
    }

    const formData = await req.formData();
    const upiId = String(formData.get("upiId") || "").trim();
    const payeeName = String(formData.get("payeeName") || "Panesar Gym").trim() || "Panesar Gym";
    const file = formData.get("file");

    const setFields: Record<string, unknown> = {
      upiId,
      payeeName,
      generatedAt: new Date(),
      updatedBy: session.name,
    };

    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_QR_BYTES) {
        return NextResponse.json(
          { error: "QR image must be 5 MB or smaller." },
          { status: 400 }
        );
      }
      if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
        return NextResponse.json(
          { error: "Please upload a valid PNG, JPG, or WEBP QR image." },
          { status: 400 }
        );
      }
      const buf = Buffer.from(await file.arrayBuffer());
      setFields.qrImage = {
        filename: (file.name || "upi-qr.png").replace(/[^a-zA-Z0-9._-]/g, "_"),
        contentType: file.type.toLowerCase(),
        sizeBytes: buf.length,
        data: buf,
      };
    }

    await connectDB();
    const updated = await Setting.findOneAndUpdate(
      { key: PAYMENT_QR_KEY },
      { $set: setFields },
      { upsert: true, new: true }
    ).select("-qrImage.data");

    const hasUploadedQr = Boolean(updated?.qrImage?.sizeBytes);
    return NextResponse.json({
      ok: true,
      paymentQr: {
        hasUploadedQr,
        upiId: updated?.upiId || "",
        payeeName: updated?.payeeName || "Panesar Gym",
        qrUrl: hasUploadedQr
          ? `/api/payment-qr?v=${new Date(updated!.generatedAt).getTime()}`
          : "",
        updatedAt: updated?.generatedAt,
      },
    });
  } catch (error) {
    console.error("Save payment QR error:", error);
    return NextResponse.json(
      { error: "Unable to save Gym Payment QR." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required." }, { status: 403 });
    }

    await connectDB();
    await Setting.findOneAndUpdate(
      { key: PAYMENT_QR_KEY },
      { $unset: { qrImage: "" }, $set: { updatedBy: session.name } }
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Remove payment QR error:", error);
    return NextResponse.json(
      { error: "Unable to remove payment QR image." },
      { status: 500 }
    );
  }
}
