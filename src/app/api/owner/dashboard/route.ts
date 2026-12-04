import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSession } from "@/lib/auth";
import { autoCloseMissedPunchOuts, getIstDateKey } from "@/lib/attendance";
import { getPaymentQrInfo } from "@/lib/payment-qr";
import { getWhatsAppTemplates, isCloudApiConfigured } from "@/lib/whatsapp";
import {
  Attendance,
  DietPlan,
  Enquiry,
  Exercise,
  Membership,
  Payment,
  Plan,
  TrialBooking,
  User,
  WhatsAppFollowupLog,
  WorkoutPlan,
} from "@/models";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required" }, { status: 403 });
    }

    await connectDB();
    await ensureSeeded();
    await autoCloseMissedPunchOuts();

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayKey = getIstDateKey(now);

    const [
      members,
      memberships,
      payments,
      attendances,
      plans,
      exercises,
      workoutPlans,
      dietPlans,
      enquiries,
      trialBookings,
      followupLogs,
      templates,
      paymentQr,
    ] = await Promise.all([
      User.find({ role: "member" }).sort({ createdAt: -1 }).lean(),
      Membership.find().sort({ expiryDate: 1 }).lean(),
      Payment.find().sort({ paidAt: -1 }).limit(100).lean(),
      Attendance.find().sort({ punchIn: -1 }).limit(500).lean(),
      Plan.find({ isActive: true }).sort({ durationDays: 1 }).lean(),
      Exercise.find().sort({ code: 1 }).limit(60).lean(),
      WorkoutPlan.find().lean(),
      DietPlan.find().select("-pdfFile.data").lean(),
      Enquiry.find().sort({ createdAt: -1 }).limit(100).lean(),
      TrialBooking.find().sort({ createdAt: -1 }).limit(100).lean(),
      WhatsAppFollowupLog.find().sort({ sentAt: -1 }).limit(100).lean(),
      getWhatsAppTemplates(),
      getPaymentQrInfo(),
    ]);

    const membershipByUser = new Map<string, (typeof memberships)[number]>();
    for (const ms of memberships) {
      const uid = String(ms.userId);
      if (!membershipByUser.has(uid)) {
        membershipByUser.set(uid, ms);
      } else {
        const prev = membershipByUser.get(uid)!;
        if (new Date(ms.expiryDate) > new Date(prev.expiryDate)) {
          membershipByUser.set(uid, ms);
        }
      }
    }

    const lastAttendanceByUser = new Map<string, Date>();
    const presentTodaySet = new Set<string>();
    for (const att of attendances) {
      const uid = String(att.userId);
      if (att.dateKey === todayKey) {
        presentTodaySet.add(uid);
      }
      if (!lastAttendanceByUser.has(uid) && att.punchIn) {
        lastAttendanceByUser.set(uid, new Date(att.punchIn));
      }
    }

    const workoutByUser = new Map<string, (typeof workoutPlans)[number]>();
    for (const wp of workoutPlans) {
      workoutByUser.set(String(wp.memberId), wp);
    }

    const dietByUser = new Map<string, (typeof dietPlans)[number]>();
    for (const dp of dietPlans) {
      dietByUser.set(String(dp.memberId), dp);
    }

    const enrichedMembers = members.map((u) => {
      const uid = String(u._id);
      const ms = membershipByUser.get(uid);
      const lastAtt = lastAttendanceByUser.get(uid) || null;
      const expiryDate = ms?.expiryDate ? new Date(ms.expiryDate) : null;
      const daysToExpiry = expiryDate
        ? Math.ceil((expiryDate.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24))
        : null;

      const computedStatus: "active" | "expired" | "none" = !ms
        ? "none"
        : daysToExpiry !== null && daysToExpiry < 0
          ? "expired"
          : "active";

      const referenceDate = lastAtt || (ms?.startDate ? new Date(ms.startDate) : new Date(u.createdAt));
      const daysSinceLastVisit = Math.max(
        0,
        Math.floor((now.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24))
      );

      return {
        id: uid,
        name: u.name,
        email: u.email,
        age: u.age ?? null,
        weightKg: u.weightKg ?? null,
        whatsappNumber: u.whatsappNumber,
        qrToken: u.qrToken,
        createdAt: u.createdAt,
        membership: ms
          ? {
              id: String(ms._id),
              planId: String(ms.planId),
              planName: ms.planName,
              planSlug: ms.planSlug,
              startDate: ms.startDate,
              expiryDate: ms.expiryDate,
              status: computedStatus,
              feeStatus: ms.feeStatus,
              amountDue: ms.amountDue,
              daysToExpiry,
            }
          : null,
        lastAttendance: lastAtt,
        presentToday: presentTodaySet.has(uid),
        daysSinceLastVisit,
        hasWorkoutPlan: workoutByUser.has(uid),
        workoutPlan: workoutByUser.get(uid) || null,
        hasDietPlan: dietByUser.has(uid),
        dietPlan: dietByUser.get(uid) || null,
        dietPdf: dietByUser.get(uid)?.pdfFile?.sizeBytes
          ? {
              filename: dietByUser.get(uid)!.pdfFile!.filename,
              sizeBytes: dietByUser.get(uid)!.pdfFile!.sizeBytes,
              uploadedAt: dietByUser.get(uid)!.pdfFile!.uploadedAt,
              url: `/api/diet-pdf/${uid}`,
              downloadUrl: `/api/diet-pdf/${uid}?download=1`,
            }
          : null,
      };
    });

    // Daily Report KPIs
    const todaysJoinings = members.filter(
      (u) => new Date(u.createdAt) >= todayStart
    ).length;

    const todaysFeesCollected = payments
      .filter((p) => p.status === "paid" && new Date(p.paidAt) >= todayStart)
      .reduce((acc, p) => acc + (p.amountInr || 0), 0);

    const todaysAttendanceCount = attendances.filter(
      (a) => a.dateKey === todayKey
    ).length;

    const todaysEnquiriesCount = enquiries.filter(
      (e) => new Date(e.createdAt) >= todayStart
    ).length;

    const todaysTrialsCount = trialBookings.filter(
      (t) => new Date(t.createdAt) >= todayStart || t.preferredDate === todayKey
    ).length;

    const renewalList = enrichedMembers
      .filter(
        (m) =>
          m.membership &&
          m.membership.daysToExpiry !== null &&
          m.membership.daysToExpiry >= 0 &&
          m.membership.daysToExpiry <= 7
      )
      .sort(
        (a, b) =>
          (a.membership?.daysToExpiry ?? 99) - (b.membership?.daysToExpiry ?? 99)
      );

    const missingMembers = enrichedMembers
      .filter(
        (m) =>
          m.membership?.status === "active" && m.daysSinceLastVisit >= 7
      )
      .sort((a, b) => b.daysSinceLastVisit - a.daysSinceLastVisit);

    const pendingFeeMembers = enrichedMembers.filter(
      (m) =>
        m.membership &&
        (m.membership.feeStatus === "pending" ||
          m.membership.feeStatus === "overdue" ||
          m.membership.status === "expired")
    );

    const userLookup = new Map(members.map((m) => [String(m._id), m]));
    const recentPayments = payments.map((p) => {
      const u = userLookup.get(String(p.userId));
      return {
        ...p,
        _id: String(p._id),
        memberName: u?.name || "Member",
        whatsappNumber: u?.whatsappNumber || "",
      };
    });

    const pendingPayments = recentPayments.filter((p) => p.status === "pending");

    const recentAttendances = attendances.slice(0, 80).map((a) => {
      const u = userLookup.get(String(a.userId));
      return {
        ...a,
        _id: String(a._id),
        memberName: u?.name || "Member",
        whatsappNumber: u?.whatsappNumber || "",
      };
    });

    const liveInsideMembers = recentAttendances.filter(
      (a) => a.dateKey === todayKey && !a.punchOut
    );

    return NextResponse.json({
      dailyReport: {
        dateKey: todayKey,
        todaysJoinings,
        todaysFeesCollected,
        todaysAttendanceCount,
        liveInsideCount: liveInsideMembers.length,
        todaysEnquiriesCount,
        todaysTrialsCount,
        totalMembers: enrichedMembers.length,
        activeMembers: enrichedMembers.filter((m) => m.membership?.status === "active")
          .length,
        renewalDueCount: renewalList.length,
        missingCount: missingMembers.length,
        pendingVerificationsCount: pendingPayments.length,
      },
      members: enrichedMembers,
      liveInsideMembers,
      recentAttendances,
      renewalList,
      missingMembers,
      pendingFeeMembers,
      pendingPayments,
      paymentQr,
      payments: recentPayments,
      plans,
      exercises,
      enquiries,
      trialBookings,
      whatsapp: {
        cloudApiConfigured: isCloudApiConfigured(),
        templates,
        logs: followupLogs,
      },
    });
  } catch (error) {
    console.error("Owner dashboard error:", error);
    return NextResponse.json(
      { error: "Failed to load owner dashboard." },
      { status: 500 }
    );
  }
}
