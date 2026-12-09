"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CaretLeft,
  CaretRight,
  Clock,
  X,
} from "@phosphor-icons/react";
import { ThemedSelect } from "./ThemedSelect";
import {
  formatDateIN,
  formatDurationHours,
  formatTimeIN,
} from "@/lib/constants";

export type AttendanceReportMode = "week" | "month" | "year";

export interface MemberOption {
  id: string;
  name: string;
  whatsappNumber: string;
}

interface MemberAttendanceRecord {
  _id: string;
  userId: string;
  dateKey: string;
  punchIn: string;
  punchOut: string | null;
  durationMinutes: number | null;
  source: "QR" | "Manual";
  manualNote?: string;
  recordedByAdmin?: string;
  autoClosedAt10PM?: boolean;
  batch: "morning" | "evening";
}

interface MonthlyBreakdownItem {
  monthKey: string;
  presentDays: number;
  checkIns: number;
  totalMinutes: number;
}

interface MemberAttendanceReport {
  member: {
    id: string;
    name: string;
    email: string;
    whatsappNumber: string;
  };
  mode: AttendanceReportMode;
  value: string;
  startKey: string;
  endKey: string;
  totalDaysInRange: number;
  summary: {
    presentDays: number;
    totalCheckIns: number;
    totalMinutes: number;
    morningCount: number;
    eveningCount: number;
    qrCount: number;
    manualCount: number;
  };
  monthlyBreakdown: MonthlyBreakdownItem[];
  records: MemberAttendanceRecord[];
}

interface MemberAttendanceHistoryProps {
  members: MemberOption[];
  memberId: string;
  onChangeMemberId: (id: string) => void;
  onClose?: () => void;
  refreshKey?: number;
}

const WEEKDAYS_MON_FIRST = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function getTodayIstKey(): string {
  return new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = new Date(`${dateKey}T00:00:00.000Z`);
  return new Date(d.getTime() + deltaDays * 86400000).toISOString().slice(0, 10);
}

function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split("-");
  const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 1 + deltaMonths, 1));
  return d.toISOString().slice(0, 7);
}

function formatMonthHeading(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const idx = Number(mStr) - 1;
  return `${MONTH_LABELS[idx] || mStr} ${yStr}`;
}

export function MemberAttendanceHistory({
  members,
  memberId,
  onChangeMemberId,
  onClose,
  refreshKey = 0,
}: MemberAttendanceHistoryProps) {
  const todayKey = useMemo(() => getTodayIstKey(), []);
  const currentMonthKey = todayKey.slice(0, 7);
  const currentYearKey = todayKey.slice(0, 4);

  const [mode, setMode] = useState<AttendanceReportMode>("month");
  const [weekValue, setWeekValue] = useState<string>(todayKey);
  const [monthValue, setMonthValue] = useState<string>(currentMonthKey);
  const [yearValue, setYearValue] = useState<string>(currentYearKey);

  const [report, setReport] = useState<MemberAttendanceReport | null>(null);
  const [settledKey, setSettledKey] = useState("");
  const [error, setError] = useState<string | null>(null);

  const activeValue =
    mode === "week" ? weekValue : mode === "year" ? yearValue : monthValue;
  const requestKey = memberId
    ? `${memberId}|${mode}|${activeValue}|${refreshKey}`
    : "";
  const loading = Boolean(requestKey) && settledKey !== requestKey;

  useEffect(() => {
    if (!memberId) return;
    let cancelled = false;
    const currentKey = `${memberId}|${mode}|${activeValue}|${refreshKey}`;
    const qs = new URLSearchParams({
      memberId,
      mode,
      value: activeValue,
    });

    fetch(`/api/owner/attendance/member?${qs.toString()}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error || "Failed to load member attendance");
        } else {
          setError(null);
          setReport(json as MemberAttendanceReport);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Network error while loading attendance report");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSettledKey(currentKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [memberId, mode, activeValue, refreshKey]);

  const recordsByDate = useMemo(() => {
    const map = new Map<string, MemberAttendanceRecord[]>();
    if (!report) return map;
    for (const r of report.records) {
      const arr = map.get(r.dateKey) || [];
      arr.push(r);
      map.set(r.dateKey, arr);
    }
    return map;
  }, [report]);

  // Build Month calendar grid (Mon..Sun aligned)
  const monthGridCells = useMemo(() => {
    if (mode !== "month" || !/^\d{4}-\d{2}$/.test(monthValue)) return [];
    const [yStr, mStr] = monthValue.split("-");
    const yearNum = Number(yStr);
    const monthNum = Number(mStr);
    const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
    const firstWeekday = new Date(Date.UTC(yearNum, monthNum - 1, 1)).getUTCDay();
    const leadingBlanks = (firstWeekday + 6) % 7; // Mon=0 .. Sun=6

    const cells: Array<{
      dateKey: string | null;
      dayNum: number | null;
    }> = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push({ dateKey: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${monthValue}-${String(d).padStart(2, "0")}`;
      cells.push({ dateKey, dayNum: d });
    }
    return cells;
  }, [mode, monthValue]);

  // Build Week 7-day strip (Mon..Sun)
  const weekDays = useMemo(() => {
    const startKey = report?.startKey;
    if (mode !== "week" || !startKey) return [];
    return Array.from({ length: 7 }, (_, idx) => {
      const dateKey = shiftDateKey(startKey, idx);
      return {
        label: WEEKDAYS_MON_FIRST[idx],
        dateKey,
        dayNum: Number(dateKey.slice(8, 10)),
      };
    });
  }, [mode, report]);

  const yearOptions = useMemo(() => {
    const baseYear = Number(currentYearKey);
    const years: number[] = [];
    for (let y = baseYear + 1; y >= baseYear - 5; y--) {
      years.push(y);
    }
    return years.map((y) => ({ value: String(y), label: String(y) }));
  }, [currentYearKey]);

  function handleStepPeriod(delta: number) {
    if (mode === "week") {
      setWeekValue((prev) => shiftDateKey(prev, delta * 7));
    } else if (mode === "month") {
      setMonthValue((prev) => shiftMonthKey(prev, delta));
    } else {
      setYearValue((prev) => String(Number(prev) + delta));
    }
  }

  function handleResetToCurrent() {
    if (mode === "week") setWeekValue(todayKey);
    else if (mode === "month") setMonthValue(currentMonthKey);
    else setYearValue(currentYearKey);
  }

  return (
    <div className="space-y-5">
      {/* Header + Member Picker */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-volt flex items-center gap-1.5">
            <CalendarCheck size={14} weight="bold" /> Individual Attendance Report
          </p>
          <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#FFFFFF] mt-0.5">
            {report?.member.name || "Select a Member"} —{" "}
            {mode === "week"
              ? "Weekly View"
              : mode === "year"
                ? `Year ${yearValue}`
                : formatMonthHeading(monthValue)}
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-2 text-[#9B9BA4] hover:text-[#FFFFFF] hover:border-volt"
            aria-label="Close member attendance report"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Member Select + Period Mode Switcher + Date Navigator */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-5">
          <label className="block text-[11px] uppercase tracking-wider text-[#9B9BA4] mb-1.5">
            Member
          </label>
          <ThemedSelect
            value={memberId}
            onChange={onChangeMemberId}
            placeholder="Choose member..."
            options={members.map((m) => ({
              value: m.id,
              label: `${m.name} (+${m.whatsappNumber})`,
            }))}
          />
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] uppercase tracking-wider text-[#9B9BA4] mb-1.5">
            Period
          </label>
          <div className="grid grid-cols-3 rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-1">
            {(["week", "month", "year"] as AttendanceReportMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-lg py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                  mode === m
                    ? "bg-volt text-[#0E0E11]"
                    : "text-[#9B9BA4] hover:text-[#FFFFFF]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[11px] uppercase tracking-wider text-[#9B9BA4] mb-1.5">
            {mode === "week"
              ? "Pick Week"
              : mode === "year"
                ? "Select Year"
                : "Select Month"}
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStepPeriod(-1)}
              className="rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-2.5 text-[#FFFFFF] hover:border-volt shrink-0"
              title={`Previous ${mode}`}
            >
              <CaretLeft size={16} />
            </button>

            <div className="flex-1 min-w-0">
              {mode === "month" && (
                <input
                  type="month"
                  value={monthValue}
                  onChange={(e) => {
                    if (e.target.value) setMonthValue(e.target.value);
                  }}
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-3 py-2 text-xs font-mono-num text-[#FFFFFF]"
                />
              )}
              {mode === "week" && (
                <input
                  type="date"
                  value={weekValue}
                  onChange={(e) => {
                    if (e.target.value) setWeekValue(e.target.value);
                  }}
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-3 py-2 text-xs font-mono-num text-[#FFFFFF]"
                />
              )}
              {mode === "year" && (
                <ThemedSelect
                  value={yearValue}
                  onChange={setYearValue}
                  options={yearOptions}
                />
              )}
            </div>

            <button
              type="button"
              onClick={() => handleStepPeriod(1)}
              className="rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-2.5 text-[#FFFFFF] hover:border-volt shrink-0"
              title={`Next ${mode}`}
            >
              <CaretRight size={16} />
            </button>

            <button
              type="button"
              onClick={handleResetToCurrent}
              className="rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-2.5 py-2 text-[11px] font-bold text-[#9B9BA4] hover:border-volt hover:text-volt shrink-0"
            >
              Now
            </button>
          </div>
        </div>
      </div>

      {report && mode === "week" && (
        <p className="text-xs font-mono-num text-[#9B9BA4]">
          Showing week:{" "}
          <span className="text-[#FFFFFF] font-bold">
            {formatDateIN(report.startKey)} → {formatDateIN(report.endKey)}
          </span>
        </p>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {!memberId ? (
        <div className="rounded-2xl border border-dashed border-[#9B9BA4]/25 bg-[#0E0E11] p-8 text-center text-xs text-[#9B9BA4]">
          Select a member above to view their Week, Month, or Year attendance.
        </div>
      ) : loading && !report ? (
        <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-8 text-center text-xs text-[#9B9BA4]">
          Loading attendance report...
        </div>
      ) : report ? (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-3.5">
              <p className="text-[11px] uppercase text-[#9B9BA4]">Days Present</p>
              <p className="font-mono-num text-xl font-extrabold text-volt mt-1">
                {report.summary.presentDays}
                <span className="text-xs font-normal text-[#9B9BA4]">
                  {" "}
                  / {report.totalDaysInRange}d
                </span>
              </p>
            </div>
            <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-3.5">
              <p className="text-[11px] uppercase text-[#9B9BA4]">
                Total Time ({report.summary.totalCheckIns} visits)
              </p>
              <p className="font-mono-num text-xl font-extrabold text-[#FFFFFF] mt-1">
                {report.summary.totalMinutes > 0
                  ? formatDurationHours(report.summary.totalMinutes)
                  : "0m"}
              </p>
            </div>
            <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-3.5">
              <p className="text-[11px] uppercase text-[#9B9BA4]">Batches</p>
              <p className="font-mono-num text-sm font-bold text-[#FFFFFF] mt-2">
                AM: <span className="text-volt">{report.summary.morningCount}</span>{" "}
                • PM: <span className="text-volt">{report.summary.eveningCount}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-3.5">
              <p className="text-[11px] uppercase text-[#9B9BA4]">Check-in Source</p>
              <p className="font-mono-num text-sm font-bold text-[#FFFFFF] mt-2">
                QR: <span className="text-volt">{report.summary.qrCount}</span> • Manual:{" "}
                <span className="text-[#FFFFFF]">{report.summary.manualCount}</span>
              </p>
            </div>
          </div>

          {/* Visual Grid by Mode */}
          {mode === "month" && (
            <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#FFFFFF]">
                  {formatMonthHeading(monthValue)} Calendar
                </span>
                <span className="text-[11px] text-[#9B9BA4]">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-volt mr-1 align-middle" />
                  Present day
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase text-[#9B9BA4]">
                {WEEKDAYS_MON_FIRST.map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthGridCells.map((cell, idx) => {
                  if (!cell.dateKey || !cell.dayNum) {
                    return <div key={`blank-${idx}`} className="h-11 rounded-lg" />;
                  }
                  const dayRecords = recordsByDate.get(cell.dateKey) || [];
                  const isPresent = dayRecords.length > 0;
                  const isToday = cell.dateKey === todayKey;
                  const mins = dayRecords.reduce(
                    (sum, r) => sum + Number(r.durationMinutes || 0),
                    0
                  );
                  return (
                    <div
                      key={cell.dateKey}
                      title={
                        isPresent
                          ? `${formatDateIN(cell.dateKey)}: ${dayRecords.length} check-in(s)${
                              mins > 0 ? ` (${formatDurationHours(mins)})` : ""
                            }`
                          : `${formatDateIN(cell.dateKey)}: Absent`
                      }
                      className={`h-11 rounded-xl border flex flex-col items-center justify-center text-xs transition ${
                        isPresent
                          ? "border-volt/60 bg-volt/15 text-[#FFFFFF]"
                          : isToday
                            ? "border-[#9B9BA4]/50 bg-[#16161B] text-[#FFFFFF]"
                            : "border-[#9B9BA4]/10 bg-[#16161B]/60 text-[#9B9BA4]"
                      }`}
                    >
                      <span
                        className={`font-mono-num font-bold leading-none ${
                          isPresent ? "text-volt" : ""
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {isPresent && (
                        <span className="text-[9px] font-mono-num text-[#FFFFFF]/90 mt-0.5 leading-none">
                          {mins > 0 ? formatDurationHours(mins) : "Live"}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === "week" && (
            <div className="grid grid-cols-7 gap-2">
              {weekDays.map((day) => {
                const dayRecords = recordsByDate.get(day.dateKey) || [];
                const isPresent = dayRecords.length > 0;
                const mins = dayRecords.reduce(
                  (sum, r) => sum + Number(r.durationMinutes || 0),
                  0
                );
                return (
                  <div
                    key={day.dateKey}
                    className={`rounded-2xl border p-2.5 text-center ${
                      isPresent
                        ? "border-volt/50 bg-volt/15"
                        : "border-[#9B9BA4]/15 bg-[#0E0E11]"
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase text-[#9B9BA4]">
                      {day.label}
                    </p>
                    <p className="font-mono-num text-sm font-extrabold text-[#FFFFFF] mt-0.5">
                      {day.dayNum}
                    </p>
                    <p
                      className={`text-[10px] font-bold mt-1 ${
                        isPresent ? "text-volt" : "text-[#9B9BA4]/60"
                      }`}
                    >
                      {isPresent
                        ? mins > 0
                          ? formatDurationHours(mins)
                          : "Present"
                        : "—"}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {mode === "year" && report.monthlyBreakdown.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {report.monthlyBreakdown.map((item, idx) => {
                const hasVisits = item.presentDays > 0;
                return (
                  <button
                    key={item.monthKey}
                    type="button"
                    onClick={() => {
                      setMonthValue(item.monthKey);
                      setMode("month");
                    }}
                    className={`rounded-2xl border p-3 text-left transition ${
                      hasVisits
                        ? "border-volt/40 bg-volt/10 hover:border-volt"
                        : "border-[#9B9BA4]/15 bg-[#0E0E11] hover:border-[#9B9BA4]/40"
                    }`}
                    title={`Open ${MONTH_LABELS[idx]} ${yearValue} attendance`}
                  >
                    <p className="text-[11px] font-bold uppercase text-[#9B9BA4]">
                      {MONTH_LABELS[idx]}
                    </p>
                    <p
                      className={`font-mono-num text-lg font-extrabold mt-0.5 ${
                        hasVisits ? "text-volt" : "text-[#9B9BA4]"
                      }`}
                    >
                      {item.presentDays}d
                    </p>
                    <p className="text-[10px] font-mono-num text-[#9B9BA4] mt-0.5">
                      {item.totalMinutes > 0
                        ? formatDurationHours(item.totalMinutes)
                        : "0 visits"}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Detailed Punch-In / Punch-Out Table */}
          <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#9B9BA4]/15">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FFFFFF] flex items-center gap-1.5">
                <Clock size={14} className="text-volt" />
                Attendance Log ({report.records.length})
              </p>
              {loading && (
                <span className="text-[11px] text-volt">Refreshing...</span>
              )}
            </div>

            {report.records.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#9B9BA4]">
                No attendance found for {report.member.name} in this {mode}.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#9B9BA4]/15 uppercase text-[#9B9BA4] bg-[#16161B]/60">
                    <tr>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-3">Batch</th>
                      <th className="py-2.5 px-3">In → Out</th>
                      <th className="py-2.5 px-3">Hours</th>
                      <th className="py-2.5 px-4">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#9B9BA4]/10">
                    {report.records.map((att) => (
                      <tr key={att._id} className="hover:bg-[#16161B]/50">
                        <td className="py-2.5 px-4 font-mono-num text-[#FFFFFF] whitespace-nowrap">
                          {formatDateIN(att.dateKey)}
                        </td>
                        <td className="py-2.5 px-3 uppercase text-[11px] text-[#9B9BA4]">
                          {att.batch}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num text-[#FFFFFF] whitespace-nowrap">
                          {formatTimeIN(att.punchIn)} →{" "}
                          {att.punchOut ? formatTimeIN(att.punchOut) : "Inside"}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num text-volt whitespace-nowrap">
                          {att.punchOut
                            ? formatDurationHours(att.durationMinutes)
                            : "Live"}
                        </td>
                        <td className="py-2.5 px-4">
                          {att.source === "Manual" ? (
                            <span
                              title={att.manualNote || "Manual — by Admin"}
                              className="rounded-full border border-[#9B9BA4]/35 bg-[#16161B] px-2.5 py-0.5 text-[10px] font-bold text-[#9B9BA4] whitespace-nowrap"
                            >
                              Manual — by Admin
                            </span>
                          ) : (
                            <span className="rounded-full bg-volt/15 px-2.5 py-0.5 text-[10px] font-bold text-volt">
                              QR
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
