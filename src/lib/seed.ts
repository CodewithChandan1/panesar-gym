import fs from "node:fs";
import path from "node:path";
import { calculateOneRepMax } from "@finegym/fitness-calc";
import { connectDB } from "@/lib/db";
import { generateQrToken, hashPassword } from "@/lib/auth";
import { INITIAL_EXERCISES, type CatalogExerciseSeed } from "@/data/exercises-catalog";
import { hydrateStarterPlan, STARTER_PLANS } from "@/data/starter-plans";
import defaultTemplates from "@/config/whatsapp-templates.json";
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
  WhatsAppTemplateConfig,
  WorkoutLog,
  WorkoutPlan,
} from "@/models";

let seedPromise: Promise<void> | null = null;

function daysOffset(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

function loadFullExerciseSeed(): CatalogExerciseSeed[] {
  try {
    const seedFile = path.join(process.cwd(), "src", "data", "exercises.seed.json");
    if (fs.existsSync(seedFile)) {
      const parsed = JSON.parse(fs.readFileSync(seedFile, "utf-8")) as CatalogExerciseSeed[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn("Could not read exercises.seed.json, falling back:", err);
  }
  return INITIAL_EXERCISES;
}

export async function runSeed(): Promise<void> {
  await connectDB();

  // Fast path: once plans, exercises, templates, and users exist, skip heavy JSON reads and upserts.
  const [planCount, exCount, tplExistingCount, userCount] = await Promise.all([
    Plan.estimatedDocumentCount(),
    Exercise.estimatedDocumentCount(),
    WhatsAppTemplateConfig.estimatedDocumentCount(),
    User.estimatedDocumentCount(),
  ]);
  if (planCount >= 3 && exCount >= 5000 && tplExistingCount > 0 && userCount > 0) {
    return;
  }

  let fullExercises: CatalogExerciseSeed[] | null = null;

  // 1. Plans (Real Panesar Gym Prices: ₹1,200 / ₹3,000 / ₹11,000)
  const realPlans = [
    {
      name: "Monthly Grind",
      slug: "monthly" as const,
      durationDays: 30,
      priceInr: 1200,
      description:
        "Full unisex floor access across morning (5:30–11 AM) & evening (4–10 PM) batches.",
      features: [
        "Unisex Gym Floor & Pro Equipment",
        "Cardio & Functional Turf Access",
        "Gate QR Digital Punch In / Punch Out",
        "Exercise Guidance by Coach Avtar Singh",
      ],
      isPopular: false,
      isActive: true,
    },
    {
      name: "Quarterly Transformation",
      slug: "quarterly" as const,
      durationDays: 90,
      priceInr: 3000,
      description:
        "Best-value 3-month commitment with structured workout splits, diet chart & progress tracking.",
      features: [
        "Everything in Monthly Grind (Save ₹600)",
        "Custom Weekly Workout Plan (Dashboard)",
        "Diet & Macro Chart + Progress Analytics",
        "Hands-on Form Demonstration by Avtar Singh",
        "Priority WhatsApp Renewal Reminders",
      ],
      isPopular: true,
      isActive: true,
    },
    {
      name: "Annual Elite",
      slug: "yearly" as const,
      durationDays: 365,
      priceInr: 11000,
      description:
        "12-month strength & fitness commitment at our lowest annual price.",
      features: [
        "Full 365-Day Unrestricted Access",
        "Ongoing Workout & Diet Plan Updates",
        "1-Day Guest Trial Passes for Friends",
        "1RM & Body-Weight Goal Tracking",
        "Best Value — Save ₹3,400 Annually",
      ],
      isPopular: false,
      isActive: true,
    },
  ];

  for (const rp of realPlans) {
    await Plan.findOneAndUpdate(
      { slug: rp.slug },
      { $set: rp },
      { upsert: true }
    );
  }

  // 2. Exercises catalogue (full 5,632 openGym-extracted exercises)
  const exactExCount = await Exercise.countDocuments();
  if (exactExCount < 5000) {
    fullExercises = loadFullExerciseSeed();
    if (exactExCount < fullExercises.length) {
      // Remove old small EX-* placeholder set if upgrading to full 5,632 openGym catalogue
      if (fullExercises.length > 500 && exactExCount < 500) {
        await Exercise.deleteMany({ code: /^EX-/ });
      }
      const existingCodes = new Set(
        (await Exercise.find({}, { code: 1 }).lean()).map((e) => e.code)
      );
      const missing = fullExercises.filter((ex) => !existingCodes.has(ex.code));
      if (missing.length > 0) {
        // Batch insert for speed
        for (let i = 0; i < missing.length; i += 1000) {
          await Exercise.insertMany(missing.slice(i, i + 1000), { ordered: false });
        }
      }
    }
  }

  // 3. WhatsApp Templates Config
  const tplCount = await WhatsAppTemplateConfig.countDocuments();
  if (tplCount === 0) {
    await WhatsAppTemplateConfig.insertMany(defaultTemplates.templates);
  }

  // 4. Owner & Demo Members
  const exactUserCount = await User.countDocuments();
  if (exactUserCount > 0) {
    await ensureMemberOpenGymSeedData();
    return;
  }

  const plans = await Plan.find().lean();
  const monthlyPlan = plans.find((p) => p.slug === "monthly") || plans[0];
  const quarterlyPlan = plans.find((p) => p.slug === "quarterly") || plans[0];
  const yearlyPlan = plans.find((p) => p.slug === "yearly") || plans[0];

  // Owner login comes from env in production (OWNER_EMAIL / OWNER_PASSWORD).
  // The fallback values are for local development only — change them.
  const ownerEmail = (process.env.OWNER_EMAIL || "panesargym@admin.com").trim().toLowerCase();
  const ownerPassword = process.env.OWNER_PASSWORD || "PanesarOwner@2026";
  if (!process.env.OWNER_PASSWORD && process.env.NODE_ENV === "production") {
    console.warn(
      "[seed] OWNER_PASSWORD is not set — the owner account was created with the default development password. Set OWNER_PASSWORD and run `npm run owner:password` immediately."
    );
  }
  const ownerHash = await hashPassword(ownerPassword);
  const memberHash = await hashPassword("Member@2026");

  await User.create({
    name: "Avtar Singh (Owner & Head Coach)",
    email: ownerEmail,
    passwordHash: ownerHash,
    role: "owner",
    age: 34,
    weightKg: 84,
    whatsappNumber: "919855471618",
    profileCompleted: true,
    qrToken: generateQrToken("OWNR"),
  });

  // Demo members, enquiries, trials and logs are for development/preview only.
  // Production starts clean unless SEED_DEMO_DATA=true is set explicitly.
  const seedDemo =
    process.env.SEED_DEMO_DATA === "true" ||
    (process.env.NODE_ENV !== "production" && process.env.SEED_DEMO_DATA !== "false");
  if (!seedDemo) return;

  const sampleMembers = [
    {
      name: "Manpreet Sandhu",
      email: "manpreet@panesargym.in",
      age: 24,
      weightKg: 76,
      whatsappNumber: "919855471618",
      plan: quarterlyPlan,
      startOffset: -42,
      expiryOffset: 48,
      status: "active" as const,
      feeStatus: "paid" as const,
      amountDue: 0,
      attendanceOffsets: [-1, -2, -4, -6, -8, -10, -12, 0],
    },
    {
      name: "Jaskaranpreet Kaur",
      email: "jaskaran@panesargym.in",
      age: 26,
      weightKg: 62,
      whatsappNumber: "919876543210",
      plan: quarterlyPlan,
      startOffset: -88,
      expiryOffset: 2,
      status: "active" as const,
      feeStatus: "paid" as const,
      amountDue: 0,
      attendanceOffsets: [-1, -3, -5, -7, 0],
    },
    {
      name: "Rohit Sharma",
      email: "rohit@panesargym.in",
      age: 29,
      weightKg: 82,
      whatsappNumber: "919814011223",
      plan: monthlyPlan,
      startOffset: -24,
      expiryOffset: 6,
      status: "active" as const,
      feeStatus: "pending" as const,
      amountDue: 1200,
      attendanceOffsets: [-2, -4, -9],
    },
    {
      name: "Armaan Cheema",
      email: "armaan@panesargym.in",
      age: 22,
      weightKg: 71,
      whatsappNumber: "919815577889",
      plan: quarterlyPlan,
      startOffset: -30,
      expiryOffset: 60,
      status: "active" as const,
      feeStatus: "paid" as const,
      amountDue: 0,
      // Absent for 11 days -> triggers Missing Members (7+ days)
      attendanceOffsets: [-11, -14, -17],
    },
    {
      name: "Simranjit Grewal",
      email: "simranjit@panesargym.in",
      age: 34,
      weightKg: 88,
      whatsappNumber: "919988123456",
      plan: yearlyPlan,
      startOffset: -120,
      expiryOffset: 245,
      status: "active" as const,
      feeStatus: "paid" as const,
      amountDue: 0,
      // Absent for 9 days -> triggers Missing Members
      attendanceOffsets: [-9, -12, -16],
    },
    {
      name: "Navjot Singh Gill",
      email: "navjot@panesargym.in",
      age: 27,
      weightKg: 79,
      whatsappNumber: "919780044556",
      plan: monthlyPlan,
      startOffset: -35,
      expiryOffset: -5,
      status: "expired" as const,
      feeStatus: "overdue" as const,
      amountDue: 1200,
      attendanceOffsets: [-8, -12],
    },
    {
      name: "Ananya Verma",
      email: "ananya@panesargym.in",
      age: 23,
      weightKg: 57,
      whatsappNumber: "919872233445",
      plan: quarterlyPlan,
      startOffset: 0,
      expiryOffset: 90,
      status: "active" as const,
      feeStatus: "paid" as const,
      amountDue: 0,
      attendanceOffsets: [0],
    },
  ];

  const createdUsers: Array<{ _id: string; name: string; plan: typeof quarterlyPlan }> = [];

  for (const m of sampleMembers) {
    const user = await User.create({
      name: m.name,
      email: m.email,
      passwordHash: memberHash,
      role: "member",
      age: m.age,
      weightKg: m.weightKg,
      whatsappNumber: m.whatsappNumber,
      profileCompleted: true,
      qrToken: generateQrToken(m.name),
      createdAt: daysOffset(m.startOffset),
    });

    const membership = await Membership.create({
      userId: user._id,
      planId: m.plan._id,
      planName: m.plan.name,
      planSlug: m.plan.slug,
      startDate: daysOffset(m.startOffset),
      expiryDate: daysOffset(m.expiryOffset),
      status: m.status,
      feeStatus: m.feeStatus,
      amountDue: m.amountDue,
    });

    if (m.feeStatus === "paid") {
      await Payment.create({
        userId: user._id,
        membershipId: membership._id,
        planId: m.plan._id,
        planName: m.plan.name,
        amountInr: m.plan.priceInr,
        method: m.startOffset === 0 ? "upi" : "cash",
        status: "paid",
        notes: "Seeded gym fee entry",
        recordedBy: "Avtar Singh",
        paidAt: daysOffset(m.startOffset),
      });
    }

    for (const offset of m.attendanceOffsets) {
      const punchIn = daysOffset(offset);
      punchIn.setHours(offset % 2 === 0 ? 18 : 7, 15, 0, 0);
      const isLiveToday = offset === 0 && m.email === "ananya@panesargym.in";
      const punchOut = isLiveToday
        ? null
        : new Date(punchIn.getTime() + 75 * 60 * 1000);
      await Attendance.create({
        userId: user._id,
        dateKey: toDateKey(punchIn),
        punchIn,
        punchOut,
        durationMinutes: punchOut ? 75 : 0,
        source: "QR",
        batch: offset % 2 === 0 ? "evening" : "morning",
      });
    }

    createdUsers.push({
      _id: String(user._id),
      name: user.name,
      plan: m.plan,
    });
  }

  // Assign openGym-structured Workout Plan & Diet Plan to primary demo member + first few members
  const starterHydrated = hydrateStarterPlan(
    STARTER_PLANS[0],
    fullExercises ?? loadFullExerciseSeed()
  );

  for (const member of createdUsers.slice(0, 4)) {
    await WorkoutPlan.create({
      memberId: member._id,
      title: starterHydrated.title,
      goal: starterHydrated.goal,
      starterTemplate: starterHydrated.starterTemplate,
      assignedBy: "Avtar Singh",
      days: starterHydrated.days,
    });

    await DietPlan.create({
      memberId: member._id,
      title: "High-Protein North Indian Recomp Plan",
      dailyCalories: 2450,
      proteinGrams: 165,
      carbsGrams: 260,
      fatsGrams: 72,
      waterLiters: 4.0,
      assignedBy: "Avtar Singh",
      meals: [
        {
          time: "7:00 AM",
          name: "Pre-Workout Fuel",
          items: ["1 Banana + 5 Soaked Almonds", "1 Cup Black Coffee (no sugar)"],
          notes: "Take 30 mins before morning lift",
        },
        {
          time: "9:30 AM",
          name: "Post-Workout Breakfast",
          items: [
            "4 Egg Whites + 2 Whole Eggs (or 150g Paneer Bhurji)",
            "2 Multigrain Roti / 60g Rolled Oats",
            "1 Glass Low-Fat Milk",
          ],
        },
        {
          time: "1:30 PM",
          name: "Balanced Lunch",
          items: [
            "180g Grilled Chicken Breast / 150g Soya + Dal Tadka",
            "150g Steamed Rice or 2 Phulkas",
            "Cucumber, Beetroot & Curd Salad",
          ],
        },
        {
          time: "5:00 PM",
          name: "Evening Energy Snack",
          items: ["30g Roasted Chana + 1 Scoop Whey / Buttermilk", "1 Apple"],
        },
        {
          time: "8:45 PM",
          name: "Recovery Dinner",
          items: [
            "180g Fish / Paneer Tikka / Tofu Stir-Fry",
            "Sautéed Broccoli, Bell Peppers & Beans",
            "1 Bowl Clear Dal Soup",
          ],
          notes: "Keep carbs light at night for leaner fat-loss",
        },
      ],
    });
  }

  // 5. Enquiries & Trial Bookings
  await Enquiry.insertMany([
    {
      name: "Karanbir Singh",
      phone: "919877665544",
      goal: "Muscle Gain",
      message: "Near GNDU RC, looking for evening batch timings after 6 PM.",
      status: "new",
      createdAt: new Date(),
    },
    {
      name: "Pooja Malhotra",
      phone: "919814433221",
      goal: "Weight Loss",
      message: "Interested in quarterly transformation + diet plan.",
      status: "called",
      createdAt: daysOffset(-2),
    },
  ]);

  await TrialBooking.insertMany([
    {
      name: "Amanpreet Bajwa",
      whatsappNumber: "919855112233",
      preferredDate: toDateKey(new Date()),
      preferredBatch: "evening",
      goal: "Muscle Gain",
      status: "booked",
      confirmationSent: true,
      morningReminderSent: false,
      createdAt: new Date(),
    },
    {
      name: "Riya Kapoor",
      whatsappNumber: "919876009988",
      preferredDate: toDateKey(daysOffset(1)),
      preferredBatch: "morning",
      goal: "General Fitness",
      status: "booked",
      confirmationSent: true,
      morningReminderSent: false,
      createdAt: daysOffset(-1),
    },
  ]);

  // 6. Initial Follow-up Logs
  await WhatsAppFollowupLog.insertMany([
    {
      recipientName: "Jaskaranpreet Kaur",
      whatsappNumber: "919876543210",
      triggerType: "renewal_2d",
      templateName: "panesar_renewal_2d_utility",
      messagePreview:
        "Namaste Jaskaranpreet Kaur ji, aapka Panesar Gym Quarterly Transformation plan sirf 2 din mein expire hone wala hai.",
      channel: "layer1_fallback",
      deliveryStatus: "skipped_unconfigured",
      errorMessage: "Cloud API token not configured — Layer 1 wa.me button ready",
      sentAt: daysOffset(-1),
    },
    {
      recipientName: "Amanpreet Bajwa",
      whatsappNumber: "919855112233",
      triggerType: "trial_confirm",
      templateName: "panesar_trial_confirm_utility",
      messagePreview:
        "Namaste Amanpreet Bajwa ji! Aapka Free Trial Panesar Gym mein confirm ho gaya hai. Batch: evening.",
      channel: "layer1_fallback",
      deliveryStatus: "skipped_unconfigured",
      errorMessage: "Cloud API token not configured — Layer 1 wa.me button ready",
      sentAt: new Date(),
    },
  ]);

  await ensureMemberOpenGymSeedData();
}

async function ensureMemberOpenGymSeedData(): Promise<void> {
  // Sync owner email & name + pending monthly dues to real ₹1,200 / Avtar Singh details
  const hasNewAdminEmail = await User.findOne({ email: "panesargym@admin.com" });
  if (!hasNewAdminEmail) {
    await User.updateOne(
      { email: "owner@panesargym.in", role: "owner" },
      {
        $set: {
          email: "panesargym@admin.com",
          name: "Avtar Singh (Owner & Head Coach)",
        },
      }
    );
  } else {
    await User.updateOne(
      { email: "panesargym@admin.com" },
      { $set: { name: "Avtar Singh (Owner & Head Coach)" } }
    );
  }
  await Membership.updateMany(
    { planSlug: "monthly", amountDue: 1500 },
    { $set: { amountDue: 1200 } }
  );
  await WorkoutPlan.updateMany(
    { assignedBy: { $in: ["Harpreet Singh Panesar", "Coach Harpreet Panesar"] } },
    { $set: { assignedBy: "Avtar Singh" } }
  );
  await DietPlan.updateMany(
    { assignedBy: { $in: ["Simranjeet Kaur", "Coach Simran Kaur"] } },
    { $set: { assignedBy: "Avtar Singh" } }
  );

  // Migrate legacy Attendance records (checkedInAt/method) to punchIn/punchOut/source
  const legacyAtts = await Attendance.find({ punchIn: { $exists: false } });
  for (const att of legacyAtts) {
    const raw = att.toObject() as unknown as { checkedInAt?: Date; createdAt?: Date };
    const start = raw.checkedInAt ? new Date(raw.checkedInAt) : raw.createdAt ? new Date(raw.createdAt) : new Date();
    const end = new Date(start.getTime() + 70 * 60 * 1000);
    await Attendance.updateOne(
      { _id: att._id },
      {
        $set: {
          punchIn: start,
          punchOut: end,
          durationMinutes: 70,
          source: "QR",
        },
        $unset: { checkedInAt: "", method: "" },
      }
    );
  }
  // Drop legacy unique (userId, dateKey) index if present so members can punch in/out across batches
  try {
    await Attendance.collection.dropIndex("userId_1_dateKey_1");
  } catch {
    // Already dropped or never existed
  }

  const manpreet = await User.findOne({ email: "manpreet@panesargym.in" });
  if (!manpreet) return;

  // Seed weight history & goal weight for body-weight chart
  if (!manpreet.goalWeightKg || !manpreet.weightHistory?.length) {
    manpreet.goalWeightKg = 72;
    manpreet.weightKg = 75.2;
    manpreet.weightHistory = [
      { weightKg: 79.4, recordedAt: daysOffset(-42) },
      { weightKg: 78.6, recordedAt: daysOffset(-32) },
      { weightKg: 77.5, recordedAt: daysOffset(-22) },
      { weightKg: 76.4, recordedAt: daysOffset(-12) },
      { weightKg: 75.8, recordedAt: daysOffset(-5) },
      { weightKg: 75.2, recordedAt: daysOffset(-1) },
    ];
    await manpreet.save();
  }

  // Upgrade member's WorkoutPlan to full 7-weekday PPL starter using real 5,632 codes
  const fullCatalog = loadFullExerciseSeed();
  const currentPlan = await WorkoutPlan.findOne({ memberId: manpreet._id });
  const usesLegacyCodes = currentPlan?.days?.some((d) =>
    d.exercises?.some((e) => e.exerciseCode?.startsWith("EX-"))
  );
  if (!currentPlan || currentPlan.days.length < 7 || usesLegacyCodes) {
    const ppl = hydrateStarterPlan(STARTER_PLANS[0], fullCatalog);
    await WorkoutPlan.findOneAndUpdate(
      { memberId: manpreet._id },
      {
        $set: {
          memberId: manpreet._id,
          title: ppl.title,
          goal: ppl.goal,
          starterTemplate: ppl.starterTemplate,
          assignedBy: "Avtar Singh",
          days: ppl.days,
        },
      },
      { upsert: true }
    );
  }

  // Upgrade legacy seeded logs to real codes if needed
  const hasLegacyLogs = await WorkoutLog.exists({
    memberId: manpreet._id,
    "entries.exerciseCode": /^EX-/,
  });
  if (hasLegacyLogs) {
    await WorkoutLog.deleteMany({ memberId: manpreet._id });
  }

  // Seed WorkoutLogs across past 6 weeks if none exist
  const logCount = await WorkoutLog.countDocuments({ memberId: manpreet._id });
  if (logCount === 0) {
    const mkSet = (w: number, r: number, isPR = false) => ({
      weightKg: w,
      reps: r,
      isWarmup: false,
      isPR,
      estimated1RM:
        w > 0 && r > 0
          ? Number(calculateOneRepMax(w, Math.min(20, r), "epley").oneRepMax.toFixed(1))
          : 0,
    });

    const sessions = [
      {
        offset: -35,
        dayName: "Mon — Push (Chest, Shoulders, Triceps)",
        durationMinutes: 55,
        entries: [
          { exerciseCode: "0025", exerciseName: "Barbell Bench Press", bodyPart: "chest", target: "pectorals", equipment: "barbell", sets: [mkSet(55, 8), mkSet(60, 8), mkSet(60, 8, true)] },
          { exerciseCode: "1226", exerciseName: "Ez Barbell Standing Overhead Press", bodyPart: "shoulders", target: "delts", equipment: "ez barbell", sets: [mkSet(35, 8), mkSet(37.5, 8, true)] },
        ],
      },
      {
        offset: -33,
        dayName: "Tue — Pull (Back & Biceps)",
        durationMinutes: 60,
        entries: [
          { exerciseCode: "0032", exerciseName: "Barbell Deadlift", bodyPart: "upper legs", target: "glutes", equipment: "barbell", sets: [mkSet(90, 5), mkSet(100, 5, true)] },
          { exerciseCode: "2330", exerciseName: "Cable Lat Pulldown Full Range Of Motion", bodyPart: "back", target: "lats", equipment: "cable", sets: [mkSet(50, 12), mkSet(55, 10, true)] },
        ],
      },
      {
        offset: -28,
        dayName: "Wed — Legs & Core",
        durationMinutes: 58,
        entries: [
          { exerciseCode: "0043", exerciseName: "Barbell Full Squat", bodyPart: "upper legs", target: "quads", equipment: "barbell", sets: [mkSet(75, 8), mkSet(82.5, 6, true)] },
          { exerciseCode: "0108", exerciseName: "Barbell Standing Leg Calf Raise", bodyPart: "lower legs", target: "calves", equipment: "barbell", sets: [mkSet(40, 15), mkSet(40, 15)] },
          { exerciseCode: "0472", exerciseName: "Hanging Leg Raise", bodyPart: "waist", target: "abs", equipment: "body weight", sets: [mkSet(0, 12), mkSet(0, 12)] },
        ],
      },
      {
        offset: -21,
        dayName: "Mon — Push (Chest, Shoulders, Triceps)",
        durationMinutes: 52,
        entries: [
          { exerciseCode: "0025", exerciseName: "Barbell Bench Press", bodyPart: "chest", target: "pectorals", equipment: "barbell", sets: [mkSet(60, 8), mkSet(62.5, 8, true), mkSet(62.5, 7)] },
          { exerciseCode: "1226", exerciseName: "Ez Barbell Standing Overhead Press", bodyPart: "shoulders", target: "delts", equipment: "ez barbell", sets: [mkSet(37.5, 8), mkSet(40, 7, true)] },
        ],
      },
      {
        offset: -18,
        dayName: "Tue — Pull (Back & Biceps)",
        durationMinutes: 62,
        entries: [
          { exerciseCode: "0032", exerciseName: "Barbell Deadlift", bodyPart: "upper legs", target: "glutes", equipment: "barbell", sets: [mkSet(100, 5), mkSet(107.5, 5, true)] },
          { exerciseCode: "0031", exerciseName: "Barbell Curl", bodyPart: "upper arms", target: "biceps", equipment: "barbell", sets: [mkSet(25, 10), mkSet(27.5, 10, true)] },
        ],
      },
      {
        offset: -12,
        dayName: "Wed — Legs & Core",
        durationMinutes: 54,
        entries: [
          { exerciseCode: "0043", exerciseName: "Barbell Full Squat", bodyPart: "upper legs", target: "quads", equipment: "barbell", sets: [mkSet(82.5, 8), mkSet(87.5, 6, true)] },
        ],
      },
      {
        offset: -4,
        dayName: "Mon — Push (Chest, Shoulders, Triceps)",
        durationMinutes: 57,
        entries: [
          { exerciseCode: "0025", exerciseName: "Barbell Bench Press", bodyPart: "chest", target: "pectorals", equipment: "barbell", sets: [mkSet(62.5, 8), mkSet(65, 10, true), mkSet(65, 8)] },
          { exerciseCode: "0314", exerciseName: "Dumbbell Incline Bench Press", bodyPart: "chest", target: "pectorals", equipment: "dumbbell", sets: [mkSet(22.5, 10), mkSet(25, 9, true)] },
          { exerciseCode: "1226", exerciseName: "Ez Barbell Standing Overhead Press", bodyPart: "shoulders", target: "delts", equipment: "ez barbell", sets: [mkSet(40, 8), mkSet(42.5, 6, true)] },
          { exerciseCode: "0200", exerciseName: "Cable Pushdown (With Rope Attachment)", bodyPart: "upper arms", target: "triceps", equipment: "cable", sets: [mkSet(25, 12), mkSet(27.5, 12, true)] },
        ],
      },
      {
        offset: -2,
        dayName: "Tue — Pull (Back & Biceps)",
        durationMinutes: 61,
        entries: [
          { exerciseCode: "0032", exerciseName: "Barbell Deadlift", bodyPart: "upper legs", target: "glutes", equipment: "barbell", sets: [mkSet(105, 5), mkSet(112.5, 5, true)] },
          { exerciseCode: "2330", exerciseName: "Cable Lat Pulldown Full Range Of Motion", bodyPart: "back", target: "lats", equipment: "cable", sets: [mkSet(55, 10), mkSet(60, 10, true)] },
          { exerciseCode: "0031", exerciseName: "Barbell Curl", bodyPart: "upper arms", target: "biceps", equipment: "barbell", sets: [mkSet(27.5, 10), mkSet(30, 9, true)] },
        ],
      },
      {
        offset: -1,
        dayName: "Wed — Legs & Core",
        durationMinutes: 55,
        entries: [
          { exerciseCode: "0043", exerciseName: "Barbell Full Squat", bodyPart: "upper legs", target: "quads", equipment: "barbell", sets: [mkSet(85, 8), mkSet(92.5, 6, true)] },
          { exerciseCode: "1459", exerciseName: "Dumbbell Romanian Deadlift", bodyPart: "upper legs", target: "hamstrings", equipment: "dumbbell", sets: [mkSet(25, 10), mkSet(27.5, 10, true)] },
        ],
      },
    ];

    for (const s of sessions) {
      const dt = daysOffset(s.offset);
      const totalVolumeKg = s.entries.reduce(
        (sum, entry) =>
          sum + entry.sets.reduce((stSum, st) => stSum + st.weightKg * st.reps, 0),
        0
      );
      const prsHit = s.entries.reduce(
        (sum, entry) => sum + entry.sets.filter((st) => st.isPR).length,
        0
      );

      await WorkoutLog.create({
        memberId: manpreet._id,
        dateKey: toDateKey(dt),
        workoutTitle: "Push / Pull / Legs (6-Day Split)",
        dayName: s.dayName,
        durationMinutes: s.durationMinutes,
        totalVolumeKg,
        prsHit,
        entries: s.entries,
        completedAt: dt,
      });
    }
  }
}
