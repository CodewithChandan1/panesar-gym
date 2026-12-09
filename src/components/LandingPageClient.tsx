"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Barbell,
  CalendarCheck,
  CaretDown,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  CurrencyInr,
  GraduationCap,
  InstagramLogo,
  List,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkle,
  Star,
  Trophy,
  UserCheck,
  UsersThree,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import { BrandLogo } from "./BrandLogo";
import type { Slide as PolaroidSlide } from "@/components/ui/polaroid-line-carousel";

const FitnessCalculators = dynamic(
  () => import("./FitnessCalculators").then((m) => m.FitnessCalculators),
  {
    loading: () => (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="h-[420px] rounded-3xl border border-[#9B9BA4]/15 bg-[#16161B]" />
      </div>
    ),
  }
);
const PeopleInTheRoomSection = dynamic(
  () => import("./PeopleInTheRoomSection").then((m) => m.PeopleInTheRoomSection),
  {
    loading: () => (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="h-[460px] rounded-3xl border border-[#9B9BA4]/15 bg-[#16161B]" />
      </div>
    ),
  }
);
const PolaroidLineCarousel = dynamic(
  () => import("@/components/ui/polaroid-line-carousel"),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[#16161B]" />,
  }
);
import { ThemedSelect } from "./ThemedSelect";
import { AnimatedCounter, RevealBlock } from "./MotionPrimitives";
import { REVIEWS, REVIEW_LINKS, SITE_STATS } from "@/config/site-content";
import { buildWaMeUrl, DEVELOPER_CONTACT, formatCurrencyINR, GYM_INFO } from "@/lib/constants";
import type { SiteMediaManifest } from "@/lib/media";

export interface PublicPlan {
  _id: string;
  name: string;
  slug: string;
  durationDays: number;
  priceInr: number;
  description: string;
  features: string[];
  isPopular: boolean;
}

type SessionSummary = {
  name: string;
  role: "owner" | "member";
} | null;

const FEATURES = [
  {
    icon: UserCheck,
    title: "Personal Guidance by Coach Avtar Singh",
    desc: "Head Coach Avtar Singh personally demonstrates every movement and trains alongside members who need help mastering form.",
  },
  {
    icon: Barbell,
    title: "Modern Pro Equipment",
    desc: "Calibrated plates, Olympic squat racks, dual-pulley cables, and dedicated cardio & turf conditioning zone.",
  },
  {
    icon: Sparkle,
    title: "Custom Diet & Workout Plans",
    desc: "Structured weekly workout splits and practical North-Indian meal plans accessible anytime in your Member Dashboard.",
  },
  {
    icon: Clock,
    title: "Morning & Evening Batches Daily",
    desc: "Open daily — Morning batch 5:30 AM to 11:00 AM and Evening batch 4:00 PM to 10:00 PM for students and working pros.",
  },
  {
    icon: CurrencyInr,
    title: "Affordable Transparent Plans",
    desc: "Monthly ₹1,200, Quarterly ₹3,000, and Yearly ₹11,000 — zero hidden fees and digital Gate QR punch attendance.",
  },
  {
    icon: UsersThree,
    title: "Friendly Unisex Atmosphere",
    desc: "Welcoming, disciplined training floor for both men and women near GNDU RC, Ladhewali Road.",
  },
];

const FAQS = [
  {
    q: "What are the membership fees at Panesar Gym?",
    a: "Monthly is ₹1,200, Quarterly (3 months) is ₹3,000 (Most Popular), and Yearly (12 months) is ₹11,000. You can join online or pay via cash/UPI at reception.",
  },
  {
    q: "How does the 1-Day Free Trial work?",
    a: "You get 1 full day FREE trial workout! Book your slot using the Free Trial form on this page—pick your date, Morning (5:30 AM–11:00 AM) or Evening (4:00 PM–10:00 PM) batch, and goal for instant WhatsApp confirmation.",
  },
  {
    q: "What are the daily timings and batches?",
    a: "Panesar Gym is open daily! Morning batch runs 5:30 AM to 11:00 AM and Evening batch runs 4:00 PM to 10:00 PM.",
  },
  {
    q: "Is Personal Training included in the membership price?",
    a: "General exercise guidance is included for every member—Head Coach Avtar Singh personally shows you how to do exercises and trains along with you whenever you need help. Dedicated 1-on-1 Personal Training is separate, with pricing decided on discussion (talk to us!).",
  },
  {
    q: "Is Panesar Gym suitable for both men and women?",
    a: "Yes! We are a proud 4.8-star rated Unisex Gym near GNDU RC, Ladhewali Road with guided form coaching and structured beginner-friendly workout plans.",
  },
];

const HERO_SLIDES = [
  {
    src: "/images/generated/hero-athlete.webp",
    alt: "Athlete clapping chalk dust inside Panesar Gym",
    focus: "object-[70%_20%] sm:object-[64%_center]",
    label: "Strength & Grit",
  },
  {
    src: "/images/generated/hero-ropes.webp",
    alt: "Conditioning athlete training with battle ropes at Panesar Gym",
    focus: "object-[68%_25%] sm:object-[62%_center]",
    label: "Conditioning",
  },
  {
    src: "/images/generated/hero-barbell.webp",
    alt: "Heavy Olympic barbell deadlift setup at Panesar Gym",
    focus: "object-[72%_20%] sm:object-[64%_center]",
    label: "Powerlifting",
  },
] as const;

export function LandingPageClient({
  plans,
  media,
  session,
}: {
  plans: PublicPlan[];
  media: SiteMediaManifest;
  session: SessionSummary;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Free Trial Form State
  const [trialForm, setTrialForm] = useState({
    name: "",
    whatsappNumber: "",
    preferredDate: new Date().toISOString().slice(0, 10),
    preferredBatch: "evening" as "morning" | "evening",
    goal: "Muscle Gain",
  });
  const [trialSubmitting, setTrialSubmitting] = useState(false);
  const [trialResult, setTrialResult] = useState<{
    ok: boolean;
    message: string;
    waMeLink?: string;
  } | null>(null);

  // Enquiry Form State
  const [enquiryForm, setEnquiryForm] = useState({
    name: "",
    phone: "",
    goal: "Weight Loss",
    message: "",
  });
  const [enquirySubmitting, setEnquirySubmitting] = useState(false);
  const [enquiryResult, setEnquiryResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const polaroidSlides = React.useMemo<PolaroidSlide[]>(() => {
    const shortLabel = (caption: string) => {
      if (caption.includes("Smith")) return "Strength Floor"
      if (caption.includes("Training With")) return "Coach & Members"
      if (caption.includes("on the Panesar")) return "Coach Avtar Singh"
      if (caption.includes("Entrance")) return "Gym Entrance"
      return caption.length > 22 ? caption.slice(0, 22).trim() : caption
    }
    const raw: PolaroidSlide[] = [
      {
        image: media.aboutImage,
        title: "Panesar Floor",
        caption: "Cardio deck, dumbbells & full strength floor — Ladhewali Road.",
        focus: "50% 45%",
      },
      ...media.gallery.map((g) => ({
        image: g.src,
        title: shortLabel(g.caption),
        caption: `${g.caption} • GNDU RC, Jalandhar`,
        focus: g.src.includes("gallery-2") || g.src.includes("gallery-3") || g.src.includes("gallery-5") ? "50% 20%" : "50% 45%",
      })),
      {
        image: media.trainer.image,
        title: "Avtar Singh",
        caption: `${SITE_STATS.yearsExperience}+ years of direct hands-on coaching across every batch.`,
        focus: "50% 18%",
      },
      {
        image: "/images/instagram/gallery-5.webp",
        title: "Plate & Form Zone",
        caption: "Personal spotting and posture coaching right on the floor.",
        focus: "50% 22%",
      },
    ];
    const seen = new Set<string>();
    return raw.filter((s) => {
      if (!s.image || seen.has(s.image)) return false;
      seen.add(s.image);
      return true;
    });
  }, [media]);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroMediaScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const heroMediaY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (REVIEWS.length < 2) return;
    const timer = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % REVIEWS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setActiveHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  async function submitFreeTrial(e: React.FormEvent) {
    e.preventDefault();
    setTrialSubmitting(true);
    setTrialResult(null);
    try {
      const res = await fetch("/api/public/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(trialForm),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        waMeLink?: string;
      };
      if (!res.ok) {
        setTrialResult({
          ok: false,
          message: data.error || "Please check your details and try again.",
        });
      } else {
        setTrialResult({
          ok: true,
          message:
            "Free Trial booked! Saved to Panesar Gym reception & WhatsApp confirmation is ready.",
          waMeLink: data.waMeLink,
        });
        setTrialForm((prev) => ({ ...prev, name: "", whatsappNumber: "" }));
      }
    } catch {
      setTrialResult({
        ok: false,
        message: "Network error. Please call +91 98554 71618 directly.",
      });
    } finally {
      setTrialSubmitting(false);
    }
  }

  async function submitEnquiry(e: React.FormEvent) {
    e.preventDefault();
    setEnquirySubmitting(true);
    setEnquiryResult(null);
    try {
      const res = await fetch("/api/public/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(enquiryForm),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setEnquiryResult({
          ok: false,
          message: data.error || "Please provide your name and valid phone.",
        });
      } else {
        setEnquiryResult({
          ok: true,
          message:
            "Enquiry received! Our team will reach out shortly via call or WhatsApp.",
        });
        setEnquiryForm({ name: "", phone: "", goal: "Weight Loss", message: "" });
      }
    } catch {
      setEnquiryResult({
        ok: false,
        message: "Unable to send right now. Please call +91 98554 71618.",
      });
    } finally {
      setEnquirySubmitting(false);
    }
  }

  const dashboardHref = session?.role === "owner" ? "/owner" : "/dashboard";

  return (
    <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF]">
      {/* 1. TOP ANNOUNCEMENT TICKER + STICKY NAVBAR */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-[#0E0E11]/95 backdrop-blur-xl border-b border-[#9B9BA4]/15"
            : "bg-gradient-to-b from-[#0E0E11]/95 via-[#0E0E11]/85 to-transparent"
        }`}
      >
        <div
          aria-label="Gym location and daily hours"
          className="border-b border-volt/20 bg-[#0E0E11] py-1.5 overflow-hidden"
        >
          <div className="animate-marquee items-center">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <span
                key={idx}
                aria-hidden={idx > 0}
                className="inline-flex items-center gap-2.5 pr-10 whitespace-nowrap text-[11px] font-bold uppercase tracking-widest text-[#FFFFFF]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-volt shrink-0" />
                <span>
                  {GYM_INFO.shortAddress} • {GYM_INFO.timingsSummary}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 transition-all duration-300 ${
            scrolled ? "py-2.5" : "py-3.5"
          }`}
        >
          <a href="#home" aria-label="Panesar Gym Home">
            <BrandLogo />
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#9B9BA4]">
            {[
              ["Home", "#home"],
              ["About", "#about"],
              ["Plans", "#plans"],
              ["Trainers", "#trainers"],
              ["Gallery", "#gallery"],
              ["Contact", "#contact"],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="hover:text-volt transition-colors"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {session ? (
              <Link
                href={dashboardHref}
                className="rounded-full border border-volt/50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-volt hover:bg-volt hover:text-[#0E0E11] transition"
              >
                {session.role === "owner" ? "Owner Panel" : "Dashboard"}
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:text-volt transition"
              >
                Login
              </Link>
            )}
            <a
              href="#free-trial"
              className="rounded-full border border-[#9B9BA4]/35 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:border-volt hover:text-volt transition"
            >
              Book Free Trial
            </a>
            <Link
              href="/signup"
              className="rounded-full bg-volt px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] hover:brightness-105 active:scale-[0.98] transition"
            >
              Join Now
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden rounded-xl border border-[#9B9BA4]/25 p-2.5 text-[#FFFFFF]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <List size={22} />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="lg:hidden bg-[#16161B] border-b border-[#9B9BA4]/20 px-4 py-5 space-y-4"
            >
              <div className="grid grid-cols-2 gap-3 text-sm font-semibold">
                {[
                  ["Home", "#home"],
                  ["About", "#about"],
                  ["Plans", "#plans"],
                  ["Trainers", "#trainers"],
                  ["Gallery", "#gallery"],
                  ["Calculators", "#calculators"],
                  ["Timings", "#timings"],
                  ["Contact", "#contact"],
                ].map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl bg-[#0E0E11] px-3 py-2.5 text-[#FFFFFF] hover:text-volt"
                  >
                    {label}
                  </a>
                ))}
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  href={session ? dashboardHref : "/login"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full rounded-full border border-[#9B9BA4]/30 py-3 text-center text-sm font-bold text-[#FFFFFF]"
                >
                  {session ? `Open ${session.role === "owner" ? "Owner" : "Member"} Dashboard` : "Member / Owner Login"}
                </Link>
                <a
                  href="#free-trial"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full rounded-full border border-volt py-3 text-center text-sm font-bold text-volt"
                >
                  Book Free Trial
                </a>
                <Link
                  href="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full rounded-full bg-volt py-3 text-center text-sm font-extrabold text-[#0E0E11]"
                >
                  Join Now
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2. HERO SECTION (Editorial reference layout with theme-adaptive lighting & right metric rail) */}
      <section
        id="home"
        ref={heroRef}
        className="relative min-h-[100dvh] flex items-center pt-32 sm:pt-36 pb-14 lg:pb-16 overflow-hidden bg-[#0E0E11]"
      >
        {/* Background rotating theme-neutral gym slides + dynamic accent-volt backlight */}
        <motion.div
          style={{ scale: heroMediaScale, y: heroMediaY }}
          className="absolute inset-0 z-0 pointer-events-none"
        >
          <AnimatePresence mode="sync">
            <motion.img
              key={HERO_SLIDES[activeHeroSlide].src}
              src={HERO_SLIDES[activeHeroSlide].src}
              alt={HERO_SLIDES[activeHeroSlide].alt}
              fetchPriority="high"
              decoding="async"
              initial={activeHeroSlide === 0 ? false : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 0.92, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeInOut" }}
              className={`absolute inset-0 h-full w-full object-cover ${HERO_SLIDES[activeHeroSlide].focus}`}
            />
          </AnimatePresence>
          {/* Dynamic theme-colored radial spotlight reacting to Owner → Theme */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 68% 44%, color-mix(in oklab, var(--accent-volt) 18%, transparent), transparent 55%), radial-gradient(circle at 86% 54%, color-mix(in oklab, var(--accent-volt) 22%, transparent), transparent 44%)",
            }}
          />
          {/* Editorial dark gradient scrim preserving crisp text contrast on left while letting gym lights shine behind right glass */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0E0E11] via-[#0E0E11]/70 lg:via-[#0E0E11]/45 to-[#0E0E11]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E11] via-transparent to-[#0E0E11]/60" />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-end">
          {/* Left Editorial Typography & Action Column */}
          <div className="lg:col-span-8 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-volt"
            >
              <span className="h-1.5 w-6 rounded-full bg-volt" />
              More Than A Gym • Panesar Unisex
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08 }}
              className="space-y-3"
            >
              <h1 className="font-display text-5xl sm:text-7xl lg:text-[5.25rem] font-black uppercase tracking-tight leading-[0.92] text-[#FFFFFF]">
                Built Different.
                <span className="block text-volt mt-1">Train Consistent.</span>
              </h1>
              {/* Expressive accent brush stroke matching the editorial mockup */}
              <svg
                viewBox="0 0 320 14"
                fill="none"
                aria-hidden="true"
                className="w-56 sm:w-72 h-3.5 text-volt opacity-90"
              >
                <path
                  d="M2 10.5C74 4.2 198 2.4 318 6.8"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16 }}
              className="max-w-lg text-sm sm:text-base text-[#9B9BA4] leading-relaxed border-l-2 border-volt/70 pl-4"
            >
              Experience Jalandhar&apos;s top-rated{" "}
              <strong className="text-[#FFFFFF]">unisex gym near GNDU RC &amp; Ladhewali Road</strong>.
              Built for <strong className="text-[#FFFFFF]">strength training</strong>,{" "}
              <strong className="text-[#FFFFFF]">fat loss &amp; muscle building</strong> with custom
              workout splits, downloadable diet plans, and direct floor guidance from Coach{" "}
              <span className="text-volt font-semibold">Avtar Singh</span>.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24 }}
              className="flex flex-wrap items-center gap-3.5 pt-2"
            >
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-volt px-7 py-3.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0E0E11] shadow-[0_12px_32px_-8px_color-mix(in_oklab,var(--accent-volt)_55%,transparent)] hover:brightness-105 active:scale-[0.98] transition"
              >
                Start Training <ArrowRight size={17} weight="bold" />
              </Link>
              <a
                href="#free-trial"
                className="inline-flex items-center gap-2 rounded-xl border border-[#FFFFFF]/25 bg-[#16161B]/80 backdrop-blur-md px-6 py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#FFFFFF] hover:border-volt hover:text-volt transition"
              >
                Book 1-Day Trial
              </a>
              <a
                href="#plans"
                className="inline-flex items-center gap-2 rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11]/70 px-5 py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#9B9BA4] hover:border-volt hover:text-[#FFFFFF] transition"
              >
                View Plans
              </a>
            </motion.div>

            {/* Hero Slide Switcher */}
            <div className="flex flex-wrap items-center gap-4 pt-3">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeHeroSlide;
                return (
                  <button
                    key={slide.src}
                    type="button"
                    onClick={() => setActiveHeroSlide(idx)}
                    aria-label={`Show ${slide.label} hero visual`}
                    className="group flex items-center gap-2 text-left"
                  >
                    <span
                      className={`h-1 rounded-full transition-all duration-300 ${
                        isActive ? "w-8 bg-volt" : "w-4 bg-[#9B9BA4]/35 group-hover:bg-[#FFFFFF]/60"
                      }`}
                    />
                    <span
                      className={`font-mono-num text-[11px] uppercase tracking-wider transition-colors ${
                        isActive ? "text-volt font-bold" : "text-[#9B9BA4] group-hover:text-[#FFFFFF]"
                      }`}
                    >
                      0{idx + 1} {slide.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Bottom Frosted-Glass Quick-Explore Cards (keeps center athlete unobstructed) */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.28 }}
            className="lg:col-span-4 flex flex-col gap-2.5 lg:items-end"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 w-full lg:max-w-[300px] gap-2.5">
              <a
                href="#plans"
                className="group flex items-center justify-between rounded-2xl border border-[#FFFFFF]/25 bg-gradient-to-br from-[#FFFFFF]/[0.13] via-[#FFFFFF]/[0.05] to-[#FFFFFF]/[0.02] px-4 py-3 backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.24),0_14px_32px_rgba(0,0,0,0.35)] hover:from-[#FFFFFF]/[0.18] hover:border-volt/75 transition"
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-volt">
                    Membership Plans
                  </p>
                  <p className="text-xs font-semibold text-[#FFFFFF]">
                    Starting ₹1,200/mo + Student Offer
                  </p>
                </div>
                <ArrowRight size={16} className="text-[#FFFFFF]/65 group-hover:text-volt group-hover:translate-x-0.5 transition" />
              </a>
              <a
                href="#trainers"
                className="group flex items-center justify-between rounded-2xl border border-[#FFFFFF]/25 bg-gradient-to-br from-[#FFFFFF]/[0.13] via-[#FFFFFF]/[0.05] to-[#FFFFFF]/[0.02] px-4 py-3 backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.24),0_14px_32px_rgba(0,0,0,0.35)] hover:from-[#FFFFFF]/[0.18] hover:border-volt/75 transition"
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-volt">
                    Floor Guidance
                  </p>
                  <p className="text-xs font-semibold text-[#FFFFFF]">
                    Workout Splits &amp; Diet PDFs
                  </p>
                </div>
                <ArrowRight size={16} className="text-[#FFFFFF]/65 group-hover:text-volt group-hover:translate-x-0.5 transition" />
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. MARQUEE STRIP */}
      <div className="border-y border-volt/25 bg-[#0E0E11] py-3.5 overflow-hidden">
        <div className="animate-marquee">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              className="flex items-center gap-8 px-4 font-display text-sm sm:text-base font-black uppercase tracking-[0.22em] text-volt"
            >
              <span>NO PAIN NO GAIN</span>
              <span className="text-[#9B9BA4]">•</span>
              <span>TRAIN</span>
              <span className="text-[#9B9BA4]">•</span>
              <span>SWEAT</span>
              <span className="text-[#9B9BA4]">•</span>
              <span>REPEAT</span>
              <span className="text-[#9B9BA4]">•</span>
              <span>PANESAR GYM JALANDHAR</span>
              <span className="text-[#9B9BA4]">•</span>
              <span>OPEN TILL 10:00 PM</span>
              <span className="text-[#9B9BA4]">•</span>
            </div>
          ))}
        </div>
      </div>

      {/* 4. ABOUT SECTION */}
      <section id="about" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <RevealBlock className="lg:col-span-6 flex flex-col">
            <div className="relative flex-1 w-full min-h-[390px] sm:min-h-[410px] lg:min-h-0 overflow-hidden rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B]">
              <PolaroidLineCarousel
                slides={polaroidSlides}
                height="100%"
                cardWidth={205}
                sag={24}
                swing={1}
                autoplay={4200}
                string="var(--accent-volt)"
                background="#16161B"
                ink="#FFFFFF"
                showCaption={false}
                style={{ position: "absolute", inset: 0 }}
                ariaLabel="Panesar Gym Polaroid Photo Line"
              />
            </div>
          </RevealBlock>

          <RevealBlock className="lg:col-span-6 flex flex-col justify-between space-y-6" delay={0.1}>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
              About Panesar Gym
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Built for Discipline.{" "}
              <span className="text-[#9B9BA4]">Engineered for Real Results.</span>
            </h2>
            <p className="text-base text-[#9B9BA4] leading-relaxed">
              Located right by <strong className="text-[#FFFFFF]">GNDU RC, Ladhewali Road</strong>,
              Panesar Gym combines serious strength hardware with hands-on guidance from Head Coach{" "}
              <strong className="text-[#FFFFFF]">Avtar Singh</strong>. Every member gets form
              demonstrations right on the floor, Gate QR digital attendance, and a complete workout
              &amp; progress tracker.
            </p>

            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="rounded-2xl border border-[#9B9BA4]/15 bg-[#16161B] p-4">
                <p className="text-2xl sm:text-3xl font-extrabold text-volt">
                  <AnimatedCounter target={SITE_STATS.membersCount} suffix="+" />
                </p>
                <p className="text-xs text-[#9B9BA4] mt-1">Members Trained</p>
              </div>
              <div className="rounded-2xl border border-[#9B9BA4]/15 bg-[#16161B] p-4">
                <p className="text-2xl sm:text-3xl font-extrabold text-[#FFFFFF]">
                  <AnimatedCounter target={SITE_STATS.yearsExperience} suffix="+" />
                </p>
                <p className="text-xs text-[#9B9BA4] mt-1">Years Experience</p>
              </div>
              <div className="rounded-2xl border border-volt/35 bg-[#16161B] p-4">
                <p className="text-2xl sm:text-3xl font-extrabold text-volt">
                  <AnimatedCounter target={4.8} decimals={1} suffix="★" />
                </p>
                <p className="text-xs text-[#9B9BA4] mt-1">Google &amp; Justdial</p>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* 5. WHY CHOOSE US / FEATURES */}
      <section className="py-20 border-t border-[#9B9BA4]/10 bg-[#16161B]/45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <RevealBlock className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
                Why Panesar Gym
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                Everything You Need to Never Quit
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#9B9BA4]">
              Clean unisex training environment with digital attendance, real coaching, and flexible
              schedules till 10:00 PM.
            </p>
          </RevealBlock>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <RevealBlock key={feat.title} delay={idx * 0.06}>
                  <div className="group h-full rounded-2xl border border-[#9B9BA4]/15 bg-[#16161B] p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-volt">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0E0E11] border border-[#9B9BA4]/20 text-volt group-hover:bg-volt group-hover:text-[#0E0E11] transition-colors">
                      <Icon size={24} weight="bold" />
                    </div>
                    <h3 className="mt-5 font-display text-xl font-bold text-[#FFFFFF]">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#9B9BA4] leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </RevealBlock>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. PLANS & PRICING */}
      <section id="plans" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6">
        <RevealBlock className="max-w-2xl mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
            Membership Plans
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Simple Pricing. Zero Paperwork.
          </h2>
          <p className="mt-3 text-base text-[#9B9BA4]">
            Join online in 60 seconds or start with a free gym floor trial first.
          </p>
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan, idx) => {
            const highlight = plan.isPopular;
            return (
              <RevealBlock key={plan._id} delay={idx * 0.08} className="h-full">
                <div
                  className={`relative h-full flex flex-col justify-between rounded-3xl p-7 sm:p-8 transition-all ${
                    highlight
                      ? "bg-volt text-[#0E0E11] shadow-[0_24px_60px_-15px_color-mix(in_oklab,var(--accent-volt)_22%,transparent)]"
                      : "border border-[#9B9BA4]/20 bg-[#16161B] text-[#FFFFFF] hover:border-volt/60"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold uppercase tracking-widest ${
                          highlight ? "text-[#0E0E11]/80" : "text-volt"
                        }`}
                      >
                        {plan.durationDays} Days Access
                      </span>
                      {highlight && (
                        <span className="rounded-full bg-[#0E0E11] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-volt">
                          Most Popular
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 font-display text-2xl font-black tracking-tight">
                      {plan.name}
                    </h3>
                    <p
                      className={`mt-2 text-sm ${
                        highlight ? "text-[#0E0E11]/80" : "text-[#9B9BA4]"
                      }`}
                    >
                      {plan.description}
                    </p>

                    <div className="mt-6 flex items-baseline gap-2">
                      <span
                        className={`font-mono-num text-4xl sm:text-5xl font-black ${
                          highlight ? "text-[#0E0E11]" : "text-volt"
                        }`}
                      >
                        {formatCurrencyINR(plan.priceInr)}
                      </span>
                      <span
                        className={`text-xs font-semibold uppercase ${
                          highlight ? "text-[#0E0E11]/75" : "text-[#9B9BA4]"
                        }`}
                      >
                        / {plan.slug}
                      </span>
                    </div>

                    <ul className="mt-6 space-y-3 border-t border-current/15 pt-6">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-sm">
                          <CheckCircle
                            size={18}
                            weight="fill"
                            className={`shrink-0 mt-0.5 ${
                              highlight ? "text-[#0E0E11]" : "text-volt"
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 space-y-3">
                    <Link
                      href="/signup"
                      className={`block w-full rounded-full py-3.5 text-center text-sm font-extrabold uppercase tracking-wider transition active:scale-[0.98] ${
                        highlight
                          ? "bg-[#0E0E11] text-volt hover:opacity-90"
                          : "bg-volt text-[#0E0E11] hover:brightness-105"
                      }`}
                    >
                      Join {plan.name}
                    </Link>
                    <a
                      href="#free-trial"
                      className={`block text-center text-xs font-semibold underline underline-offset-4 ${
                        highlight
                          ? "text-[#0E0E11]/85 hover:text-[#0E0E11]"
                          : "text-[#9B9BA4] hover:text-volt"
                      }`}
                    >
                      or start with a 1-Day Free Trial
                    </a>
                  </div>
                </div>
              </RevealBlock>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <RevealBlock className="rounded-2xl border border-volt bg-volt/10 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <GraduationCap size={22} weight="bold" className="text-volt shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-[#FFFFFF]">
                  <span className="text-volt">Student Special Offer:</span> Special offer available for students!
                </p>
                <p className="text-xs text-[#9B9BA4] mt-0.5">
                  Show your valid College / School ID (GNDU RC &amp; nearby) at reception for special student membership pricing.
                </p>
              </div>
            </div>
            <a
              href={buildWaMeUrl(
                GYM_INFO.phoneRaw,
                "Namaste Panesar Gym! Main ek student hoon aur Student Special Offer membership details jaanna chahta hoon."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-volt px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] shrink-0"
            >
              <WhatsappLogo size={15} weight="fill" /> Claim Offer
            </a>
          </RevealBlock>

          <RevealBlock className="rounded-2xl border border-volt/30 bg-[#16161B] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#FFFFFF]">
              <strong className="text-volt">Personal Training:</strong> Personal training
              available separately — price on discussion.
            </p>
            <a
              href={buildWaMeUrl(
                GYM_INFO.phoneRaw,
                "Namaste Panesar Gym! I would like to discuss Personal Training with Coach Avtar Singh."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-volt hover:underline shrink-0"
            >
              <WhatsappLogo size={16} weight="fill" /> Talk to Us →
            </a>
          </RevealBlock>
        </div>
      </section>

      {/* 7. FREE TRIAL BOOKING SECTION */}
      <section
        id="free-trial"
        className="py-20 border-y border-[#9B9BA4]/15 bg-[#16161B]/60"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <RevealBlock className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-volt/15 border border-volt/30 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-volt">
              <CalendarCheck size={15} weight="bold" />
              1 Full Day Free
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
              Book Your <span className="text-volt">1-Day Free Trial</span> Workout
            </h2>
            <p className="text-base text-[#9B9BA4] leading-relaxed">
              Experience 1 full day FREE trial workout at Panesar Gym, meet Head Coach Avtar Singh,
              and try our equipment before choosing a plan. Your booking is saved and confirmed via
              WhatsApp.
            </p>
            <div className="space-y-2 pt-2 text-sm text-[#9B9BA4]">
              <p className="flex items-center gap-2">
                <CheckCircle size={17} weight="fill" className="text-volt" />
                Morning (5:30 AM – 11:00 AM) or Evening (4:00 PM – 10:00 PM)
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle size={17} weight="fill" className="text-volt" />
                Complimentary goal assessment &amp; guided floor tour
              </p>
            </div>
          </RevealBlock>

          <RevealBlock className="lg:col-span-7" delay={0.1}>
            <form
              onSubmit={submitFreeTrial}
              className="rounded-3xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gurpreet Singh"
                    value={trialForm.name}
                    onChange={(e) =>
                      setTrialForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-3 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-volt focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                    WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98554 71618"
                    value={trialForm.whatsappNumber}
                    onChange={(e) =>
                      setTrialForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-3 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-volt focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                    Preferred Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={trialForm.preferredDate}
                    onChange={(e) =>
                      setTrialForm((p) => ({ ...p, preferredDate: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-3 text-sm text-[#FFFFFF] focus:border-volt focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                    Preferred Batch
                  </label>
                  <ThemedSelect
                    value={trialForm.preferredBatch}
                    onChange={(val) =>
                      setTrialForm((p) => ({
                        ...p,
                        preferredBatch: val as "morning" | "evening",
                      }))
                    }
                    triggerClassName="bg-[#16161B] py-3"
                    options={[
                      { value: "morning", label: "Morning (5:30 AM – 11:00 AM)" },
                      { value: "evening", label: "Evening (4:00 PM – 10:00 PM)" },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#9B9BA4] mb-2">
                    Primary Goal
                  </label>
                  <ThemedSelect
                    value={trialForm.goal}
                    onChange={(val) =>
                      setTrialForm((p) => ({ ...p, goal: val }))
                    }
                    triggerClassName="bg-[#16161B] py-3"
                    options={[
                      { value: "Weight Loss", label: "Weight Loss" },
                      { value: "Muscle Gain", label: "Muscle Gain" },
                      { value: "General Fitness", label: "General Fitness" },
                    ]}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={trialSubmitting}
                className="w-full rounded-full bg-volt py-4 text-sm font-extrabold uppercase tracking-wider text-[#0E0E11] hover:brightness-105 active:scale-[0.99] transition disabled:opacity-60"
              >
                {trialSubmitting ? "Booking Your Slot..." : "Confirm Free Trial Pass"}
              </button>

              {trialResult && (
                <div
                  className={`rounded-2xl border p-4 text-sm ${
                    trialResult.ok
                      ? "border-volt/40 bg-[#16161B] text-[#FFFFFF]"
                      : "border-[#9B9BA4]/30 bg-[#16161B] text-[#9B9BA4]"
                  }`}
                >
                  <p>{trialResult.message}</p>
                  {trialResult.waMeLink && (
                    <a
                      href={trialResult.waMeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-2 rounded-full bg-volt px-4 py-2 text-xs font-extrabold text-[#0E0E11]"
                    >
                      <WhatsappLogo size={16} weight="fill" />
                      Get Instant Confirmation on WhatsApp
                    </a>
                  )}
                </div>
              )}
            </form>
          </RevealBlock>
        </div>
      </section>

      {/* 8. MEET YOUR TRAINER (SINGLE HEAD COACH: AVTAR SINGH) */}
      <section id="trainers" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6">
        <RevealBlock className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
              Meet Your Trainer
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
              Head Coach Avtar Singh
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#9B9BA4]">
            Train under a {SITE_STATS.trainerTitle} — direct, hands-on floor guidance from Panesar
            Gym&apos;s sole coach, so you never feel lost on any machine or barbell.
          </p>
        </RevealBlock>

        <RevealBlock>
          <div className="group grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] transition-all duration-300 hover:border-volt">
            <div className="lg:col-span-5 relative aspect-[3/4] lg:aspect-auto lg:min-h-[440px] overflow-hidden bg-[#0E0E11]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={media.trainer.image}
                alt={media.trainer.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E11] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#16161B]/60" />
              <div className="absolute top-5 left-5 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-volt px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] shadow-[0_8px_24px_-8px_color-mix(in_oklab,var(--accent-volt)_70%,transparent)]">
                  <Trophy size={14} weight="fill" /> {media.trainer.title}
                </span>
                <span className="rounded-full bg-[#0E0E11]/90 border border-volt/45 px-4 py-1.5 text-xs font-bold text-volt backdrop-blur-sm">
                  {media.trainer.experience}
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-volt">
                      {media.trainer.role}
                    </span>
                    <h3 className="mt-2 font-display text-3xl sm:text-4xl font-black text-[#FFFFFF]">
                      {media.trainer.name}
                    </h3>
                  </div>
                  <a
                    href={media.trainer.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Avtar Singh — Panesar Gym Instagram"
                    className="rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-3 text-[#FFFFFF] hover:border-volt hover:text-volt transition"
                  >
                    <InstagramLogo size={20} weight="bold" />
                  </a>
                </div>

                <p className="text-base sm:text-lg text-[#FFFFFF] leading-relaxed">
                  {media.trainer.bio}
                </p>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: media.trainer.title, label: "Bodybuilding titles" },
                    { value: `${SITE_STATS.yearsExperience}+`, label: "Years coaching" },
                    { value: "1-on-1", label: "Form guidance for all" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-[#9B9BA4]/15 bg-[#0E0E11] px-3 py-3.5 text-center transition-colors duration-300 hover:border-volt/60"
                    >
                      <p className="font-display text-sm sm:text-2xl font-black text-volt leading-tight">
                        {item.value}
                      </p>
                      <p className="mt-1.5 text-[11px] sm:text-xs text-[#9B9BA4]">{item.label}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-volt/35 bg-[#0E0E11] p-5 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-volt">
                    Personal Training — Price on Request, Talk to Us
                  </p>
                  <p className="text-sm text-[#9B9BA4] leading-relaxed">
                    {media.trainer.personalTrainingNote}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={buildWaMeUrl(
                    GYM_INFO.phoneRaw,
                    "Namaste Avtar Singh ji, I want to discuss Personal Training at Panesar Gym."
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-volt px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                >
                  <WhatsappLogo size={16} weight="fill" />
                  Discuss Personal Training
                </a>
                <a
                  href="#free-trial"
                  className="inline-flex items-center gap-2 rounded-full border border-[#9B9BA4]/30 px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:border-volt hover:text-volt"
                >
                  Book 1-Day Free Trial
                </a>
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      <PeopleInTheRoomSection
        id="gallery"
        mode="gym"
        heading="The people in the room."
        subtitle="Inside Panesar Gym — Floor, Racks & Conditioning Zone"
      />

      {/* 10. TESTIMONIALS AUTO-SLIDER */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6">
        <RevealBlock className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 sm:p-10 lg:p-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-[#9B9BA4]/15 pb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
                Real Google Reviews
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold">
                Rated 4.8 Stars Across Google &amp; Justdial
              </h2>
            </div>
            <div className="flex items-center gap-4 rounded-2xl border border-volt/30 bg-[#0E0E11] px-5 py-3.5">
              <span className="font-mono-num text-3xl font-black text-volt">
                4.8
              </span>
              <div>
                <div className="flex items-center gap-1 text-volt">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} size={15} weight="fill" />
                  ))}
                </div>
                <p className="text-xs text-[#9B9BA4] mt-0.5">
                  Chohak Kallan &amp; GNDU RC Community
                </p>
              </div>
            </div>
          </div>

          {REVIEWS.length > 0 ? (
          <div className="mt-8 min-h-[160px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTestimonial}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.35 }}
                className="space-y-5"
              >
                <div className="flex items-center gap-1 text-volt">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={18}
                      weight={s <= REVIEWS[activeTestimonial].rating ? "fill" : "regular"}
                    />
                  ))}
                </div>
                <p className="text-lg sm:text-2xl font-medium text-[#FFFFFF] leading-relaxed max-w-4xl">
                  &ldquo;{REVIEWS[activeTestimonial].quote}&rdquo;
                </p>
                <div className="flex items-center gap-3.5">
                  {REVIEWS[activeTestimonial].photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={REVIEWS[activeTestimonial].photo}
                      alt={REVIEWS[activeTestimonial].name}
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-11 rounded-full object-cover border-2 border-volt"
                    />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-volt font-display text-sm font-black text-[#0E0E11]">
                      {REVIEWS[activeTestimonial].name
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                  )}
                  <div>
                    <p className="font-bold text-[#FFFFFF]">
                      {REVIEWS[activeTestimonial].name}
                    </p>
                    <p className="text-xs text-volt">
                      {REVIEWS[activeTestimonial].badge}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {REVIEWS.map((t, idx) => (
                  <button
                    key={`${t.name}-${idx}`}
                    type="button"
                    aria-label={`View review ${idx + 1}`}
                    onClick={() => setActiveTestimonial(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === activeTestimonial
                        ? "w-8 bg-volt"
                        : "w-2 bg-[#9B9BA4]/40 hover:bg-[#9B9BA4]"
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous review"
                  onClick={() =>
                    setActiveTestimonial((p) => (p - 1 + REVIEWS.length) % REVIEWS.length)
                  }
                  className="rounded-full border border-[#9B9BA4]/25 p-2 text-[#FFFFFF] hover:border-volt"
                >
                  <CaretLeft size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Next review"
                  onClick={() => setActiveTestimonial((p) => (p + 1) % REVIEWS.length)}
                  className="rounded-full border border-[#9B9BA4]/25 p-2 text-[#FFFFFF] hover:border-volt"
                >
                  <CaretRight size={16} />
                </button>
              </div>
            </div>
          </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  title: "Coach on the floor",
                  desc: "Avtar Singh demonstrates any exercise you are unsure about and trains along with you until the form is right.",
                },
                {
                  title: "Safe unisex environment",
                  desc: "A disciplined, respectful floor for men and women across both the morning and evening batches.",
                },
                {
                  title: "Fair, transparent fees",
                  desc: "₹1,200 monthly, ₹3,000 quarterly, ₹11,000 yearly — and a full-day free trial before you decide.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#9B9BA4]/15 bg-[#0E0E11] p-5 transition hover:border-volt/50"
                >
                  <div className="flex items-center gap-1 text-volt">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={14} weight="fill" />
                    ))}
                  </div>
                  <p className="mt-3 font-display text-lg font-bold text-[#FFFFFF]">{item.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#9B9BA4]">{item.desc}</p>
                </div>
              ))}
              <div className="md:col-span-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-volt/25 bg-[#0E0E11] px-5 py-4">
                <p className="text-sm text-[#FFFFFF]">
                  Read what our members say in their own words.
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={REVIEW_LINKS.google}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-volt px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] transition hover:opacity-90"
                  >
                    <Star size={14} weight="fill" /> Google Reviews
                  </a>
                  <a
                    href={REVIEW_LINKS.justdial}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/35 px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#FFFFFF] transition hover:border-volt"
                  >
                    Justdial
                  </a>
                </div>
              </div>
            </div>
          )}
        </RevealBlock>
      </section>

      {/* 11. FITNESS CALCULATORS */}
      <section id="calculators" className="py-20 max-w-7xl mx-auto px-4 sm:px-6">
        <RevealBlock className="max-w-2xl mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
            Interactive Tools
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Know Your Numbers Before You Lift
          </h2>
          <p className="mt-3 text-base text-[#9B9BA4]">
            Instant BMI, body fat, daily calories &amp; macros, water intake, 1RM strength, and heart
            rate zones—updated live as you type.
          </p>
        </RevealBlock>

        <RevealBlock delay={0.08}>
          <FitnessCalculators />
        </RevealBlock>
      </section>

      {/* 12. TIMINGS & BATCHES */}
      <section id="timings" className="py-20 border-t border-[#9B9BA4]/10 bg-[#16161B]/45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <RevealBlock className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
                Daily Schedule
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                Timings &amp; Batches — Open Daily Till 10:00 PM
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-volt/40 bg-[#0E0E11] px-4 py-2 text-xs font-bold text-volt">
              <Clock size={16} weight="bold" />
              Closes 10:00 PM Sharp
            </span>
          </RevealBlock>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <RevealBlock>
              <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-7">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-bold text-[#FFFFFF]">
                    Morning Batches
                  </h3>
                  <span className="font-mono-num text-sm font-bold text-volt">
                    5:30 AM – 11:00 AM
                  </span>
                </div>
                <div className="mt-6 divide-y divide-[#9B9BA4]/15 text-sm">
                  <div className="py-3 flex justify-between gap-4">
                    <span className="text-[#9B9BA4]">Open</span>
                    <span className="font-mono-num text-right text-[#FFFFFF]">Every day</span>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <span className="text-[#9B9BA4]">Batch timing</span>
                    <span className="font-mono-num text-right text-[#FFFFFF]">5:30 AM – 11:00 AM</span>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <span className="text-[#9B9BA4]">Floor</span>
                    <span className="font-mono-num text-right text-[#FFFFFF]">Unisex • Coach on floor</span>
                  </div>
                </div>
              </div>
            </RevealBlock>

            <RevealBlock delay={0.08}>
              <div className="rounded-3xl border border-volt/30 bg-[#16161B] p-7">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-bold text-[#FFFFFF]">
                    Evening Batches
                  </h3>
                  <span className="font-mono-num text-sm font-bold text-volt">
                    4:00 PM – 10:00 PM
                  </span>
                </div>
                <div className="mt-6 divide-y divide-[#9B9BA4]/15 text-sm">
                  <div className="py-3 flex justify-between gap-4">
                    <span className="text-[#9B9BA4]">Open</span>
                    <span className="font-mono-num text-right text-[#FFFFFF]">Every day</span>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <span className="text-[#9B9BA4]">Batch timing</span>
                    <span className="font-mono-num text-right text-[#FFFFFF]">4:00 PM – 10:00 PM</span>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <span className="text-[#9B9BA4]">Floor</span>
                    <span className="font-mono-num text-right text-[#FFFFFF]">Unisex • Coach on floor</span>
                  </div>
                </div>
              </div>
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* 13. FAQ ACCORDION */}
      <section className="py-20 max-w-4xl mx-auto px-4 sm:px-6">
        <RevealBlock className="text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
            Questions Answered
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold">
            Frequently Asked Questions
          </h2>
        </RevealBlock>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left font-semibold text-[#FFFFFF] hover:text-volt transition"
                >
                  <span>{item.q}</span>
                  <CaretDown
                    size={18}
                    className={`shrink-0 transition-transform duration-300 ${
                      isOpen ? "rotate-180 text-volt" : "text-[#9B9BA4]"
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-5 text-sm text-[#9B9BA4] leading-relaxed border-t border-[#9B9BA4]/10 pt-4">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* 14. CONTACT / JOIN + GOOGLE MAPS */}
      <section id="contact" className="py-20 border-t border-[#9B9BA4]/15 bg-[#16161B]/45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <RevealBlock className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-volt">
                Visit or Enquire
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold">
                Start Today at Panesar Gym
              </h2>
            </div>

            <div className="space-y-4 rounded-3xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-6">
              <div className="flex items-start gap-3.5">
                <MapPin size={22} weight="bold" className="text-volt shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9B9BA4]">
                    Gym Address
                  </p>
                  <p className="text-sm text-[#FFFFFF] mt-1">{GYM_INFO.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone size={22} weight="bold" className="text-volt shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9B9BA4]">
                    Phone &amp; WhatsApp
                  </p>
                  <p className="text-sm font-mono-num text-[#FFFFFF] mt-1">
                    {GYM_INFO.phoneDisplay}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={GYM_INFO.telHref}
                  className="inline-flex items-center gap-2 rounded-full bg-volt px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]"
                >
                  <Phone size={15} weight="fill" />
                  Call {GYM_INFO.phoneDisplay}
                </a>
                <a
                  href={buildWaMeUrl(
                    GYM_INFO.phoneRaw,
                    "Namaste Panesar Gym! I want to know more about membership plans."
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-volt px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-volt hover:bg-volt hover:text-[#0E0E11] transition"
                >
                  <WhatsappLogo size={15} weight="fill" />
                  WhatsApp Now
                </a>
              </div>
            </div>

            <form
              onSubmit={submitEnquiry}
              className="rounded-3xl border border-[#9B9BA4]/20 bg-[#0E0E11] p-6 space-y-4"
            >
              <h3 className="font-display text-lg font-bold text-[#FFFFFF]">
                Quick Membership Enquiry
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={enquiryForm.name}
                  onChange={(e) =>
                    setEnquiryForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-volt focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone / WhatsApp"
                  value={enquiryForm.phone}
                  onChange={(e) =>
                    setEnquiryForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-volt focus:outline-none"
                />
              </div>
              <ThemedSelect
                value={enquiryForm.goal}
                onChange={(val) =>
                  setEnquiryForm((p) => ({ ...p, goal: val }))
                }
                triggerClassName="bg-[#16161B]"
                options={[
                  { value: "Weight Loss", label: "Goal: Weight Loss" },
                  { value: "Muscle Gain", label: "Goal: Muscle Gain" },
                  { value: "Personal Training", label: "Goal: Personal Training" },
                  { value: "General Fitness", label: "Goal: General Fitness" },
                ]}
              />
              <textarea
                rows={2}
                placeholder="Any question about batch timings or fees?"
                value={enquiryForm.message}
                onChange={(e) =>
                  setEnquiryForm((p) => ({ ...p, message: e.target.value }))
                }
                className="w-full rounded-xl border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-volt focus:outline-none"
              />
              <button
                type="submit"
                disabled={enquirySubmitting}
                className="w-full rounded-full bg-volt py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] hover:brightness-105 transition disabled:opacity-60"
              >
                {enquirySubmitting ? "Sending..." : "Submit Enquiry"}
              </button>
              {enquiryResult && (
                <p
                  className={`text-xs ${
                    enquiryResult.ok ? "text-volt" : "text-[#9B9BA4]"
                  }`}
                >
                  {enquiryResult.message}
                </p>
              )}
            </form>
          </RevealBlock>

          <RevealBlock className="lg:col-span-7" delay={0.1}>
            <div className="h-full min-h-[420px] overflow-hidden rounded-3xl border border-[#9B9BA4]/20 bg-[#0E0E11] flex flex-col">
              <iframe
                title="Panesar Gym Location Map — GNDU RC, Ladhewali Road, Jalandhar"
                src={GYM_INFO.mapsEmbedUrl}
                loading="lazy"
                className="w-full flex-1 min-h-[380px] border-0 grayscale contrast-125 invert-[0.9] hue-rotate-180"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#16161B] border-t border-[#9B9BA4]/15">
                <p className="text-xs text-[#9B9BA4]">{GYM_INFO.address}</p>
                <a
                  href={GYM_INFO.mapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold uppercase tracking-wider text-volt hover:underline"
                >
                  Open in Google Maps →
                </a>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* 15. FOOTER */}
      <footer className="border-t border-[#9B9BA4]/15 bg-[#0E0E11] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo />
            <p className="max-w-md text-sm text-[#9B9BA4]">
              {GYM_INFO.fullName} — Rated 4.8 stars on Google &amp; Justdial. Serving Chohak Kallan,
              Ladhewali Road, and GNDU RC Jalandhar daily till 10:00 PM.
            </p>
            <div className="flex items-center gap-3">
              <a
                href={GYM_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:border-volt hover:text-volt transition"
              >
                <InstagramLogo size={16} weight="bold" />
                {GYM_INFO.instagramHandle}
              </a>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-[#9B9BA4]/25 bg-[#16161B] px-4 py-2 text-xs font-bold text-[#9B9BA4] hover:text-[#FFFFFF]"
              >
                <ShieldCheck size={16} />
                Portal Login
              </Link>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-volt">
              Quick Links
            </h4>
            <ul className="mt-4 space-y-2 text-sm text-[#9B9BA4]">
              <li><a href="#about" className="hover:text-[#FFFFFF]">About Us</a></li>
              <li><a href="#plans" className="hover:text-[#FFFFFF]">Membership Plans</a></li>
              <li><a href="#free-trial" className="hover:text-[#FFFFFF]">Free Trial</a></li>
              <li><a href="#calculators" className="hover:text-[#FFFFFF]">Fitness Calculators</a></li>
              <li><Link href="/signup" className="hover:text-[#FFFFFF]">Join Panesar Gym</Link></li>
              <li><Link href="/privacy" className="hover:text-[#FFFFFF]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#FFFFFF]">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-volt">
              Timings &amp; Address
            </h4>
            <ul className="mt-4 space-y-2 text-sm text-[#9B9BA4]">
              <li className="text-[#FFFFFF] font-medium">{GYM_INFO.timingsSummary}</li>
              <li>Morning: {GYM_INFO.morningBatch}</li>
              <li>Evening: {GYM_INFO.eveningBatch}</li>
              <li className="pt-1">{GYM_INFO.address}</li>
              <li className="font-mono-num text-[#FFFFFF]">{GYM_INFO.phoneDisplay}</li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-[#9B9BA4]/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9B9BA4]">
          <p>© {new Date().getFullYear()} Panesar Gym (Unisex Gym), Jalandhar. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4">
            <Link href="/privacy" className="hover:text-[#FFFFFF]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#FFFFFF]">
              Terms of Service
            </Link>
            <a
              href={buildWaMeUrl(
                DEVELOPER_CONTACT.whatsappRaw,
                "Hi Chandan, I saw the Panesar Gym website and would like to connect!"
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-volt transition"
            >
              <WhatsappLogo size={14} weight="fill" className="text-volt" />
              <span>
                Developer: <strong className="text-[#FFFFFF]">{DEVELOPER_CONTACT.name}</strong> (
                <span className="font-mono-num">{DEVELOPER_CONTACT.whatsappDisplay}</span>)
              </span>
            </a>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button (Volt Green) */}
      <a
        href={buildWaMeUrl(
          GYM_INFO.phoneRaw,
          "Namaste Panesar Gym! I want to enquire about membership or a free trial."
        )}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp with Panesar Gym"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-volt text-[#0E0E11] shadow-[0_12px_32px_color-mix(in_oklab,var(--accent-volt)_35%,transparent)] hover:scale-105 active:scale-95 transition-transform"
      >
        <WhatsappLogo size={28} weight="fill" />
      </a>
    </div>
  );
}
