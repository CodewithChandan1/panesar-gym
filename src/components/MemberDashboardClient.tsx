"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowSquareOut,
  Barbell,
  Books,
  ChartLineUp,
  CheckCircle,
  ClockCountdown,
  Copy,
  CreditCard,
  DownloadSimple,
  FilePdf,
  ForkKnife,
  House,
  LinkSimple,
  List,
  PencilSimple,
  Play,
  Plus,
  QrCode,
  SignOut,
  Trash,
  UserCircle,
  UserPlus,
  WarningCircle,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import { BrandLogo } from "./BrandLogo";
import { ExerciseLibraryPanel, type LibraryExercise } from "./ExerciseLibraryPanel";
import { ExerciseMedia } from "./ExerciseMedia";
import { ThemedSelect } from "./ThemedSelect";
import { GuidedWorkoutSession } from "./GuidedWorkoutSession";
import { MemberProgressPanel, type ProgressPayload } from "./MemberProgressPanel";
import { STARTER_PLANS } from "@/data/starter-plans";
import { buildWaMeUrl, formatCurrencyINR, formatDateIN, formatDurationHours, formatTimeIN, GYM_INFO } from "@/lib/constants";

type MemberTab =
  | "membership"
  | "renew"
  | "attendance"
  | "workout"
  | "library"
  | "progress"
  | "diet"
  | "profile"
  | "trial";

interface WorkoutExercise {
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

interface WorkoutDay {
  weekday?: string;
  dayName: string;
  focus: string;
  isRestDay?: boolean;
  exercises: WorkoutExercise[];
}

interface MemberOverviewData {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    age: number | null;
    weightKg: number | null;
    goalWeightKg: number | null;
    whatsappNumber: string;
  };
  membership: {
    planId: string;
    planName: string;
    planSlug: string;
    startDate: string;
    expiryDate: string;
    status: string;
    feeStatus: string;
    amountDue: number;
    daysRemaining: number;
  } | null;
  plans: Array<{
    _id: string;
    name: string;
    slug: string;
    durationDays: number;
    priceInr: number;
    description: string;
    isPopular: boolean;
  }>;
  payments: Array<{
    _id: string;
    planName: string;
    amountInr: number;
    method: string;
    status: string;
    utrNumber?: string;
    paidAt: string;
    notes?: string;
  }>;
  paymentQr?: {
    hasUploadedQr: boolean;
    upiId: string;
    payeeName: string;
    qrUrl: string;
    upiQrDataUrl: string;
    updatedAt: string | null;
  };
  attendance: {
    monthCount: number;
    totalRecent: number;
    records: Array<{
      _id: string;
      dateKey: string;
      punchIn: string;
      punchOut: string | null;
      durationMinutes: number | null;
      source: "QR" | "Manual";
      manualNote?: string;
      autoClosedAt10PM?: boolean;
      batch: string;
    }>;
  };
  workoutPlan: {
    title: string;
    goal: string;
    starterTemplate?: string;
    assignedBy: string;
    days: WorkoutDay[];
  } | null;
  dietPlan: {
    title: string;
    dailyCalories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatsGrams: number;
    waterLiters: number;
    assignedBy: string;
    notes?: string;
    pdfMeta?: {
      hasPdf: boolean;
      filename: string;
      sizeBytes: number;
      uploadedAt: string;
      url: string;
      downloadUrl: string;
    } | null;
    meals: Array<{
      time: string;
      name: string;
      items: string[];
      notes?: string;
    }>;
  } | null;
  referredTrials: Array<{
    _id: string;
    name: string;
    whatsappNumber: string;
    preferredDate: string;
    preferredBatch: string;
    goal: string;
    status: string;
  }>;
}

export function MemberDashboardClient() {
  const router = useRouter();
  const [data, setData] = useState<MemberOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<MemberTab>("membership");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [selectedDayIdx, setSelectedDayIdx] = useState(() => {
    const jsDay = new Date().getDay(); // 0=Sun..6=Sat -> Mon=0..Sun=6
    return jsDay === 0 ? 6 : jsDay - 1;
  });
  const [activeExercise, setActiveExercise] = useState<WorkoutExercise | null>(null);
  const [exercises, setExercises] = useState<LibraryExercise[]>([]);
  const [progress, setProgress] = useState<ProgressPayload | null>(null);

  // Guided Workout Session + Routine Editor state
  const [sessionActive, setSessionActive] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState(false);
  const [routineDraft, setRoutineDraft] = useState<{
    title: string;
    goal: string;
    days: WorkoutDay[];
  } | null>(null);
  const [showLibraryPickerModal, setShowLibraryPickerModal] = useState(false);
  const [loadingStarter, setLoadingStarter] = useState<string | null>(null);
  const [savingRoutine, setSavingRoutine] = useState(false);

  // Renew state (UPI QR / Cash + Owner verification alert)
  const [renewMethod, setRenewMethod] = useState<"upi" | "cash">("upi");
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [renewUtr, setRenewUtr] = useState<string>("");
  const [renewNote, setRenewNote] = useState<string>("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [renewingId, setRenewingId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Profile form
  const [profileForm, setProfileForm] = useState({
    name: "",
    age: "",
    weightKg: "",
    goalWeightKg: "",
    whatsappNumber: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Friend Trial form
  const [friendTrial, setFriendTrial] = useState({
    name: "",
    whatsappNumber: "",
    preferredDate: new Date().toISOString().slice(0, 10),
    preferredBatch: "evening" as "morning" | "evening",
    goal: "General Fitness",
  });
  const [bookingTrial, setBookingTrial] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const [ovRes, exRes, progRes] = await Promise.all([
        fetch("/api/member/overview", { cache: "no-store" }),
        fetch("/api/exercises", { cache: "no-store" }),
        fetch("/api/member/workout-logs", { cache: "no-store" }),
      ]);

      if (ovRes.status === 401) {
        router.replace("/login");
        return;
      }
      const json = (await ovRes.json()) as MemberOverviewData;
      setData(json);
      setProfileForm({
        name: json.user.name || "",
        age: json.user.age ? String(json.user.age) : "",
        weightKg: json.user.weightKg ? String(json.user.weightKg) : "",
        goalWeightKg: json.user.goalWeightKg ? String(json.user.goalWeightKg) : "",
        whatsappNumber: json.user.whatsappNumber || "",
      });

      if (json.workoutPlan) {
        setRoutineDraft({
          title: json.workoutPlan.title,
          goal: json.workoutPlan.goal,
          days: json.workoutPlan.days,
        });
      }

      if (exRes.ok) {
        const exJson = (await exRes.json()) as { exercises?: LibraryExercise[] };
        setExercises(exJson.exercises || []);
      }

      if (progRes.ok) {
        const progJson = (await progRes.json()) as ProgressPayload;
        setProgress(progJson);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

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

  async function handleRenew(planId: string) {
    if (!planId) return;
    if (renewMethod === "upi" && renewUtr.trim().length < 6) {
      setStatusBanner("Please enter a valid UPI UTR / Transaction ID (minimum 6 characters) after paying.");
      return;
    }
    setRenewingId(planId);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/member/renew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          method: renewMethod,
          utrNumber: renewMethod === "upi" ? renewUtr.trim() : undefined,
          notes: renewNote.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok) {
        setRenewUtr("");
        setRenewNote("");
        setStatusBanner(
          "Payment alert submitted to Owner for verification! Your membership will activate once verified."
        );
        await loadOverview();
      } else {
        setStatusBanner(json.error || "Could not submit payment alert.");
      }
    } finally {
      setRenewingId(null);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/member/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok) {
        setStatusBanner("Profile updated successfully.");
        await loadOverview();
      } else {
        setStatusBanner(json.error || "Unable to update profile.");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleBookFriendTrial(e: React.FormEvent) {
    e.preventDefault();
    setBookingTrial(true);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/public/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(friendTrial),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok) {
        setStatusBanner(
          `Free Trial booked for ${friendTrial.name}! Reception & WhatsApp confirmation triggered.`
        );
        setFriendTrial((p) => ({ ...p, name: "", whatsappNumber: "" }));
        await loadOverview();
      } else {
        setStatusBanner(json.error || "Unable to book trial.");
      }
    } finally {
      setBookingTrial(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF] flex items-center justify-center p-6">
        <div className="w-full max-w-4xl space-y-4">
          <div className="h-12 w-48 rounded-2xl bg-[#16161B] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-36 rounded-3xl bg-[#16161B] animate-pulse" />
            <div className="h-36 rounded-3xl bg-[#16161B] animate-pulse" />
            <div className="h-36 rounded-3xl bg-[#16161B] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  async function handleSelectStarterPlan(
    starterId: "ppl" | "upper_lower" | "full_body" | "five_by_five"
  ) {
    setLoadingStarter(starterId);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/member/workout-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ starterId }),
      });
      if (res.ok) {
        setStatusBanner("Starter workout plan loaded! You can customize any day below.");
        setEditingRoutine(false);
        setSelectedDayIdx(0);
        await loadOverview();
      }
    } finally {
      setLoadingStarter(null);
    }
  }

  async function handleSaveRoutineEdits() {
    if (!routineDraft) return;
    setSavingRoutine(true);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/member/workout-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(routineDraft),
      });
      if (res.ok) {
        setStatusBanner("Weekly workout routine saved!");
        setEditingRoutine(false);
        await loadOverview();
      }
    } finally {
      setSavingRoutine(false);
    }
  }

  const navItems: { id: MemberTab; label: string; icon: React.ElementType }[] = [
    { id: "membership", label: "My Membership", icon: CheckCircle },
    { id: "renew", label: "Renew / Pay Fees", icon: CreditCard },
    { id: "attendance", label: "My Attendance", icon: QrCode },
    { id: "workout", label: "My Workout Plan", icon: Barbell },
    { id: "library", label: "Exercise Library", icon: Books },
    { id: "progress", label: "Progress & PRs", icon: ChartLineUp },
    { id: "diet", label: "My Diet Plan", icon: ForkKnife },
    { id: "profile", label: "My Profile", icon: UserCircle },
    { id: "trial", label: "Book Free Trial", icon: UserPlus },
  ];

  const ms = data.membership;
  const isExpiringSoon = ms && ms.daysRemaining <= 7;

  return (
    <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF] flex flex-col lg:flex-row">
      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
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
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-[#9B9BA4]/20 bg-[#16161B] p-6 overflow-y-auto"
            >
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between gap-2 pb-5 border-b border-[#9B9BA4]/15 shrink-0">
                  <Link href="/" onClick={() => setMobileSidebarOpen(false)}>
                    <BrandLogo />
                  </Link>
                  <button
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-2 text-[#9B9BA4] hover:border-[#B4F224] hover:text-[#FFFFFF]"
                  >
                    <X size={18} weight="bold" />
                  </button>
                </div>

                <nav className="flex flex-col gap-1.5">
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
                        className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                          active
                            ? "bg-[#B4F224] text-[#0E0E11]"
                            : "text-[#9B9BA4] hover:bg-[#0E0E11] hover:text-[#FFFFFF]"
                        }`}
                      >
                        <Icon size={19} weight={active ? "fill" : "bold"} />
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="space-y-3 pt-6 mt-6 border-t border-[#9B9BA4]/15">
                {data.user.role === "owner" && (
                  <Link
                    href="/owner"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="block w-full rounded-xl border border-[#B4F224]/40 px-4 py-2.5 text-center text-xs font-bold text-[#B4F224]"
                  >
                    Switch to Owner Panel
                  </Link>
                )}
                <Link
                  href="/"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#9B9BA4] hover:text-[#FFFFFF]"
                >
                  <House size={16} /> Back to Website
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#9B9BA4] hover:text-[#B4F224]"
                >
                  <SignOut size={16} /> Sign Out
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col border-r border-[#9B9BA4]/15 bg-[#16161B] p-6 justify-between shrink-0">
        <div className="flex flex-col gap-6">
          <Link
            href="/"
            className="block pb-5 border-b border-[#9B9BA4]/15 shrink-0"
          >
            <BrandLogo />
          </Link>

          <nav className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                    active
                      ? "bg-[#B4F224] text-[#0E0E11]"
                      : "text-[#9B9BA4] hover:bg-[#0E0E11] hover:text-[#FFFFFF]"
                  }`}
                >
                  <Icon size={19} weight={active ? "fill" : "bold"} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-6 border-t border-[#9B9BA4]/15">
          {data.user.role === "owner" && (
            <Link
              href="/owner"
              className="block w-full rounded-xl border border-[#B4F224]/40 px-4 py-2.5 text-center text-xs font-bold text-[#B4F224]"
            >
              Switch to Owner Panel
            </Link>
          )}
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#9B9BA4] hover:text-[#FFFFFF]"
          >
            <House size={16} /> Back to Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#9B9BA4] hover:text-[#B4F224]"
          >
            <SignOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="border-b border-[#9B9BA4]/15 bg-[#16161B]/80 backdrop-blur-md px-3.5 sm:px-8 py-3.5 sm:py-4">
          <div className="flex items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              <button
                type="button"
                aria-label={mobileSidebarOpen ? "Close sidebar" : "Open sidebar"}
                aria-expanded={mobileSidebarOpen}
                onClick={() => setMobileSidebarOpen((v) => !v)}
                className="lg:hidden inline-flex items-center justify-center rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-2 text-[#FFFFFF] hover:border-[#B4F224] hover:text-[#B4F224] transition shrink-0"
              >
                {mobileSidebarOpen ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
              </button>
              <div className="lg:hidden shrink-0">
                <Link href="/">
                  <BrandLogo compact />
                </Link>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-[#B4F224] truncate">
                  Member Dashboard
                </p>
                <h1 className="font-display text-base sm:text-2xl font-extrabold tracking-tight truncate">
                  Sat Sri Akal, {data.user.name}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={buildWaMeUrl(
                  GYM_INFO.phoneRaw,
                  `Namaste Panesar Gym! This is ${data.user.name}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#B4F224]/40 px-3.5 py-2 text-xs font-bold text-[#B4F224]"
              >
                <WhatsappLogo size={15} weight="fill" />
                Coach Support
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-flex lg:hidden rounded-full border border-[#9B9BA4]/25 p-2 text-[#9B9BA4] hover:text-[#B4F224]"
                aria-label="Logout"
              >
                <SignOut size={18} />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {statusBanner && (
            <div className="flex items-center justify-between rounded-2xl border border-[#B4F224]/40 bg-[#16161B] px-5 py-3.5 text-sm text-[#FFFFFF]">
              <span>{statusBanner}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="text-[#9B9BA4] hover:text-[#FFFFFF]"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* TAB 1: MY MEMBERSHIP */}
          {tab === "membership" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="md:col-span-2 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 sm:p-7 flex flex-col justify-between">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                        Current Membership
                      </span>
                      <h2 className="mt-2 font-display text-3xl font-black">
                        {ms ? ms.planName : "No Active Plan"}
                      </h2>
                    </div>
                    <span
                      className={`rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider ${
                        ms && ms.daysRemaining > 0
                          ? "bg-[#B4F224] text-[#0E0E11]"
                          : "bg-[#0E0E11] border border-[#9B9BA4]/40 text-[#9B9BA4]"
                      }`}
                    >
                      {ms && ms.daysRemaining > 0 ? "Active" : "Expired / None"}
                    </span>
                  </div>

                  {ms ? (
                    <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#9B9BA4]/15 pt-5">
                      <div>
                        <p className="text-xs text-[#9B9BA4]">Start Date</p>
                        <p className="mt-1 font-mono-num text-sm font-bold">
                          {formatDateIN(ms.startDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#9B9BA4]">Expiry Date</p>
                        <p className="mt-1 font-mono-num text-sm font-bold text-[#B4F224]">
                          {formatDateIN(ms.expiryDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#9B9BA4]">Days Remaining</p>
                        <p className="mt-1 font-mono-num text-2xl font-black text-[#FFFFFF]">
                          {ms.daysRemaining}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => setTab("renew")}
                        className="rounded-full bg-[#B4F224] px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                      >
                        Activate a Plan Now
                      </button>
                    </div>
                  )}
                </div>

                {/* Gate QR Info Card (Read-only status, NO punch button) */}
                <div className="rounded-3xl border border-[#B4F224]/35 bg-[#16161B] p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                      Gate QR Attendance
                    </p>
                    <QrCode size={22} className="text-[#B4F224]" weight="bold" />
                  </div>
                  <div className="space-y-1.5">
                    {data.attendance.records[0] && !data.attendance.records[0].punchOut ? (
                      <>
                        <span className="inline-flex items-center rounded-full bg-[#B4F224]/15 px-3 py-1 text-[11px] font-bold uppercase text-[#B4F224]">
                          Currently Punched In
                        </span>
                        <p className="text-sm font-bold text-[#FFFFFF] mt-2">
                          Entered at{" "}
                          <span className="font-mono-num text-[#B4F224]">
                            {formatTimeIN(data.attendance.records[0].punchIn)}
                          </span>
                        </p>
                        <p className="text-xs text-[#9B9BA4]">
                          Scan the gym Gate QR code at reception when leaving to Punch Out.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-bold text-[#FFFFFF]">
                          Scan the Gate QR at Gym Entrance
                        </p>
                        <p className="text-xs text-[#9B9BA4] leading-relaxed">
                          Attendance is marked by scanning the official Panesar Gym QR code at the gate for Punch In &amp; Punch Out.
                        </p>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("attendance")}
                    className="rounded-xl border border-[#9B9BA4]/30 px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:border-[#B4F224] transition"
                  >
                    View Attendance Log ({data.attendance.monthCount} this month)
                  </button>
                </div>
              </div>

              {isExpiringSoon && (
                <div className="rounded-2xl border border-[#B4F224] bg-[#B4F224]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#B4F224]">
                      Renewal Alert: {ms.daysRemaining} day(s) left on your plan!
                    </p>
                    <p className="text-xs text-[#9B9BA4] mt-0.5">
                      Pay via Gym UPI QR or Cash at desk and send an alert for fast renewal.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("renew")}
                    className="rounded-full bg-[#B4F224] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                  >
                    Pay Fees / Renew
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setTab("attendance")}
                  className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-5 text-left hover:border-[#B4F224] transition"
                >
                  <p className="text-xs text-[#9B9BA4]">Attendance This Month</p>
                  <p className="mt-2 font-mono-num text-3xl font-extrabold text-[#B4F224]">
                    {data.attendance.monthCount} Days
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("workout")}
                  className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-5 text-left hover:border-[#B4F224] transition"
                >
                  <p className="text-xs text-[#9B9BA4]">Assigned Workout</p>
                  <p className="mt-2 text-base font-bold text-[#FFFFFF] truncate">
                    {data.workoutPlan?.title || "Not assigned yet"}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("diet")}
                  className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-5 text-left hover:border-[#B4F224] transition"
                >
                  <p className="text-xs text-[#9B9BA4]">Daily Diet Target</p>
                  <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#FFFFFF]">
                    {data.dietPlan ? `${data.dietPlan.dailyCalories} kcal` : "Pending"}
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: RENEW / PAY FEES & PAYMENT HISTORY */}
          {tab === "renew" && (() => {
            const activePlan =
              data.plans.find((p) => p._id === selectedPlanId) ||
              data.plans.find((p) => p.isPopular) ||
              data.plans[0] ||
              null;
            const pendingPayment = data.payments.find((p) => p.status === "pending");
            const qrImageSrc = data.paymentQr?.hasUploadedQr
              ? data.paymentQr.qrUrl
              : data.paymentQr?.upiQrDataUrl || "";
            const upiDeepLink =
              data.paymentQr?.upiId && activePlan
                ? `upi://pay?pa=${encodeURIComponent(data.paymentQr.upiId)}&pn=${encodeURIComponent(
                    data.paymentQr.payeeName || "Panesar Gym"
                  )}&am=${activePlan.priceInr}&cu=INR&tn=${encodeURIComponent(
                    `${activePlan.name} - ${data.user.name}`
                  )}`
                : "";

            return (
              <div className="space-y-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold">
                      Pay Fees via UPI QR or Cash
                    </h2>
                    <p className="text-sm text-[#9B9BA4]">
                      Scan our Gym UPI QR or pay cash at reception, then send a verification alert to the Owner.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-[#9B9BA4]/20 bg-[#16161B] p-1">
                    {([
                      { id: "upi", label: "UPI QR" },
                      { id: "cash", label: "Cash at Desk" },
                    ] as const).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setRenewMethod(m.id)}
                        className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase ${
                          renewMethod === m.id
                            ? "bg-[#B4F224] text-[#0E0E11]"
                            : "text-[#9B9BA4]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pending Owner Verification Banner */}
                {pendingPayment && (
                  <div className="rounded-3xl border border-[#B4F224] bg-[#B4F224]/10 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <ClockCountdown
                        size={26}
                        weight="bold"
                        className="text-[#B4F224] shrink-0 mt-0.5"
                      />
                      <div>
                        <p className="font-bold text-sm text-[#B4F224]">
                          Payment Verification Pending ({pendingPayment.planName} —{" "}
                          {formatCurrencyINR(pendingPayment.amountInr)})
                        </p>
                        <p className="text-xs text-[#9B9BA4] mt-1">
                          Mode: <span className="uppercase text-[#FFFFFF] font-semibold">{pendingPayment.method}</span>
                          {pendingPayment.utrNumber ? (
                            <>
                              {" "}
                              • UTR: <span className="font-mono-num text-[#FFFFFF]">{pendingPayment.utrNumber}</span>
                            </>
                          ) : null}
                          {" "}• Submitted on {formatDateIN(pendingPayment.paidAt)}. Membership activates once the Owner verifies &amp; approves it.
                        </p>
                      </div>
                    </div>
                    <a
                      href={buildWaMeUrl(
                        GYM_INFO.phoneDisplay,
                        `Namaste Panesar Gym! Main ${data.user.name} (+${data.user.whatsappNumber}) bol raha hoon. Maine ${pendingPayment.planName} (${formatCurrencyINR(pendingPayment.amountInr)}) ke liye ${pendingPayment.method.toUpperCase()} payment alert bheja hai${pendingPayment.utrNumber ? ` (UTR: ${pendingPayment.utrNumber})` : ""}. Kripya dashboard se verify kar dein.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#B4F224] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] shrink-0"
                    >
                      <WhatsappLogo size={16} weight="fill" />
                      Notify Owner on WhatsApp
                    </a>
                  </div>
                )}

                {/* Step 1: Select Plan */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {data.plans.map((plan) => {
                    const isSelected = activePlan?._id === plan._id;
                    return (
                      <button
                        key={plan._id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan._id)}
                        className={`text-left rounded-3xl border p-6 flex flex-col justify-between transition ${
                          isSelected
                            ? "border-[#B4F224] bg-[#16161B] ring-1 ring-[#B4F224]"
                            : "border-[#9B9BA4]/20 bg-[#16161B] hover:border-[#9B9BA4]/50"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#B4F224]">
                              {plan.durationDays} Days
                            </span>
                            {isSelected ? (
                              <span className="rounded-full bg-[#B4F224] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#0E0E11]">
                                Selected
                              </span>
                            ) : plan.isPopular ? (
                              <span className="rounded-full border border-[#B4F224]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#B4F224]">
                                Popular
                              </span>
                            ) : null}
                          </div>
                          <h3 className="mt-1.5 font-display text-xl font-bold text-[#FFFFFF]">
                            {plan.name}
                          </h3>
                          <p className="mt-4 font-mono-num text-3xl font-black text-[#B4F224]">
                            {formatCurrencyINR(plan.priceInr)}
                          </p>
                          <p className="mt-2 text-xs text-[#9B9BA4]">{plan.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Step 2: Gym UPI QR + Alert Submission */}
                {activePlan && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Gym UPI Payment QR */}
                    <div className="lg:col-span-5 rounded-3xl border border-[#B4F224]/30 bg-[#16161B] p-6 flex flex-col items-center text-center justify-between gap-4">
                      <div className="w-full flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                          Scan Gym UPI QR
                        </p>
                        <QrCode size={20} className="text-[#B4F224]" weight="bold" />
                      </div>

                      {qrImageSrc ? (
                        <div className="rounded-2xl bg-[#FFFFFF] p-3.5 shadow-lg">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={qrImageSrc}
                            alt="Panesar Gym UPI Payment QR Code"
                            className="h-52 w-52 object-contain"
                          />
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-[#9B9BA4]/30 bg-[#0E0E11] px-5 py-10 text-center space-y-2 w-full">
                          <QrCode size={36} className="mx-auto text-[#9B9BA4]" />
                          <p className="text-sm font-bold text-[#FFFFFF]">
                            QR Not Uploaded Yet
                          </p>
                          <p className="text-xs text-[#9B9BA4]">
                            Pay Cash at Reception Desk or call {GYM_INFO.phoneDisplay} for UPI details, then submit your alert on the right.
                          </p>
                        </div>
                      )}

                      <div className="w-full space-y-2.5">
                        {data.paymentQr?.upiId ? (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-3.5 py-2.5">
                            <div className="text-left min-w-0">
                              <p className="text-[10px] uppercase text-[#9B9BA4]">
                                {data.paymentQr.payeeName || "Panesar Gym"} UPI ID
                              </p>
                              <p className="font-mono-num text-xs font-bold text-[#FFFFFF] truncate">
                                {data.paymentQr.upiId}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(data.paymentQr?.upiId || "");
                                setCopiedUpi(true);
                                setTimeout(() => setCopiedUpi(false), 1800);
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-[#B4F224]/15 px-3 py-1.5 text-[11px] font-bold text-[#B4F224] shrink-0"
                            >
                              <Copy size={13} />
                              {copiedUpi ? "Copied" : "Copy"}
                            </button>
                          </div>
                        ) : null}

                        {upiDeepLink ? (
                          <a
                            href={upiDeepLink}
                            className="sm:hidden inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#B4F224]/50 py-2.5 text-xs font-bold text-[#B4F224]"
                          >
                            Open GPay / PhonePe / Paytm ({formatCurrencyINR(activePlan.priceInr)})
                          </a>
                        ) : null}
                      </div>
                    </div>

                    {/* Right: Payment Verification Alert Form */}
                    <div className="lg:col-span-7 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-5">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                          Send Payment Alert to Owner
                        </p>
                        <h3 className="mt-1 font-display text-xl font-extrabold text-[#FFFFFF]">
                          {activePlan.name} —{" "}
                          <span className="font-mono-num text-[#B4F224]">
                            {formatCurrencyINR(activePlan.priceInr)}
                          </span>
                        </h3>
                        <p className="text-xs text-[#9B9BA4] mt-1">
                          {renewMethod === "upi"
                            ? "Scan the QR code to pay exact amount, then enter your 12-digit UTR / Transaction ID below so the Owner can verify."
                            : "Hand over cash at the gym reception desk, then submit this alert so the Owner can verify & extend your plan."}
                        </p>
                      </div>

                      {renewMethod === "upi" ? (
                        <div>
                          <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                            UPI UTR / Transaction Reference ID *
                          </label>
                          <input
                            type="text"
                            value={renewUtr}
                            onChange={(e) => setRenewUtr(e.target.value)}
                            placeholder="e.g. 412345678901"
                            className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-3 text-sm font-mono-num text-[#FFFFFF] placeholder:text-[#9B9BA4]/50"
                          />
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-4 flex items-start gap-3">
                          <WarningCircle size={20} className="text-[#B4F224] shrink-0 mt-0.5" />
                          <p className="text-xs text-[#9B9BA4] leading-relaxed">
                            Cash payments require reception confirmation. Submit this alert right after paying cash to{" "}
                            <span className="text-[#FFFFFF] font-semibold">Panesar Gym Reception</span> so your renewal gets activated immediately upon approval.
                          </p>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs uppercase text-[#9B9BA4] mb-1.5">
                          Note for Owner (Optional)
                        </label>
                        <input
                          type="text"
                          value={renewNote}
                          onChange={(e) => setRenewNote(e.target.value)}
                          placeholder={
                            renewMethod === "upi"
                              ? "e.g. Paid via PhonePe from my brother's number"
                              : "e.g. Paid cash to reception at morning batch"
                          }
                          className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-3 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/50"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(pendingPayment) || renewingId === activePlan._id}
                        onClick={() => handleRenew(activePlan._id)}
                        className="w-full rounded-full bg-[#B4F224] py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] hover:brightness-105 disabled:opacity-50"
                      >
                        {pendingPayment
                          ? "Pending Owner Verification"
                          : renewingId === activePlan._id
                          ? "Sending Alert..."
                          : `Submit ${renewMethod === "upi" ? "UPI" : "Cash"} Alert (${formatCurrencyINR(activePlan.priceInr)})`}
                      </button>
                    </div>
                  </div>
                )}

                {/* Payment History */}
                <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6">
                  <h3 className="font-display text-lg font-bold mb-4">
                    Payment History
                  </h3>
                  {data.payments.length === 0 ? (
                    <p className="text-sm text-[#9B9BA4]">No payments recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-[#9B9BA4]/15 text-xs uppercase text-[#9B9BA4]">
                          <tr>
                            <th className="py-3 pr-4">Date</th>
                            <th className="py-3 pr-4">Plan</th>
                            <th className="py-3 pr-4">Method &amp; UTR</th>
                            <th className="py-3 pr-4">Amount</th>
                            <th className="py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#9B9BA4]/10">
                          {data.payments.map((p) => (
                            <tr key={p._id}>
                              <td className="py-3 pr-4 font-mono-num text-xs text-[#9B9BA4]">
                                {formatDateIN(p.paidAt)}
                              </td>
                              <td className="py-3 pr-4 font-semibold">{p.planName}</td>
                              <td className="py-3 pr-4 text-xs text-[#9B9BA4]">
                                <span className="uppercase text-[#FFFFFF] font-semibold">
                                  {p.method}
                                </span>
                                {p.utrNumber ? (
                                  <span className="block font-mono-num text-[11px] text-[#9B9BA4]">
                                    UTR: {p.utrNumber}
                                  </span>
                                ) : null}
                              </td>
                              <td className="py-3 pr-4 font-mono-num font-bold text-[#B4F224]">
                                {formatCurrencyINR(p.amountInr)}
                              </td>
                              <td className="py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                                    p.status === "paid"
                                      ? "bg-[#B4F224]/15 text-[#B4F224]"
                                      : p.status === "pending"
                                      ? "border border-[#B4F224]/50 text-[#FFFFFF]"
                                      : "bg-[#9B9BA4]/15 text-[#9B9BA4]"
                                  }`}
                                >
                                  {p.status === "pending" ? "Pending Verification" : p.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* TAB 3: MY ATTENDANCE (STRICTLY READ-ONLY MONTHLY LOG) */}
          {tab === "attendance" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-3xl border border-[#B4F224]/35 bg-[#16161B] p-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                    Total Visits This Month
                  </p>
                  <p className="mt-2 font-mono-num text-3xl font-black text-[#FFFFFF]">
                    {data.attendance.monthCount}
                  </p>
                </div>
                <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#9B9BA4]">
                    Hours Trained (Recent)
                  </p>
                  <p className="mt-2 font-mono-num text-3xl font-black text-[#B4F224]">
                    {(
                      data.attendance.records.reduce(
                        (sum, r) => sum + (r.durationMinutes || 0),
                        0
                      ) / 60
                    ).toFixed(1)}{" "}
                    hrs
                  </p>
                </div>
                <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#9B9BA4]">
                    How Attendance Works
                  </p>
                  <p className="mt-2 text-xs text-[#FFFFFF] leading-relaxed">
                    Scan the official Panesar Gym Gate QR code at reception to{" "}
                    <span className="text-[#B4F224] font-bold">Punch In</span> and{" "}
                    <span className="text-[#B4F224] font-bold">Punch Out</span>. View-only log below.
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-extrabold">
                      Monthly Attendance Record
                    </h2>
                    <p className="text-xs text-[#9B9BA4]">
                      Read-only log of Gate QR scans &amp; admin-verified entries. Auto-closes at 10:00 PM if Punch Out is missed.
                    </p>
                  </div>
                </div>

                {data.attendance.records.length === 0 ? (
                  <p className="text-sm text-[#9B9BA4] py-8">
                    No attendance records yet. Scan the Panesar Gym Gate QR code at the entrance when you arrive!
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#9B9BA4]/15 uppercase text-[#9B9BA4]">
                        <tr>
                          <th className="py-3 pr-4">Date</th>
                          <th className="py-3 pr-4">Batch</th>
                          <th className="py-3 pr-4">Punch In</th>
                          <th className="py-3 pr-4">Punch Out</th>
                          <th className="py-3 pr-4">Hours</th>
                          <th className="py-3">Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#9B9BA4]/10">
                        {data.attendance.records.map((rec) => (
                          <tr key={rec._id} className="hover:bg-[#0E0E11]/60">
                            <td className="py-3.5 pr-4 font-mono-num font-bold text-[#FFFFFF] whitespace-nowrap">
                              {formatDateIN(rec.dateKey)}
                            </td>
                            <td className="py-3.5 pr-4 uppercase text-[#9B9BA4]">
                              {rec.batch}
                            </td>
                            <td className="py-3.5 pr-4 font-mono-num text-[#FFFFFF]">
                              {formatTimeIN(rec.punchIn)}
                            </td>
                            <td className="py-3.5 pr-4 font-mono-num text-[#FFFFFF]">
                              {rec.punchOut ? (
                                <span>
                                  {formatTimeIN(rec.punchOut)}
                                  {rec.autoClosedAt10PM && (
                                    <span className="ml-1.5 text-[10px] text-[#9B9BA4]">
                                      (Auto 10 PM)
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="rounded-full bg-[#B4F224]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#B4F224]">
                                  Inside Gym
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 pr-4 font-mono-num text-[#B4F224] font-bold">
                              {rec.punchOut ? formatDurationHours(rec.durationMinutes) : "Active"}
                            </td>
                            <td className="py-3.5">
                              {rec.source === "Manual" ? (
                                <span
                                  title={rec.manualNote || "Recorded manually by Admin"}
                                  className="inline-flex items-center rounded-full border border-[#9B9BA4]/35 bg-[#0E0E11] px-2.5 py-0.5 text-[11px] font-bold text-[#9B9BA4]"
                                >
                                  Manual — by Admin
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-[#B4F224]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#B4F224]">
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

          {/* TAB 4: MY WORKOUT PLAN (Weekly Planner + Starter Plans + Guided Logger) */}
          {tab === "workout" && (
            <div className="space-y-6">
              {sessionActive && data.workoutPlan?.days[selectedDayIdx] && !data.workoutPlan.days[selectedDayIdx].isRestDay ? (
                <GuidedWorkoutSession
                  workoutTitle={data.workoutPlan.title}
                  dayName={data.workoutPlan.days[selectedDayIdx].dayName}
                  exercises={data.workoutPlan.days[selectedDayIdx].exercises}
                  lastPerformance={progress?.lastPerformance || {}}
                  bestRecords={progress?.bestRecords || {}}
                  onClose={() => setSessionActive(false)}
                  onSaved={async (summary) => {
                    setSessionActive(false);
                    setStatusBanner(
                      `Workout logged (${summary.totalVolumeKg} kg volume${summary.prsHit > 0 ? `, ${summary.prsHit} new PR(s)!` : ""})! View your updated stats in Progress & PRs.`
                    );
                    await loadOverview();
                    setTab("progress");
                  }}
                />
              ) : (
                <>
                  {/* Starter Plans Picker (4 Ready Templates) */}
                  <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                          Ready Starter Plans
                        </span>
                        <h3 className="font-display text-lg font-extrabold">
                          Load a Starter Routine (Editable Anytime)
                        </h3>
                      </div>
                      {data.workoutPlan && (
                        <button
                          type="button"
                          onClick={() => {
                            setRoutineDraft({
                              title: data.workoutPlan!.title,
                              goal: data.workoutPlan!.goal,
                              days: JSON.parse(JSON.stringify(data.workoutPlan!.days)),
                            });
                            setEditingRoutine((v) => !v);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#B4F224]/40 bg-[#0E0E11] px-4 py-2 text-xs font-bold text-[#B4F224]"
                        >
                          <PencilSimple size={14} weight="bold" />
                          {editingRoutine ? "Cancel Editing" : "Customize My Routine"}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {STARTER_PLANS.map((sp) => {
                        const isCurrent = data.workoutPlan?.starterTemplate === sp.id;
                        return (
                          <div
                            key={sp.id}
                            className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                              isCurrent
                                ? "border-[#B4F224] bg-[#0E0E11]"
                                : "border-[#9B9BA4]/20 bg-[#0E0E11]"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#B4F224]">
                                  {sp.badge}
                                </span>
                                <span className="font-mono-num text-[10px] text-[#9B9BA4]">
                                  {sp.daysPerWeek}d/wk
                                </span>
                              </div>
                              <p className="mt-1 font-display text-sm font-bold text-[#FFFFFF]">
                                {sp.title}
                              </p>
                              <p className="mt-1 text-[11px] text-[#9B9BA4] line-clamp-2">
                                {sp.description}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={loadingStarter === sp.id}
                              onClick={() => handleSelectStarterPlan(sp.id)}
                              className={`w-full rounded-full py-2 text-[11px] font-extrabold uppercase tracking-wider transition ${
                                isCurrent
                                  ? "bg-[#B4F224]/15 text-[#B4F224] border border-[#B4F224]/40"
                                  : "bg-[#B4F224] text-[#0E0E11] hover:brightness-105"
                              }`}
                            >
                              {loadingStarter === sp.id
                                ? "Loading..."
                                : isCurrent
                                  ? "Active (Reload)"
                                  : "Load Plan"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {!data.workoutPlan ? (
                    <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-8 text-center">
                      <p className="font-display text-xl font-bold">
                        Pick a Starter Plan Above to Begin
                      </p>
                      <p className="mt-2 text-sm text-[#9B9BA4]">
                        Choose Push/Pull/Legs, Upper/Lower, Full Body, or 5×5 above—or ask your coach to assign one.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Active Plan Header + Start Today's Workout CTA */}
                      <div className="rounded-3xl border border-[#B4F224]/30 bg-[#16161B] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                            Goal: {data.workoutPlan.goal}
                          </span>
                          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold">
                            {data.workoutPlan.title}
                          </h2>
                          <p className="text-xs text-[#9B9BA4] mt-1">
                            Assigned by {data.workoutPlan.assignedBy} • Select any weekday below
                          </p>
                        </div>

                        {data.workoutPlan.days[selectedDayIdx] &&
                          !data.workoutPlan.days[selectedDayIdx].isRestDay && (
                            <button
                              type="button"
                              onClick={() => setSessionActive(true)}
                              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#B4F224] px-6 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] shadow-[0_10px_28px_rgba(180,242,36,0.25)] hover:brightness-105"
                            >
                              <Play size={16} weight="fill" />
                              Start Today&apos;s Workout
                            </button>
                          )}
                      </div>

                      {/* Weekly Plan Grid (Mon..Sun) */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                        {(editingRoutine && routineDraft
                          ? routineDraft.days
                          : data.workoutPlan.days
                        ).map((d, idx) => {
                          const active = selectedDayIdx === idx;
                          const muscles = Array.from(
                            new Set((d.exercises || []).map((ex) => ex.bodyPart))
                          );
                          return (
                            <button
                              key={`${d.dayName}-${idx}`}
                              type="button"
                              onClick={() => setSelectedDayIdx(idx)}
                              className={`rounded-2xl border p-3.5 text-left transition flex flex-col justify-between gap-2 ${
                                active
                                  ? "border-[#B4F224] bg-[#B4F224] text-[#0E0E11]"
                                  : "border-[#9B9BA4]/20 bg-[#16161B] text-[#FFFFFF] hover:border-[#B4F224]/60"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className={`font-mono-num text-xs font-extrabold uppercase ${
                                    active ? "text-[#0E0E11]" : "text-[#B4F224]"
                                  }`}
                                >
                                  {d.weekday || `D${idx + 1}`}
                                </span>
                                <span
                                  className={`text-[10px] font-bold ${
                                    active ? "text-[#0E0E11]/80" : "text-[#9B9BA4]"
                                  }`}
                                >
                                  {d.isRestDay ? "REST" : `${d.exercises.length} ex`}
                                </span>
                              </div>
                              <p className="text-xs font-bold leading-snug line-clamp-2">
                                {d.dayName.replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*—\s*/i, "")}
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {d.isRestDay ? (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                      active
                                        ? "bg-[#0E0E11]/15 text-[#0E0E11]"
                                        : "bg-[#0E0E11] text-[#9B9BA4]"
                                    }`}
                                  >
                                    Recovery
                                  </span>
                                ) : (
                                  muscles.slice(0, 2).map((m) => (
                                    <span
                                      key={m}
                                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold capitalize ${
                                        active
                                          ? "bg-[#0E0E11] text-[#B4F224]"
                                          : "bg-[#0E0E11] text-[#9B9BA4]"
                                      }`}
                                    >
                                      {m}
                                    </span>
                                  ))
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Selected Day View or Editor */}
                      {editingRoutine && routineDraft && routineDraft.days[selectedDayIdx] ? (
                        <div className="rounded-3xl border border-[#B4F224]/35 bg-[#16161B] p-6 space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <input
                              type="text"
                              value={routineDraft.days[selectedDayIdx].dayName}
                              onChange={(e) => {
                                const next = { ...routineDraft, days: [...routineDraft.days] };
                                next.days[selectedDayIdx] = {
                                  ...next.days[selectedDayIdx],
                                  dayName: e.target.value,
                                };
                                setRoutineDraft(next);
                              }}
                              className="flex-1 min-w-[220px] rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2 text-sm font-bold text-[#FFFFFF]"
                            />
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#9B9BA4]">
                              <input
                                type="checkbox"
                                checked={Boolean(routineDraft.days[selectedDayIdx].isRestDay)}
                                onChange={(e) => {
                                  const next = { ...routineDraft, days: [...routineDraft.days] };
                                  next.days[selectedDayIdx] = {
                                    ...next.days[selectedDayIdx],
                                    isRestDay: e.target.checked,
                                  };
                                  setRoutineDraft(next);
                                }}
                                className="accent-[#B4F224]"
                              />
                              Rest Day
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowLibraryPickerModal(true)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#B4F224] px-4 py-2 text-xs font-extrabold text-[#0E0E11]"
                            >
                              <Plus size={14} weight="bold" /> Add From Library
                            </button>
                          </div>

                          {!routineDraft.days[selectedDayIdx].isRestDay && (
                            <div className="space-y-3">
                              {routineDraft.days[selectedDayIdx].exercises.map((ex, i) => (
                                <div
                                  key={`${ex.exerciseCode}-${i}`}
                                  className="grid grid-cols-12 gap-2 items-center rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-3 text-xs"
                                >
                                  <div className="col-span-12 sm:col-span-4 flex items-center gap-2.5">
                                    <ExerciseMedia
                                      name={ex.name}
                                      bodyPart={ex.bodyPart}
                                      mediaUrl={ex.mediaUrl}
                                      variant="thumb"
                                    />
                                    <div className="min-w-0">
                                      <p className="font-bold text-[#FFFFFF] truncate">{ex.name}</p>
                                      <p className="text-[10px] text-[#9B9BA4] uppercase">
                                        {ex.bodyPart} • {ex.equipment}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="col-span-3 sm:col-span-2">
                                    <label className="block text-[9px] text-[#9B9BA4]">Warmups</label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={4}
                                      value={ex.warmupSets || 0}
                                      onChange={(e) => {
                                        const next = { ...routineDraft, days: [...routineDraft.days] };
                                        const day = { ...next.days[selectedDayIdx], exercises: [...next.days[selectedDayIdx].exercises] };
                                        day.exercises[i] = { ...day.exercises[i], warmupSets: Number(e.target.value) };
                                        next.days[selectedDayIdx] = day;
                                        setRoutineDraft(next);
                                      }}
                                      className="w-full rounded-lg bg-[#16161B] px-2 py-1.5 font-mono-num text-[#FFFFFF]"
                                    />
                                  </div>
                                  <div className="col-span-3 sm:col-span-1">
                                    <label className="block text-[9px] text-[#9B9BA4]">Sets</label>
                                    <input
                                      type="number"
                                      min={1}
                                      value={ex.sets}
                                      onChange={(e) => {
                                        const next = { ...routineDraft, days: [...routineDraft.days] };
                                        const day = { ...next.days[selectedDayIdx], exercises: [...next.days[selectedDayIdx].exercises] };
                                        day.exercises[i] = { ...day.exercises[i], sets: Number(e.target.value) };
                                        next.days[selectedDayIdx] = day;
                                        setRoutineDraft(next);
                                      }}
                                      className="w-full rounded-lg bg-[#16161B] px-2 py-1.5 font-mono-num text-[#FFFFFF]"
                                    />
                                  </div>
                                  <div className="col-span-3 sm:col-span-2">
                                    <label className="block text-[9px] text-[#9B9BA4]">Reps</label>
                                    <input
                                      type="text"
                                      value={ex.reps}
                                      onChange={(e) => {
                                        const next = { ...routineDraft, days: [...routineDraft.days] };
                                        const day = { ...next.days[selectedDayIdx], exercises: [...next.days[selectedDayIdx].exercises] };
                                        day.exercises[i] = { ...day.exercises[i], reps: e.target.value };
                                        next.days[selectedDayIdx] = day;
                                        setRoutineDraft(next);
                                      }}
                                      className="w-full rounded-lg bg-[#16161B] px-2 py-1.5 font-mono-num text-[#FFFFFF]"
                                    />
                                  </div>
                                  <div className="col-span-3 sm:col-span-1">
                                    <label className="block text-[9px] text-[#9B9BA4]">Rest(s)</label>
                                    <input
                                      type="number"
                                      step={15}
                                      value={ex.restSeconds}
                                      onChange={(e) => {
                                        const next = { ...routineDraft, days: [...routineDraft.days] };
                                        const day = { ...next.days[selectedDayIdx], exercises: [...next.days[selectedDayIdx].exercises] };
                                        day.exercises[i] = { ...day.exercises[i], restSeconds: Number(e.target.value) };
                                        next.days[selectedDayIdx] = day;
                                        setRoutineDraft(next);
                                      }}
                                      className="w-full rounded-lg bg-[#16161B] px-2 py-1.5 font-mono-num text-[#FFFFFF]"
                                    />
                                  </div>
                                  <div className="col-span-9 sm:col-span-1">
                                    <label className="block text-[9px] text-[#9B9BA4]">Superset</label>
                                    <ThemedSelect
                                      value={ex.supersetGroup || ""}
                                      onChange={(val) => {
                                        const next = { ...routineDraft, days: [...routineDraft.days] };
                                        const day = { ...next.days[selectedDayIdx], exercises: [...next.days[selectedDayIdx].exercises] };
                                        day.exercises[i] = { ...day.exercises[i], supersetGroup: val };
                                        next.days[selectedDayIdx] = day;
                                        setRoutineDraft(next);
                                      }}
                                      triggerClassName="rounded-lg bg-[#16161B] px-2 py-1.5 text-xs font-bold text-[#B4F224]"
                                      menuClassName="min-w-[80px]"
                                      options={[
                                        { value: "", label: "—" },
                                        { value: "A", label: "A" },
                                        { value: "B", label: "B" },
                                        { value: "C", label: "C" },
                                      ]}
                                    />
                                  </div>
                                  <div className="col-span-3 sm:col-span-1 flex justify-end pt-3">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = { ...routineDraft, days: [...routineDraft.days] };
                                        const day = { ...next.days[selectedDayIdx], exercises: [...next.days[selectedDayIdx].exercises] };
                                        day.exercises.splice(i, 1);
                                        next.days[selectedDayIdx] = day;
                                        setRoutineDraft(next);
                                      }}
                                      className="text-[#9B9BA4] hover:text-[#B4F224]"
                                    >
                                      <Trash size={16} />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={savingRoutine}
                            onClick={handleSaveRoutineEdits}
                            className="rounded-full bg-[#B4F224] px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                          >
                            {savingRoutine ? "Saving Routine..." : "Save Routine Changes"}
                          </button>
                        </div>
                      ) : (
                        data.workoutPlan.days[selectedDayIdx] && (
                          <div className="space-y-4">
                            {data.workoutPlan.days[selectedDayIdx].isRestDay ? (
                              <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-8 text-center">
                                <p className="font-display text-2xl font-bold text-[#B4F224]">
                                  Rest &amp; Active Recovery Day
                                </p>
                                <p className="mt-2 text-sm text-[#9B9BA4]">
                                  Hydrate, hit your daily protein target, or take a 20-minute light walk.
                                </p>
                              </div>
                            ) : (
                              <>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs font-bold uppercase tracking-widest text-[#9B9BA4]">
                                    Muscles Worked: {data.workoutPlan.days[selectedDayIdx].focus}
                                  </p>
                                  <span className="text-xs text-[#9B9BA4]">
                                    Tap any exercise for step-by-step instructions
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {data.workoutPlan.days[selectedDayIdx].exercises.map((ex, i) => {
                                    const lastPerf = progress?.lastPerformance?.[ex.exerciseCode];
                                    return (
                                      <button
                                        key={`${ex.exerciseCode}-${i}`}
                                        type="button"
                                        onClick={() => setActiveExercise(ex)}
                                        className={`text-left rounded-2xl border bg-[#16161B] p-5 hover:border-[#B4F224] transition space-y-3 ${
                                          ex.supersetGroup
                                            ? "border-[#B4F224]/40"
                                            : "border-[#9B9BA4]/20"
                                        }`}
                                      >
                                        <div className="flex items-start justify-between gap-3">
                                          <div className="flex items-start gap-3 min-w-0">
                                            <ExerciseMedia
                                              name={ex.name}
                                              bodyPart={ex.bodyPart}
                                              mediaUrl={ex.mediaUrl}
                                              variant="thumb"
                                            />
                                            <div className="min-w-0">
                                              <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#B4F224]">
                                                  {ex.bodyPart} • {ex.equipment}
                                                </span>
                                                {ex.supersetGroup && (
                                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#B4F224] px-2 py-0.5 text-[10px] font-extrabold text-[#0E0E11]">
                                                    <LinkSimple size={10} weight="bold" /> Superset {ex.supersetGroup}
                                                  </span>
                                                )}
                                              </div>
                                              <h3 className="mt-1 font-display text-lg font-bold text-[#FFFFFF]">
                                                {ex.name}
                                              </h3>
                                            </div>
                                          </div>
                                          <div className="shrink-0 text-right">
                                            <span className="inline-block rounded-xl bg-[#0E0E11] border border-[#B4F224]/35 px-3 py-1.5 font-mono-num text-xs font-bold text-[#B4F224]">
                                              {ex.sets} × {ex.reps}
                                            </span>
                                            {ex.warmupSets && ex.warmupSets > 0 ? (
                                              <p className="mt-1 text-[10px] font-mono-num text-[#9B9BA4]">
                                                +{ex.warmupSets} warm-up
                                              </p>
                                            ) : null}
                                          </div>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                                          <span className="rounded-full bg-[#0E0E11] px-2.5 py-1 text-[#FFFFFF] capitalize">
                                            Target: {ex.target}
                                          </span>
                                          {ex.secondaryMuscles?.slice(0, 2).map((sm) => (
                                            <span
                                              key={sm}
                                              className="rounded-full bg-[#0E0E11] px-2.5 py-1 text-[#9B9BA4] capitalize"
                                            >
                                              +{sm}
                                            </span>
                                          ))}
                                        </div>

                                        <div className="flex items-center justify-between text-xs text-[#9B9BA4]">
                                          <span>
                                            Rest:{" "}
                                            <span className="font-mono-num text-[#FFFFFF]">
                                              {ex.restSeconds}s
                                            </span>
                                          </span>
                                          {lastPerf && (
                                            <span className="font-mono-num text-[#B4F224]">
                                              Last: {lastPerf.weightKg}kg × {lastPerf.reps}
                                            </span>
                                          )}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </>
                            )}
                          </div>
                        )
                      )}
                    </>
                  )}
                </>
              )}

              {/* Library Picker Modal when editing routine */}
              {showLibraryPickerModal && routineDraft && (
                <div
                  className="fixed inset-0 z-50 bg-[#0E0E11]/95 backdrop-blur-md overflow-y-auto p-4 sm:p-6"
                  onClick={() => setShowLibraryPickerModal(false)}
                >
                  <div
                    className="max-w-6xl mx-auto space-y-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowLibraryPickerModal(false)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#B4F224] px-5 py-2 text-xs font-extrabold text-[#0E0E11]"
                      >
                        Done Picking <X size={15} />
                      </button>
                    </div>
                    <ExerciseLibraryPanel
                      exercises={exercises}
                      pickerMode
                      pickedCodes={
                        new Set(
                          (routineDraft.days[selectedDayIdx]?.exercises || []).map(
                            (x) => x.exerciseCode
                          )
                        )
                      }
                      onPickExercise={(ex) => {
                        const next = { ...routineDraft, days: [...routineDraft.days] };
                        const day = {
                          ...next.days[selectedDayIdx],
                          isRestDay: false,
                          exercises: [
                            ...next.days[selectedDayIdx].exercises,
                            {
                              exerciseCode: ex.code,
                              name: ex.name,
                              bodyPart: ex.bodyPart,
                              target: ex.target,
                              secondaryMuscles: ex.secondaryMuscles,
                              equipment: ex.equipment,
                              category: ex.category,
                              instructions: ex.instructions,
                              mediaUrl: ex.mediaUrl || "",
                              sets: 3,
                              warmupSets: 0,
                              reps: "10-12",
                              restSeconds: 75,
                              supersetGroup: "",
                            },
                          ],
                        };
                        next.days[selectedDayIdx] = day;
                        setRoutineDraft(next);
                        setShowLibraryPickerModal(false);
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Exercise Instructions Modal */}
              <AnimatePresence>
                {activeExercise && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 bg-[#0E0E11]/90 backdrop-blur-md flex items-center justify-center p-4"
                    onClick={() => setActiveExercise(null)}
                  >
                    <div
                      className="max-w-lg w-full rounded-3xl border border-[#B4F224]/40 bg-[#16161B] p-6 sm:p-7 space-y-5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[#B4F224]">
                            {activeExercise.bodyPart} • {activeExercise.category}
                          </span>
                          <h3 className="mt-1 font-display text-2xl font-extrabold">
                            {activeExercise.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveExercise(null)}
                          className="rounded-full bg-[#0E0E11] p-2 text-[#9B9BA4] hover:text-[#FFFFFF]"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      <ExerciseMedia
                        name={activeExercise.name}
                        bodyPart={activeExercise.bodyPart}
                        mediaUrl={activeExercise.mediaUrl}
                        variant="detail"
                        eager
                      />

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl bg-[#0E0E11] p-3">
                          <p className="text-[#9B9BA4]">Primary Target</p>
                          <p className="mt-1 font-bold text-[#FFFFFF] capitalize">
                            {activeExercise.target}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#0E0E11] p-3">
                          <p className="text-[#9B9BA4]">Equipment</p>
                          <p className="mt-1 font-bold text-[#FFFFFF] capitalize">
                            {activeExercise.equipment}
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#B4F224]">
                          Secondary Muscles
                        </p>
                        <p className="mt-1 text-sm text-[#9B9BA4] capitalize">
                          {activeExercise.secondaryMuscles.join(", ") || "None"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#B4F224] mb-2">
                          Step-by-Step Instructions
                        </p>
                        <ol className="space-y-2 text-sm text-[#FFFFFF] list-decimal list-inside">
                          {activeExercise.instructions.map((step, idx) => (
                            <li key={idx} className="leading-relaxed text-[#9B9BA4]">
                              <span className="text-[#FFFFFF]">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* TAB: EXERCISE LIBRARY */}
          {tab === "library" && <ExerciseLibraryPanel exercises={exercises} />}

          {/* TAB: PROGRESS & PRs */}
          {tab === "progress" && progress && (
            <MemberProgressPanel
              progress={progress}
              onGoToProfile={() => setTab("profile")}
            />
          )}

          {/* TAB 5: MY DIET PLAN */}
          {tab === "diet" && (
            <div className="space-y-6">
              {!data.dietPlan ? (
                <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-8 text-center">
                  <p className="font-display text-xl font-bold">No Diet Plan Assigned Yet</p>
                  <p className="mt-2 text-sm text-[#9B9BA4]">
                    Speak with Head Coach Avtar Singh to receive your personalized meal plan or Diet PDF.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                          Coach: {data.dietPlan.assignedBy}
                        </span>
                        <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold">
                          {data.dietPlan.title}
                        </h2>
                        {data.dietPlan.notes && (
                          <p className="mt-1.5 text-xs text-[#9B9BA4]">
                            {data.dietPlan.notes}
                          </p>
                        )}
                      </div>
                      {data.dietPlan.dailyCalories > 0 && (
                        <span className="rounded-full bg-[#B4F224] px-4 py-1.5 font-mono-num text-sm font-extrabold text-[#0E0E11]">
                          {data.dietPlan.dailyCalories} kcal / day
                        </span>
                      )}
                    </div>

                    {data.dietPlan.dailyCalories > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="rounded-2xl bg-[#0E0E11] p-4">
                          <p className="text-xs text-[#9B9BA4]">Protein</p>
                          <p className="mt-1 font-mono-num text-xl font-bold text-[#B4F224]">
                            {data.dietPlan.proteinGrams}g
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#0E0E11] p-4">
                          <p className="text-xs text-[#9B9BA4]">Carbs</p>
                          <p className="mt-1 font-mono-num text-xl font-bold text-[#FFFFFF]">
                            {data.dietPlan.carbsGrams}g
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#0E0E11] p-4">
                          <p className="text-xs text-[#9B9BA4]">Fats</p>
                          <p className="mt-1 font-mono-num text-xl font-bold text-[#FFFFFF]">
                            {data.dietPlan.fatsGrams}g
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#0E0E11] p-4">
                          <p className="text-xs text-[#9B9BA4]">Water Target</p>
                          <p className="mt-1 font-mono-num text-xl font-bold text-[#B4F224]">
                            {data.dietPlan.waterLiters} L
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Diet PDF Viewer & Download Card */}
                  {data.dietPlan.pdfMeta?.hasPdf && (
                    <div className="rounded-3xl border border-[#B4F224]/35 bg-[#16161B] p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#B4F224]/15 text-[#B4F224]">
                            <FilePdf size={26} weight="fill" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-widest text-[#B4F224]">
                              Coach Uploaded Diet PDF
                            </p>
                            <p className="font-display text-lg font-extrabold text-[#FFFFFF] truncate">
                              {data.dietPlan.pdfMeta.filename}
                            </p>
                            <p className="text-xs text-[#9B9BA4] font-mono-num">
                              {Math.max(1, Math.round(data.dietPlan.pdfMeta.sizeBytes / 1024))} KB • Updated{" "}
                              {formatDateIN(data.dietPlan.pdfMeta.uploadedAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <a
                            href={data.dietPlan.pdfMeta.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/30 px-4 py-2.5 text-xs font-bold text-[#FFFFFF] hover:border-[#B4F224]"
                          >
                            <ArrowSquareOut size={15} weight="bold" />
                            Open Full PDF
                          </a>
                          <a
                            href={data.dietPlan.pdfMeta.downloadUrl}
                            download={data.dietPlan.pdfMeta.filename}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#B4F224] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] hover:brightness-105"
                          >
                            <DownloadSimple size={15} weight="bold" />
                            Download Diet PDF
                          </a>
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11]">
                        <iframe
                          title="Assigned Diet Plan PDF Preview"
                          src={data.dietPlan.pdfMeta.url}
                          className="h-[540px] w-full border-0"
                        />
                      </div>
                    </div>
                  )}

                  {data.dietPlan.meals.length > 0 && (
                    <div className="space-y-3">
                      {data.dietPlan.meals.map((meal) => (
                        <div
                          key={meal.name}
                          className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div>
                            <span className="font-mono-num text-xs font-bold text-[#B4F224]">
                              {meal.time}
                            </span>
                            <h3 className="mt-0.5 font-display text-lg font-bold">
                              {meal.name}
                            </h3>
                            <ul className="mt-2 space-y-1 text-sm text-[#9B9BA4]">
                              {meal.items.map((it) => (
                                <li key={it}>• {it}</li>
                              ))}
                            </ul>
                          </div>
                          {meal.notes && (
                            <span className="rounded-xl bg-[#0E0E11] px-3.5 py-2 text-xs text-[#9B9BA4] max-w-xs">
                              {meal.notes}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 6: MY PROFILE */}
          {tab === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-xl rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-display text-2xl font-extrabold">My Profile</h2>
              <p className="text-xs text-[#9B9BA4]">
                Keep your WhatsApp number accurate so renewal reminders and coach notes reach you.
              </p>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                    Age
                  </label>
                  <input
                    type="number"
                    value={profileForm.age}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, age: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={profileForm.weightKg}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, weightKg: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#B4F224] mb-1.5">
                    Goal Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={profileForm.goalWeightKg}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, goalWeightKg: e.target.value }))
                    }
                    placeholder="e.g. 72"
                    className="w-full rounded-xl border border-[#B4F224]/35 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.whatsappNumber}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF] focus:border-[#B4F224] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-full bg-[#B4F224] px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] hover:brightness-105 disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Profile Changes"}
              </button>
            </form>
          )}

          {/* TAB 7: BOOK FREE TRIAL FOR FRIEND/FAMILY */}
          {tab === "trial" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleBookFriendTrial}
                className="lg:col-span-7 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 sm:p-7 space-y-4"
              >
                <h2 className="font-display text-2xl font-extrabold">
                  Book a Free Trial for a Friend or Family
                </h2>
                <p className="text-xs text-[#9B9BA4]">
                  Invite your training partner to experience Panesar Gym.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Friend's Full Name"
                    value={friendTrial.name}
                    onChange={(e) =>
                      setFriendTrial((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Friend's WhatsApp Number"
                    value={friendTrial.whatsappNumber}
                    onChange={(e) =>
                      setFriendTrial((p) => ({
                        ...p,
                        whatsappNumber: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="date"
                    required
                    value={friendTrial.preferredDate}
                    onChange={(e) =>
                      setFriendTrial((p) => ({
                        ...p,
                        preferredDate: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2.5 text-sm text-[#FFFFFF]"
                  />
                  <ThemedSelect
                    value={friendTrial.preferredBatch}
                    onChange={(val) =>
                      setFriendTrial((p) => ({
                        ...p,
                        preferredBatch: val as "morning" | "evening",
                      }))
                    }
                    options={[
                      { value: "morning", label: "Morning Batch" },
                      { value: "evening", label: "Evening Batch" },
                    ]}
                  />
                  <ThemedSelect
                    value={friendTrial.goal}
                    onChange={(val) =>
                      setFriendTrial((p) => ({ ...p, goal: val }))
                    }
                    options={[
                      { value: "Weight Loss", label: "Weight Loss" },
                      { value: "Muscle Gain", label: "Muscle Gain" },
                      { value: "General Fitness", label: "General Fitness" },
                    ]}
                  />
                </div>

                <button
                  type="submit"
                  disabled={bookingTrial}
                  className="rounded-full bg-[#B4F224] px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                >
                  {bookingTrial ? "Booking..." : "Book Guest Trial"}
                </button>
              </form>

              <div className="lg:col-span-5 rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-4">
                <h3 className="font-display text-lg font-bold">
                  Your Referred Trial Passes
                </h3>
                {data.referredTrials.length === 0 ? (
                  <p className="text-xs text-[#9B9BA4]">
                    No guest trials booked yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.referredTrials.map((tr) => (
                      <div
                        key={tr._id}
                        className="rounded-xl bg-[#0E0E11] p-3.5 flex items-center justify-between"
                      >
                        <div>
                          <p className="text-sm font-bold">{tr.name}</p>
                          <p className="text-xs text-[#9B9BA4]">
                            {tr.preferredDate} • {tr.preferredBatch}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#B4F224]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#B4F224] uppercase">
                          {tr.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
