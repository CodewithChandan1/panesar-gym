import QRCode from "qrcode";
import { getThemeAccent } from "@/lib/theme";
import { connectDB } from "@/lib/db";
import { Setting } from "@/models";

export interface PaymentQrMeta {
  hasUploadedQr: boolean;
  upiId: string;
  payeeName: string;
  qrUrl: string;
  upiQrDataUrl: string;
  updatedAt: Date | null;
}

export async function getPaymentQrInfo(): Promise<PaymentQrMeta> {
  await connectDB();
  const doc = await Setting.findOne({ key: "payment_qr" })
    .select("-qrImage.data")
    .lean();

  const hasUploadedQr = Boolean(doc?.qrImage?.sizeBytes);
  const upiId = (doc?.upiId || "").trim();
  const payeeName = (doc?.payeeName || "Panesar Gym").trim() || "Panesar Gym";
  const version = doc?.generatedAt ? new Date(doc.generatedAt).getTime() : 1;

  let upiQrDataUrl = "";
  if (upiId) {
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&cu=INR`;
    upiQrDataUrl = await QRCode.toDataURL(upiUri, {
      margin: 2,
      width: 340,
      color: {
        dark: "#0E0E11",
        light: await getThemeAccent(),
      },
    });
  }

  return {
    hasUploadedQr,
    upiId,
    payeeName,
    qrUrl: hasUploadedQr ? `/api/payment-qr?v=${version}` : "",
    upiQrDataUrl,
    updatedAt: doc?.generatedAt ? new Date(doc.generatedAt) : null,
  };
}
