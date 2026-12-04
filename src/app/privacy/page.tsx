import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { GYM_INFO } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Panesar Gym (Unisex Gym), Jalandhar collects, stores, and protects member profiles, Gate QR attendance logs, workout & diet records, and UPI payment alerts.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF]">
      <header className="border-b border-[#9B9BA4]/15 bg-[#0E0E11]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
            <Link href="/terms" className="text-[#9B9BA4] hover:text-[#B4F224]">
              Terms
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
            Privacy Policy
          </h1>
          <p className="text-sm text-[#9B9BA4]">
            Last updated: December 4, 2026 • Applies to Panesar Gym (Unisex Gym), {GYM_INFO.address}.
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-[#9B9BA4]">
          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              1. Information We Collect
            </h2>
            <p>
              When you register as a member, book a free trial, submit an enquiry, or use your
              Panesar Gym portal account, we collect only information required for gym operations:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Identity &amp; contact details: Full name, email address, and WhatsApp / phone number.</li>
              <li>Fitness onboarding details: Age, current weight, target weight, and training goals.</li>
              <li>Facility operations: Gate QR attendance punch-in/punch-out timestamps, workout logs, and assigned diet plan PDFs.</li>
              <li>Fee verification records: Plan selection, payment mode (Cash or UPI QR), and UPI UTR / Transaction reference IDs you submit for Owner verification.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              2. Payments &amp; Financial Privacy
            </h2>
            <p>
              Panesar Gym does <span className="text-[#FFFFFF] font-semibold">not</span> collect or store
              debit/credit card numbers, CVV codes, bank passwords, or UPI PINs. Fee renewals are
              settled directly via Cash at the gym reception desk or by scanning our official Gym
              UPI QR in your own UPI app (GPay, PhonePe, Paytm), with only your UTR reference
              recorded for manual Owner verification.
            </p>
          </section>

          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              3. How We Use Your Data &amp; WhatsApp Updates
            </h2>
            <p>
              Your contact details are used strictly to manage your gym membership, track attendance,
              deliver trainer workout &amp; diet charts, confirm trial sessions, and send membership
              renewal or fee reminders via WhatsApp or in-app notifications. We never sell or rent
              member data to third-party advertisers.
            </p>
          </section>

          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              4. Authentication &amp; Data Security
            </h2>
            <p>
              Portal sessions are secured using HTTP-only signed authentication cookies, and account
              passwords are stored using one-way cryptographic hashing. If you use Google Sign-In, we
              access only your basic Google name and email address to sign you into your portal.
            </p>
          </section>

          <section className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-[#FFFFFF]">
              5. Your Rights &amp; Contact
            </h2>
            <p>
              You may update your profile details anytime from your Member Dashboard, or request
              correction/deletion of your account records by speaking to Head Coach Avtar Singh at
              the reception desk or calling{" "}
              <a href={GYM_INFO.telHref} className="font-bold text-[#B4F224] hover:underline">
                {GYM_INFO.phoneDisplay}
              </a>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
