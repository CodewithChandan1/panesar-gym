"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowSquareOut,
  CheckCircle,
  FilePdf,
  ForkKnife,
  NotePencil,
  X,
} from "@phosphor-icons/react";
import {
  DIET_BUDGET_LABEL,
  DIET_GOAL_LABEL,
  DIET_TEMPLATES,
  DIET_TYPE_LABEL,
  type DietTemplate,
} from "@/lib/diet-templates";

type GoalFilter = "all" | "fat_loss" | "weight_gain" | "maintenance";
type BudgetFilter = "all" | "low" | "medium" | "high";
type KindFilter = "all" | "pdf" | "manual";

function FilterRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-16 text-[11px] font-bold uppercase tracking-wider text-[#9B9BA4]">{label}</span>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            value === o.value
              ? "bg-volt text-[#0E0E11]"
              : "border border-[#9B9BA4]/25 text-[#FFFFFF] hover:border-volt"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function DietLibraryPanel({
  memberId,
  memberName,
  currentTitle,
  onAssigned,
  onEdit,
}: {
  memberId: string;
  memberName: string;
  currentTitle?: string | null;
  onAssigned: (message: string, ok: boolean) => void | Promise<void>;
  onEdit: (template: DietTemplate) => void;
}) {
  const [goal, setGoal] = useState<GoalFilter>("all");
  const [budget, setBudget] = useState<BudgetFilter>("all");
  const [kind, setKind] = useState<KindFilter>("all");
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [preview, setPreview] = useState<DietTemplate | null>(null);

  const list = useMemo(
    () =>
      DIET_TEMPLATES.filter(
        (t) =>
          (goal === "all" || t.goal === goal) &&
          (budget === "all" || t.budget === budget) &&
          (kind === "all" || t.kind === kind)
      ),
    [goal, budget, kind]
  );

  async function assign(t: DietTemplate) {
    if (!memberId) return;
    setAssigningId(t.id);
    try {
      const res = await fetch("/api/owner/diet/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, templateId: t.id }),
      });
      const json = await res.json().catch(() => ({}));
      await onAssigned(
        res.ok ? json.message || `${t.title} assigned.` : json.error || "Unable to assign diet plan.",
        res.ok
      );
    } finally {
      setAssigningId(null);
    }
  }

  return (
    <div className="rounded-3xl border border-volt/30 bg-[#16161B] p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-volt">
            Diet Library • {DIET_TEMPLATES.length} ready plans
          </span>
          <h3 className="font-display text-xl font-extrabold mt-1">
            1-Click Diet for <span className="text-volt">{memberName || "Member"}</span>
          </h3>
          <p className="text-xs text-[#9B9BA4] mt-1 max-w-2xl">
            Indian ghar-ka-khana plans by goal &amp; budget. PDF plans give the member a printable chart +
            meal cards; manual plans give meal cards only. Use &ldquo;Edit&rdquo; to change portions before assigning.
          </p>
        </div>
        {currentTitle && (
          <span className="rounded-full border border-[#9B9BA4]/25 px-3.5 py-1.5 text-[11px] text-[#9B9BA4]">
            Current: <span className="font-bold text-[#FFFFFF]">{currentTitle}</span>
          </span>
        )}
      </div>

      <div className="space-y-2.5 rounded-2xl bg-[#0E0E11] p-4">
        <FilterRow<GoalFilter>
          label="Goal"
          value={goal}
          onChange={setGoal}
          options={[
            { value: "all", label: "All" },
            { value: "fat_loss", label: "Fat Loss" },
            { value: "weight_gain", label: "Weight Gain" },
            { value: "maintenance", label: "Maintenance" },
          ]}
        />
        <FilterRow<BudgetFilter>
          label="Budget"
          value={budget}
          onChange={setBudget}
          options={[
            { value: "all", label: "All" },
            { value: "low", label: "Low" },
            { value: "medium", label: "Medium" },
            { value: "high", label: "High" },
          ]}
        />
        <FilterRow<KindFilter>
          label="Type"
          value={kind}
          onChange={setKind}
          options={[
            { value: "all", label: "All" },
            { value: "pdf", label: "PDF Charts" },
            { value: "manual", label: "Manual Plans" },
          ]}
        />
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-[#9B9BA4]/20 p-6 text-center text-sm text-[#9B9BA4]">
          No plan matches these filters.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((t) => {
            const isCurrent = currentTitle === t.title;
            return (
              <div
                key={t.id}
                className={`group flex flex-col justify-between rounded-2xl border bg-[#0E0E11] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-volt/70 ${
                  isCurrent ? "border-volt" : "border-[#9B9BA4]/20"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-volt px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0E0E11]">
                      {DIET_GOAL_LABEL[t.goal]}
                    </span>
                    <span className="rounded-full border border-volt/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-volt">
                      {DIET_BUDGET_LABEL[t.budget]}
                    </span>
                    <span className="rounded-full border border-[#9B9BA4]/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9B9BA4]">
                      {DIET_TYPE_LABEL[t.diet]}
                    </span>
                  </div>
                  <div className="mt-3 flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-volt/12 text-volt">
                      {t.kind === "pdf" ? <FilePdf size={20} weight="fill" /> : <ForkKnife size={19} weight="bold" />}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-base font-extrabold leading-tight text-[#FFFFFF]">{t.title}</p>
                      <p className="mt-0.5 text-xs text-[#9B9BA4]">{t.subtitle}</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-[#16161B] py-2">
                      <p className="font-mono-num text-sm font-black text-volt">{t.dailyCalories}</p>
                      <p className="text-[10px] text-[#9B9BA4]">kcal/day</p>
                    </div>
                    <div className="rounded-xl bg-[#16161B] py-2">
                      <p className="font-mono-num text-sm font-black text-[#FFFFFF]">{t.proteinGrams}g</p>
                      <p className="text-[10px] text-[#9B9BA4]">protein</p>
                    </div>
                    <div className="rounded-xl bg-[#16161B] py-2">
                      <p className="font-mono-num text-[13px] font-black text-[#FFFFFF]">
                        ₹{(t.monthlyCostInr[0] / 1000).toFixed(1)}–{(t.monthlyCostInr[1] / 1000).toFixed(1)}k
                      </p>
                      <p className="text-[10px] text-[#9B9BA4]">per month</p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] text-[#9B9BA4]">{t.reference}</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!memberId || assigningId === t.id}
                    onClick={() => assign(t)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-volt px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] transition hover:brightness-105 disabled:opacity-50"
                  >
                    <CheckCircle size={15} weight="bold" />
                    {assigningId === t.id ? "Assigning..." : isCurrent ? "Re-assign" : "Assign"}
                  </button>
                  {t.pdfUrl ? (
                    <a
                      href={t.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/30 px-3.5 py-2.5 text-xs font-bold text-[#FFFFFF] hover:border-volt"
                    >
                      <ArrowSquareOut size={14} weight="bold" /> PDF
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreview(t)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/30 px-3.5 py-2.5 text-xs font-bold text-[#FFFFFF] hover:border-volt"
                    >
                      <ForkKnife size={14} weight="bold" /> View
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEdit(t)}
                    title="Load into the manual editor to change portions before saving"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/30 px-3.5 py-2.5 text-xs font-bold text-[#FFFFFF] hover:border-volt"
                  >
                    <NotePencil size={14} weight="bold" /> Edit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {preview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={preview.title}
          onClick={() => setPreview(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0E0E11]/90 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-volt/30 bg-[#16161B] p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-volt">
                  {DIET_GOAL_LABEL[preview.goal]} • {DIET_BUDGET_LABEL[preview.budget]}
                </p>
                <h4 className="mt-1 font-display text-xl font-extrabold">{preview.title}</h4>
                <p className="text-xs text-[#9B9BA4]">
                  {preview.dailyCalories} kcal • P {preview.proteinGrams}g • C {preview.carbsGrams}g • F{" "}
                  {preview.fatsGrams}g • {preview.waterLiters} L water
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setPreview(null)}
                className="rounded-full border border-[#9B9BA4]/30 p-2 text-[#FFFFFF] hover:border-volt"
              >
                <X size={14} weight="bold" />
              </button>
            </div>
            <div className="mt-5 space-y-2.5">
              {preview.meals.map((m) => (
                <div key={`${m.time}-${m.name}`} className="rounded-2xl bg-[#0E0E11] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-bold text-[#FFFFFF]">
                      <span className="font-mono-num text-volt">{m.time}</span> · {m.name}
                    </p>
                    <span className="text-[11px] font-mono-num text-[#9B9BA4]">
                      {m.kcal} kcal • {m.protein}g P
                    </span>
                  </div>
                  <ul className="mt-2 space-y-0.5 text-xs text-[#9B9BA4]">
                    {m.items.map((i) => (
                      <li key={i}>• {i}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-[#9B9BA4]/20 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-volt">Swaps</p>
              <ul className="mt-1.5 space-y-1 text-xs text-[#9B9BA4]">
                {preview.swaps.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
