import crypto from "crypto";
import { connectDB } from "@/lib/db";
import { Setting } from "@/models";

export const GATE_QR_SETTING_KEY = "gate_qr";
export const EXPIRED_GATE_QR_MESSAGE =
  "Ye QR code purana ho gaya hai. Kripya gym ke gate par laga naya QR scan karein.";

/**
 * Generates an unguessable 43-character URL-safe random token (256 bits).
 * Never sequential or date-based.
 */
export function generateSecureGateToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Returns the single active Gate QR setting in MongoDB.
 * Initializes one on first access and NEVER auto-rotates on a schedule.
 */
export async function getActiveGateQrSetting() {
  await connectDB();
  let setting = await Setting.findOne({ key: GATE_QR_SETTING_KEY });
  if (!setting) {
    try {
      setting = await Setting.create({
        key: GATE_QR_SETTING_KEY,
        token: generateSecureGateToken(),
        generatedAt: new Date(),
        updatedBy: "system",
      });
    } catch {
      setting = await Setting.findOne({ key: GATE_QR_SETTING_KEY });
    }
  }
  if (!setting) {
    throw new Error("Unable to initialize Gate QR setting.");
  }
  if (!setting.token) {
    setting.token = generateSecureGateToken();
    setting.generatedAt = new Date();
    await setting.save();
  }
  return setting;
}

/**
 * Replaces the single active Gate QR token immediately (owner manual action only).
 * Invalidates any previous QR printout right away.
 */
export async function regenerateGateQrToken(updatedBy: string) {
  await connectDB();
  const setting = await Setting.findOneAndUpdate(
    { key: GATE_QR_SETTING_KEY },
    {
      $set: {
        token: generateSecureGateToken(),
        generatedAt: new Date(),
        updatedBy: updatedBy || "Owner",
      },
    },
    { upsert: true, new: true }
  );
  return setting;
}

/**
 * Timing-safe validation of candidate Gate QR token against the single stored token.
 */
export async function isValidGateQrToken(candidateToken: string): Promise<boolean> {
  const token = (candidateToken || "").trim();
  if (token.length < 32) return false;
  const active = await getActiveGateQrSetting();
  if (!active.token) return false;
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(active.token, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
