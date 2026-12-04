import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { Exercise } from "@/models";

export async function GET(req: Request) {
  try {
    await connectDB();
    await ensureSeeded();

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    const bodyPart = (url.searchParams.get("bodyPart") || "").trim().toLowerCase();
    const target = (url.searchParams.get("target") || "").trim().toLowerCase();
    const equipment = (url.searchParams.get("equipment") || "").trim().toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(12, Number(url.searchParams.get("limit") || 36)));

    const filter: Record<string, unknown> = {};
    if (bodyPart && bodyPart !== "all") {
      filter.bodyPart = bodyPart;
    }
    if (target && target !== "all") {
      filter.target = target;
    }
    if (equipment && equipment !== "all") {
      filter.equipment = equipment;
    }
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { name: regex },
        { target: regex },
        { bodyPart: regex },
        { equipment: regex },
        { secondaryMuscles: regex },
      ];
    }

    const [totalCatalogue, matchedCount, exercises, bodyParts, equipments, targets] =
      await Promise.all([
        Exercise.countDocuments(),
        Exercise.countDocuments(filter),
        Exercise.find(filter)
          .sort({ code: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Exercise.distinct("bodyPart"),
        Exercise.distinct("equipment"),
        Exercise.distinct("target", bodyPart && bodyPart !== "all" ? { bodyPart } : {}),
      ]);

    return NextResponse.json({
      total: totalCatalogue,
      count: matchedCount,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(matchedCount / limit)),
      facets: {
        bodyParts: bodyParts.sort(),
        equipments: equipments.sort(),
        targets: targets.sort(),
      },
      exercises,
    });
  } catch (error) {
    console.error("Exercises fetch error:", error);
    return NextResponse.json(
      { error: "Unable to load exercise library." },
      { status: 500 }
    );
  }
}
