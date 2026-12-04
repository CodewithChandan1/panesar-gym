import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { GYM_INFO } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Membership terms, Gate QR attendance rules, Cash and UPI fee verification policy, gym timings, and safety guidelines for Panesar Gym (Unisex Gym), Jalandhar.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF]">
      <header className="border-b border-[#9B9BA4]/15 bg-[#0E0E11]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
            <Link href="/privacy" className="text-[#9B9BA4] hover:text-[#B4F224]">
              Privacy
            </Link>
            <Link
              href="/"
              className="rounded-full border border-[#9B9BA4]/30 px-4 py-2 text-[#FFFFFF] hover:border-[#B4F224] hover:text-[#B4F224]"
            >
              Back Home
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
        <div className="space-y-3 border-b border-[#9B9BA4]/15 pb-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B4F224]">
            Panesar Gym • Jalandhar
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Terms &amp; Conditions
          </h1>
          <p className="text-sm text-[#9B9BA4]">
            Effective: December 4, 2026 • {GYM_INFO.fullName}, {GYM_INFO.address}.
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-[#9B9BA4]">
          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              1. Membership &amp; Fee Verification Policy
            </h2>
            <p>
              All Panesar Gym memberships (Monthly, Quarterly, and Annual plans) are individual and
              non-transferable. When paying via Cash at reception or scanning our official Gym UPI
              QR code and submitting a payment alert, membership activation or validity extension
              takes effect only after the Gym Owner verifies receipt of funds and approves the entry.
            </p>
          </section>

          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              2. Gym Hours &amp; Gate QR Attendance
            </h2>
            <p>
              Panesar Gym operates daily across two primary batches:{" "}
              <span className="text-[#FFFFFF] font-semibold">Morning ({GYM_INFO.morningBatch})</span>{" "}
              and{" "}
              <span className="text-[#FFFFFF] font-semibold">Evening ({GYM_INFO.eveningBatch})</span>.
              Members are required to scan the official Gate QR code at the entrance when entering
              and leaving the floor so attendance records remain accurate.
            </p>
          </section>

          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              3. Floor Discipline &amp; Safety Guidelines
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Wear clean indoor athletic shoes and carry a towel &amp; water bottle on the floor.</li>
              <li>Re-rack dumbbells, barbell plates, and attachments cleanly after completing your sets.</li>
              <li>Follow Coach Avtar Singh&apos;s form instructions for heavy compound lifts and ask for spotting assistance when needed.</li>
              <li>Respectful conduct is mandatory across our unisex training environment; management reserves the right to suspend accounts for misconduct or false payment alerts.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              4. Health &amp; Fitness Disclaimer
            </h2>
            <p>
              Workout routines, calorie calculators, and PDF diet charts provided through the
              Panesar Gym portal are for fitness guidance and educational purposes. Members with any
              pre-existing medical conditions, injuries, or cardiac concerns should consult a licensed
              physician before beginning strenuous strength or conditioning exercise.
            </p>
          </section>

          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              5. Questions &amp; Support
            </h2>
            <p>
              For fee enquiries, freeze/extension requests, or help with your account, reach out at{" "}
              <a href={GYM_INFO.telHref} className="font-bold text-[#B4F224] hover:underline">
                {GYM_INFO.phoneDisplay}
              </a>{" "}
              or visit reception at {GYM_INFO.shortAddress}.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
