"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowSquareOut,
  Barbell,
  CalendarCheck,
  ChartBar,
  ChatCircleText,
  CheckCircle,
  Clock,
  CurrencyInr,
  DownloadSimple,
  FilePdf,
  ForkKnife,
  House,
  List,
  MagnifyingGlass,
  Palette,
  Phone,
  Plus,
  Printer,
  QrCode,
  SignOut,
  Trash,
  UploadSimple,
  Users,
  UserSwitch,
  Warning,
  WhatsappLogo,
  X,
  XCircle,
} from "@phosphor-icons/react";
import { BrandLogo } from "./BrandLogo";
import { ExerciseLibraryPanel, type LibraryExercise } from "./ExerciseLibraryPanel";
import { ExerciseMedia } from "./ExerciseMedia";
import { DietLibraryPanel } from "./DietLibraryPanel";
import { MemberAttendanceHistory } from "./MemberAttendanceHistory";
import { ThemeSettingsPanel } from "./ThemeSettingsPanel";
import { templateToMealsText, type DietTemplate } from "@/lib/diet-templates";
import { ThemedSelect } from "./ThemedSelect";
import { STARTER_PLANS } from "@/data/starter-plans";
import {
  buildWaMeUrl,
  formatCurrencyINR,
  formatDateIN,
  formatDurationHours,
  formatTimeIN,
  GYM_INFO,
} from "@/lib/constants";

type OwnerTab =
  | "daily"
  | "members"
  | "gate_qr"
  | "theme"
  | "manual_attendance"
  | "fees"
  | "renewals"
  | "missing"
  | "plans"
  | "enquiries"
  | "trials"
  | "whatsapp";

interface OwnerMember {
  id: string;
  name: string;
  email: string;
  age: number | null;
  weightKg: number | null;
  whatsappNumber: string;
  qrToken: string;
  createdAt: string;
  membership: {
    id: string;
    planId: string;
    planName: string;
    planSlug: string;
    startDate: string;
    expiryDate: string;
    status: "active" | "expired" | "none";
    feeStatus: "paid" | "pending" | "overdue";
    amountDue: number;
    daysToExpiry: number | null;
  } | null;
  lastAttendance: string | null;
  presentToday: boolean;
  daysSinceLastVisit: number;
  hasWorkoutPlan: boolean;
  hasDietPlan: boolean;
  dietPlan?: { title?: string } | null;
  dietPdf?: {
    filename: string;
    sizeBytes: number;
    uploadedAt: string;
    url: string;
    downloadUrl: string;
  } | null;
}

interface CatalogExercise {
  _id: string;
  code: string;
  name: string;
  bodyPart: string;
  target: string;
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  instructions: string[];
  mediaUrl?: string;
}

interface TemplateConfig {
  triggerType: string;
  label: string;
  metaTemplateName: string;
  languageCode: string;
  enabled: boolean;
  body: string;
}

interface AttendanceItem {
  _id: string;
  userId: string;
  memberName: string;
  whatsappNumber: string;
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

interface OwnerDashboardPayload {
  dailyReport: {
    dateKey: string;
    todaysJoinings: number;
    todaysFeesCollected: number;
    todaysAttendanceCount: number;
    liveInsideCount: number;
    todaysEnquiriesCount: number;
    todaysTrialsCount: number;
    totalMembers: number;
    activeMembers: number;
    renewalDueCount: number;
    missingCount: number;
    pendingVerificationsCount?: number;
  };
  members: OwnerMember[];
  liveInsideMembers: AttendanceItem[];
  recentAttendances: AttendanceItem[];
  renewalList: OwnerMember[];
  missingMembers: OwnerMember[];
  pendingFeeMembers: OwnerMember[];
  pendingPayments?: Array<{
    _id: string;
    userId: string;
    memberName: string;
    whatsappNumber: string;
    planName: string;
    amountInr: number;
    method: string;
    status: string;
    utrNumber?: string;
    notes?: string;
    paidAt: string;
  }>;
  paymentQr?: {
    hasUploadedQr: boolean;
    upiId: string;
    payeeName: string;
    qrUrl: string;
    upiQrDataUrl: string;
    updatedAt: string | null;
  };
  payments: Array<{
    _id: string;
    memberName: string;
    whatsappNumber: string;
    planName: string;
    amountInr: number;
    method: string;
    status: string;
    utrNumber?: string;
    notes?: string;
    paidAt: string;
  }>;
  plans: Array<{
    _id: string;
    name: string;
    slug: string;
    durationDays: number;
    priceInr: number;
  }>;
  exercises: CatalogExercise[];
  enquiries: Array<{
    _id: string;
    name: string;
    phone: string;
    goal: string;
    message: string;
    status: "new" | "called" | "joined";
    createdAt: string;
  }>;
  trialBookings: Array<{
    _id: string;
    name: string;
    whatsappNumber: string;
    preferredDate: string;
    preferredBatch: "morning" | "evening";
    goal: string;
    status: "booked" | "came" | "joined" | "no-show";
    createdAt: string;
  }>;
  whatsapp: {
    cloudApiConfigured: boolean;
    templates: TemplateConfig[];
    logs: Array<{
      _id: string;
      recipientName: string;
      whatsappNumber: string;
      triggerType: string;
      templateName: string;
      messagePreview: string;
      channel: string;
      deliveryStatus: string;
      errorMessage?: string;
      sentAt: string;
    }>;
  };
}

export function OwnerDashboardClient() {
  const router = useRouter();
  const [data, setData] = useState<OwnerDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<OwnerTab>("daily");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  // Filters
  const [memberSearch, setMemberSearch] = useState("");
  const [memberStatusFilter, setMemberStatusFilter] = useState<"all" | "active" | "expired">("all");

  // Gate QR & Admin Manual Attendance
  const [gateQr, setGateQr] = useState<{
    gateUrl: string;
    qrDataUrl: string;
    generatedAt: string;
    updatedBy?: string;
    tokenLength?: number;
  } | null>(null);
  const [confirmRegenerateQr, setConfirmRegenerateQr] = useState(false);
  const [regeneratingQr, setRegeneratingQr] = useState(false);
  const [manualForm, setManualForm] = useState(() => ({
    memberId: "",
    dateKey: new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10),
    punchInTime: "06:30",
    punchOutTime: "07:45",
    manualNote: "",
  }));
  const [submittingManual, setSubmittingManual] = useState(false);
  const [togglingMemberId, setTogglingMemberId] = useState<string | null>(null);
  const [attendanceViewMode, setAttendanceViewMode] = useState<"recent" | "member">("recent");
  const [historyMemberId, setHistoryMemberId] = useState("");
  const [historyModalMemberId, setHistoryModalMemberId] = useState<string | null>(null);
  const [attendanceRefreshKey, setAttendanceRefreshKey] = useState(0);

  // Fees Entry Form
  const [feeMode, setFeeMode] = useState<"record_fee" | "add_member">("record_fee");
  const [feeForm, setFeeForm] = useState({
    memberId: "",
    name: "",
    email: "",
    whatsappNumber: "",
    age: "",
    weightKg: "",
    planId: "",
    amountInr: "",
    method: "cash" as "cash" | "upi" | "card" | "online",
    notes: "",
  });
  const [submittingFee, setSubmittingFee] = useState(false);

  // Gym Payment QR Settings & Verification Queue
  const [paymentQrUpiId, setPaymentQrUpiId] = useState("");
  const [paymentQrPayee, setPaymentQrPayee] = useState("Panesar Gym");
  const [paymentQrFile, setPaymentQrFile] = useState<File | null>(null);
  const [paymentQrInitialized, setPaymentQrInitialized] = useState(false);
  const [savingPaymentQr, setSavingPaymentQr] = useState(false);
  const [verifyingPaymentId, setVerifyingPaymentId] = useState<string | null>(null);

  // Plans Manager State (Workout + Diet)
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [planSubTab, setPlanSubTab] = useState<"workout" | "diet">("workout");
  const [ownerPickerDayIdx, setOwnerPickerDayIdx] = useState<number | null>(null);
  const [assigningStarter, setAssigningStarter] = useState<string | null>(null);
  const [workoutTitle, setWorkoutTitle] = useState("Panesar Custom Strength & Hypertrophy");
  const [workoutGoal, setWorkoutGoal] = useState("Muscle Gain & Fat Loss");
  const [workoutDays, setWorkoutDays] = useState<
    Array<{
      weekday?: string;
      dayName: string;
      focus: string;
      isRestDay?: boolean;
      exercises: Array<{
        exerciseCode: string;
        name?: string;
        bodyPart?: string;
        equipment?: string;
        mediaUrl?: string;
        sets: number;
        warmupSets?: number;
        reps: string;
        restSeconds: number;
        supersetGroup?: string;
      }>;
    }>
  >([
    {
      weekday: "Mon",
      dayName: "Mon — Push (Chest, Shoulders & Triceps)",
      focus: "chest • shoulders • upper arms",
      isRestDay: false,
      exercises: [
        { exerciseCode: "0025", name: "Barbell Bench Press", bodyPart: "chest", equipment: "barbell", mediaUrl: "https://static.exercisedb.dev/media/EIeI8Vf.gif", warmupSets: 2, sets: 4, reps: "8-10", restSeconds: 90 },
        { exerciseCode: "1226", name: "Ez Barbell Standing Overhead Press", bodyPart: "shoulders", equipment: "ez barbell", mediaUrl: "", sets: 3, reps: "8-10", restSeconds: 90 },
        { exerciseCode: "0200", name: "Cable Pushdown (With Rope Attachment)", bodyPart: "upper arms", equipment: "cable", mediaUrl: "https://static.exercisedb.dev/media/dU605di.gif", sets: 3, reps: "12-15", restSeconds: 60 },
      ],
    },
    {
      weekday: "Tue",
      dayName: "Tue — Pull & Legs",
      focus: "back • upper legs • waist",
      isRestDay: false,
      exercises: [
        { exerciseCode: "2330", name: "Cable Lat Pulldown Full Range Of Motion", bodyPart: "back", equipment: "cable", mediaUrl: "https://static.exercisedb.dev/media/LEprlgG.gif", sets: 4, reps: "10-12", restSeconds: 75 },
        { exerciseCode: "0043", name: "Barbell Full Squat", bodyPart: "upper legs", equipment: "barbell", mediaUrl: "https://static.exercisedb.dev/media/iYzB0Cz.gif", warmupSets: 2, sets: 4, reps: "8-10", restSeconds: 120 },
        { exerciseCode: "0472", name: "Hanging Leg Raise", bodyPart: "waist", equipment: "body weight", mediaUrl: "https://static.exercisedb.dev/media/I3tsCnC.gif", sets: 3, reps: "12-15", restSeconds: 60 },
      ],
    },
  ]);

  const [dietPdfFile, setDietPdfFile] = useState<File | null>(null);
  const [dietPdfTitle, setDietPdfTitle] = useState("Personalized Diet Chart (PDF)");
  const [dietPdfNotes, setDietPdfNotes] = useState("");
  const [uploadingDietPdf, setUploadingDietPdf] = useState(false);
  const [removingDietPdf, setRemovingDietPdf] = useState(false);
  const [showManualDietForm, setShowManualDietForm] = useState(false);

  const [dietForm, setDietForm] = useState({
    title: "Panesar Balanced Recomp Plan",
    dailyCalories: 2300,
    proteinGrams: 155,
    carbsGrams: 240,
    fatsGrams: 70,
    waterLiters: 4,
    mealsText:
      "7:30 AM | Pre-Workout | 1 Banana + Black Coffee\n9:30 AM | Breakfast | 4 Egg Whites + 2 Whole Eggs + Oats\n1:30 PM | Lunch | 160g Paneer/Chicken + 2 Phulkas + Curd\n5:30 PM | Snack | Roasted Chana + Whey/Buttermilk\n8:45 PM | Dinner | Grilled Protein + Stir-Fry Veggies",
  });

  // Templates editor
  const [templatesDraft, setTemplatesDraft] = useState<TemplateConfig[]>([]);
  const [savingTemplates, setSavingTemplates] = useState(false);
  const [runningCron, setRunningCron] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/owner/dashboard", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.replace("/login");
        return;
      }
      const json = (await res.json()) as OwnerDashboardPayload;
      setData(json);
      setTemplatesDraft(json.whatsapp.templates || []);
      if (json.paymentQr && !paymentQrInitialized) {
        setPaymentQrUpiId(json.paymentQr.upiId || "");
        setPaymentQrPayee(json.paymentQr.payeeName || "Panesar Gym");
        setPaymentQrInitialized(true);
      }
      if (json.members.length > 0 && !selectedMemberId) {
        setSelectedMemberId(json.members[0].id);
      }
      if (json.members.length > 0 && !feeForm.memberId) {
        setFeeForm((p) => ({
          ...p,
          memberId: json.members[0].id,
          planId: json.plans[1]?._id || json.plans[0]?._id || "",
          amountInr: String(json.plans[1]?.priceInr || json.plans[0]?.priceInr || 1200),
        }));
      }
      if (json.members.length > 0 && !manualForm.memberId) {
        setManualForm((p) => ({ ...p, memberId: json.members[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, [router, selectedMemberId, feeForm.memberId, manualForm.memberId, paymentQrInitialized]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileSidebarOpen]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const loadGateQr = useCallback(async () => {
    const res = await fetch("/api/owner/gate-qr", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        gateUrl: string;
        qrDataUrl: string;
        generatedAt: string;
        updatedBy?: string;
        tokenLength?: number;
      };
      setGateQr(json);
    }
  }, []);

  async function handleRegenerateGateQr() {
    setRegeneratingQr(true);
    setBanner(null);
    try {
      const res = await fetch("/api/owner/gate-qr", { method: "POST" });
      if (res.ok) {
        const json = (await res.json()) as {
          gateUrl: string;
          qrDataUrl: string;
          generatedAt: string;
          updatedBy?: string;
          tokenLength?: number;
        };
        setGateQr(json);
        setConfirmRegenerateQr(false);
        setBanner("Naya Gate QR generate ho gaya hai! Purana QR ab kaam nahi karega — naya QR print karke gate par lagayein.");
      } else {
        setBanner("Unable to generate new Gate QR right now.");
      }
    } finally {
      setRegeneratingQr(false);
    }
  }

  useEffect(() => {
    if (tab !== "gate_qr" || gateQr) return;
    let active = true;
    fetch("/api/owner/gate-qr", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            gateUrl: string;
            qrDataUrl: string;
            generatedAt: string;
            updatedBy?: string;
            tokenLength?: number;
          } | null
        ) => {
          if (active && json) setGateQr(json);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [tab, gateQr]);

  async function handleManualAttendance(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingManual(true);
    setBanner(null);
    try {
      const res = await fetch("/api/owner/attendance/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(manualForm),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setBanner(json.error || "Unable to save manual attendance.");
      } else {
        setBanner("Manual attendance recorded and marked as Manual — by Admin.");
        setManualForm((p) => ({ ...p, manualNote: "" }));
        setAttendanceRefreshKey((k) => k + 1);
        await loadDashboard();
      }
    } finally {
      setSubmittingManual(false);
    }
  }

  async function handleToggleTodayAttendance(member: OwnerMember) {
    const nextPresent = !member.presentToday;
    setTogglingMemberId(member.id);
    setBanner(null);
    try {
      const res = await fetch("/api/owner/attendance/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: member.id,
          action: nextPresent ? "mark_present" : "mark_absent",
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        attendance?: { batch?: string };
      };
      if (!res.ok) {
        setBanner(json.error || "Unable to update attendance.");
      } else {
        if (nextPresent) {
          const batchLabel =
            json.attendance?.batch === "morning" ? "Morning" : "Evening";
          setBanner(
            `${member.name} marked PRESENT (${batchLabel} batch • Manual — by Admin).`
          );
        } else {
          setBanner(`${member.name} marked ABSENT for today.`);
        }
        setAttendanceRefreshKey((k) => k + 1);
        await loadDashboard();
      }
    } finally {
      setTogglingMemberId(null);
    }
  }

  async function handleSubmitFee(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingFee(true);
    setBanner(null);
    try {
      const res = await fetch("/api/owner/fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...feeForm, mode: feeMode }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setBanner(json.error || "Unable to save fee entry.");
      } else {
        setBanner(
          feeMode === "add_member"
            ? "New member registered and fee recorded digitally!"
            : "Fee payment recorded & membership updated!"
        );
        setFeeForm((p) => ({
          ...p,
          name: "",
          email: "",
          whatsappNumber: "",
          notes: "",
        }));
        await loadDashboard();
      }
    } finally {
      setSubmittingFee(false);
    }
  }

  async function handleVerifyPayment(paymentId: string, action: "approve" | "reject") {
    setVerifyingPaymentId(paymentId);
    setBanner(null);
    try {
      const res = await fetch("/api/owner/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId, action }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setBanner(json.error || "Unable to process payment verification.");
      } else {
        setBanner(
          action === "approve"
            ? "Payment verified & approved! Member's plan has been activated/extended."
            : "Payment alert rejected without extending membership."
        );
        await loadDashboard();
      }
    } finally {
      setVerifyingPaymentId(null);
    }
  }

  async function handleSavePaymentQr(e: React.FormEvent) {
    e.preventDefault();
    setSavingPaymentQr(true);
    setBanner(null);
    try {
      const fd = new FormData();
      fd.append("upiId", paymentQrUpiId.trim());
      fd.append("payeeName", paymentQrPayee.trim() || "Panesar Gym");
      if (paymentQrFile) {
        fd.append("file", paymentQrFile);
      }
      const res = await fetch("/api/owner/payment-qr", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        paymentQr?: { upiId: string; payeeName: string };
      };
      if (!res.ok) {
        setBanner(json.error || "Unable to save payment QR settings.");
      } else {
        setPaymentQrFile(null);
        if (json.paymentQr) {
          setPaymentQrUpiId(json.paymentQr.upiId);
          setPaymentQrPayee(json.paymentQr.payeeName);
        }
        setBanner("Gym UPI Payment QR settings saved! Members can now scan & submit alerts.");
        await loadDashboard();
      }
    } finally {
      setSavingPaymentQr(false);
    }
  }

  async function handleDeletePaymentQrImage() {
    setSavingPaymentQr(true);
    setBanner(null);
    try {
      const res = await fetch("/api/owner/payment-qr", { method: "DELETE" });
      if (res.ok) {
        setBanner("Uploaded QR image removed.");
        await loadDashboard();
      } else {
        setBanner("Unable to remove QR image.");
      }
    } finally {
      setSavingPaymentQr(false);
    }
  }

  async function handleUpdateLeadStatus(
    kind: "enquiry" | "trial",
    id: string,
    status: string
  ) {
    await fetch("/api/owner/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, status }),
    });
    await loadDashboard();
  }

  async function handleAssignStarterToMember(
    starterId: "ppl" | "upper_lower" | "full_body" | "five_by_five"
  ) {
    if (!selectedMemberId) return;
    setAssigningStarter(starterId);
    try {
      const res = await fetch("/api/owner/plans/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "starter_workout",
          memberId: selectedMemberId,
          starterId,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        workoutPlan?: {
          title: string;
          goal: string;
          days: typeof workoutDays;
        };
      };
      if (res.ok && json.workoutPlan) {
        setWorkoutTitle(json.workoutPlan.title);
        setWorkoutGoal(json.workoutPlan.goal);
        setWorkoutDays(json.workoutPlan.days);
        setBanner("Starter plan assigned to member dashboard!");
        await loadDashboard();
      }
    } finally {
      setAssigningStarter(null);
    }
  }

  async function handleAssignWorkout(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMemberId) return;
    const res = await fetch("/api/owner/plans/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "workout",
        memberId: selectedMemberId,
        workout: {
          title: workoutTitle,
          goal: workoutGoal,
          days: workoutDays,
        },
      }),
    });
    if (res.ok) {
      setBanner("Workout plan assigned to member dashboard!");
      await loadDashboard();
    }
  }

  function loadDietTemplateIntoEditor(t: DietTemplate) {
    setDietForm({
      title: t.title,
      dailyCalories: t.dailyCalories,
      proteinGrams: t.proteinGrams,
      carbsGrams: t.carbsGrams,
      fatsGrams: t.fatsGrams,
      waterLiters: t.waterLiters,
      mealsText: templateToMealsText(t),
    });
    setShowManualDietForm(true);
    setBanner(`"${t.title}" loaded into the editor — change portions, then Save.`);
    setTimeout(() => {
      document.getElementById("manual-diet-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  async function handleAssignDiet(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMemberId) return;
    const meals = dietForm.mealsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [time, name, itemsRaw] = line.split("|").map((s) => s.trim());
        return {
          time: time || "Meal",
          name: name || "Nutrition",
          items: (itemsRaw || "").split("+").map((i) => i.trim()).filter(Boolean),
        };
      });

    const res = await fetch("/api/owner/plans/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "diet",
        memberId: selectedMemberId,
        diet: {
          title: dietForm.title,
          dailyCalories: Number(dietForm.dailyCalories),
          proteinGrams: Number(dietForm.proteinGrams),
          carbsGrams: Number(dietForm.carbsGrams),
          fatsGrams: Number(dietForm.fatsGrams),
          waterLiters: Number(dietForm.waterLiters),
          meals,
        },
      }),
    });
    if (res.ok) {
      setBanner("Diet plan assigned to member dashboard!");
      await loadDashboard();
    }
  }

  async function handleUploadDietPdf(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMemberId || !dietPdfFile) return;
    setUploadingDietPdf(true);
    setBanner(null);
    try {
      const fd = new FormData();
      fd.append("memberId", selectedMemberId);
      fd.append("title", dietPdfTitle);
      fd.append("notes", dietPdfNotes);
      fd.append("file", dietPdfFile);

      const res = await fetch("/api/owner/diet/upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setBanner(json.error || "Unable to upload Diet PDF.");
      } else {
        setBanner("Diet PDF uploaded! Member can now view and download it on their dashboard.");
        setDietPdfFile(null);
        setDietPdfNotes("");
        await loadDashboard();
      }
    } finally {
      setUploadingDietPdf(false);
    }
  }

  async function handleRemoveDietPdf() {
    if (!selectedMemberId) return;
    setRemovingDietPdf(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/owner/diet/upload?memberId=${encodeURIComponent(selectedMemberId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setBanner("Removed uploaded Diet PDF for member.");
        await loadDashboard();
      }
    } finally {
      setRemovingDietPdf(false);
    }
  }

  async function handleSaveTemplates() {
    setSavingTemplates(true);
    try {
      const res = await fetch("/api/owner/whatsapp/templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templates: templatesDraft }),
      });
      if (res.ok) {
        setBanner("WhatsApp message templates saved!");
        await loadDashboard();
      }
    } finally {
      setSavingTemplates(false);
    }
  }

  async function handleRunDailyFollowup() {
    setRunningCron(true);
    try {
      const res = await fetch("/api/cron/whatsapp-followups", {
        method: "POST",
      });
      const json = (await res.json()) as {
        summary?: {
          renewalsProcessed: number;
          missingMembersProcessed: number;
          pendingFeesProcessed: number;
          trialMorningProcessed: number;
        };
      };
      if (res.ok && json.summary) {
        setBanner(
          `Daily follow-up run complete: ${json.summary.renewalsProcessed} renewals, ${json.summary.missingMembersProcessed} missing members, ${json.summary.pendingFeesProcessed} pending fees, ${json.summary.trialMorningProcessed} trial reminders processed.`
        );
        await loadDashboard();
      }
    } finally {
      setRunningCron(false);
    }
  }

  const filteredMembers = useMemo(() => {
    if (!data) return [];
    return data.members.filter((m) => {
      const matchesQuery =
        !memberSearch ||
        m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
        m.whatsappNumber.includes(memberSearch) ||
        m.qrToken.toLowerCase().includes(memberSearch.toLowerCase());
      const matchesStatus =
        memberStatusFilter === "all" ||
        m.membership?.status === memberStatusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [data, memberSearch, memberStatusFilter]);

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF] flex items-center justify-center p-6">
        <div className="max-w-5xl w-full space-y-4">
          <div className="h-12 w-56 rounded-2xl bg-[#16161B] animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-[#16161B] animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: OwnerTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: "daily", label: "Daily Report", icon: ChartBar },
    { id: "members", label: "All Members", icon: Users, badge: data.dailyReport.totalMembers },
    { id: "gate_qr", label: "Gate QR", icon: QrCode },
    { id: "manual_attendance", label: "Manual Attendance", icon: Clock, badge: data.dailyReport.liveInsideCount },
    { id: "fees", label: "Fees Entry", icon: CurrencyInr, badge: data.pendingPayments?.length || undefined },
    { id: "renewals", label: "Renewal List", icon: CalendarCheck, badge: data.renewalList.length },
    { id: "missing", label: "Missing Members", icon: Warning, badge: data.missingMembers.length },
    { id: "plans", label: "Plans Manager", icon: Barbell },
    { id: "enquiries", label: "Enquiries / Leads", icon: ChatCircleText, badge: data.enquiries.filter((e) => e.status === "new").length },
    { id: "trials", label: "Free Trial Bookings", icon: UserSwitch, badge: data.trialBookings.filter((t) => t.status === "booked").length },
    { id: "whatsapp", label: "WhatsApp Automation", icon: WhatsappLogo },
    { id: "theme", label: "Theme", icon: Palette },
  ];

  return (
    <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF] flex flex-col lg:flex-row">
      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden print:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-[#0E0E11]/80 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-[#9B9BA4]/20 bg-[#16161B] p-5 overflow-y-auto"
            >
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#9B9BA4]/15 shrink-0">
                  <Link href="/" onClick={() => setMobileSidebarOpen(false)}>
                    <BrandLogo />
                  </Link>
                  <button
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-2 text-[#9B9BA4] hover:border-volt hover:text-[#FFFFFF]"
                  >
                    <X size={18} weight="bold" />
                  </button>
                </div>

                <nav className="flex flex-col gap-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTab(item.id);
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                          active
                            ? "bg-volt text-[#0E0E11]"
                            : "text-[#9B9BA4] hover:bg-[#0E0E11] hover:text-[#FFFFFF]"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon size={18} weight={active ? "fill" : "bold"} />
                          {item.label}
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="rounded-full bg-[#0E0E11] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-volt">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="space-y-2 pt-4 mt-6 border-t border-[#9B9BA4]/15">
                <Link
                  href="/"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#9B9BA4] hover:text-[#FFFFFF]"
                >
                  <House size={15} /> View Landing Page
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#9B9BA4] hover:text-volt"
                >
                  <SignOut size={15} /> Sign Out
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col border-r border-[#9B9BA4]/15 bg-[#16161B] p-5 justify-between shrink-0 print:hidden">
        <div className="flex flex-col gap-5">
          <Link
            href="/"
            className="block pb-4 border-b border-[#9B9BA4]/15 shrink-0"
          >
            <BrandLogo />
          </Link>

          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                    active
                      ? "bg-volt text-[#0E0E11]"
                      : "text-[#9B9BA4] hover:bg-[#0E0E11] hover:text-[#FFFFFF]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} weight={active ? "fill" : "bold"} />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono-num text-[11px] font-extrabold ${
                        active
                          ? "bg-[#0E0E11] text-volt"
                          : "bg-[#0E0E11] text-volt"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[#9B9BA4]/15">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#9B9BA4] hover:text-[#FFFFFF]"
          >
            <House size={15} /> View Landing Page
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#9B9BA4] hover:text-volt"
          >
            <SignOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-[#9B9BA4]/15 bg-[#16161B]/80 backdrop-blur-md px-3.5 sm:px-8 py-3.5 sm:py-4 print:hidden">
          <div className="flex items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              <button
                type="button"
                aria-label={mobileSidebarOpen ? "Close sidebar" : "Open sidebar"}
                aria-expanded={mobileSidebarOpen}
                onClick={() => setMobileSidebarOpen((v) => !v)}
                className="lg:hidden inline-flex items-center justify-center rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-2 text-[#FFFFFF] hover:border-volt hover:text-volt transition shrink-0"
              >
                {mobileSidebarOpen ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
              </button>
              <div className="lg:hidden shrink-0">
                <Link href="/">
                  <BrandLogo compact />
                </Link>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-volt truncate">
                  <span className="sm:hidden">Owner Panel</span>
                  <span className="hidden sm:inline">Owner Operations Center</span>
                </p>
                <h1 className="font-display text-base sm:text-2xl font-extrabold tracking-tight truncate">
                  <span className="sm:hidden">Panesar Gym</span>
                  <span className="hidden sm:inline">Panesar Gym Management</span>
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTab("fees")}
                className="whitespace-nowrap rounded-full bg-volt px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
              >
                <span className="sm:hidden">+ Fee</span>
                <span className="hidden sm:inline">+ Record Fee</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className="hidden sm:inline-flex lg:hidden rounded-full border border-[#9B9BA4]/25 p-2 text-[#9B9BA4] hover:text-volt"
              >
                <SignOut size={18} />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {banner && (
            <div className="flex items-center justify-between rounded-2xl border border-volt/45 bg-[#16161B] px-5 py-3.5 text-sm">
              <span>{banner}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="text-[#9B9BA4] hover:text-[#FFFFFF]"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* 1. DAILY REPORT */}
          {tab === "daily" && (
            <div className="space-y-6">
              {(data.pendingPayments?.length || 0) > 0 && (
                <div className="rounded-2xl border border-volt bg-volt/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Clock size={22} weight="bold" className="text-volt shrink-0" />
                    <div>
                      <p className="font-bold text-sm text-volt">
                        {data.pendingPayments!.length} Member Payment Alert
                        {data.pendingPayments!.length > 1 ? "s" : ""} Waiting Verification
                      </p>
                      <p className="text-xs text-[#9B9BA4] mt-0.5">
                        Members paid via Cash or Gym UPI QR — verify &amp; approve in Fees Entry to activate their plan.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("fees")}
                    className="rounded-full bg-volt px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] shrink-0"
                  >
                    Verify Payments
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  {
                    label: "Today's New Joinings",
                    value: data.dailyReport.todaysJoinings,
                    accent: false,
                  },
                  {
                    label: "Fees Collected Today",
                    value: formatCurrencyINR(data.dailyReport.todaysFeesCollected),
                    accent: true,
                  },
                  {
                    label: "Today's Attendance",
                    value: data.dailyReport.todaysAttendanceCount,
                    accent: false,
                  },
                  {
                    label: "Today's Enquiries",
                    value: data.dailyReport.todaysEnquiriesCount,
                    accent: false,
                  },
                  {
                    label: "Trial Bookings Today",
                    value: data.dailyReport.todaysTrialsCount,
                    accent: true,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className={`rounded-2xl border p-5 ${
                      kpi.accent
                        ? "border-volt/40 bg-[#16161B]"
                        : "border-[#9B9BA4]/20 bg-[#16161B]"
                    }`}
                  >
                    <p className="text-xs text-[#9B9BA4]">{kpi.label}</p>
                    <p
                      className={`mt-2 font-mono-num text-2xl sm:text-3xl font-extrabold ${
                        kpi.accent ? "text-volt" : "text-[#FFFFFF]"
                      }`}
                    >
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Live Inside Gym + Gate QR Shortcuts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 rounded-3xl border border-volt/30 bg-[#16161B] p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <QrCode size={22} className="text-volt" weight="bold" />
                      <div>
                        <h2 className="font-display text-xl font-extrabold">
                          Today&apos;s Live Attendance
                        </h2>
                        <p className="text-xs text-[#9B9BA4]">
                          Inside gym right now:{" "}
                          <span className="font-mono-num font-bold text-volt">
                            {data.dailyReport.liveInsideCount}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTab("gate_qr")}
                        className="rounded-xl bg-volt px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider text-[#0E0E11]"
                      >
                        Gate QR
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab("manual_attendance")}
                        className="rounded-xl border border-[#9B9BA4]/30 px-3.5 py-2 text-[11px] font-bold text-[#FFFFFF] hover:border-volt"
                      >
                        Manual Entry
                      </button>
                    </div>
                  </div>

                  {data.liveInsideMembers.length === 0 ? (
                    <p className="text-xs text-[#9B9BA4] rounded-2xl border border-[#9B9BA4]/15 bg-[#0E0E11] px-4 py-4">
                      No members are currently punched in without a Punch Out today.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {data.liveInsideMembers.map((att) => (
                        <div
                          key={att._id}
                          className="flex items-center justify-between rounded-2xl border border-[#9B9BA4]/15 bg-[#0E0E11] px-4 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-bold text-[#FFFFFF]">{att.memberName}</p>
                            <p className="text-[11px] text-[#9B9BA4] uppercase">
                              {att.batch} batch • Punch In {formatTimeIN(att.punchIn)}
                            </p>
                          </div>
                          <span className="rounded-full bg-volt/15 px-2.5 py-0.5 text-[11px] font-bold text-volt">
                            Inside ({att.source})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Urgent Alerts Summary */}
                <div className="lg:col-span-6 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
                  <h2 className="font-display text-xl font-extrabold">
                    Retention Watchlist
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setTab("renewals")}
                      className="rounded-2xl border border-volt/30 bg-[#0E0E11] p-4 text-left hover:border-volt"
                    >
                      <p className="text-xs text-[#9B9BA4]">Expiring Next 7 Days</p>
                      <p className="mt-1 font-mono-num text-2xl font-black text-volt">
                        {data.renewalList.length}
                      </p>
                      <p className="text-[11px] text-[#9B9BA4] mt-1">
                        Send 1-tap WhatsApp →
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("missing")}
                      className="rounded-2xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-4 text-left hover:border-volt"
                    >
                      <p className="text-xs text-[#9B9BA4]">Absent 7+ Days</p>
                      <p className="mt-1 font-mono-num text-2xl font-black text-[#FFFFFF]">
                        {data.missingMembers.length}
                      </p>
                      <p className="text-[11px] text-[#9B9BA4] mt-1">
                        Follow up before they quit →
                      </p>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. ALL MEMBERS */}
          {tab === "members" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <MagnifyingGlass
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BA4]"
                  />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search member by name, phone, QR token..."
                    className="w-full rounded-full border border-[#9B9BA4]/25 bg-[#16161B] pl-10 pr-4 py-2.5 text-sm text-[#FFFFFF] focus:border-volt focus:outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  {(["all", "active", "expired"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setMemberStatusFilter(st)}
                      className={`rounded-full px-4 py-2 text-xs font-bold uppercase ${
                        memberStatusFilter === st
                          ? "bg-volt text-[#0E0E11]"
                          : "bg-[#16161B] border border-[#9B9BA4]/20 text-[#9B9BA4]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#9B9BA4]/15 text-xs uppercase text-[#9B9BA4] bg-[#0E0E11]/60">
                      <tr>
                        <th className="py-3.5 px-5">Member</th>
                        <th className="py-3.5 px-4">Plan</th>
                        <th className="py-3.5 px-4">Expiry</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Last Visit</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#9B9BA4]/10">
                      {filteredMembers.map((m) => (
                        <tr key={m.id} className="hover:bg-[#0E0E11]/40">
                          <td className="py-3.5 px-5">
                            <p className="font-bold text-[#FFFFFF]">{m.name}</p>
                            <p className="font-mono-num text-xs text-[#9B9BA4]">
                              +{m.whatsappNumber} • {m.qrToken}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            {m.membership?.planName || "No Plan"}
                          </td>
                          <td className="py-3.5 px-4 font-mono-num text-xs text-[#9B9BA4]">
                            {formatDateIN(m.membership?.expiryDate)}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                m.membership?.status === "active"
                                  ? "bg-volt/15 text-volt"
                                  : "bg-[#0E0E11] border border-[#9B9BA4]/30 text-[#9B9BA4]"
                              }`}
                            >
                              {m.membership?.status || "none"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#9B9BA4]">
                            {m.daysSinceLastVisit === 0
                              ? "Today"
                              : `${m.daysSinceLastVisit}d ago`}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={togglingMemberId === m.id}
                                onClick={() => handleToggleTodayAttendance(m)}
                                className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition disabled:opacity-50 ${
                                  m.presentToday
                                    ? "bg-volt text-[#0E0E11] hover:brightness-95"
                                    : "border border-[#9B9BA4]/30 bg-[#0E0E11] text-[#9B9BA4] hover:border-volt hover:text-[#FFFFFF]"
                                }`}
                                title={
                                  m.presentToday
                                    ? "Marked Present today — click to mark Absent"
                                    : "Default Absent today — click to mark Present (auto Morning/Evening batch)"
                                }
                              >
                                {togglingMemberId === m.id
                                  ? "..."
                                  : m.presentToday
                                    ? "Present"
                                    : "Absent"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setHistoryModalMemberId(m.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-volt/35 bg-volt/10 px-2.5 py-1.5 text-[11px] font-bold text-volt hover:bg-volt hover:text-[#0E0E11] transition"
                                title="View Week / Month / Year Attendance"
                              >
                                <CalendarCheck size={13} weight="bold" />
                                History
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setManualForm((p) => ({ ...p, memberId: m.id }));
                                  setTab("manual_attendance");
                                }}
                                className="rounded-lg border border-[#9B9BA4]/25 px-2.5 py-1.5 text-[11px] font-bold text-[#FFFFFF] hover:border-volt"
                              >
                                Log Attendance
                              </button>
                              <a
                                href={buildWaMeUrl(
                                  m.whatsappNumber,
                                  `Namaste ${m.name} ji, Panesar Gym se hain.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg bg-volt p-1.5 text-[#0E0E11]"
                                title="WhatsApp Member"
                              >
                                <WhatsappLogo size={15} weight="fill" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* GATE QR PRINTABLE POSTER */}
          {tab === "gate_qr" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
                <div>
                  <h2 className="font-display text-2xl font-extrabold">
                    Single Gate QR Code Poster
                  </h2>
                  <p className="text-xs text-[#9B9BA4]">
                    Print and stick this QR poster inside Panesar Gym. It stays active forever until you manually click{" "}
                    <strong className="text-[#FFFFFF]">Generate New QR</strong>.
                  </p>
                  {gateQr?.generatedAt && (
                    <p className="mt-1.5 text-xs font-mono-num text-volt">
                      Generated on: {formatDateIN(gateQr.generatedAt)} at{" "}
                      {formatTimeIN(gateQr.generatedAt)}
                      {gateQr.updatedBy ? ` • by ${gateQr.updatedBy}` : ""}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmRegenerateQr(true)}
                    className="rounded-full border border-volt/50 bg-[#16161B] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-volt hover:bg-volt/10"
                  >
                    Generate New QR
                  </button>
                  <button
                    type="button"
                    onClick={loadGateQr}
                    className="rounded-full border border-[#9B9BA4]/30 px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:border-volt"
                  >
                    Refresh View
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-full bg-volt px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                  >
                    <Printer size={16} weight="bold" /> Print Gate QR
                  </button>
                </div>
              </div>

              {confirmRegenerateQr && (
                <div className="rounded-3xl border border-volt bg-[#16161B] p-6 space-y-4 print:hidden">
                  <div className="flex items-start gap-3">
                    <Warning size={22} weight="fill" className="text-volt shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="font-display text-lg font-extrabold text-[#FFFFFF]">
                        Confirm New Gate QR Generation
                      </h3>
                      <p className="text-sm font-semibold text-volt">
                        Purana QR abhi se kaam karna band kar dega. Naya QR print karke gate par lagana hoga.
                      </p>
                      <p className="text-xs text-[#9B9BA4]">
                        This immediately invalidates any old printed QR or saved phone screenshot. There is no automatic rotation — only manual regeneration changes it.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={regeneratingQr}
                      onClick={handleRegenerateGateQr}
                      className="rounded-full bg-volt px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] disabled:opacity-60"
                    >
                      {regeneratingQr ? "Generating..." : "Yes, Generate New QR Now"}
                    </button>
                    <button
                      type="button"
                      disabled={regeneratingQr}
                      onClick={() => setConfirmRegenerateQr(false)}
                      className="rounded-full border border-[#9B9BA4]/30 px-5 py-2.5 text-xs font-bold text-[#FFFFFF]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="mx-auto max-w-lg rounded-3xl border-4 border-volt bg-[#16161B] p-8 sm:p-10 text-center space-y-6">
                <div className="space-y-2 flex flex-col items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/panesar-logo.webp"
                    alt="Panesar Gym Emblem"
                    className="h-20 w-20 rounded-full border-2 border-volt object-cover scale-[1.04]"
                  />
                  <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-volt">
                    Official Entrance Check-In
                  </p>
                  <h3 className="font-display text-3xl font-black uppercase tracking-tight text-[#FFFFFF]">
                    {GYM_INFO.name}
                  </h3>
                  <p className="text-xs text-[#9B9BA4]">
                    {GYM_INFO.subtitle} • {GYM_INFO.address}
                  </p>
                </div>

                <div className="mx-auto inline-block rounded-3xl border-4 border-volt bg-[#0E0E11] p-4">
                  {gateQr?.qrDataUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={gateQr.qrDataUrl}
                      alt="Panesar Gym Gate QR Code"
                      className="h-64 w-64 rounded-2xl"
                    />
                  ) : (
                    <div className="h-64 w-64 flex items-center justify-center text-xs text-[#9B9BA4]">
                      Generating Gate QR...
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="font-display text-lg font-extrabold text-[#FFFFFF]">
                    Scan QR to Punch In &amp; Punch Out
                  </p>
                  <p className="text-xs text-[#9B9BA4]">
                    Morning Batch: {GYM_INFO.morningBatch} • Evening Batch: {GYM_INFO.eveningBatch}
                  </p>
                  <p className="text-[11px] text-[#9B9BA4]">
                    Missed Punch Outs close automatically at 10:00 PM daily.
                  </p>
                  {gateQr?.gateUrl && (
                    <p className="font-mono-num text-[11px] text-volt break-all pt-1">
                      {gateQr.gateUrl}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MANUAL ATTENDANCE (ADMIN ONLY) */}
          {tab === "manual_attendance" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleManualAttendance}
                className="lg:col-span-5 rounded-3xl border border-volt/30 bg-[#16161B] p-6 space-y-4"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-volt">
                    Admin Override Only
                  </p>
                  <h2 className="font-display text-xl font-extrabold mt-1">
                    Manual Attendance Entry
                  </h2>
                  <p className="text-xs text-[#9B9BA4] mt-1">
                    Use when a member forgot their phone or missed scanning the Gate QR. Saved entries are clearly tagged as{" "}
                    <span className="text-[#FFFFFF] font-bold">Manual — by Admin</span>.
                  </p>
                </div>

                <div>
                  <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                    Select Member
                  </label>
                  <ThemedSelect
                    value={manualForm.memberId}
                    onChange={(val) =>
                      setManualForm((p) => ({ ...p, memberId: val }))
                    }
                    options={data.members.map((m) => ({
                      value: m.id,
                      label: `${m.name} (+${m.whatsappNumber})`,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={manualForm.dateKey}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, dateKey: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                      Punch In Time
                    </label>
                    <input
                      type="time"
                      required
                      value={manualForm.punchInTime}
                      onChange={(e) =>
                        setManualForm((p) => ({ ...p, punchInTime: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                      Punch Out Time (Optional)
                    </label>
                    <input
                      type="time"
                      value={manualForm.punchOutTime}
                      onChange={(e) =>
                        setManualForm((p) => ({ ...p, punchOutTime: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                    Admin Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Member forgot phone at home"
                    value={manualForm.manualNote}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, manualNote: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingManual || !manualForm.memberId}
                  className="w-full rounded-full bg-volt py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] disabled:opacity-50"
                >
                  {submittingManual ? "Saving..." : "Record Manual Attendance"}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      {attendanceViewMode === "member"
                        ? "Member Attendance (Week / Month / Year)"
                        : "Recent Gate & Manual Attendance Log"}
                    </h3>
                    <p className="text-xs text-[#9B9BA4]">
                      Currently inside gym:{" "}
                      <span className="font-mono-num font-bold text-volt">
                        {data.dailyReport.liveInsideCount}
                      </span>
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-1">
                    <button
                      type="button"
                      onClick={() => setAttendanceViewMode("recent")}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition ${
                        attendanceViewMode === "recent"
                          ? "bg-volt text-[#0E0E11]"
                          : "text-[#9B9BA4] hover:text-[#FFFFFF]"
                      }`}
                    >
                      All Recent
                    </button>
                    <button
                      type="button"
                      onClick={() => setAttendanceViewMode("member")}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition ${
                        attendanceViewMode === "member"
                          ? "bg-volt text-[#0E0E11]"
                          : "text-[#9B9BA4] hover:text-[#FFFFFF]"
                      }`}
                    >
                      Member Report
                    </button>
                  </div>
                </div>

                {attendanceViewMode === "member" ? (
                  <MemberAttendanceHistory
                    members={data.members}
                    memberId={
                      historyMemberId ||
                      manualForm.memberId ||
                      data.members[0]?.id ||
                      ""
                    }
                    onChangeMemberId={setHistoryMemberId}
                    refreshKey={attendanceRefreshKey}
                  />
                ) : (
                <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#9B9BA4]/15 uppercase text-[#9B9BA4]">
                      <tr>
                        <th className="py-3 pr-3">Member</th>
                        <th className="py-3 pr-3">Date</th>
                        <th className="py-3 pr-3">In → Out</th>
                        <th className="py-3 pr-3">Hours</th>
                        <th className="py-3">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#9B9BA4]/10">
                      {data.recentAttendances.map((att) => (
                        <tr key={att._id} className="hover:bg-[#0E0E11]/50">
                          <td className="py-3 pr-3">
                            <button
                              type="button"
                              onClick={() => setHistoryModalMemberId(att.userId)}
                              className="text-left group"
                              title="View full Week / Month / Year attendance"
                            >
                              <p className="font-bold text-[#FFFFFF] group-hover:text-volt transition">
                                {att.memberName}
                              </p>
                              <p className="text-[11px] uppercase text-[#9B9BA4]">{att.batch}</p>
                            </button>
                          </td>
                          <td className="py-3 pr-3 font-mono-num text-[#9B9BA4] whitespace-nowrap">
                            {formatDateIN(att.dateKey)}
                          </td>
                          <td className="py-3 pr-3 font-mono-num text-[#FFFFFF] whitespace-nowrap">
                            {formatTimeIN(att.punchIn)} →{" "}
                            {att.punchOut ? formatTimeIN(att.punchOut) : "Inside"}
                          </td>
                          <td className="py-3 pr-3 font-mono-num text-volt">
                            {att.punchOut ? formatDurationHours(att.durationMinutes) : "Live"}
                          </td>
                          <td className="py-3">
                            {att.source === "Manual" ? (
                              <span
                                title={att.manualNote || "Manual — by Admin"}
                                className="rounded-full border border-[#9B9BA4]/35 bg-[#0E0E11] px-2.5 py-0.5 text-[10px] font-bold text-[#9B9BA4] whitespace-nowrap"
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
            </div>
          )}

          {/* 3. FEES ENTRY (Verification Queue + Payment QR + Digital Register) */}
          {tab === "fees" && (
            <div className="space-y-6">
              {/* Pending Member Payment Alerts */}
              <div className="rounded-3xl border border-volt/35 bg-[#16161B] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-[#FFFFFF]">
                      Pending Member Payment Alerts ({data.pendingPayments?.length || 0})
                    </h2>
                    <p className="text-xs text-[#9B9BA4] mt-0.5">
                      Verify UTR number in your UPI app or confirm Cash received at desk before approving.
                    </p>
                  </div>
                </div>

                {!data.pendingPayments || data.pendingPayments.length === 0 ? (
                  <p className="text-xs text-[#9B9BA4]">
                    No pending payment verification alerts right now.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {data.pendingPayments.map((alert) => {
                      const isWorking = verifyingPaymentId === alert._id;
                      return (
                        <div
                          key={alert._id}
                          className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4 flex flex-col justify-between gap-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-bold text-sm text-[#FFFFFF]">
                                {alert.memberName}
                              </p>
                              <p className="text-xs text-[#9B9BA4]">
                                +{alert.whatsappNumber} • {alert.planName}
                              </p>
                            </div>
                            <span className="font-mono-num text-base font-black text-volt">
                              {formatCurrencyINR(alert.amountInr)}
                            </span>
                          </div>

                          <div className="rounded-xl border border-[#9B9BA4]/15 bg-[#16161B] px-3 py-2 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="uppercase font-bold text-[#FFFFFF]">
                                Mode: {alert.method}
                              </span>
                              <span className="font-mono-num text-[#9B9BA4]">
                                {formatDateIN(alert.paidAt)}
                              </span>
                            </div>
                            {alert.utrNumber ? (
                              <p className="font-mono-num text-volt">
                                UTR: {alert.utrNumber}
                              </p>
                            ) : null}
                            {alert.notes ? (
                              <p className="text-[#9B9BA4]">Note: {alert.notes}</p>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={isWorking}
                              onClick={() => handleVerifyPayment(alert._id, "approve")}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-volt py-2 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] disabled:opacity-50"
                            >
                              <CheckCircle size={15} weight="bold" />
                              {isWorking ? "Working..." : "Verify & Approve"}
                            </button>
                            <button
                              type="button"
                              disabled={isWorking}
                              onClick={() => handleVerifyPayment(alert._id, "reject")}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#9B9BA4]/30 px-4 py-2 text-xs font-bold uppercase text-[#9B9BA4] hover:border-[#FFFFFF] hover:text-[#FFFFFF] disabled:opacity-50"
                            >
                              <XCircle size={15} weight="bold" />
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-6">
                  <form
                    onSubmit={handleSubmitFee}
                    className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4"
                  >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-extrabold">
                    Digital Fee Entry
                  </h2>
                  <div className="flex rounded-full bg-[#0E0E11] p-1 border border-[#9B9BA4]/20 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setFeeMode("record_fee")}
                      className={`rounded-full px-3 py-1 ${
                        feeMode === "record_fee"
                          ? "bg-volt text-[#0E0E11]"
                          : "text-[#9B9BA4]"
                      }`}
                    >
                      Existing
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeeMode("add_member")}
                      className={`rounded-full px-3 py-1 ${
                        feeMode === "add_member"
                          ? "bg-volt text-[#0E0E11]"
                          : "text-[#9B9BA4]"
                      }`}
                    >
                      New Walk-in
                    </button>
                  </div>
                </div>

                {feeMode === "record_fee" ? (
                  <div>
                    <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                      Select Member
                    </label>
                    <ThemedSelect
                      value={feeForm.memberId}
                      onChange={(val) =>
                        setFeeForm((p) => ({ ...p, memberId: val }))
                      }
                      options={data.members.map((m) => ({
                        value: m.id,
                        label: `${m.name} (+${m.whatsappNumber})`,
                      }))}
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="New Member Name *"
                      value={feeForm.name}
                      onChange={(e) =>
                        setFeeForm((p) => ({ ...p, name: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="WhatsApp Number *"
                      value={feeForm.whatsappNumber}
                      onChange={(e) =>
                        setFeeForm((p) => ({
                          ...p,
                          whatsappNumber: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                    Plan
                  </label>
                  <ThemedSelect
                    value={feeForm.planId}
                    onChange={(val) => {
                      const pl = data.plans.find((x) => x._id === val);
                      setFeeForm((p) => ({
                        ...p,
                        planId: val,
                        amountInr: pl ? String(pl.priceInr) : p.amountInr,
                      }));
                    }}
                    options={data.plans.map((pl) => ({
                      value: pl._id,
                      label: `${pl.name} — ${formatCurrencyINR(pl.priceInr)}`,
                    }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                      Amount (₹)
                    </label>
                    <input
                      type="number"
                      required
                      value={feeForm.amountInr}
                      onChange={(e) =>
                        setFeeForm((p) => ({ ...p, amountInr: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm font-mono-num text-[#FFFFFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                      Payment Mode
                    </label>
                    <ThemedSelect
                      value={feeForm.method}
                      onChange={(val) =>
                        setFeeForm((p) => ({
                          ...p,
                          method: val as "cash" | "upi" | "card" | "online",
                        }))
                      }
                      options={[
                        { value: "cash", label: "Cash" },
                        { value: "upi", label: "UPI / GPay" },
                        { value: "card", label: "Card" },
                        { value: "online", label: "Online" },
                      ]}
                    />
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Receipt note (optional)"
                  value={feeForm.notes}
                  onChange={(e) =>
                    setFeeForm((p) => ({ ...p, notes: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                />

                  <button
                    type="submit"
                    disabled={submittingFee}
                    className="w-full rounded-full bg-volt py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                  >
                    {submittingFee ? "Recording..." : "Save Fee Entry"}
                  </button>
                </form>

                {/* Gym UPI Payment QR Upload & Configuration */}
                <form
                  onSubmit={handleSavePaymentQr}
                  className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-extrabold text-[#FFFFFF]">
                        Gym Payment UPI QR
                      </h3>
                      <p className="text-xs text-[#9B9BA4] mt-0.5">
                        Upload your PhonePe / GPay / Paytm QR photo or enter UPI ID so members can scan &amp; pay.
                      </p>
                    </div>
                    <QrCode size={22} className="text-volt shrink-0" weight="bold" />
                  </div>

                  {(data.paymentQr?.hasUploadedQr || data.paymentQr?.upiQrDataUrl) && (
                    <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4">
                      <div className="rounded-xl bg-[#FFFFFF] p-2 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            data.paymentQr.hasUploadedQr
                              ? data.paymentQr.qrUrl
                              : data.paymentQr.upiQrDataUrl
                          }
                          alt="Current Gym UPI QR"
                          className="h-28 w-28 object-contain"
                        />
                      </div>
                      <div className="space-y-1.5 text-center sm:text-left">
                        <p className="text-xs font-bold text-volt uppercase">
                          {data.paymentQr.hasUploadedQr ? "Uploaded QR Active" : "Auto UPI QR Active"}
                        </p>
                        <p className="text-xs text-[#9B9BA4]">
                          Payee: <span className="text-[#FFFFFF]">{data.paymentQr.payeeName}</span>
                        </p>
                        {data.paymentQr.upiId ? (
                          <p className="font-mono-num text-xs text-[#FFFFFF]">
                            {data.paymentQr.upiId}
                          </p>
                        ) : null}
                        {data.paymentQr.hasUploadedQr && (
                          <button
                            type="button"
                            disabled={savingPaymentQr}
                            onClick={handleDeletePaymentQrImage}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9B9BA4] hover:text-[#FFFFFF] pt-1"
                          >
                            <Trash size={13} />
                            Remove uploaded photo
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                      Upload QR Photo (PNG / JPG / WEBP, max 5 MB)
                    </label>
                    <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#9B9BA4]/35 bg-[#0E0E11] px-4 py-3 text-xs cursor-pointer hover:border-volt transition">
                      <span className="text-[#FFFFFF] truncate">
                        {paymentQrFile ? paymentQrFile.name : "Choose UPI QR screenshot or photo..."}
                      </span>
                      <UploadSimple size={16} className="text-volt shrink-0" />
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => setPaymentQrFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                        Gym UPI ID
                      </label>
                      <input
                        type="text"
                        placeholder="panesargym@okaxis"
                        value={paymentQrUpiId}
                        onChange={(e) => setPaymentQrUpiId(e.target.value)}
                        className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-3.5 py-2.5 text-sm font-mono-num text-[#FFFFFF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                        Payee Name
                      </label>
                      <input
                        type="text"
                        placeholder="Panesar Gym"
                        value={paymentQrPayee}
                        onChange={(e) => setPaymentQrPayee(e.target.value)}
                        className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-3.5 py-2.5 text-sm text-[#FFFFFF]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingPaymentQr}
                    className="w-full rounded-full border border-volt bg-volt/15 py-3 text-xs font-extrabold uppercase tracking-wider text-volt hover:bg-volt hover:text-[#0E0E11] transition disabled:opacity-50"
                  >
                    {savingPaymentQr ? "Saving QR..." : "Save Payment QR & UPI"}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-6">
                {/* Pending / Overdue */}
                <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6">
                  <h3 className="font-display text-lg font-bold mb-3">
                    Pending / Overdue Fees ({data.pendingFeeMembers.length})
                  </h3>
                  {data.pendingFeeMembers.length === 0 ? (
                    <p className="text-xs text-[#9B9BA4]">
                      All active members are paid up!
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.pendingFeeMembers.map((m) => (
                        <div
                          key={m.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0E0E11] p-4 border border-[#9B9BA4]/15"
                        >
                          <div>
                            <p className="font-bold text-sm">{m.name}</p>
                            <p className="text-xs text-[#9B9BA4]">
                              {m.membership?.planName} • Due:{" "}
                              <span className="text-volt font-mono-num">
                                {formatCurrencyINR(m.membership?.amountDue || 1200)}
                              </span>
                            </p>
                          </div>
                          <a
                            href={buildWaMeUrl(
                              m.whatsappNumber,
                              `Namaste ${m.name} ji, Panesar Gym se hain. Aapki ${m.membership?.planName} membership fee ₹${m.membership?.amountDue || 1200} pending hai. Kripya jaldi clear kar dein. Dhanyavaad!`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-volt px-4 py-2 text-xs font-extrabold text-[#0E0E11]"
                          >
                            <WhatsappLogo size={14} weight="fill" />
                            Send Fee Reminder
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Fee Ledger */}
                <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6">
                  <h3 className="font-display text-lg font-bold mb-3">
                    Recent Digital Fee Ledger
                  </h3>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {data.payments.map((p) => (
                      <div
                        key={p._id}
                        className="flex items-center justify-between rounded-xl bg-[#0E0E11] px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#FFFFFF]">{p.memberName}</p>
                          <p className="text-[#9B9BA4]">
                            {p.planName} • {p.method.toUpperCase()}
                            {p.utrNumber ? ` • UTR ${p.utrNumber}` : ""} • {formatDateIN(p.paidAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="block font-mono-num text-sm font-extrabold text-volt">
                            {formatCurrencyINR(p.amountInr)}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-[#9B9BA4]">
                            {p.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              </div>
            </div>
          )}

          {/* 4. RENEWAL LIST (Expiring within 7 days) */}
          {tab === "renewals" && (
            <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold">
                  Renewal List — Expiring Within 7 Days
                </h2>
                <p className="text-xs text-[#9B9BA4]">
                  One-tap WhatsApp messages auto-fill the member&apos;s name, plan, and expiry date.
                </p>
              </div>
              {data.renewalList.length === 0 ? (
                <p className="text-sm text-[#9B9BA4] py-6">
                  No plans expiring in the next 7 days.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.renewalList.map((m) => {
                    const expStr = formatDateIN(m.membership?.expiryDate);
                    const msg = `Namaste ${m.name} ji, Panesar Gym se hain. Aapka ${m.membership?.planName} plan ${expStr} ko expire ho raha hai. Renew karne ke liye gym aa jaiye ya is number par reply kar dijiye. Dhanyavaad!`;
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-volt/30 bg-[#0E0E11] p-5"
                      >
                        <div>
                          <div className="flex items-center gap-2.5">
                            <p className="font-bold text-base">{m.name}</p>
                            <span className="rounded-full bg-volt/15 px-2.5 py-0.5 font-mono-num text-xs font-bold text-volt">
                              {m.membership?.daysToExpiry === 0
                                ? "Expires Today"
                                : `${m.membership?.daysToExpiry}d left`}
                            </span>
                          </div>
                          <p className="text-xs text-[#9B9BA4] mt-1">
                            {m.membership?.planName} • Expires {expStr} • +{m.whatsappNumber}
                          </p>
                        </div>

                        <a
                          href={buildWaMeUrl(m.whatsappNumber, msg)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-full bg-volt px-5 py-2.5 text-xs font-extrabold text-[#0E0E11]"
                        >
                          <WhatsappLogo size={16} weight="fill" />
                          WhatsApp Renewal Reminder
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 5. MISSING MEMBERS (7+ days no attendance) */}
          {tab === "missing" && (
            <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold">
                  Missing Members — Absent 7+ Days
                </h2>
                <p className="text-xs text-[#9B9BA4]">
                  Catch inactive members early and check in before they drop out.
                </p>
              </div>
              {data.missingMembers.length === 0 ? (
                <p className="text-sm text-[#9B9BA4] py-6">
                  Every active member visited within the last 7 days!
                </p>
              ) : (
                <div className="space-y-3">
                  {data.missingMembers.map((m) => {
                    const msg = `Namaste ${m.name} ji, Panesar Gym se hain! Pichle ${m.daysSinceLastVisit} dinon se aap gym nahi aaye. Sab theek hai? Aaj evening batch (till 10:00 PM) mein zaroor aaiye — hum wait kar rahe hain!`;
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-5"
                      >
                        <div>
                          <div className="flex items-center gap-2.5">
                            <p className="font-bold text-base">{m.name}</p>
                            <span className="rounded-full border border-volt/40 px-2.5 py-0.5 font-mono-num text-xs font-bold text-volt">
                              {m.daysSinceLastVisit} days absent
                            </span>
                          </div>
                          <p className="text-xs text-[#9B9BA4] mt-1">
                            Last check-in: {formatDateIN(m.lastAttendance)} • +{m.whatsappNumber}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:+${m.whatsappNumber}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/30 px-4 py-2.5 text-xs font-bold text-[#FFFFFF]"
                          >
                            <Phone size={14} /> Call
                          </a>
                          <a
                            href={buildWaMeUrl(m.whatsappNumber, msg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-full bg-volt px-5 py-2.5 text-xs font-extrabold text-[#0E0E11]"
                          >
                            <WhatsappLogo size={16} weight="fill" />
                            WhatsApp Check-In
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 6. PLANS MANAGER (Workout & Diet) */}
          {tab === "plans" && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold">
                    Workout &amp; Diet Plans Manager
                  </h2>
                  <p className="text-xs text-[#9B9BA4]">
                    Assign openGym-structured workouts &amp; nutrition charts to any member.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <ThemedSelect
                    value={selectedMemberId}
                    onChange={(val) => setSelectedMemberId(val)}
                    className="w-full sm:w-64"
                    triggerClassName="border-volt/40"
                    options={data.members.map((m) => ({
                      value: m.id,
                      label: `Member: ${m.name}`,
                    }))}
                  />
                  <div className="flex rounded-full bg-[#0E0E11] p-1 border border-[#9B9BA4]/20 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setPlanSubTab("workout")}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 ${
                        planSubTab === "workout"
                          ? "bg-volt text-[#0E0E11]"
                          : "text-[#9B9BA4]"
                      }`}
                    >
                      <Barbell size={14} /> Workout
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlanSubTab("diet")}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 ${
                        planSubTab === "diet"
                          ? "bg-volt text-[#0E0E11]"
                          : "text-[#9B9BA4]"
                      }`}
                    >
                      <ForkKnife size={14} /> Diet
                    </button>
                  </div>
                </div>
              </div>

              {planSubTab === "workout" ? (
                <div className="space-y-6">
                  {/* 4 Quick Starter Templates */}
                  <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-volt">
                        1-Click Starter Templates
                      </span>
                      <h3 className="font-display text-lg font-extrabold">
                        Assign a Ready Weekly Routine to Selected Member
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {STARTER_PLANS.map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          disabled={assigningStarter === sp.id}
                          onClick={() => handleAssignStarterToMember(sp.id)}
                          className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4 text-left hover:border-volt transition space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase text-volt">
                              {sp.badge}
                            </span>
                            <span className="font-mono-num text-[10px] text-[#9B9BA4]">
                              {sp.daysPerWeek}d/wk
                            </span>
                          </div>
                          <p className="font-display text-sm font-bold text-[#FFFFFF]">
                            {sp.title}
                          </p>
                          <p className="text-[11px] font-bold text-volt">
                            {assigningStarter === sp.id ? "Assigning..." : "Assign Now →"}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={handleAssignWorkout}
                    className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                          Plan Title
                        </label>
                        <input
                          type="text"
                          required
                          value={workoutTitle}
                          onChange={(e) => setWorkoutTitle(e.target.value)}
                          className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                          Goal
                        </label>
                        <input
                          type="text"
                          required
                          value={workoutGoal}
                          onChange={(e) => setWorkoutGoal(e.target.value)}
                          className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      {workoutDays.map((day, dIdx) => (
                        <div
                          key={dIdx}
                          className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <input
                              type="text"
                              value={day.dayName}
                              onChange={(e) => {
                                const next = [...workoutDays];
                                next[dIdx].dayName = e.target.value;
                                setWorkoutDays(next);
                              }}
                              className="flex-1 min-w-[200px] rounded-lg border border-[#9B9BA4]/20 bg-[#16161B] px-3 py-1.5 text-sm font-bold text-volt"
                            />
                            <label className="inline-flex items-center gap-1.5 text-xs text-[#9B9BA4]">
                              <input
                                type="checkbox"
                                checked={Boolean(day.isRestDay)}
                                onChange={(e) => {
                                  const next = [...workoutDays];
                                  next[dIdx].isRestDay = e.target.checked;
                                  setWorkoutDays(next);
                                }}
                                className="accent-volt"
                              />
                              Rest Day
                            </label>
                            <button
                              type="button"
                              onClick={() => setOwnerPickerDayIdx(dIdx)}
                              className="inline-flex items-center gap-1 rounded-lg bg-volt px-3 py-1.5 text-xs font-extrabold text-[#0E0E11]"
                            >
                              <Plus size={14} weight="bold" /> Pick From Library
                            </button>
                          </div>

                          {!day.isRestDay && (
                            <div className="space-y-2">
                              {day.exercises.map((ex, eIdx) => {
                                const catMatch = data.exercises.find(
                                  (c) => c.code === ex.exerciseCode
                                );
                                const displayName = ex.name || catMatch?.name || ex.exerciseCode;
                                const displayMeta = `${ex.bodyPart || catMatch?.bodyPart || ""} • ${ex.equipment || catMatch?.equipment || ""}`;
                                return (
                                  <div
                                    key={eIdx}
                                    className="grid grid-cols-12 gap-2 items-center rounded-xl border border-[#9B9BA4]/15 bg-[#16161B] p-2.5"
                                  >
                                    <div className="col-span-12 sm:col-span-5 flex items-center gap-2.5">
                                      <ExerciseMedia
                                        name={displayName}
                                        bodyPart={ex.bodyPart || catMatch?.bodyPart}
                                        mediaUrl={ex.mediaUrl || catMatch?.mediaUrl}
                                        variant="thumb"
                                      />
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold text-[#FFFFFF] truncate">
                                          {displayName}
                                        </p>
                                        <p className="text-[10px] text-[#9B9BA4] uppercase">
                                          {displayMeta}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="col-span-3 sm:col-span-1">
                                      <input
                                        type="number"
                                        min={0}
                                        value={ex.warmupSets || 0}
                                        onChange={(e) => {
                                          const next = [...workoutDays];
                                          next[dIdx].exercises[eIdx].warmupSets = Number(e.target.value);
                                          setWorkoutDays(next);
                                        }}
                                        className="w-full rounded-lg border border-[#9B9BA4]/20 bg-[#0E0E11] px-2 py-1.5 text-xs font-mono-num text-[#9B9BA4]"
                                        title="Warmup Sets"
                                      />
                                    </div>
                                    <div className="col-span-3 sm:col-span-1">
                                      <input
                                        type="number"
                                        min={1}
                                        value={ex.sets}
                                        onChange={(e) => {
                                          const next = [...workoutDays];
                                          next[dIdx].exercises[eIdx].sets = Number(e.target.value);
                                          setWorkoutDays(next);
                                        }}
                                        className="w-full rounded-lg border border-[#9B9BA4]/20 bg-[#0E0E11] px-2 py-1.5 text-xs font-mono-num text-[#FFFFFF]"
                                        title="Working Sets"
                                      />
                                    </div>
                                    <div className="col-span-3 sm:col-span-2">
                                      <input
                                        type="text"
                                        value={ex.reps}
                                        onChange={(e) => {
                                          const next = [...workoutDays];
                                          next[dIdx].exercises[eIdx].reps = e.target.value;
                                          setWorkoutDays(next);
                                        }}
                                        className="w-full rounded-lg border border-[#9B9BA4]/20 bg-[#0E0E11] px-2 py-1.5 text-xs font-mono-num text-[#FFFFFF]"
                                        title="Reps"
                                      />
                                    </div>
                                    <div className="col-span-3 sm:col-span-1">
                                      <input
                                        type="number"
                                        step={15}
                                        value={ex.restSeconds}
                                        onChange={(e) => {
                                          const next = [...workoutDays];
                                          next[dIdx].exercises[eIdx].restSeconds = Number(e.target.value);
                                          setWorkoutDays(next);
                                        }}
                                        className="w-full rounded-lg border border-[#9B9BA4]/20 bg-[#0E0E11] px-2 py-1.5 text-xs font-mono-num text-[#FFFFFF]"
                                        title="Rest Seconds"
                                      />
                                    </div>
                                    <div className="col-span-9 sm:col-span-1">
                                      <ThemedSelect
                                        value={ex.supersetGroup || ""}
                                        onChange={(val) => {
                                          const next = [...workoutDays];
                                          next[dIdx].exercises[eIdx].supersetGroup = val;
                                          setWorkoutDays(next);
                                        }}
                                        triggerClassName="rounded-lg border-[#9B9BA4]/20 px-2 py-1.5 text-xs font-bold text-volt"
                                        menuClassName="min-w-[80px]"
                                        ariaLabel="Superset Group"
                                        options={[
                                          { value: "", label: "—" },
                                          { value: "A", label: "A" },
                                          { value: "B", label: "B" },
                                          { value: "C", label: "C" },
                                        ]}
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...workoutDays];
                                        next[dIdx].exercises.splice(eIdx, 1);
                                        setWorkoutDays(next);
                                      }}
                                      className="col-span-3 sm:col-span-1 flex justify-center text-[#9B9BA4] hover:text-volt"
                                    >
                                      <Trash size={15} />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setWorkoutDays((p) => [
                            ...p,
                            {
                              dayName: `Day ${p.length + 1} — Full Body / Conditioning`,
                              focus: "strength • cardio",
                              isRestDay: false,
                              exercises: [],
                            },
                          ])
                        }
                        className="rounded-full border border-[#9B9BA4]/30 px-5 py-2.5 text-xs font-bold text-[#FFFFFF]"
                      >
                        + Add Training Day
                      </button>
                      <button
                        type="submit"
                        className="rounded-full bg-volt px-7 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                      >
                        Assign Custom Plan to Member
                      </button>
                    </div>
                  </form>

                  {/* Owner Exercise Library Picker Modal */}
                  {ownerPickerDayIdx !== null && (
                    <div
                      className="fixed inset-0 z-50 bg-[#0E0E11]/95 backdrop-blur-md overflow-y-auto p-4 sm:p-6"
                      onClick={() => setOwnerPickerDayIdx(null)}
                    >
                      <div
                        className="max-w-6xl mx-auto space-y-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setOwnerPickerDayIdx(null)}
                            className="inline-flex items-center gap-2 rounded-full bg-volt px-5 py-2 text-xs font-extrabold text-[#0E0E11]"
                          >
                            Close Library <X size={15} />
                          </button>
                        </div>
                        <ExerciseLibraryPanel
                          exercises={data.exercises as LibraryExercise[]}
                          pickerMode
                          pickedCodes={
                            new Set(
                              (workoutDays[ownerPickerDayIdx]?.exercises || []).map(
                                (x) => x.exerciseCode
                              )
                            )
                          }
                          onPickExercise={(ex) => {
                            const next = [...workoutDays];
                            next[ownerPickerDayIdx].isRestDay = false;
                            next[ownerPickerDayIdx].exercises.push({
                              exerciseCode: ex.code,
                              name: ex.name,
                              bodyPart: ex.bodyPart,
                              equipment: ex.equipment,
                              mediaUrl: ex.mediaUrl || "",
                              sets: 3,
                              warmupSets: 0,
                              reps: "10-12",
                              restSeconds: 75,
                              supersetGroup: "",
                            });
                            setWorkoutDays(next);
                            setOwnerPickerDayIdx(null);
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Diet Library: ready PDF + manual plans by goal & budget */}
                  <DietLibraryPanel
                    memberId={selectedMemberId}
                    memberName={data.members.find((m) => m.id === selectedMemberId)?.name || ""}
                    currentTitle={data.members.find((m) => m.id === selectedMemberId)?.dietPlan?.title || null}
                    onAssigned={async (message, ok) => {
                      setBanner(message);
                      if (ok) await loadDashboard();
                    }}
                    onEdit={loadDietTemplateIntoEditor}
                  />

                  {/* Primary: Upload Diet Plan PDF */}
                  {(() => {
                    const selectedMember = data.members.find((m) => m.id === selectedMemberId);
                    const currentPdf = selectedMember?.dietPdf;
                    return (
                      <div className="rounded-3xl border border-volt/30 bg-[#16161B] p-6 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <span className="text-xs font-bold uppercase tracking-widest text-volt">
                              Custom PDF Upload
                            </span>
                            <h3 className="font-display text-xl font-extrabold mt-1">
                              Upload Diet Chart PDF for{" "}
                              <span className="text-volt">
                                {selectedMember?.name || "Member"}
                              </span>
                            </h3>
                            <p className="text-xs text-[#9B9BA4] mt-1">
                              Upload your ready PDF directly on the platform — no need to type meals manually. Members can view and download it right from their dashboard.
                            </p>
                          </div>
                        </div>

                        {currentPdf && (
                          <div className="rounded-2xl border border-volt/35 bg-[#0E0E11] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-volt/15 text-volt">
                                <FilePdf size={24} weight="fill" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#FFFFFF] truncate">
                                  {currentPdf.filename}
                                </p>
                                <p className="text-xs text-[#9B9BA4] font-mono-num">
                                  {Math.max(1, Math.round(currentPdf.sizeBytes / 1024))} KB • Uploaded{" "}
                                  {formatDateIN(currentPdf.uploadedAt)}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <a
                                href={currentPdf.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/30 px-3.5 py-2 text-xs font-bold text-[#FFFFFF] hover:border-volt"
                              >
                                <ArrowSquareOut size={14} /> View PDF
                              </a>
                              <a
                                href={currentPdf.downloadUrl}
                                download={currentPdf.filename}
                                className="inline-flex items-center gap-1.5 rounded-full bg-volt px-3.5 py-2 text-xs font-extrabold text-[#0E0E11]"
                              >
                                <DownloadSimple size={14} weight="bold" /> Download
                              </a>
                              <button
                                type="button"
                                disabled={removingDietPdf}
                                onClick={handleRemoveDietPdf}
                                className="inline-flex items-center gap-1 rounded-full border border-[#9B9BA4]/25 px-3 py-2 text-xs font-semibold text-[#9B9BA4] hover:border-volt hover:text-[#FFFFFF]"
                              >
                                <Trash size={14} /> {removingDietPdf ? "..." : "Remove"}
                              </button>
                            </div>
                          </div>
                        )}

                        <form onSubmit={handleUploadDietPdf} className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                                Diet Plan Title
                              </label>
                              <input
                                type="text"
                                value={dietPdfTitle}
                                onChange={(e) => setDietPdfTitle(e.target.value)}
                                placeholder="e.g. Fat Loss 2000 kcal Diet Chart"
                                className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                                Coach Note (Optional)
                              </label>
                              <input
                                type="text"
                                value={dietPdfNotes}
                                onChange={(e) => setDietPdfNotes(e.target.value)}
                                placeholder="e.g. Drink 4L water daily, take whey post-workout"
                                className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                              />
                            </div>
                          </div>

                          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-volt/45 bg-[#0E0E11] px-6 py-8 text-center cursor-pointer hover:border-volt transition">
                            <UploadSimple size={28} weight="bold" className="text-volt" />
                            <p className="mt-2 text-sm font-bold text-[#FFFFFF]">
                              {dietPdfFile ? dietPdfFile.name : "Click to choose Diet Plan PDF (.pdf)"}
                            </p>
                            <p className="mt-1 text-xs text-[#9B9BA4]">
                              {dietPdfFile
                                ? `${Math.max(1, Math.round(dietPdfFile.size / 1024))} KB ready to upload`
                                : "Supports any PDF chart up to 10 MB"}
                            </p>
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              onChange={(e) => {
                                const f = e.target.files?.[0] || null;
                                setDietPdfFile(f);
                              }}
                              className="sr-only"
                            />
                          </label>

                          <button
                            type="submit"
                            disabled={!dietPdfFile || uploadingDietPdf || !selectedMemberId}
                            className="inline-flex items-center gap-2 rounded-full bg-volt px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] disabled:opacity-50"
                          >
                            <UploadSimple size={15} weight="bold" />
                            {uploadingDietPdf ? "Uploading PDF..." : "Upload Diet PDF for Member"}
                          </button>
                        </form>
                      </div>
                    );
                  })()}

                  {/* Optional Manual Macros / Meal Editor */}
                  <div id="manual-diet-editor" className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-5 scroll-mt-24">
                    <button
                      type="button"
                      onClick={() => setShowManualDietForm((v) => !v)}
                      className="w-full flex items-center justify-between text-left"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#FFFFFF]">
                          Optional: Type Macros &amp; Meal Schedule Manually
                        </p>
                        <p className="text-xs text-[#9B9BA4]">
                          Expand only if you also want structured calorie/meal cards alongside or instead of a PDF.
                        </p>
                      </div>
                      <span className="rounded-full border border-[#9B9BA4]/30 px-3.5 py-1.5 text-xs font-bold text-volt">
                        {showManualDietForm ? "Hide Editor" : "Show Editor"}
                      </span>
                    </button>

                    {showManualDietForm && (
                      <form onSubmit={handleAssignDiet} className="mt-5 pt-5 border-t border-[#9B9BA4]/15 space-y-4">
                        <input
                          type="text"
                          required
                          value={dietForm.title}
                          onChange={(e) =>
                            setDietForm((p) => ({ ...p, title: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                        />
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          {[
                            ["Calories", "dailyCalories"],
                            ["Protein (g)", "proteinGrams"],
                            ["Carbs (g)", "carbsGrams"],
                            ["Fats (g)", "fatsGrams"],
                            ["Water (L)", "waterLiters"],
                          ].map(([label, key]) => (
                            <div key={key}>
                              <label className="block text-[11px] uppercase text-[#9B9BA4] mb-1">
                                {label}
                              </label>
                              <input
                                type="number"
                                step="0.5"
                                value={dietForm[key as keyof typeof dietForm]}
                                onChange={(e) =>
                                  setDietForm((p) => ({
                                    ...p,
                                    [key]: Number(e.target.value),
                                  }))
                                }
                                className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-3 py-2 text-sm font-mono-num text-[#FFFFFF]"
                              />
                            </div>
                          ))}
                        </div>
                        <div>
                          <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                            Meals (Format: Time | Meal Name | Item 1 + Item 2)
                          </label>
                          <textarea
                            rows={6}
                            value={dietForm.mealsText}
                            onChange={(e) =>
                              setDietForm((p) => ({ ...p, mealsText: e.target.value }))
                            }
                            className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-3 text-xs font-mono-num text-[#FFFFFF]"
                          />
                        </div>
                        <button
                          type="submit"
                          className="rounded-full bg-volt px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                        >
                          Save Text Diet Plan
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 7. ENQUIRIES / LEADS */}
          {tab === "enquiries" && (
            <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
              <h2 className="font-display text-2xl font-extrabold">
                Website Enquiries &amp; Leads
              </h2>
              <div className="space-y-3">
                {data.enquiries.map((enq) => (
                  <div
                    key={enq._id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-5"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <p className="font-bold">{enq.name}</p>
                        <span className="rounded-full bg-volt/15 px-2.5 py-0.5 text-[11px] font-bold text-volt">
                          {enq.goal}
                        </span>
                      </div>
                      <p className="text-xs text-[#9B9BA4] mt-1">
                        +{enq.phone} • {formatDateIN(enq.createdAt)}
                      </p>
                      {enq.message && (
                        <p className="text-xs text-[#FFFFFF] mt-2">&ldquo;{enq.message}&rdquo;</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <ThemedSelect
                        value={enq.status}
                        onChange={(val) =>
                          handleUpdateLeadStatus("enquiry", enq._id, val)
                        }
                        className="w-32"
                        triggerClassName="bg-[#16161B] px-3 py-2 text-xs font-bold"
                        options={[
                          { value: "new", label: "New" },
                          { value: "called", label: "Called" },
                          { value: "joined", label: "Joined" },
                        ]}
                      />
                      <a
                        href={buildWaMeUrl(
                          enq.phone,
                          `Namaste ${enq.name} ji, Panesar Gym (GNDU RC, Ladhewali Road) se hain. Aapne ${enq.goal} ke liye enquiry ki thi — aaj trial ya membership visit ke liye aa sakte hain!`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-volt px-4 py-2 text-xs font-extrabold text-[#0E0E11]"
                      >
                        <WhatsappLogo size={14} weight="fill" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. FREE TRIAL BOOKINGS */}
          {tab === "trials" && (
            <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
              <h2 className="font-display text-2xl font-extrabold">
                Free Trial Bookings
              </h2>
              <div className="space-y-3">
                {data.trialBookings.map((tr) => (
                  <div
                    key={tr._id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-5"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <p className="font-bold">{tr.name}</p>
                        <span className="rounded-full bg-volt/15 px-2.5 py-0.5 text-[11px] font-bold text-volt uppercase">
                          {tr.preferredBatch} batch
                        </span>
                      </div>
                      <p className="text-xs text-[#9B9BA4] mt-1">
                        Date: <span className="font-mono-num text-[#FFFFFF]">{tr.preferredDate}</span> • Goal: {tr.goal} • +{tr.whatsappNumber}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <ThemedSelect
                        value={tr.status}
                        onChange={(val) =>
                          handleUpdateLeadStatus("trial", tr._id, val)
                        }
                        className="w-36"
                        triggerClassName="bg-[#16161B] px-3 py-2 text-xs font-bold"
                        options={[
                          { value: "booked", label: "Booked" },
                          { value: "came", label: "Came" },
                          { value: "joined", label: "Joined" },
                          { value: "no-show", label: "No-Show" },
                        ]}
                      />
                      <a
                        href={buildWaMeUrl(
                          tr.whatsappNumber,
                          `Namaste ${tr.name} ji! Aapka Free Trial Panesar Gym (Ladhewali Road, Jalandhar) mein ${tr.preferredDate} (${tr.preferredBatch} batch) ke liye booked hai. Sports shoes leke aaiyega!`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-volt px-4 py-2 text-xs font-extrabold text-[#0E0E11]"
                      >
                        <WhatsappLogo size={14} weight="fill" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. WHATSAPP AUTOMATION & FOLLOW-UP LOG */}
          {tab === "theme" && <ThemeSettingsPanel onMessage={(m) => setBanner(m)} />}

          {tab === "whatsapp" && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-volt/35 bg-[#16161B] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        data.whatsapp.cloudApiConfigured
                          ? "bg-volt"
                          : "bg-[#9B9BA4]"
                      }`}
                    />
                    <span className="text-xs font-bold uppercase tracking-wider text-volt">
                      {data.whatsapp.cloudApiConfigured
                        ? "Meta WhatsApp Cloud API Connected (Layer 1 + Layer 2 Active)"
                        : "Layer 1 (One-Tap wa.me) Active • Cloud API Standby"}
                    </span>
                  </div>
                  <p className="text-xs text-[#9B9BA4] mt-1.5 max-w-2xl">
                    Official Meta WhatsApp Cloud API runs via a separate dedicated API number so
                    your main gym number (+91 98554 71618) stays safely on the WhatsApp Business app.
                    Daily cron checks 7d/2d/0d renewals, 7+ day absent members, pending fees, and
                    trial morning reminders.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={runningCron}
                  onClick={handleRunDailyFollowup}
                  className="shrink-0 rounded-full bg-volt px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] disabled:opacity-60"
                >
                  {runningCron ? "Running Follow-Up Job..." : "Run Daily Follow-Ups Now"}
                </button>
              </div>

              {/* Editable Message Templates */}
              <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      Editable WhatsApp Templates (No Code Required)
                    </h3>
                    <p className="text-xs text-[#9B9BA4]">
                      Edit wording or toggle auto-triggers; saved to MongoDB &amp;{" "}
                      <code>src/config/whatsapp-templates.json</code>.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingTemplates}
                    onClick={handleSaveTemplates}
                    className="rounded-full bg-volt px-5 py-2 text-xs font-extrabold text-[#0E0E11]"
                  >
                    {savingTemplates ? "Saving..." : "Save Templates"}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {templatesDraft.map((tpl, idx) => (
                    <div
                      key={tpl.triggerType}
                      className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-volt">
                          {tpl.label}
                        </span>
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#9B9BA4]">
                          <input
                            type="checkbox"
                            checked={tpl.enabled}
                            onChange={(e) => {
                              const next = [...templatesDraft];
                              next[idx].enabled = e.target.checked;
                              setTemplatesDraft(next);
                            }}
                            className="accent-volt"
                          />
                          Enabled
                        </label>
                      </div>
                      <p className="font-mono-num text-[11px] text-[#9B9BA4]">
                        Meta Template: {tpl.metaTemplateName}
                      </p>
                      <textarea
                        rows={3}
                        value={tpl.body}
                        onChange={(e) => {
                          const next = [...templatesDraft];
                          next[idx].body = e.target.value;
                          setTemplatesDraft(next);
                        }}
                        className="w-full rounded-xl border border-[#9B9BA4]/20 bg-[#16161B] p-3 text-xs text-[#FFFFFF]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Follow-up Log Table */}
              <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
                <h3 className="font-display text-lg font-bold">
                  WhatsApp Follow-up Log
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#9B9BA4]/15 uppercase text-[#9B9BA4]">
                      <tr>
                        <th className="py-3 pr-4">Date</th>
                        <th className="py-3 pr-4">Member / Lead</th>
                        <th className="py-3 pr-4">Template</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3">Preview</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#9B9BA4]/10">
                      {data.whatsapp.logs.map((log) => (
                        <tr key={log._id}>
                          <td className="py-3 pr-4 font-mono-num text-[#9B9BA4] whitespace-nowrap">
                            {formatDateIN(log.sentAt)}
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-bold text-[#FFFFFF]">{log.recipientName}</p>
                            <p className="font-mono-num text-[#9B9BA4]">+{log.whatsappNumber}</p>
                          </td>
                          <td className="py-3 pr-4 font-mono-num text-volt">
                            {log.templateName}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="rounded-full bg-[#0E0E11] border border-[#9B9BA4]/25 px-2.5 py-0.5 font-bold uppercase text-[#FFFFFF]">
                              {log.deliveryStatus}
                            </span>
                          </td>
                          <td className="py-3 text-[#9B9BA4] max-w-md truncate">
                            {log.messagePreview}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Member Week / Month / Year Attendance Modal */}
      {historyModalMemberId && (
        <div
          className="fixed inset-0 z-50 bg-[#0E0E11]/85 backdrop-blur-sm overflow-y-auto p-4 sm:p-6 flex items-start justify-center"
          onClick={() => setHistoryModalMemberId(null)}
        >
          <div
            className="w-full max-w-4xl rounded-3xl border border-volt/30 bg-[#16161B] p-5 sm:p-7 my-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <MemberAttendanceHistory
              members={data.members}
              memberId={historyModalMemberId}
              onChangeMemberId={setHistoryModalMemberId}
              onClose={() => setHistoryModalMemberId(null)}
              refreshKey={attendanceRefreshKey}
            />
          </div>
        </div>
      )}
    </div>
  );
}
