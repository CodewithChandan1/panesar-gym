"use client";

import React from "react";
import { useAccentColor } from "@/lib/use-accent";

export const BODY_PART_OPTIONS = [
  { id: "all", label: "All Muscles" },
  { id: "chest", label: "Chest" },
  { id: "back", label: "Back" },
  { id: "shoulders", label: "Shoulders" },
  { id: "upper arms", label: "Upper Arms" },
  { id: "lower arms", label: "Forearms" },
  { id: "upper legs", label: "Upper Legs" },
  { id: "lower legs", label: "Calves" },
  { id: "waist", label: "Waist / Core" },
  { id: "neck", label: "Neck" },
  { id: "full body", label: "Full Body" },
  { id: "cardio", label: "Cardio" },
] as const;

export function MuscleBodyMap({
  selected,
  onSelect,
  highlightedMuscles,
  compact = false,
}: {
  selected?: string;
  onSelect?: (bodyPart: string) => void;
  highlightedMuscles?: string[];
  compact?: boolean;
}) {
  const accent = useAccentColor();
  const isActive = (bp: string) => {
    const normalized = bp.toLowerCase();
    if (highlightedMuscles) {
      return highlightedMuscles.some((m) => m.toLowerCase() === normalized);
    }
    if (selected?.toLowerCase() === "full body") return true;
    return selected?.toLowerCase() === normalized;
  };

  const fillFor = (bp: string) => (isActive(bp) ? accent : "#22222B");
  const strokeFor = (bp: string) => (isActive(bp) ? accent : "#9B9BA4");

  const interactiveClass = onSelect
    ? "cursor-pointer transition-opacity hover:opacity-90"
    : "";

  return (
    <div
      className={`flex items-center justify-center gap-4 ${
        compact ? "py-1" : "py-2"
      }`}
    >
      {/* Front View */}
      <div className="flex flex-col items-center gap-1">
        {!compact && (
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#9B9BA4]">
            Front
          </span>
        )}
        <svg
          viewBox="0 0 120 220"
          className={compact ? "h-28 w-16" : "h-48 w-28"}
          role="img"
          aria-label="Front muscle map"
        >
          <circle
            cx="60"
            cy="20"
            r="11"
            fill="#16161B"
            stroke="#9B9BA4"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          {/* Neck */}
          <g onClick={() => onSelect?.("neck")} className={interactiveClass}>
            <rect
              x="53"
              y="31"
              width="14"
              height="9"
              rx="3"
              fill={fillFor("neck")}
              stroke={strokeFor("neck")}
              strokeWidth="0.9"
            />
          </g>

          {/* Shoulders */}
          <g onClick={() => onSelect?.("shoulders")} className={interactiveClass}>
            <ellipse
              cx="32"
              cy="49"
              rx="10"
              ry="8"
              fill={fillFor("shoulders")}
              stroke={strokeFor("shoulders")}
              strokeWidth="1"
            />
            <ellipse
              cx="88"
              cy="49"
              rx="10"
              ry="8"
              fill={fillFor("shoulders")}
              stroke={strokeFor("shoulders")}
              strokeWidth="1"
            />
          </g>

          {/* Chest */}
          <g onClick={() => onSelect?.("chest")} className={interactiveClass}>
            <path
              d="M40 43 H80 L76 69 H44 Z"
              fill={fillFor("chest")}
              stroke={strokeFor("chest")}
              strokeWidth="1"
            />
          </g>

          {/* Upper Arms */}
          <g onClick={() => onSelect?.("upper arms")} className={interactiveClass}>
            <rect
              x="20"
              y="58"
              width="12"
              height="24"
              rx="5"
              fill={fillFor("upper arms")}
              stroke={strokeFor("upper arms")}
              strokeWidth="1"
            />
            <rect
              x="88"
              y="58"
              width="12"
              height="24"
              rx="5"
              fill={fillFor("upper arms")}
              stroke={strokeFor("upper arms")}
              strokeWidth="1"
            />
          </g>

          {/* Lower Arms / Forearms */}
          <g onClick={() => onSelect?.("lower arms")} className={interactiveClass}>
            <rect
              x="19"
              y="84"
              width="11"
              height="22"
              rx="4"
              fill={fillFor("lower arms")}
              stroke={strokeFor("lower arms")}
              strokeWidth="1"
            />
            <rect
              x="90"
              y="84"
              width="11"
              height="22"
              rx="4"
              fill={fillFor("lower arms")}
              stroke={strokeFor("lower arms")}
              strokeWidth="1"
            />
          </g>

          {/* Waist / Abs */}
          <g onClick={() => onSelect?.("waist")} className={interactiveClass}>
            <rect
              x="45"
              y="72"
              width="30"
              height="40"
              rx="5"
              fill={fillFor("waist")}
              stroke={strokeFor("waist")}
              strokeWidth="1"
            />
          </g>

          {/* Upper Legs */}
          <g onClick={() => onSelect?.("upper legs")} className={interactiveClass}>
            <rect
              x="38"
              y="116"
              width="19"
              height="48"
              rx="7"
              fill={fillFor("upper legs")}
              stroke={strokeFor("upper legs")}
              strokeWidth="1"
            />
            <rect
              x="63"
              y="116"
              width="19"
              height="48"
              rx="7"
              fill={fillFor("upper legs")}
              stroke={strokeFor("upper legs")}
              strokeWidth="1"
            />
          </g>

          {/* Lower Legs */}
          <g onClick={() => onSelect?.("lower legs")} className={interactiveClass}>
            <rect
              x="40"
              y="168"
              width="15"
              height="40"
              rx="6"
              fill={fillFor("lower legs")}
              stroke={strokeFor("lower legs")}
              strokeWidth="1"
            />
            <rect
              x="65"
              y="168"
              width="15"
              height="40"
              rx="6"
              fill={fillFor("lower legs")}
              stroke={strokeFor("lower legs")}
              strokeWidth="1"
            />
          </g>
        </svg>
      </div>

      {/* Back View */}
      <div className="flex flex-col items-center gap-1">
        {!compact && (
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#9B9BA4]">
            Back
          </span>
        )}
        <svg
          viewBox="0 0 120 220"
          className={compact ? "h-28 w-16" : "h-48 w-28"}
          role="img"
          aria-label="Back muscle map"
        >
          <circle
            cx="60"
            cy="20"
            r="11"
            fill="#16161B"
            stroke="#9B9BA4"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <g onClick={() => onSelect?.("neck")} className={interactiveClass}>
            <rect
              x="53"
              y="31"
              width="14"
              height="9"
              rx="3"
              fill={fillFor("neck")}
              stroke={strokeFor("neck")}
              strokeWidth="0.9"
            />
          </g>

          {/* Rear Shoulders */}
          <g onClick={() => onSelect?.("shoulders")} className={interactiveClass}>
            <ellipse
              cx="32"
              cy="49"
              rx="10"
              ry="8"
              fill={fillFor("shoulders")}
              stroke={strokeFor("shoulders")}
              strokeWidth="1"
            />
            <ellipse
              cx="88"
              cy="49"
              rx="10"
              ry="8"
              fill={fillFor("shoulders")}
              stroke={strokeFor("shoulders")}
              strokeWidth="1"
            />
          </g>

          {/* Back */}
          <g onClick={() => onSelect?.("back")} className={interactiveClass}>
            <path
              d="M38 42 L82 42 L74 106 L46 106 Z"
              fill={fillFor("back")}
              stroke={strokeFor("back")}
              strokeWidth="1"
            />
          </g>

          {/* Triceps */}
          <g onClick={() => onSelect?.("upper arms")} className={interactiveClass}>
            <rect
              x="20"
              y="58"
              width="12"
              height="24"
              rx="5"
              fill={fillFor("upper arms")}
              stroke={strokeFor("upper arms")}
              strokeWidth="1"
            />
            <rect
              x="88"
              y="58"
              width="12"
              height="24"
              rx="5"
              fill={fillFor("upper arms")}
              stroke={strokeFor("upper arms")}
              strokeWidth="1"
            />
          </g>

          {/* Forearms */}
          <g onClick={() => onSelect?.("lower arms")} className={interactiveClass}>
            <rect
              x="19"
              y="84"
              width="11"
              height="22"
              rx="4"
              fill={fillFor("lower arms")}
              stroke={strokeFor("lower arms")}
              strokeWidth="1"
            />
            <rect
              x="90"
              y="84"
              width="11"
              height="22"
              rx="4"
              fill={fillFor("lower arms")}
              stroke={strokeFor("lower arms")}
              strokeWidth="1"
            />
          </g>

          {/* Glutes & Hamstrings */}
          <g onClick={() => onSelect?.("upper legs")} className={interactiveClass}>
            <rect
              x="38"
              y="112"
              width="19"
              height="52"
              rx="7"
              fill={fillFor("upper legs")}
              stroke={strokeFor("upper legs")}
              strokeWidth="1"
            />
            <rect
              x="63"
              y="112"
              width="19"
              height="52"
              rx="7"
              fill={fillFor("upper legs")}
              stroke={strokeFor("upper legs")}
              strokeWidth="1"
            />
          </g>

          {/* Calves */}
          <g onClick={() => onSelect?.("lower legs")} className={interactiveClass}>
            <rect
              x="40"
              y="168"
              width="15"
              height="40"
              rx="6"
              fill={fillFor("lower legs")}
              stroke={strokeFor("lower legs")}
              strokeWidth="1"
            />
            <rect
              x="65"
              y="168"
              width="15"
              height="40"
              rx="6"
              fill={fillFor("lower legs")}
              stroke={strokeFor("lower legs")}
              strokeWidth="1"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
