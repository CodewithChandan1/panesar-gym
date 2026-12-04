import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { INITIAL_EXERCISES } from "@/data/exercises-catalog";
import { hydrateStarterPlan, STARTER_PLANS } from "@/data/starter-plans";
import { DietPlan, Exercise, WorkoutPlan } from "@/models";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "owner") {
      return NextResponse.json({ error: "Owner access required" }, { status: 403 });
    }

    await connectDB();
    const body = (await req.json()) as {
      type: "workout" | "diet" | "exercise" | "starter_workout";
      memberId?: string;
      starterId?: "ppl" | "upper_lower" | "full_body" | "five_by_five";
      workout?: {
        title: string;
        goal: string;
        days: Array<{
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
      diet?: {
        title: string;
        dailyCalories: number;
        proteinGrams: number;
        carbsGrams: number;
        fatsGrams: number;
        waterLiters: number;
        meals: Array<{
          time: string;
          name: string;
          items: string[];
          notes?: string;
        }>;
      };
      exercise?: {
        name: string;
        bodyPart: string;
        target: string;
        secondaryMuscles: string[];
        equipment: string;
        category: string;
        instructions: string[];
        tips?: string;
      };
    };

    if (body.type === "exercise" && body.exercise) {
      const code = `EX-${Date.now().toString().slice(-5)}`;
      const created = await Exercise.create({
        code,
        ...body.exercise,
      });
      return NextResponse.json({ ok: true, exercise: created }, { status: 201 });
    }

    if (!body.memberId) {
      return NextResponse.json({ error: "memberId is required" }, { status: 400 });
    }

    if (body.type === "starter_workout" && body.starterId) {
      const starter = STARTER_PLANS.find((s) => s.id === body.starterId);
      if (!starter) {
        return NextResponse.json({ error: "Starter template not found." }, { status: 400 });
      }
      const catalog = await Exercise.find().lean();
      const seeds =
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

      const hydrated = hydrateStarterPlan(starter, seeds);
      const saved = await WorkoutPlan.findOneAndUpdate(
        { memberId: body.memberId },
        {
          $set: {
            memberId: body.memberId,
            title: hydrated.title,
            goal: hydrated.goal,
            starterTemplate: hydrated.starterTemplate,
            assignedBy: session.name,
            days: hydrated.days,
          },
        },
        { upsert: true, new: true }
      );
      return NextResponse.json({ ok: true, workoutPlan: saved });
    }

    if (body.type === "workout" && body.workout) {
      const catalog = await Exercise.find().lean();
      const map = new Map(catalog.map((e) => [e.code, e]));

      const hydratedDays = body.workout.days.map((day) => ({
        weekday: day.weekday,
        dayName: day.dayName,
        focus: day.focus,
        isRestDay: Boolean(day.isRestDay),
        exercises: day.exercises
          .map((item) => {
            const ex = map.get(item.exerciseCode);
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
              sets: Number(item.sets) || 3,
              warmupSets: Number(item.warmupSets) || 0,
              reps: item.reps || "10-12",
              restSeconds: Number(item.restSeconds) || 75,
              supersetGroup: (item.supersetGroup || "").trim().toUpperCase(),
              notes: item.notes,
            };
          })
          .filter(Boolean),
      }));

      const saved = await WorkoutPlan.findOneAndUpdate(
        { memberId: body.memberId },
        {
          $set: {
            memberId: body.memberId,
            title: body.workout.title,
            goal: body.workout.goal,
            assignedBy: session.name,
            days: hydratedDays,
          },
        },
        { upsert: true, new: true }
      );

      return NextResponse.json({ ok: true, workoutPlan: saved });
    }

    if (body.type === "diet" && body.diet) {
      const saved = await DietPlan.findOneAndUpdate(
        { memberId: body.memberId },
        {
          $set: {
            memberId: body.memberId,
            ...body.diet,
            assignedBy: session.name,
          },
        },
        { upsert: true, new: true }
      );
      return NextResponse.json({ ok: true, dietPlan: saved });
    }

    return NextResponse.json({ error: "Invalid plan assignment payload" }, { status: 400 });
  } catch (error) {
    console.error("Assign plan error:", error);
    return NextResponse.json(
      { error: "Failed to save plan assignment." },
      { status: 500 }
    );
  }
}
