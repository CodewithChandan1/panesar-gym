import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { autoCloseMissedPunchOuts, getIstDateKey } from "@/lib/attendance";
import { getPaymentQrInfo } from "@/lib/payment-qr";
import {
  Attendance,
  DietPlan,
  Exercise,
  Membership,
  Payment,
  Plan,
  TrialBooking,
  WorkoutPlan,
} from "@/models";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    await ensureSeeded();
    await autoCloseMissedPunchOuts(String(user._id));

    const membership = await Membership.findOne({ userId: user._id })
      .sort({ expiryDate: -1 })
      .lean();

    const plans = await Plan.find({ isActive: true })
      .sort({ durationDays: 1 })
      .lean();

    const payments = await Payment.find({ userId: user._id })
      .sort({ paidAt: -1 })
      .lean();

    const now = new Date();
    const monthPrefix = getIstDateKey(now).slice(0, 7);
    const attendanceRecords = await Attendance.find({ userId: user._id })
      .sort({ punchIn: -1 })
      .limit(90)
      .lean();

    const monthCount = attendanceRecords.filter((a) =>
      a.dateKey.startsWith(monthPrefix)
    ).length;

    const workoutPlan = await WorkoutPlan.findOne({ memberId: user._id })
      .sort({ updatedAt: -1 })
      .lean();

    // Hydrate current Exercise.mediaUrl onto workout plan items (by code, then name fallback)
    if (workoutPlan?.days?.length) {
      const codes = Array.from(
        new Set(
          workoutPlan.days.flatMap((d) =>
            (d.exercises || []).map((ex) => ex.exerciseCode)
          )
        )
      );
      const namesLower = Array.from(
        new Set(
          workoutPlan.days.flatMap((d) =>
            (d.exercises || []).map((ex) => (ex.name || "").trim()).filter(Boolean)
          )
        )
      );
      if (codes.length > 0 || namesLower.length > 0) {
        const matchedExercises = await Exercise.find(
          {
            $or: [
              ...(codes.length > 0 ? [{ code: { $in: codes } }] : []),
              ...(namesLower.length > 0 ? [{ name: { $in: namesLower } }] : []),
            ],
          },
          { code: 1, name: 1, mediaUrl: 1 }
        ).lean();
        const mediaByCode = new Map(
          matchedExercises.map((e) => [e.code, e.mediaUrl || ""])
        );
        const mediaByName = new Map(
          matchedExercises.map((e) => [e.name.trim().toLowerCase(), e.mediaUrl || ""])
        );
        workoutPlan.days = workoutPlan.days.map((day) => ({
          ...day,
          exercises: (day.exercises || []).map((ex) => ({
            ...ex,
            mediaUrl:
              mediaByCode.get(ex.exerciseCode) ||
              mediaByName.get((ex.name || "").trim().toLowerCase()) ||
              ex.mediaUrl ||
              "",
          })),
        }));
      }
    }

    const dietPlanDoc = await DietPlan.findOne({ memberId: user._id })
      .select("-pdfFile.data")
      .sort({ updatedAt: -1 })
      .lean();

    const dietPlan = dietPlanDoc
      ? {
          title: dietPlanDoc.title,
          dailyCalories: dietPlanDoc.dailyCalories || 0,
          proteinGrams: dietPlanDoc.proteinGrams || 0,
          carbsGrams: dietPlanDoc.carbsGrams || 0,
          fatsGrams: dietPlanDoc.fatsGrams || 0,
          waterLiters: dietPlanDoc.waterLiters || 0,
          assignedBy: dietPlanDoc.assignedBy,
          notes: dietPlanDoc.notes || "",
          meals: dietPlanDoc.meals || [],
          pdfMeta: dietPlanDoc.pdfFile?.sizeBytes
            ? {
                hasPdf: true,
                filename: dietPlanDoc.pdfFile.filename || "diet-plan.pdf",
                sizeBytes: dietPlanDoc.pdfFile.sizeBytes,
                uploadedAt: dietPlanDoc.pdfFile.uploadedAt,
                url: `/api/diet-pdf/${String(user._id)}`,
                downloadUrl: `/api/diet-pdf/${String(user._id)}?download=1`,
              }
            : null,
        }
      : null;

    const referredTrials = await TrialBooking.find({ bookedByUserId: user._id })
      .sort({ createdAt: -1 })
      .lean();

    const paymentQr = await getPaymentQrInfo();

    let daysRemaining = 0;
    if (membership?.expiryDate) {
      daysRemaining = Math.max(
        0,
        Math.ceil(
          (new Date(membership.expiryDate).getTime() - now.getTime()) /
            (1000 * 60 * 60 * 24)
        )
      );
    }

    return NextResponse.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        age: user.age ?? null,
        weightKg: user.weightKg ?? null,
        goalWeightKg: user.goalWeightKg ?? null,
        whatsappNumber: user.whatsappNumber,
        profileCompleted: user.profileCompleted,
      },
      membership: membership
        ? {
            ...membership,
            daysRemaining,
          }
        : null,
      plans,
      payments,
      attendance: {
        monthCount,
        totalRecent: attendanceRecords.length,
        records: attendanceRecords,
      },
      workoutPlan,
      dietPlan,
      referredTrials,
      paymentQr,
    });
  } catch (error) {
    console.error("Member overview error:", error);
    return NextResponse.json(
      { error: "Failed to load member dashboard." },
      { status: 500 }
    );
  }
}
