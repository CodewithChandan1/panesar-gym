import { connectDB } from "@/lib/db";
import { Attendance } from "@/models";

/**
 * Returns YYYY-MM-DD in Asia/Kolkata (IST, UTC+5:30).
 */
export function getIstDateKey(dateInput: Date = new Date()): string {
  const istMs = dateInput.getTime() + 330 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

/**
 * Returns 24h hour (0..23) in Asia/Kolkata (IST).
 */
export function getIstHour(dateInput: Date = new Date()): number {
  const istMs = dateInput.getTime() + 330 * 60 * 1000;
  return new Date(istMs).getUTCHours();
}

/**
 * Returns the 10:00 PM IST closing Date object for a given YYYY-MM-DD dateKey.
 * 22:00 IST == 16:30 UTC on the same dateKey.
 */
export function getClosing10PmDateForKey(dateKey: string): Date {
  return new Date(`${dateKey}T16:30:00.000Z`);
}

/**
 * Automatically closes any open attendance session (punchOut === null)
 * whose dateKey is before today (IST) OR if current IST time is >= 10:00 PM (22:00).
 */
export async function autoCloseMissedPunchOuts(userId?: string): Promise<number> {
  await connectDB();
  const now = new Date();
  const todayKey = getIstDateKey(now);
  const currentIstHour = getIstHour(now);

  const query: Record<string, unknown> = { punchOut: null };
  if (userId) query.userId = userId;

  const openSessions = await Attendance.find(query);
  let closedCount = 0;

  for (const session of openSessions) {
    const shouldClose =
      session.dateKey < todayKey ||
      (session.dateKey === todayKey && currentIstHour >= 22);

    if (!shouldClose) continue;

    const tenPm = getClosing10PmDateForKey(session.dateKey);
    const punchInTime = new Date(session.punchIn).getTime();
    const closeTime = tenPm.getTime() > punchInTime ? tenPm : new Date(punchInTime + 60 * 60 * 1000);
    const durationMinutes = Math.max(
      1,
      Math.round((closeTime.getTime() - punchInTime) / (1000 * 60))
    );

    session.punchOut = closeTime;
    session.durationMinutes = durationMinutes;
    session.autoClosedAt10PM = true;
    await session.save();
    closedCount++;
  }

  return closedCount;
}
