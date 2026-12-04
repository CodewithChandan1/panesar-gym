import { NextResponse } from "next/server";
import { calculateOneRepMax } from "@finegym/fitness-calc";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { WorkoutLog, WorkoutPlan } from "@/models";

const ALL_MUSCLE_GROUPS = [
  "chest",
  "back",
  "shoulders",
  "upper legs",
  "lower legs",
  "upper arms",
  "lower arms",
  "waist",
  "cardio",
];

function startOfWeekMonday(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    await ensureSeeded();

    const logs = await WorkoutLog.find({ memberId: user._id })
      .sort({ completedAt: -1 })
      .lean();

    const workoutPlan = await WorkoutPlan.findOne({ memberId: user._id }).lean();

    const now = new Date();
    const weekStart = startOfWeekMonday(now);
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    const workoutsThisWeek = logs.filter(
      (l) => new Date(l.completedAt) >= weekStart
    ).length;

    const workoutsThisMonth = logs.filter((l) =>
      l.dateKey.startsWith(monthPrefix)
    ).length;

    const totalVolumeKg = Math.round(
      logs.reduce((sum, l) => sum + (l.totalVolumeKg || 0), 0)
    );

    // Current week streak: consecutive weeks (including current week, or ending last week) with >= 1 workout
    const weekBuckets = new Set(
      logs.map((l) => startOfWeekMonday(new Date(l.completedAt)).toISOString().slice(0, 10))
    );
    let weekStreak = 0;
    const cursor = new Date(weekStart);
    if (!weekBuckets.has(cursor.toISOString().slice(0, 10))) {
      cursor.setDate(cursor.getDate() - 7);
    }
    while (weekBuckets.has(cursor.toISOString().slice(0, 10))) {
      weekStreak++;
      cursor.setDate(cursor.getDate() - 7);
    }

    // Last performance + All-time PRs + 1RM history per exercise
    const lastPerformance: Record<
      string,
      { weightKg: number; reps: number; dateKey: string }
    > = {};
    const bestRecords: Record<
      string,
      { maxWeight: number; max1RM: number; exerciseName: string }
    > = {};
    const oneRmHistoryMap = new Map<
      string,
      {
        exerciseCode: string;
        exerciseName: string;
        points: Array<{ dateKey: string; estimated1RM: number; topWeight: number; reps: number }>;
      }
    >();

    // Track last trained date per bodyPart
    const lastTrainedBodyPart = new Map<string, Date>();
    const trainedThisWeek = new Set<string>();

    // Iterate chronological oldest -> newest for 1RM progression, newest -> oldest handled safely
    const chronological = [...logs].reverse();
    for (const log of chronological) {
      const logDate = new Date(log.completedAt);
      for (const entry of log.entries) {
        if (logDate >= weekStart) {
          trainedThisWeek.add(entry.bodyPart.toLowerCase());
        }
        const bp = entry.bodyPart.toLowerCase();
        const prevBpDate = lastTrainedBodyPart.get(bp);
        if (!prevBpDate || logDate > prevBpDate) {
          lastTrainedBodyPart.set(bp, logDate);
        }

        const workingSets = entry.sets.filter((s) => !s.isWarmup && s.reps > 0);
        if (workingSets.length === 0) continue;

        let bestSession1RM = 0;
        let topSet = workingSets[0];

        for (const st of workingSets) {
          const orm =
            st.estimated1RM && st.estimated1RM > 0
              ? st.estimated1RM
              : st.weightKg > 0
                ? Number(calculateOneRepMax(st.weightKg, Math.min(20, st.reps), "epley").oneRepMax.toFixed(1))
                : 0;

          if (orm > bestSession1RM) {
            bestSession1RM = orm;
            topSet = st;
          }

          const curRec = bestRecords[entry.exerciseCode];
          if (!curRec) {
            bestRecords[entry.exerciseCode] = {
              maxWeight: st.weightKg,
              max1RM: orm,
              exerciseName: entry.exerciseName,
            };
          } else {
            curRec.maxWeight = Math.max(curRec.maxWeight, st.weightKg);
            curRec.max1RM = Math.max(curRec.max1RM, orm);
          }
        }

        lastPerformance[entry.exerciseCode] = {
          weightKg: topSet.weightKg,
          reps: topSet.reps,
          dateKey: log.dateKey,
        };

        if (bestSession1RM > 0) {
          if (!oneRmHistoryMap.has(entry.exerciseCode)) {
            oneRmHistoryMap.set(entry.exerciseCode, {
              exerciseCode: entry.exerciseCode,
              exerciseName: entry.exerciseName,
              points: [],
            });
          }
          oneRmHistoryMap.get(entry.exerciseCode)!.points.push({
            dateKey: log.dateKey,
            estimated1RM: bestSession1RM,
            topWeight: topSet.weightKg,
            reps: topSet.reps,
          });
        }
      }
    }

    // Planned muscles this week from WorkoutPlan
    const plannedThisWeek = new Set<string>();
    if (workoutPlan) {
      for (const day of workoutPlan.days) {
        if (!day.isRestDay) {
          for (const ex of day.exercises || []) {
            plannedThisWeek.add(ex.bodyPart.toLowerCase());
          }
        }
      }
    }

    const muscleCoverage = ALL_MUSCLE_GROUPS.map((bp) => {
      const lastDate = lastTrainedBodyPart.get(bp) || null;
      const daysSince = lastDate
        ? Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))
        : null;
      return {
        bodyPart: bp,
        trainedThisWeek: trainedThisWeek.has(bp),
        plannedThisWeek: plannedThisWeek.has(bp),
        lastTrainedDate: lastDate ? lastDate.toISOString() : null,
        daysSinceTrained: daysSince,
        needsAttention: daysSince === null || daysSince >= 7,
      };
    });

    // Year activity heatmap (past 365 days)
    const heatmapCounts = new Map<string, { workouts: number; volumeKg: number }>();
    for (const log of logs) {
      const prev = heatmapCounts.get(log.dateKey) || { workouts: 0, volumeKg: 0 };
      heatmapCounts.set(log.dateKey, {
        workouts: prev.workouts + 1,
        volumeKg: prev.volumeKg + (log.totalVolumeKg || 0),
      });
    }

    const yearHeatmap: Array<{ dateKey: string; workouts: number; volumeKg: number }> = [];
    for (let i = 364; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const info = heatmapCounts.get(key) || { workouts: 0, volumeKg: 0 };
      yearHeatmap.push({ dateKey: key, ...info });
    }

    // Weight history & change
    const weightHistory = (user.weightHistory || []).map((w) => ({
      weightKg: w.weightKg,
      recordedAt: new Date(w.recordedAt).toISOString(),
    }));
    if (weightHistory.length === 0 && user.weightKg) {
      weightHistory.push({
        weightKg: user.weightKg,
        recordedAt: new Date(user.createdAt).toISOString(),
      });
    }

    const startWeight = weightHistory[0]?.weightKg ?? user.weightKg ?? null;
    const latestWeight =
      weightHistory[weightHistory.length - 1]?.weightKg ?? user.weightKg ?? null;
    const weightChangeKg =
      startWeight !== null && latestWeight !== null
        ? Number((latestWeight - startWeight).toFixed(1))
        : 0;

    return NextResponse.json({
      stats: {
        workoutsThisWeek,
        workoutsThisMonth,
        totalWorkouts: logs.length,
        weekStreak,
        totalVolumeKg,
        latestWeightKg: latestWeight,
        goalWeightKg: user.goalWeightKg ?? null,
        weightChangeKg,
      },
      weightHistory,
      muscleCoverage,
      oneRmSeries: Array.from(oneRmHistoryMap.values()).sort(
        (a, b) => b.points.length - a.points.length
      ),
      lastPerformance,
      bestRecords,
      yearHeatmap,
      recentLogs: logs.slice(0, 15),
    });
  } catch (error) {
    console.error("Workout logs GET error:", error);
    return NextResponse.json(
      { error: "Unable to load workout progress." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const body = (await req.json()) as {
      workoutTitle?: string;
      dayName?: string;
      durationMinutes?: number;
      entries?: Array<{
        exerciseCode: string;
        exerciseName: string;
        bodyPart: string;
        target: string;
        equipment: string;
        sets: Array<{
          weightKg: number;
          reps: number;
          isWarmup?: boolean;
        }>;
      }>;
    };

    const entries = (body.entries || []).filter(
      (e) => e.sets && e.sets.some((s) => Number(s.reps) > 0)
    );
    if (entries.length === 0) {
      return NextResponse.json(
        { error: "Log at least one completed set before finishing workout." },
        { status: 400 }
      );
    }

    // Load prior logs to detect automatic PRs (best weight OR best estimated 1RM)
    const pastLogs = await WorkoutLog.find({ memberId: user._id }).lean();
    const prevBestWeight = new Map<string, number>();
    const prevBest1RM = new Map<string, number>();

    for (const pl of pastLogs) {
      for (const pe of pl.entries) {
        for (const ps of pe.sets) {
          if (ps.isWarmup || ps.reps <= 0) continue;
          const prevW = prevBestWeight.get(pe.exerciseCode) || 0;
          if (ps.weightKg > prevW) prevBestWeight.set(pe.exerciseCode, ps.weightKg);

          const orm =
            ps.estimated1RM ||
            (ps.weightKg > 0
              ? calculateOneRepMax(ps.weightKg, Math.min(20, ps.reps), "epley").oneRepMax
              : 0);
          const prevO = prevBest1RM.get(pe.exerciseCode) || 0;
          if (orm > prevO) prevBest1RM.set(pe.exerciseCode, orm);
        }
      }
    }

    let totalVolumeKg = 0;
    let prsHit = 0;
    const prHighlights: Array<{
      exerciseName: string;
      weightKg: number;
      reps: number;
      estimated1RM: number;
    }> = [];

    const processedEntries = entries.map((entry) => {
      let bestW = prevBestWeight.get(entry.exerciseCode) || 0;
      let bestO = prevBest1RM.get(entry.exerciseCode) || 0;

      const processedSets = entry.sets
        .filter((s) => Number(s.reps) > 0)
        .map((s) => {
          const w = Math.max(0, Number(s.weightKg) || 0);
          const r = Math.max(1, Number(s.reps) || 1);
          const isWarmup = Boolean(s.isWarmup);
          const est1RM =
            w > 0
              ? Number(calculateOneRepMax(w, Math.min(20, r), "epley").oneRepMax.toFixed(1))
              : 0;

          if (!isWarmup) {
            totalVolumeKg += w * r;
          }

          let isPR = false;
          if (!isWarmup && w > 0 && (w > bestW || est1RM > bestO)) {
            isPR = true;
            prsHit++;
            bestW = Math.max(bestW, w);
            bestO = Math.max(bestO, est1RM);
            prHighlights.push({
              exerciseName: entry.exerciseName,
              weightKg: w,
              reps: r,
              estimated1RM: est1RM,
            });
          }

          return {
            weightKg: w,
            reps: r,
            isWarmup,
            isPR,
            estimated1RM: est1RM,
          };
        });

      return {
        exerciseCode: entry.exerciseCode,
        exerciseName: entry.exerciseName,
        bodyPart: entry.bodyPart,
        target: entry.target,
        equipment: entry.equipment,
        sets: processedSets,
      };
    });

    const now = new Date();
    const created = await WorkoutLog.create({
      memberId: user._id,
      dateKey: now.toISOString().slice(0, 10),
      workoutTitle: body.workoutTitle || "Panesar Gym Workout",
      dayName: body.dayName || "Guided Session",
      durationMinutes: Math.max(5, Number(body.durationMinutes) || 45),
      totalVolumeKg: Math.round(totalVolumeKg),
      prsHit,
      entries: processedEntries,
      completedAt: now,
    });

    return NextResponse.json(
      {
        ok: true,
        log: created,
        prsHit,
        prHighlights,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Save workout log error:", error);
    return NextResponse.json(
      { error: "Unable to save workout log." },
      { status: 500 }
    );
  }
}
