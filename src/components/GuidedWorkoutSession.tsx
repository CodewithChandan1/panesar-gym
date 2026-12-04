"use client";

import React, { useEffect, useMemo, useState } from "react";
import { calculateOneRepMax } from "@finegym/fitness-calc";
import {
  Barbell,
  Check,
  Clock,
  Fire,
  LinkSimple,
  Minus,
  Plus,
  SkipForward,
  Trophy,
  X,
} from "@phosphor-icons/react";
import { BarbellPlateCalculator } from "./BarbellPlateCalculator";
import { ExerciseMedia } from "./ExerciseMedia";

export interface SessionPlanExercise {
  exerciseCode: string;
  name: string;
  bodyPart: string;
  target: string;
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  instructions: string[];
  mediaUrl?: string;
  sets: number;
  warmupSets?: number;
  reps: string;
  restSeconds: number;
  supersetGroup?: string;
  notes?: string;
}

interface EditableSet {
  id: string;
  isWarmup: boolean;
  weightKg: number;
  reps: number;
  completed: boolean;
}

interface EditableExerciseSession {
  exerciseCode: string;
  exerciseName: string;
  bodyPart: string;
  target: string;
  equipment: string;
  mediaUrl?: string;
  restSeconds: number;
  supersetGroup: string;
  sets: EditableSet[];
}

export function GuidedWorkoutSession({
  workoutTitle,
  dayName,
  exercises,
  lastPerformance,
  bestRecords,
  onClose,
  onSaved,
}: {
  workoutTitle: string;
  dayName: string;
  exercises: SessionPlanExercise[];
  lastPerformance: Record<string, { weightKg: number; reps: number; dateKey: string }>;
  bestRecords: Record<string, { maxWeight: number; max1RM: number; exerciseName: string }>;
  onClose: () => void;
  onSaved: (summary: { prsHit: number; totalVolumeKg: number }) => void;
}) {
  const [startedAt] = useState<number>(() => Date.now());
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  // Rest timer
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const [restExerciseName, setRestExerciseName] = useState<string>("");

  // Plate calculator & active exercise highlight
  const [plateCalcWeight, setPlateCalcWeight] = useState<number | null>(null);
  const [activeExIdx, setActiveExIdx] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [sessionEntries, setSessionEntries] = useState<EditableExerciseSession[]>(
    () =>
      exercises.map((ex, eIdx) => {
        const prev = lastPerformance[ex.exerciseCode];
        const defaultWeight = prev?.weightKg ?? (ex.equipment === "bodyweight" ? 0 : 20);
        const targetRepsParsed = parseInt(ex.reps, 10);
        const defaultReps = prev?.reps ?? (Number.isNaN(targetRepsParsed) ? 10 : targetRepsParsed);

        const warmupCount = ex.warmupSets || 0;
        const workingCount = Math.max(1, ex.sets || 3);
        const sets: EditableSet[] = [];

        for (let w = 0; w < warmupCount; w++) {
          const factor = warmupCount === 1 ? 0.5 : w === 0 ? 0.45 : 0.7;
          sets.push({
            id: `w-${eIdx}-${w}`,
            isWarmup: true,
            weightKg: Math.round((defaultWeight * factor) / 2.5) * 2.5,
            reps: 8,
            completed: false,
          });
        }
        for (let s = 0; s < workingCount; s++) {
          sets.push({
            id: `s-${eIdx}-${s}`,
            isWarmup: false,
            weightKg: defaultWeight,
            reps: defaultReps,
            completed: false,
          });
        }

        return {
          exerciseCode: ex.exerciseCode,
          exerciseName: ex.name,
          bodyPart: ex.bodyPart,
          target: ex.target,
          equipment: ex.equipment,
          mediaUrl: ex.mediaUrl || "",
          restSeconds: ex.restSeconds || 75,
          supersetGroup: ex.supersetGroup || "",
          sets,
        };
      })
  );

  // Elapsed workout clock
  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  // Rest timer countdown
  useEffect(() => {
    if (restRemaining <= 0) return;
    const id = setInterval(() => {
      setRestRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [restRemaining]);

  const liveSummary = useMemo(() => {
    let completedSets = 0;
    let totalVolume = 0;
    let livePRs = 0;

    for (const entry of sessionEntries) {
      const rec = bestRecords[entry.exerciseCode];
      for (const st of entry.sets) {
        if (!st.completed) continue;
        completedSets++;
        if (!st.isWarmup) {
          totalVolume += st.weightKg * st.reps;
          if (st.weightKg > 0 && st.reps > 0) {
            const orm = calculateOneRepMax(
              st.weightKg,
              Math.min(20, st.reps),
              "epley"
            ).oneRepMax;
            if (!rec || st.weightKg > rec.maxWeight || orm > rec.max1RM) {
              livePRs++;
            }
          }
        }
      }
    }
    return { completedSets, totalVolume: Math.round(totalVolume), livePRs };
  }, [sessionEntries, bestRecords]);

  function toggleSetCompleted(eIdx: number, sIdx: number) {
    setActiveExIdx(eIdx);
    setSessionEntries((prev) => {
      const next = [...prev];
      const entry = { ...next[eIdx] };
      const sets = [...entry.sets];
      const targetSet = { ...sets[sIdx], completed: !sets[sIdx].completed };
      sets[sIdx] = targetSet;
      entry.sets = sets;
      next[eIdx] = entry;

      if (targetSet.completed) {
        setRestRemaining(entry.restSeconds);
        setRestExerciseName(entry.exerciseName);
      }
      return next;
    });
  }

  function updateSetField(
    eIdx: number,
    sIdx: number,
    field: "weightKg" | "reps",
    val: number
  ) {
    setSessionEntries((prev) => {
      const next = [...prev];
      const entry = { ...next[eIdx] };
      const sets = [...entry.sets];
      sets[sIdx] = { ...sets[sIdx], [field]: Math.max(0, val) };
      entry.sets = sets;
      next[eIdx] = entry;
      return next;
    });
  }

  function addWorkingSet(eIdx: number) {
    setSessionEntries((prev) => {
      const next = [...prev];
      const entry = { ...next[eIdx] };
      const last = entry.sets[entry.sets.length - 1];
      entry.sets = [
        ...entry.sets,
        {
          id: `extra-${eIdx}-${Date.now()}`,
          isWarmup: false,
          weightKg: last?.weightKg ?? 20,
          reps: last?.reps ?? 10,
          completed: false,
        },
      ];
      next[eIdx] = entry;
      return next;
    });
  }

  async function handleFinishWorkout() {
    setError("");
    const payloadEntries = sessionEntries
      .map((entry) => ({
        exerciseCode: entry.exerciseCode,
        exerciseName: entry.exerciseName,
        bodyPart: entry.bodyPart,
        target: entry.target,
        equipment: entry.equipment,
        sets: entry.sets
          .filter((s) => s.completed && s.reps > 0)
          .map((s) => ({
            weightKg: s.weightKg,
            reps: s.reps,
            isWarmup: s.isWarmup,
          })),
      }))
      .filter((e) => e.sets.length > 0);

    if (payloadEntries.length === 0) {
      setError("Check off at least one completed set to save your workout.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/member/workout-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workoutTitle,
          dayName,
          durationMinutes: Math.max(5, Math.round(elapsedSec / 60)),
          entries: payloadEntries,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        prsHit?: number;
        log?: { totalVolumeKg: number };
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "Unable to save workout log.");
      } else {
        onSaved({
          prsHit: json.prsHit || 0,
          totalVolumeKg: json.log?.totalVolumeKg || liveSummary.totalVolume,
        });
      }
    } finally {
      setSaving(false);
    }
  }

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const ss = String(elapsedSec % 60).padStart(2, "0");

  return (
    <div className="space-y-5">
      {/* Top Guided Session Header */}
      <div className="rounded-3xl border border-[#B4F224]/45 bg-[#16161B] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B4F224] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0E0E11]">
            <Fire size={12} weight="fill" /> Live Guided Session
          </span>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold">
            {dayName}
          </h2>
          <p className="text-xs text-[#9B9BA4] mt-1">
            Check off sets as you complete them to trigger your rest timer and PR detection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-2xl bg-[#0E0E11] border border-[#9B9BA4]/20 px-4 py-2.5 text-center">
            <p className="text-[10px] uppercase text-[#9B9BA4]">Elapsed</p>
            <p className="font-mono-num text-lg font-bold text-[#FFFFFF]">
              {mm}:{ss}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0E0E11] border border-[#9B9BA4]/20 px-4 py-2.5 text-center">
            <p className="text-[10px] uppercase text-[#9B9BA4]">Volume</p>
            <p className="font-mono-num text-lg font-bold text-[#B4F224]">
              {liveSummary.totalVolume} kg
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPlateCalcWeight(60)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B4F224]/40 bg-[#0E0E11] px-4 py-2.5 text-xs font-bold text-[#B4F224]"
          >
            <Barbell size={15} weight="bold" />
            Plate Calc
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#9B9BA4]/25 bg-[#0E0E11] p-2.5 text-[#9B9BA4] hover:text-[#FFFFFF]"
            aria-label="Exit workout"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Live Rest Timer Banner */}
      {restRemaining > 0 && (
        <div className="sticky top-4 z-30 rounded-2xl border border-[#B4F224] bg-[#0E0E11]/95 backdrop-blur-md px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
          <div className="flex items-center gap-3">
            <Clock size={22} weight="bold" className="text-[#B4F224] animate-pulse" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#B4F224]">
                Rest Timer • {restExerciseName}
              </p>
              <p className="font-mono-num text-2xl font-black text-[#FFFFFF]">
                {Math.floor(restRemaining / 60)}:
                {String(restRemaining % 60).padStart(2, "0")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRestRemaining((r) => Math.max(0, r - 15))}
              className="inline-flex items-center gap-1 rounded-full border border-[#9B9BA4]/30 bg-[#16161B] px-3.5 py-2 text-xs font-bold text-[#FFFFFF]"
            >
              <Minus size={12} /> 15s
            </button>
            <button
              type="button"
              onClick={() => setRestRemaining((r) => r + 15)}
              className="inline-flex items-center gap-1 rounded-full border border-[#9B9BA4]/30 bg-[#16161B] px-3.5 py-2 text-xs font-bold text-[#FFFFFF]"
            >
              <Plus size={12} /> 15s
            </button>
            <button
              type="button"
              onClick={() => setRestRemaining(0)}
              className="inline-flex items-center gap-1 rounded-full bg-[#B4F224] px-4 py-2 text-xs font-extrabold text-[#0E0E11]"
            >
              <SkipForward size={13} weight="fill" /> Skip
            </button>
          </div>
        </div>
      )}

      {/* Exercise Checklists */}
      <div className="space-y-4">
        {sessionEntries.map((entry, eIdx) => {
          const prev = lastPerformance[entry.exerciseCode];
          const rec = bestRecords[entry.exerciseCode];
          let workingNum = 0;
          let warmupNum = 0;

          return (
            <div
              key={`${entry.exerciseCode}-${eIdx}`}
              onClick={() => setActiveExIdx(eIdx)}
              className={`rounded-3xl border bg-[#16161B] p-5 sm:p-6 space-y-4 ${
                eIdx === activeExIdx || entry.supersetGroup
                  ? "border-[#B4F224]/55"
                  : "border-[#9B9BA4]/20"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <ExerciseMedia
                    name={entry.exerciseName}
                    bodyPart={entry.bodyPart}
                    mediaUrl={entry.mediaUrl}
                    variant="session"
                    eager={eIdx === activeExIdx}
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#0E0E11] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#B4F224]">
                        {entry.bodyPart} • {entry.equipment}
                      </span>
                      {eIdx === activeExIdx && (
                        <span className="rounded-full bg-[#B4F224] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#0E0E11]">
                          Active
                        </span>
                      )}
                      {entry.supersetGroup && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#B4F224] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#0E0E11]">
                          <LinkSimple size={11} weight="bold" />
                          Superset {entry.supersetGroup}
                        </span>
                      )}
                      <span className="text-[11px] text-[#9B9BA4] font-mono-num">
                        Rest: {entry.restSeconds}s
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-[#FFFFFF]">
                      {entry.exerciseName}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 text-xs">
                  {prev ? (
                    <span className="rounded-xl bg-[#0E0E11] border border-[#9B9BA4]/20 px-3 py-1 font-mono-num text-[#FFFFFF]">
                      Last time:{" "}
                      <strong className="text-[#B4F224]">
                        {prev.weightKg} kg × {prev.reps}
                      </strong>
                    </span>
                  ) : (
                    <span className="text-[#9B9BA4]">First logged session</span>
                  )}
                  {entry.equipment === "barbell" && (
                    <button
                      type="button"
                      onClick={() =>
                        setPlateCalcWeight(entry.sets[entry.sets.length - 1]?.weightKg || 60)
                      }
                      className="text-[11px] font-bold text-[#B4F224] hover:underline"
                    >
                      Calculate Plates →
                    </button>
                  )}
                </div>
              </div>

              {/* Set Rows */}
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase tracking-wider text-[#9B9BA4] px-2">
                  <span className="col-span-2">Set</span>
                  <span className="col-span-4">Weight (kg)</span>
                  <span className="col-span-3">Reps</span>
                  <span className="col-span-3 text-right">Done / PR</span>
                </div>

                {entry.sets.map((st, sIdx) => {
                  const label = st.isWarmup
                    ? `W${++warmupNum}`
                    : `${++workingNum}`;
                  const est1RM =
                    !st.isWarmup && st.weightKg > 0 && st.reps > 0
                      ? calculateOneRepMax(
                          st.weightKg,
                          Math.min(20, st.reps),
                          "epley"
                        ).oneRepMax
                      : 0;
                  const isLivePR =
                    st.completed &&
                    !st.isWarmup &&
                    st.weightKg > 0 &&
                    (!rec ||
                      st.weightKg > rec.maxWeight ||
                      est1RM > rec.max1RM);

                  return (
                    <div
                      key={st.id}
                      className={`grid grid-cols-12 gap-2 items-center rounded-xl border px-3 py-2 transition ${
                        st.completed
                          ? "border-[#B4F224]/50 bg-[#B4F224]/10"
                          : "border-[#9B9BA4]/15 bg-[#0E0E11]"
                      }`}
                    >
                      <div className="col-span-2 flex items-center gap-1.5">
                        <span
                          className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 font-mono-num text-xs font-extrabold ${
                            st.isWarmup
                              ? "bg-[#16161B] text-[#9B9BA4]"
                              : "bg-[#16161B] text-[#B4F224]"
                          }`}
                        >
                          {label}
                        </span>
                      </div>

                      <div className="col-span-4">
                        <input
                          type="number"
                          step="2.5"
                          min={0}
                          value={st.weightKg}
                          onChange={(e) =>
                            updateSetField(eIdx, sIdx, "weightKg", Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-[#9B9BA4]/20 bg-[#16161B] px-2.5 py-1.5 font-mono-num text-sm font-bold text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                        />
                      </div>

                      <div className="col-span-3">
                        <input
                          type="number"
                          min={1}
                          value={st.reps}
                          onChange={(e) =>
                            updateSetField(eIdx, sIdx, "reps", Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-[#9B9BA4]/20 bg-[#16161B] px-2.5 py-1.5 font-mono-num text-sm font-bold text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                        />
                      </div>

                      <div className="col-span-3 flex items-center justify-end gap-2">
                        {isLivePR && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#B4F224] px-2 py-0.5 text-[10px] font-black text-[#0E0E11]">
                            <Trophy size={10} weight="fill" /> PR
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleSetCompleted(eIdx, sIdx)}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                            st.completed
                              ? "border-[#B4F224] bg-[#B4F224] text-[#0E0E11]"
                              : "border-[#9B9BA4]/30 bg-[#16161B] text-[#9B9BA4] hover:border-[#B4F224]"
                          }`}
                          aria-label={`Mark set ${label} completed`}
                        >
                          <Check size={16} weight="bold" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => addWorkingSet(eIdx)}
                className="text-xs font-bold text-[#9B9BA4] hover:text-[#B4F224]"
              >
                + Add Set
              </button>
            </div>
          );
        })}
      </div>

      {error && <p className="text-sm font-semibold text-[#B4F224]">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-5">
        <div className="text-xs text-[#9B9BA4]">
          <strong className="text-[#FFFFFF] font-mono-num">
            {liveSummary.completedSets}
          </strong>{" "}
          sets completed •{" "}
          <strong className="text-[#B4F224] font-mono-num">
            {liveSummary.totalVolume} kg
          </strong>{" "}
          volume •{" "}
          <strong className="text-[#B4F224] font-mono-num">
            {liveSummary.livePRs}
          </strong>{" "}
          new PR(s) detected
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleFinishWorkout}
          className="rounded-full bg-[#B4F224] px-8 py-3.5 text-sm font-extrabold uppercase tracking-wider text-[#0E0E11] hover:brightness-105 disabled:opacity-60"
        >
          {saving ? "Saving Workout..." : "Finish & Save Workout"}
        </button>
      </div>

      {/* Barbell Plate Calculator Modal */}
      {plateCalcWeight !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#0E0E11]/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPlateCalcWeight(null)}
        >
          <div className="max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <BarbellPlateCalculator
              initialTargetKg={plateCalcWeight}
              onClose={() => setPlateCalcWeight(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
