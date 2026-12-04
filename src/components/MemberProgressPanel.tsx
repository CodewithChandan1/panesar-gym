"use client";

import React, { useMemo, useState } from "react";
import {
  Barbell,
  CalendarBlank,
  DownloadSimple,
  Fire,
  Scales,
  TrendUp,
  Trophy,
  Warning,
} from "@phosphor-icons/react";
import { MuscleBodyMap } from "./MuscleBodyMap";
import { formatDateIN } from "@/lib/constants";

export interface ProgressPayload {
  stats: {
    workoutsThisWeek: number;
    workoutsThisMonth: number;
    totalWorkouts: number;
    weekStreak: number;
    totalVolumeKg: number;
    latestWeightKg: number | null;
    goalWeightKg: number | null;
    weightChangeKg: number;
  };
  weightHistory: Array<{ weightKg: number; recordedAt: string }>;
  muscleCoverage: Array<{
    bodyPart: string;
    trainedThisWeek: boolean;
    plannedThisWeek: boolean;
    lastTrainedDate: string | null;
    daysSinceTrained: number | null;
    needsAttention: boolean;
  }>;
  oneRmSeries: Array<{
    exerciseCode: string;
    exerciseName: string;
    points: Array<{
      dateKey: string;
      estimated1RM: number;
      topWeight: number;
      reps: number;
    }>;
  }>;
  lastPerformance: Record<string, { weightKg: number; reps: number; dateKey: string }>;
  bestRecords: Record<string, { maxWeight: number; max1RM: number; exerciseName: string }>;
  yearHeatmap: Array<{ dateKey: string; workouts: number; volumeKg: number }>;
  recentLogs: Array<{
    _id: string;
    dateKey: string;
    dayName: string;
    durationMinutes: number;
    totalVolumeKg: number;
    prsHit: number;
  }>;
}

export function MemberProgressPanel({
  progress,
  onGoToProfile,
}: {
  progress: ProgressPayload;
  onGoToProfile: () => void;
}) {
  const [selectedLiftCode, setSelectedLiftCode] = useState<string>(
    progress.oneRmSeries[0]?.exerciseCode || ""
  );

  const activeLift = useMemo(
    () =>
      progress.oneRmSeries.find((s) => s.exerciseCode === selectedLiftCode) ||
      progress.oneRmSeries[0] ||
      null,
    [progress.oneRmSeries, selectedLiftCode]
  );

  const neglectedMuscles = useMemo(
    () => progress.muscleCoverage.filter((m) => m.needsAttention),
    [progress.muscleCoverage]
  );

  const trainedThisWeekMuscles = useMemo(
    () =>
      progress.muscleCoverage
        .filter((m) => m.trainedThisWeek)
        .map((m) => m.bodyPart),
    [progress.muscleCoverage]
  );

  // Organize 365 heatmap days into 53 weekly columns (Sun..Sat)
  const heatmapWeeks = useMemo(() => {
    const weeks: Array<Array<{ dateKey: string; workouts: number; volumeKg: number } | null>> = [];
    let currentWeek: Array<{ dateKey: string; workouts: number; volumeKg: number } | null> = [];
    if (progress.yearHeatmap.length > 0) {
      const firstDayOfWeek = new Date(progress.yearHeatmap[0].dateKey).getDay();
      for (let pad = 0; pad < firstDayOfWeek; pad++) {
        currentWeek.push(null);
      }
    }
    for (const day of progress.yearHeatmap) {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      weeks.push(currentWeek);
    }
    return weeks;
  }, [progress.yearHeatmap]);

  function handleExportCsv() {
    const header = "Date,Day,Duration(min),Volume(kg),PRs Hit\n";
    const rows = progress.recentLogs
      .map(
        (l) =>
          `${l.dateKey},"${l.dayName.replace(/"/g, '""')}",${l.durationMinutes},${l.totalVolumeKg},${l.prsHit}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `panesar-gym-progress-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header + CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
            Performance Analytics
          </span>
          <h2 className="font-display text-2xl font-extrabold">
            Training Progress &amp; Personal Records
          </h2>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-full border border-[#B4F224]/40 bg-[#16161B] px-4 py-2 text-xs font-bold text-[#B4F224] hover:bg-[#B4F224] hover:text-[#0E0E11] transition"
        >
          <DownloadSimple size={15} weight="bold" />
          Export CSV
        </button>
      </div>
      {/* 1. Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-5">
          <div className="flex items-center justify-between text-[#9B9BA4]">
            <span className="text-xs">Workouts (Week / Month)</span>
            <CalendarBlank size={16} className="text-[#B4F224]" />
          </div>
          <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-black text-[#FFFFFF]">
            {progress.stats.workoutsThisWeek}{" "}
            <span className="text-base font-normal text-[#9B9BA4]">
              / {progress.stats.workoutsThisMonth}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#B4F224]/35 bg-[#16161B] p-5">
          <div className="flex items-center justify-between text-[#9B9BA4]">
            <span className="text-xs">Current Week Streak</span>
            <Fire size={16} weight="fill" className="text-[#B4F224]" />
          </div>
          <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-black text-[#B4F224]">
            {progress.stats.weekStreak}{" "}
            <span className="text-sm font-bold text-[#FFFFFF]">
              {progress.stats.weekStreak === 1 ? "week" : "weeks"}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-5">
          <div className="flex items-center justify-between text-[#9B9BA4]">
            <span className="text-xs">Total Volume Lifted</span>
            <Barbell size={16} className="text-[#B4F224]" />
          </div>
          <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-black text-[#FFFFFF]">
            {progress.stats.totalVolumeKg.toLocaleString("en-IN")}{" "}
            <span className="text-sm font-normal text-[#9B9BA4]">kg</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-5">
          <div className="flex items-center justify-between text-[#9B9BA4]">
            <span className="text-xs">Body Weight Change</span>
            <Scales size={16} className="text-[#B4F224]" />
          </div>
          <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-black text-[#B4F224]">
            {progress.stats.weightChangeKg > 0 ? "+" : ""}
            {progress.stats.weightChangeKg} kg
          </p>
          <p className="text-[11px] text-[#9B9BA4] mt-0.5">
            Current: {progress.stats.latestWeightKg ?? "—"} kg • Goal:{" "}
            {progress.stats.goalWeightKg ?? "Set in Profile"}
          </p>
        </div>
      </div>

      {/* 2. Body-Weight Goal Chart + Muscle Coverage Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Body Weight Chart */}
        <div className="lg:col-span-6 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-extrabold">
                Body Weight vs Goal
              </h3>
              <p className="text-xs text-[#9B9BA4]">
                Automatically updated whenever you log weight in My Profile
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToProfile}
              className="rounded-full border border-[#B4F224]/40 px-3.5 py-1.5 text-xs font-bold text-[#B4F224]"
            >
              Update Weight
            </button>
          </div>

          {progress.weightHistory.length < 2 ? (
            <div className="rounded-2xl bg-[#0E0E11] p-6 text-center text-xs text-[#9B9BA4]">
              Log your weight in My Profile across 2+ check-ins to plot your body-weight trend
              against your goal.
            </div>
          ) : (
            <WeightGoalSvgChart
              history={progress.weightHistory}
              goalKg={progress.stats.goalWeightKg}
            />
          )}
        </div>

        {/* Muscle Coverage & 7+ Day Recovery Warning */}
        <div className="lg:col-span-6 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
          <div>
            <h3 className="font-display text-xl font-extrabold">
              Weekly Muscle Coverage
            </h3>
            <p className="text-xs text-[#9B9BA4]">
              Highlighted muscles trained this week from your workout logs
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 rounded-2xl bg-[#0E0E11] p-3">
              <MuscleBodyMap highlightedMuscles={trainedThisWeekMuscles} compact />
            </div>

            <div className="sm:col-span-7 space-y-2">
              {progress.muscleCoverage.map((mc) => (
                <div
                  key={mc.bodyPart}
                  className="flex items-center justify-between rounded-xl bg-[#0E0E11] px-3 py-2 text-xs"
                >
                  <span className="font-semibold capitalize text-[#FFFFFF]">
                    {mc.bodyPart}
                  </span>
                  {mc.trainedThisWeek ? (
                    <span className="rounded-full bg-[#B4F224]/15 px-2.5 py-0.5 font-bold text-[#B4F224]">
                      Trained
                    </span>
                  ) : mc.daysSinceTrained !== null ? (
                    <span className="font-mono-num text-[#9B9BA4]">
                      {mc.daysSinceTrained}d ago
                    </span>
                  ) : (
                    <span className="text-[#9B9BA4]">Not logged</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {neglectedMuscles.length > 0 && (
            <div className="rounded-2xl border border-[#B4F224]/35 bg-[#0E0E11] p-4 flex items-start gap-3">
              <Warning size={18} weight="fill" className="text-[#B4F224] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-[#B4F224]">
                  Gentle Recovery &amp; Balance Note (7+ Days Untrained)
                </p>
                <p className="text-[#9B9BA4] mt-1 capitalize">
                  Not logged in the last 7 days:{" "}
                  <strong className="text-[#FFFFFF]">
                    {neglectedMuscles.map((m) => m.bodyPart).join(", ")}
                  </strong>
                  . Consider adding a set or conditioning finisher in your next session.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Estimated 1RM Progress (@finegym/fitness-calc calculateOneRepMax) */}
      <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendUp size={18} className="text-[#B4F224]" weight="bold" />
              <h3 className="font-display text-xl font-extrabold">
                Estimated 1RM Strength Progression
              </h3>
            </div>
            <p className="text-xs text-[#9B9BA4] mt-0.5">
              Calculated via @finegym/fitness-calc (calculateOneRepMax) from your logged sets
            </p>
          </div>
        </div>

        {progress.oneRmSeries.length === 0 ? (
          <p className="text-xs text-[#9B9BA4] py-4">
            Log barbell or dumbbell lifts to view your estimated 1RM progression curves.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {progress.oneRmSeries.slice(0, 8).map((lift) => {
                const latest = lift.points[lift.points.length - 1];
                const active = activeLift?.exerciseCode === lift.exerciseCode;
                return (
                  <button
                    key={lift.exerciseCode}
                    type="button"
                    onClick={() => setSelectedLiftCode(lift.exerciseCode)}
                    className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                      active
                        ? "bg-[#B4F224] text-[#0E0E11]"
                        : "bg-[#0E0E11] border border-[#9B9BA4]/20 text-[#9B9BA4] hover:text-[#FFFFFF]"
                    }`}
                  >
                    {lift.exerciseName} ({latest.estimated1RM} kg)
                  </button>
                );
              })}
            </div>

            {activeLift && (
              <div className="rounded-2xl border border-[#9B9BA4]/15 bg-[#0E0E11] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase text-[#9B9BA4]">
                      {activeLift.exerciseName}
                    </p>
                    <p className="font-mono-num text-3xl font-black text-[#B4F224]">
                      {activeLift.points[activeLift.points.length - 1].estimated1RM} kg{" "}
                      <span className="text-xs font-normal text-[#9B9BA4]">
                        est. 1RM
                      </span>
                      {progress.stats.latestWeightKg ? (
                        <span className="ml-2 rounded-full bg-[#16161B] border border-[#B4F224]/30 px-2.5 py-0.5 text-xs font-bold text-[#FFFFFF]">
                          {(
                            activeLift.points[activeLift.points.length - 1].estimated1RM /
                            progress.stats.latestWeightKg
                          ).toFixed(2)}
                          × BW
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <div className="text-right text-xs text-[#9B9BA4]">
                    <p className="inline-flex items-center gap-1 text-[#FFFFFF] font-bold">
                      <Trophy size={14} weight="fill" className="text-[#B4F224]" />
                      Best Set:{" "}
                      {progress.bestRecords[activeLift.exerciseCode]?.maxWeight ?? "—"} kg
                    </p>
                    <p className="mt-0.5">
                      Sessions logged: {activeLift.points.length}
                    </p>
                  </div>
                </div>

                <OneRmSvgLineChart points={activeLift.points} />
              </div>
            )}
          </>
        )}
      </div>

      {/* 4. Year Activity Heatmap (365-Day GitHub Graph) */}
      <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-extrabold">
              365-Day Workout Activity Heatmap
            </h3>
            <p className="text-xs text-[#9B9BA4]">
              {progress.stats.totalWorkouts} total sessions logged over the past year
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-[#9B9BA4]">
            <span>Rest</span>
            <span className="h-3 w-3 rounded-[3px] bg-[#0E0E11] border border-[#9B9BA4]/20" />
            <span className="h-3 w-3 rounded-[3px] bg-[#B4F224]/45" />
            <span className="h-3 w-3 rounded-[3px] bg-[#B4F224]" />
            <span>Heavy</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="inline-flex gap-1">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((day, dIdx) => {
                  if (!day) {
                    return <div key={`pad-${dIdx}`} className="h-3 w-3" />;
                  }
                  const bgClass =
                    day.workouts === 0
                      ? "bg-[#0E0E11] border border-[#9B9BA4]/15"
                      : day.volumeKg > 3500
                        ? "bg-[#B4F224]"
                        : "bg-[#B4F224]/55";
                  return (
                    <div
                      key={day.dateKey}
                      title={`${day.dateKey}: ${day.workouts} workout(s), ${day.volumeKg} kg volume`}
                      className={`h-3 w-3 rounded-[3px] ${bgClass}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function WeightGoalSvgChart({
  history,
  goalKg,
}: {
  history: Array<{ weightKg: number; recordedAt: string }>;
  goalKg: number | null;
}) {
  const width = 420;
  const height = 150;
  const pad = 20;

  const weights = history.map((h) => h.weightKg);
  if (goalKg) weights.push(goalKg);
  const minW = Math.min(...weights) - 1.5;
  const maxW = Math.max(...weights) + 1.5;
  const span = Math.max(1, maxW - minW);

  const toX = (idx: number) =>
    pad + (idx / Math.max(1, history.length - 1)) * (width - pad * 2);
  const toY = (w: number) =>
    height - pad - ((w - minW) / span) * (height - pad * 2);

  const polyPoints = history
    .map((pt, i) => `${toX(i).toFixed(1)},${toY(pt.weightKg).toFixed(1)}`)
    .join(" ");

  return (
    <div className="rounded-2xl bg-[#0E0E11] p-4 space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40">
        {goalKg !== null && (
          <>
            <line
              x1={pad}
              x2={width - pad}
              y1={toY(goalKg)}
              y2={toY(goalKg)}
              stroke="#9B9BA4"
              strokeDasharray="4 4"
              strokeWidth="1.2"
            />
            <text
              x={width - pad}
              y={toY(goalKg) - 5}
              textAnchor="end"
              fill="#9B9BA4"
              fontSize="10"
            >
              Goal: {goalKg} kg
            </text>
          </>
        )}
        <polyline
          fill="none"
          stroke="#B4F224"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyPoints}
        />
        {history.map((pt, i) => (
          <circle
            key={`${pt.recordedAt}-${i}`}
            cx={toX(i)}
            cy={toY(pt.weightKg)}
            r="4"
            fill="#0E0E11"
            stroke="#B4F224"
            strokeWidth="2.2"
          />
        ))}
      </svg>
      <div className="flex justify-between text-[11px] font-mono-num text-[#9B9BA4]">
        <span>
          Start: {history[0].weightKg} kg ({formatDateIN(history[0].recordedAt)})
        </span>
        <span className="text-[#B4F224] font-bold">
          Latest: {history[history.length - 1].weightKg} kg
        </span>
      </div>
    </div>
  );
}

function OneRmSvgLineChart({
  points,
}: {
  points: Array<{ dateKey: string; estimated1RM: number; topWeight: number; reps: number }>;
}) {
  const width = 520;
  const height = 140;
  const pad = 22;

  const vals = points.map((p) => p.estimated1RM);
  const minV = Math.min(...vals) - 3;
  const maxV = Math.max(...vals) + 3;
  const span = Math.max(1, maxV - minV);

  const toX = (i: number) =>
    points.length === 1
      ? width / 2
      : pad + (i / (points.length - 1)) * (width - pad * 2);
  const toY = (v: number) =>
    height - pad - ((v - minV) / span) * (height - pad * 2);

  const line = points
    .map((pt, i) => `${toX(i).toFixed(1)},${toY(pt.estimated1RM).toFixed(1)}`)
    .join(" ");

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36">
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#B4F224"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={line}
          />
        )}
        {points.map((pt, i) => (
          <g key={`${pt.dateKey}-${i}`}>
            <circle
              cx={toX(i)}
              cy={toY(pt.estimated1RM)}
              r="4.5"
              fill="#0E0E11"
              stroke="#B4F224"
              strokeWidth="2.4"
            />
            <text
              x={toX(i)}
              y={toY(pt.estimated1RM) - 9}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="bold"
            >
              {pt.estimated1RM}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap gap-2">
        {points.map((pt, i) => (
          <span
            key={`${pt.dateKey}-chip-${i}`}
            className="rounded-lg bg-[#16161B] px-2.5 py-1 font-mono-num text-[11px] text-[#9B9BA4]"
          >
            {pt.dateKey}: <strong className="text-[#FFFFFF]">{pt.topWeight}×{pt.reps}</strong> (1RM {pt.estimated1RM}kg)
          </span>
        ))}
      </div>
    </div>
  );
}
