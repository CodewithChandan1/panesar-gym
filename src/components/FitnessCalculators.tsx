"use client";

import React, { useMemo, useState } from "react";
import {
  calculateBMI,
  calculateBMR,
  calculateBodyFat,
  calculateHeartRateZones,
  calculateIdealWeight,
  calculateMacros,
  calculateOneRepMax,
  calculateTDEE,
  calculateWaterIntake,
  cmToFeetInches,
  feetInchesToCm,
  type ActivityLevel,
  type Gender,
  type MacroPreset,
  type OneRepMaxFormula,
} from "@finegym/fitness-calc";
import {
  Barbell,
  Drop,
  Fire,
  Heartbeat,
  Scales,
} from "@phosphor-icons/react";
import { ThemedSelect } from "./ThemedSelect";

type CalcTab = "bmi" | "calories" | "strength";

const ACTIVITY_LABELS: { value: ActivityLevel; label: string }[] = [
  { value: "sedentary", label: "Sedentary (Desk Job)" },
  { value: "light", label: "Light (1-2 days/wk)" },
  { value: "moderate", label: "Moderate (3-4 days/wk)" },
  { value: "active", label: "Active (5-6 days/wk)" },
  { value: "very_active", label: "Very Active (2x Daily)" },
];

const MACRO_PRESETS: { value: MacroPreset; label: string }[] = [
  { value: "balanced", label: "Balanced (30/40/30)" },
  { value: "high_protein", label: "Muscle / Cutting (40/35/25)" },
  { value: "low_carb", label: "Fat Loss Low-Carb (40/20/40)" },
  { value: "high_carb", label: "Athletic Bulk (25/55/20)" },
];

function formatBMICategory(cat: string): string {
  return cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function FitnessCalculators() {
  const [tab, setTab] = useState<CalcTab>("bmi");

  // Shared biometric state
  const [gender, setGender] = useState<Gender>("male");
  const [age, setAge] = useState<number>(25);
  const [weightKg, setWeightKg] = useState<number>(74);
  const [heightUnit, setHeightUnit] = useState<"ft" | "cm">("ft");
  const [heightFeet, setHeightFeet] = useState<number>(5);
  const [heightInches, setHeightInches] = useState<number>(9);
  const [heightCm, setHeightCm] = useState<number>(175);

  function handleFeetInchesChange(nextFeet: number, nextInches: number) {
    const safeFeet = Math.max(3, Math.min(8, Number.isFinite(nextFeet) ? nextFeet : 5));
    const safeInches = Math.max(0, Math.min(11, Number.isFinite(nextInches) ? nextInches : 0));
    setHeightFeet(safeFeet);
    setHeightInches(safeInches);
    setHeightCm(Math.round(feetInchesToCm(safeFeet, safeInches)));
  }

  function handleCmChange(nextCm: number) {
    const safeCm = Number.isFinite(nextCm) ? nextCm : 170;
    setHeightCm(safeCm);
    const converted = cmToFeetInches(Math.max(90, Math.min(240, safeCm)));
    setHeightFeet(converted.feet);
    setHeightInches(Math.round(converted.inches));
  }

  function renderHeightInput(compact = false) {
    return (
      <div>
        <div className="flex h-6 items-center justify-between gap-2 mb-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] whitespace-nowrap">
            Height ({heightUnit === "ft" ? "ft / in" : "cm"})
          </label>
          <div className="inline-flex shrink-0 rounded-lg border border-[#9B9BA4]/20 bg-[#0E0E11] p-0.5 text-[10px] font-bold uppercase leading-none">
            <button
              type="button"
              onClick={() => setHeightUnit("ft")}
              className={`rounded-md px-1.5 py-0.5 transition ${
                heightUnit === "ft" ? "bg-volt text-[#0E0E11]" : "text-[#9B9BA4] hover:text-[#FFFFFF]"
              }`}
            >
              ft
            </button>
            <button
              type="button"
              onClick={() => setHeightUnit("cm")}
              className={`rounded-md px-1.5 py-0.5 transition ${
                heightUnit === "cm" ? "bg-volt text-[#0E0E11]" : "text-[#9B9BA4] hover:text-[#FFFFFF]"
              }`}
            >
              cm
            </button>
          </div>
        </div>
        {heightUnit === "ft" ? (
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <input
                type="number"
                min={3}
                max={8}
                aria-label="Height feet"
                value={heightFeet}
                onChange={(e) => handleFeetInchesChange(Number(e.target.value), heightInches)}
                className={`w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] ${
                  compact ? "pl-3 pr-7" : "pl-3.5 pr-8"
                } py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none`}
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#9B9BA4]">
                ft
              </span>
            </div>
            <div className="relative">
              <input
                type="number"
                min={0}
                max={11}
                aria-label="Height inches"
                value={heightInches}
                onChange={(e) => handleFeetInchesChange(heightFeet, Number(e.target.value))}
                className={`w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] ${
                  compact ? "pl-3 pr-7" : "pl-3.5 pr-8"
                } py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none`}
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#9B9BA4]">
                in
              </span>
            </div>
          </div>
        ) : (
          <input
            type="number"
            aria-label="Height in cm"
            value={heightCm}
            onChange={(e) => handleCmChange(Number(e.target.value))}
            className={`w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] ${
              compact ? "px-3" : "px-4"
            } py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none`}
          />
        )}
        <p className="mt-1 text-[10px] font-mono-num text-[#9B9BA4]">
          {heightUnit === "ft"
            ? `= ${Math.round(heightCm)} cm`
            : `= ${heightFeet}′ ${heightInches}″`}
        </p>
      </div>
    );
  }

  // Calories & Macros state
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("active");
  const [macroPreset, setMacroPreset] = useState<MacroPreset>("high_protein");

  // 1RM & Heart Rate state
  const [liftWeight, setLiftWeight] = useState<number>(80);
  const [liftReps, setLiftReps] = useState<number>(6);
  const [oneRmFormula, setOneRmFormula] = useState<OneRepMaxFormula>("epley");
  const [restingHr, setRestingHr] = useState<number>(62);

  const bmiOutput = useMemo(() => {
    const w = Math.max(30, Math.min(250, weightKg || 70));
    const h = Math.max(120, Math.min(230, heightCm || 170));
    try {
      const bmi = calculateBMI(w, h);
      const ideal = calculateIdealWeight(h, gender);
      const bf = calculateBodyFat(
        gender,
        w,
        {
          waistCm: 80,
          neckCm: 37,
          heightCm: h,
        },
        "bmi_derived"
      );
      return { bmi, ideal, bf };
    } catch {
      return null;
    }
  }, [weightKg, heightCm, gender]);

  const caloriesOutput = useMemo(() => {
    const w = Math.max(30, Math.min(250, weightKg || 70));
    const h = Math.max(120, Math.min(230, heightCm || 170));
    const a = Math.max(14, Math.min(90, age || 25));
    try {
      const bmr = calculateBMR(w, h, a, gender, "mifflin_st_jeor");
      const tdee = calculateTDEE(w, h, a, gender, activityLevel, "mifflin_st_jeor");
      const macros = calculateMacros(
        w,
        h,
        a,
        gender,
        activityLevel,
        macroPreset,
        "mifflin_st_jeor"
      );
      const water = calculateWaterIntake(w, activityLevel);
      return { bmr, tdee, macros, water };
    } catch {
      return null;
    }
  }, [weightKg, heightCm, age, gender, activityLevel, macroPreset]);

  const strengthOutput = useMemo(() => {
    const w = Math.max(5, Math.min(500, liftWeight || 60));
    const r = Math.max(1, Math.min(20, liftReps || 5));
    const a = Math.max(14, Math.min(90, age || 25));
    const rhr = Math.max(35, Math.min(120, restingHr || 62));
    try {
      const orm = calculateOneRepMax(w, r, oneRmFormula);
      const hr = calculateHeartRateZones(a, rhr, "karvonen");
      return { orm, hr };
    } catch {
      return null;
    }
  }, [liftWeight, liftReps, oneRmFormula, age, restingHr]);

  return (
    <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 sm:p-8 lg:p-10 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#9B9BA4]/15 pb-6">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("bmi")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all active:scale-[0.98] ${
              tab === "bmi"
                ? "bg-volt text-[#0E0E11]"
                : "bg-[#1D1D24] text-[#9B9BA4] hover:text-[#FFFFFF]"
            }`}
          >
            <Scales size={18} weight="bold" />
            BMI & Body Fat
          </button>
          <button
            type="button"
            onClick={() => setTab("calories")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all active:scale-[0.98] ${
              tab === "calories"
                ? "bg-volt text-[#0E0E11]"
                : "bg-[#1D1D24] text-[#9B9BA4] hover:text-[#FFFFFF]"
            }`}
          >
            <Fire size={18} weight="bold" />
            Calories & Macros
          </button>
          <button
            type="button"
            onClick={() => setTab("strength")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all active:scale-[0.98] ${
              tab === "strength"
                ? "bg-volt text-[#0E0E11]"
                : "bg-[#1D1D24] text-[#9B9BA4] hover:text-[#FFFFFF]"
            }`}
          >
            <Barbell size={18} weight="bold" />
            1 Rep Max & HR Zones
          </button>
        </div>

        <span className="text-xs font-mono-num uppercase tracking-wider text-[#9B9BA4]">
          Powered by @finegym/fitness-calc
        </span>
      </div>

      {/* Body */}
      {tab === "bmi" && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  Gender
                </label>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#0E0E11] p-1 border border-[#9B9BA4]/20">
                  {(["male", "female"] as Gender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`rounded-lg py-2 text-xs font-bold uppercase transition ${
                        gender === g
                          ? "bg-volt text-[#0E0E11]"
                          : "text-[#9B9BA4] hover:text-[#FFFFFF]"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-start">
              {renderHeightInput(false)}
              <div>
                <label className="flex h-6 items-center text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  Age
                </label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-volt/30 bg-[#0E0E11] p-5 flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#9B9BA4]">
                BMI Score
              </span>
              <div className="my-3">
                <p className="text-4xl font-extrabold font-mono-num text-volt">
                  {bmiOutput ? bmiOutput.bmi.bmi.toFixed(1) : "—"}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#FFFFFF]">
                  {bmiOutput ? formatBMICategory(bmiOutput.bmi.category) : "—"}
                </p>
              </div>
              <p className="text-xs text-[#9B9BA4]">
                Healthy range:{" "}
                <span className="text-[#FFFFFF] font-mono-num">
                  {bmiOutput
                    ? `${bmiOutput.bmi.healthyWeightRange.min}–${bmiOutput.bmi.healthyWeightRange.max} kg`
                    : "—"}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-5 flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#9B9BA4]">
                Body Fat (Est.)
              </span>
              <div className="my-3">
                <p className="text-4xl font-extrabold font-mono-num text-[#FFFFFF]">
                  {bmiOutput ? `${bmiOutput.bf.bodyFatPercentage.toFixed(1)}%` : "—"}
                </p>
                <p className="mt-1 text-xs text-[#9B9BA4]">
                  Lean Mass:{" "}
                  <span className="text-volt font-mono-num">
                    {bmiOutput ? `${bmiOutput.bf.leanMass.toFixed(1)} kg` : "—"}
                  </span>
                </p>
              </div>
              <p className="text-xs text-[#9B9BA4]">
                Fat Mass:{" "}
                <span className="text-[#FFFFFF] font-mono-num">
                  {bmiOutput ? `${bmiOutput.bf.fatMass.toFixed(1)} kg` : "—"}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-5 flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#9B9BA4]">
                Ideal Weight Target
              </span>
              <div className="my-3">
                <p className="text-4xl font-extrabold font-mono-num text-[#FFFFFF]">
                  {bmiOutput ? `${bmiOutput.ideal.average.toFixed(1)}` : "—"}
                  <span className="text-base font-normal text-[#9B9BA4] ml-1">kg</span>
                </p>
                <p className="mt-1 text-xs text-[#9B9BA4]">4-formula clinical mean</p>
              </div>
              <p className="text-xs text-[#9B9BA4]">
                Devine:{" "}
                <span className="text-[#FFFFFF] font-mono-num">
                  {bmiOutput ? `${bmiOutput.ideal.devine.toFixed(1)} kg` : "—"}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === "calories" && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
              <div>
                <label className="flex h-6 items-center text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  Age
                </label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-3 py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none"
                />
              </div>
              <div>
                <label className="flex h-6 items-center text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-3 py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none"
                />
              </div>
              {renderHeightInput(true)}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                Weekly Activity Level
              </label>
              <ThemedSelect
                value={activityLevel}
                onChange={(val) => setActivityLevel(val as ActivityLevel)}
                options={ACTIVITY_LABELS.map((item) => ({
                  value: item.value,
                  label: item.label,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                Macro Split Preset
              </label>
              <ThemedSelect
                value={macroPreset}
                onChange={(val) => setMacroPreset(val as MacroPreset)}
                options={MACRO_PRESETS.map((item) => ({
                  value: item.value,
                  label: item.label,
                }))}
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4">
                <p className="text-xs uppercase tracking-wider text-[#9B9BA4]">
                  BMR (Basal)
                </p>
                <p className="mt-2 text-2xl font-bold font-mono-num text-[#FFFFFF]">
                  {caloriesOutput ? Math.round(caloriesOutput.bmr.bmr) : "—"} kcal
                </p>
              </div>
              <div className="rounded-2xl border border-volt/35 bg-[#0E0E11] p-4">
                <p className="text-xs uppercase tracking-wider text-[#9B9BA4]">
                  Daily TDEE
                </p>
                <p className="mt-2 text-2xl font-extrabold font-mono-num text-volt">
                  {caloriesOutput ? Math.round(caloriesOutput.tdee.tdee) : "—"} kcal
                </p>
              </div>
              <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4">
                <p className="text-xs uppercase tracking-wider text-[#9B9BA4] flex items-center gap-1.5">
                  <Drop size={14} className="text-volt" />
                  Water Intake
                </p>
                <p className="mt-2 text-2xl font-bold font-mono-num text-[#FFFFFF]">
                  {caloriesOutput ? `${caloriesOutput.water.liters.toFixed(1)} L` : "—"}
                </p>
              </div>
            </div>

            {caloriesOutput && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(
                  [
                    { title: "Cutting (-20%)", data: caloriesOutput.macros.cutting },
                    { title: "Maintenance", data: caloriesOutput.macros.maintenance },
                    { title: "Lean Bulk (+15%)", data: caloriesOutput.macros.bulking },
                  ] as const
                ).map((goal) => (
                  <div
                    key={goal.title}
                    className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-volt">
                      {goal.title}
                    </p>
                    <p className="mt-1 text-xl font-extrabold font-mono-num text-[#FFFFFF]">
                      {Math.round(goal.data.calories)} kcal
                    </p>
                    <div className="mt-3 space-y-1 text-xs text-[#9B9BA4] font-mono-num">
                      <div className="flex justify-between">
                        <span>Protein</span>
                        <span className="text-[#FFFFFF]">{Math.round(goal.data.protein)}g</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Carbs</span>
                        <span className="text-[#FFFFFF]">{Math.round(goal.data.carbs)}g</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Fats</span>
                        <span className="text-[#FFFFFF]">{Math.round(goal.data.fat)}g</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "strength" && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  Weight Lifted (kg)
                </label>
                <input
                  type="number"
                  value={liftWeight}
                  onChange={(e) => setLiftWeight(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  Reps Completed
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={liftReps}
                  onChange={(e) => setLiftReps(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  1RM Formula
                </label>
                <ThemedSelect
                  value={oneRmFormula}
                  onChange={(val) => setOneRmFormula(val as OneRepMaxFormula)}
                  options={[
                    { value: "epley", label: "Epley" },
                    { value: "brzycki", label: "Brzycki" },
                    { value: "lombardi", label: "Lombardi" },
                    { value: "wathan", label: "Wathan" },
                  ]}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                  Resting HR (bpm)
                </label>
                <input
                  type="number"
                  value={restingHr}
                  onChange={(e) => setRestingHr(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF] focus:border-volt focus:outline-none"
                />
              </div>
            </div>

            {strengthOutput && (
              <div className="rounded-2xl border border-volt/30 bg-[#0E0E11] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9B9BA4]">
                  Estimated 1 Rep Max ({oneRmFormula})
                </p>
                <p className="mt-2 text-4xl font-extrabold font-mono-num text-volt">
                  {strengthOutput.orm.oneRepMax.toFixed(1)} kg
                </p>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {[90, 80, 75, 65].map((pct) => (
                    <div
                      key={pct}
                      className="rounded-lg bg-[#16161B] py-2 px-1 border border-[#9B9BA4]/15"
                    >
                      <p className="text-[10px] text-[#9B9BA4]">{pct}%</p>
                      <p className="text-xs font-bold font-mono-num text-[#FFFFFF]">
                        {Math.round(
                          strengthOutput.orm.percentages[pct] ??
                            (strengthOutput.orm.oneRepMax * pct) / 100
                        )}{" "}
                        kg
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Heartbeat size={18} className="text-volt" weight="bold" />
                <span className="text-sm font-bold text-[#FFFFFF]">
                  Karvonen Training Heart Rate Zones
                </span>
              </div>
              <span className="text-xs font-mono-num text-[#9B9BA4]">
                Max HR: {strengthOutput ? `${strengthOutput.hr.maxHeartRate} bpm` : "—"}
              </span>
            </div>

            <div className="space-y-2.5">
              {strengthOutput?.hr.zones.map((z, idx) => (
                <div
                  key={z.name}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#9B9BA4]/15 bg-[#16161B] px-4 py-3"
                >
                  <div>
                    <p className="text-xs font-bold text-[#FFFFFF]">
                      Z{idx + 1} • {z.name}
                    </p>
                    <p className="text-[11px] text-[#9B9BA4]">{z.description}</p>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-volt shrink-0">
                    {z.min}–{z.max} bpm
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
