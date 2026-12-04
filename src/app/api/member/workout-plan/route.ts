import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { INITIAL_EXERCISES } from "@/data/exercises-catalog";
import { hydrateStarterPlan, STARTER_PLANS } from "@/data/starter-plans";
import { Exercise, WorkoutPlan } from "@/models";

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    await ensureSeeded();

    const body = (await req.json()) as {
      starterId?: "ppl" | "upper_lower" | "full_body" | "five_by_five";
      title?: string;
      goal?: string;
      days?: Array<{
        weekday?: string;
        dayName: string;
        focus: string;
        isRestDay?: boolean;
        exercises: Array<{
          exerciseCode: string;
          sets: number;
          warmupSets?: number;
          reps: string;
          restSeconds?: number;
          supersetGroup?: string;
          notes?: string;
        }>;
      }>;
    };

    const catalog = await Exercise.find().lean();
    const catalogSeeds =
      catalog.length > 0
        ? catalog.map((e) => ({
            code: e.code,
            name: e.name,
            bodyPart: e.bodyPart,
            target: e.target,
            secondaryMuscles: e.secondaryMuscles,
            equipment: e.equipment,
            category: e.category,
            instructions: e.instructions,
            tips: e.tips || "",
            mediaUrl: e.mediaUrl || "",
          }))
        : INITIAL_EXERCISES;

    if (body.starterId) {
      const starter = STARTER_PLANS.find((s) => s.id === body.starterId);
      if (!starter) {
        return NextResponse.json(
          { error: "Starter plan not found." },
          { status: 400 }
        );
      }
      const hydrated = hydrateStarterPlan(starter, catalogSeeds);
      const saved = await WorkoutPlan.findOneAndUpdate(
        { memberId: user._id },
        {
          $set: {
            memberId: user._id,
            title: hydrated.title,
            goal: hydrated.goal,
            starterTemplate: hydrated.starterTemplate,
            assignedBy: `Self-Selected (${user.name})`,
            days: hydrated.days,
          },
        },
        { upsert: true, new: true }
      );
      return NextResponse.json({ ok: true, workoutPlan: saved });
    }

    if (Array.isArray(body.days)) {
      const byCode = new Map(catalogSeeds.map((e) => [e.code, e]));
      const hydratedDays = body.days.map((d) => ({
        weekday: d.weekday,
        dayName: d.dayName,
        focus: d.focus || "custom",
        isRestDay: Boolean(d.isRestDay),
        exercises: (d.exercises || [])
          .map((item) => {
            const ex = byCode.get(item.exerciseCode);
            if (!ex) return null;
            return {
              exerciseCode: ex.code,
              name: ex.name,
              bodyPart: ex.bodyPart,
              target: ex.target,
              secondaryMuscles: ex.secondaryMuscles,
              equipment: ex.equipment,
              category: ex.category,
              instructions: ex.instructions,
              mediaUrl: ex.mediaUrl || "",
              sets: Math.max(1, Number(item.sets) || 3),
              warmupSets: Math.max(0, Number(item.warmupSets) || 0),
              reps: item.reps || "10-12",
              restSeconds: Math.max(15, Number(item.restSeconds) || 75),
              supersetGroup: (item.supersetGroup || "").trim().toUpperCase(),
              notes: item.notes || "",
            };
          })
          .filter(Boolean),
      }));

      const saved = await WorkoutPlan.findOneAndUpdate(
        { memberId: user._id },
        {
          $set: {
            memberId: user._id,
            title: (body.title || "My Custom Weekly Split").trim(),
            goal: (body.goal || "Strength & Conditioning").trim(),
            assignedBy: user.name,
            days: hydratedDays,
          },
        },
        { upsert: true, new: true }
      );
      return NextResponse.json({ ok: true, workoutPlan: saved });
    }

    return NextResponse.json({ error: "Invalid workout plan payload." }, { status: 400 });
  } catch (error) {
    console.error("Save member workout plan error:", error);
    return NextResponse.json(
      { error: "Unable to save workout plan." },
      { status: 500 }
    );
  }
}
