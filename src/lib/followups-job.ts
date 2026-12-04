import { connectDB } from "@/lib/db";
import { autoCloseMissedPunchOuts } from "@/lib/attendance";
import { formatDateIN, GYM_INFO } from "@/lib/constants";
import { sendWhatsAppFollowup } from "@/lib/whatsapp";
import {
  Attendance,
  Membership,
  TrialBooking,
  User,
  WhatsAppFollowupLog,
  type WhatsAppTriggerType,
} from "@/models";

export interface FollowupJobSummary {
  ranAt: string;
  renewalsProcessed: number;
  missingMembersProcessed: number;
  pendingFeesProcessed: number;
  trialMorningProcessed: number;
  cloudSentCount: number;
  fallbackLoggedCount: number;
}

export async function runDailyWhatsAppFollowupJob(): Promise<FollowupJobSummary> {
  await connectDB();
  await autoCloseMissedPunchOuts();

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayKey = now.toISOString().slice(0, 10);

  let renewalsProcessed = 0;
  let missingMembersProcessed = 0;
  let pendingFeesProcessed = 0;
  let trialMorningProcessed = 0;
  let cloudSentCount = 0;
  let fallbackLoggedCount = 0;

  async function alreadyLoggedToday(
    whatsappNumber: string,
    triggerType: WhatsAppTriggerType
  ): Promise<boolean> {
    const existing = await WhatsAppFollowupLog.findOne({
      whatsappNumber,
      triggerType,
      sentAt: { $gte: todayStart },
    }).lean();
    return Boolean(existing);
  }

  // 1. Renewals: 7 days before, 2 days before, and expiry day (0 days)
  const memberships = await Membership.find({ status: { $in: ["active", "pending"] } })
    .populate("userId")
    .lean();

  for (const m of memberships) {
    const member = m.userId as unknown as {
      _id: string;
      name: string;
      whatsappNumber?: string;
    } | null;
    if (!member?.whatsappNumber) continue;

    const diffDays = Math.ceil(
      (new Date(m.expiryDate).getTime() - todayStart.getTime()) /
        (1000 * 60 * 60 * 24)
    );

    let triggerType: "renewal_7d" | "renewal_2d" | "renewal_0d" | null = null;
    if (diffDays === 7) triggerType = "renewal_7d";
    else if (diffDays === 2) triggerType = "renewal_2d";
    else if (diffDays === 0) triggerType = "renewal_0d";

    if (triggerType && !(await alreadyLoggedToday(member.whatsappNumber, triggerType))) {
      const res = await sendWhatsAppFollowup({
        recipientName: member.name,
        whatsappNumber: member.whatsappNumber,
        memberId: String(member._id),
        triggerType,
        variables: {
          name: member.name,
          plan: m.planName,
          date: formatDateIN(m.expiryDate),
        },
      });
      renewalsProcessed++;
      if (res.deliveryStatus === "sent") cloudSentCount++;
      else fallbackLoggedCount++;
    }

    // 2. Fees pending / overdue
    if (
      (m.feeStatus === "pending" || m.feeStatus === "overdue") &&
      m.amountDue > 0 &&
      !(await alreadyLoggedToday(member.whatsappNumber, "fees_pending"))
    ) {
      const res = await sendWhatsAppFollowup({
        recipientName: member.name,
        whatsappNumber: member.whatsappNumber,
        memberId: String(member._id),
        triggerType: "fees_pending",
        variables: {
          name: member.name,
          plan: m.planName,
          amount: m.amountDue,
        },
      });
      pendingFeesProcessed++;
      if (res.deliveryStatus === "sent") cloudSentCount++;
      else fallbackLoggedCount++;
    }
  }

  // 3. Missing Members: active members with no attendance in 7+ days
  const activeMembers = await User.find({ role: "member" }).lean();
  const sevenDaysAgo = new Date(todayStart);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  for (const member of activeMembers) {
    if (!member.whatsappNumber) continue;
    const latestMembership = await Membership.findOne({
      userId: member._id,
      status: "active",
    })
      .sort({ expiryDate: -1 })
      .lean();
    if (!latestMembership) continue;

    const latestAttendance = await Attendance.findOne({ userId: member._id })
      .sort({ punchIn: -1 })
      .lean();

    const lastSeen = latestAttendance?.punchIn || latestMembership.startDate;
    const daysAbsent = Math.floor(
      (now.getTime() - new Date(lastSeen).getTime()) / (1000 * 60 * 60 * 24)
    );

    if (
      daysAbsent >= 7 &&
      !(await alreadyLoggedToday(member.whatsappNumber, "missing_7d"))
    ) {
      const res = await sendWhatsAppFollowup({
        recipientName: member.name,
        whatsappNumber: member.whatsappNumber,
        memberId: String(member._id),
        triggerType: "missing_7d",
        variables: {
          name: member.name,
          days: daysAbsent,
        },
      });
      missingMembersProcessed++;
      if (res.deliveryStatus === "sent") cloudSentCount++;
      else fallbackLoggedCount++;
    }
  }

  // 4. Trial Bookings for today — morning reminder
  const todaysTrials = await TrialBooking.find({
    preferredDate: todayKey,
    status: "booked",
    morningReminderSent: false,
  });

  for (const trial of todaysTrials) {
    const res = await sendWhatsAppFollowup({
      recipientName: trial.name,
      whatsappNumber: trial.whatsappNumber,
      triggerType: "trial_morning",
      variables: {
        name: trial.name,
        batch: trial.preferredBatch,
        phone: GYM_INFO.phoneDisplay,
      },
    });
    trial.morningReminderSent = true;
    await trial.save();
    trialMorningProcessed++;
    if (res.deliveryStatus === "sent") cloudSentCount++;
    else fallbackLoggedCount++;
  }

  return {
    ranAt: now.toISOString(),
    renewalsProcessed,
    missingMembersProcessed,
    pendingFeesProcessed,
    trialMorningProcessed,
    cloudSentCount,
    fallbackLoggedCount,
  };
}
