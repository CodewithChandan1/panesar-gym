"use client";

import React, { useMemo, useState } from "react";
import { Barbell, X } from "@phosphor-icons/react";

const STANDARD_PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];

export function BarbellPlateCalculator({
  initialTargetKg = 80,
  onClose,
}: {
  initialTargetKg?: number;
  onClose?: () => void;
}) {
  const [targetKg, setTargetKg] = useState<number>(initialTargetKg);
  const [barKg, setBarKg] = useState<number>(20);

  const calculation = useMemo(() => {
    const safeTarget = Math.max(barKg, Number(targetKg) || barKg);
    const perSideRaw = (safeTarget - barKg) / 2;
    let remaining = Math.round(perSideRaw * 100) / 100;

    const perSidePlates: Array<{ kg: number; count: number }> = [];
    let loadedPerSide = 0;

    for (const plate of STANDARD_PLATES_KG) {
      const count = Math.floor(remaining / plate + 0.0001);
      if (count > 0) {
        perSidePlates.push({ kg: plate, count });
        loadedPerSide += count * plate;
        remaining = Math.round((remaining - count * plate) * 100) / 100;
      }
    }

    const flatPlates: number[] = [];
    for (const item of perSidePlates) {
      for (let i = 0; i < item.count; i++) flatPlates.push(item.kg);
    }

    const totalAchieved = barKg + loadedPerSide * 2;
    return {
      perSidePlates,
      flatPlates,
      loadedPerSide,
      totalAchieved,
      remainder: Math.round((safeTarget - totalAchieved) * 100) / 100,
    };
  }, [targetKg, barKg]);

  return (
    <div className="rounded-3xl border border-[#B4F224]/35 bg-[#16161B] p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B4F224] text-[#0E0E11]">
            <Barbell size={19} weight="bold" />
          </div>
          <div>
            <h3 className="font-display text-lg font-extrabold text-[#FFFFFF]">
              Barbell Plate Calculator
            </h3>
            <p className="text-xs text-[#9B9BA4]">
              Exact plates to load on each side of the bar
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#0E0E11] p-2 text-[#9B9BA4] hover:text-[#FFFFFF]"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
            Target Weight (kg)
          </label>
          <input
            type="number"
            step="2.5"
            min={barKg}
            max={400}
            value={targetKg}
            onChange={(e) => setTargetKg(Number(e.target.value))}
            className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-base font-mono-num font-bold text-[#B4F224] focus:border-[#B4F224] focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[40, 60, 80, 100, 120, 140].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTargetKg(preset)}
                className={`rounded-lg px-2.5 py-1 font-mono-num text-[11px] font-bold ${
                  targetKg === preset
                    ? "bg-[#B4F224] text-[#0E0E11]"
                    : "bg-[#0E0E11] text-[#9B9BA4] hover:text-[#FFFFFF]"
                }`}
              >
                {preset}kg
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
            Barbell Weight
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { kg: 20, label: "20 kg Olympic" },
              { kg: 15, label: "15 kg Women's" },
              { kg: 10, label: "10 kg EZ/Light" },
            ].map((b) => (
              <button
                key={b.kg}
                type="button"
                onClick={() => setBarKg(b.kg)}
                className={`rounded-xl border py-2.5 px-2 text-xs font-bold transition ${
                  barKg === b.kg
                    ? "border-[#B4F224] bg-[#B4F224] text-[#0E0E11]"
                    : "border-[#9B9BA4]/20 bg-[#0E0E11] text-[#9B9BA4] hover:text-[#FFFFFF]"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Barbell Render */}
      <div className="rounded-2xl border border-[#9B9BA4]/15 bg-[#0E0E11] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#9B9BA4]">
            Load per side:{" "}
            <strong className="text-[#B4F224] font-mono-num">
              {calculation.loadedPerSide} kg
            </strong>
          </span>
          <span className="font-mono-num text-[#FFFFFF]">
            Total on bar: <strong>{calculation.totalAchieved} kg</strong>
            {calculation.remainder > 0 && (
              <span className="text-[#9B9BA4] ml-1.5">
                ({calculation.remainder} kg short)
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center justify-center py-3 overflow-x-auto">
          {/* Left sleeve */}
          <div className="flex items-center flex-row-reverse gap-1">
            <div className="h-3 w-4 rounded-l bg-[#9B9BA4]/40" />
            {calculation.flatPlates.map((kg, idx) => (
              <div
                key={`l-${idx}`}
                style={{ height: `${Math.min(72, 30 + kg * 1.6)}px` }}
                className="w-5 rounded border border-[#0E0E11] bg-[#B4F224] text-[#0E0E11] flex items-center justify-center font-mono-num text-[9px] font-black"
                title={`${kg} kg plate`}
              >
                {kg}
              </div>
            ))}
          </div>

          {/* Center shaft */}
          <div className="h-3 w-20 sm:w-28 bg-[#9B9BA4] mx-1 rounded-sm" />

          {/* Right sleeve */}
          <div className="flex items-center gap-1">
            {calculation.flatPlates.map((kg, idx) => (
              <div
                key={`r-${idx}`}
                style={{ height: `${Math.min(72, 30 + kg * 1.6)}px` }}
                className="w-5 rounded border border-[#0E0E11] bg-[#B4F224] text-[#0E0E11] flex items-center justify-center font-mono-num text-[9px] font-black"
                title={`${kg} kg plate`}
              >
                {kg}
              </div>
            ))}
            <div className="h-3 w-4 rounded-r bg-[#9B9BA4]/40" />
          </div>
        </div>

        {calculation.perSidePlates.length === 0 ? (
          <p className="text-center text-xs text-[#9B9BA4]">
            Empty {barKg} kg barbell — no plates needed.
          </p>
        ) : (
          <div className="flex flex-wrap justify-center gap-2">
            {calculation.perSidePlates.map((p) => (
              <span
                key={p.kg}
                className="rounded-full border border-[#B4F224]/35 bg-[#16161B] px-3 py-1 font-mono-num text-xs font-bold text-[#FFFFFF]"
              >
                <span className="text-[#B4F224]">{p.count}×</span> {p.kg} kg / side
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
