import React from "react";
import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSession } from "@/lib/auth";
import { getSiteMediaManifest } from "@/lib/media";
import { Plan } from "@/models";
import { LandingPageClient, type PublicPlan } from "@/components/LandingPageClient";
import { GYM_INFO } from "@/lib/constants";
import { getPublicSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

const DEFAULT_PLANS: PublicPlan[] = [
  {
    _id: "monthly",
    name: "Monthly Grind",
    slug: "monthly",
    durationDays: 30,
    priceInr: 1200,
    description: "Full unisex floor access across morning (5:30–11 AM) & evening (4–10 PM) batches.",
    features: [
      "Unisex Gym Floor & Pro Equipment",
      "Cardio & Functional Turf Access",
      "Gate QR Digital Punch In / Punch Out",
      "Exercise Guidance by Coach Avtar Singh",
    ],
    isPopular: false,
  },
  {
    _id: "quarterly",
    name: "Quarterly Transformation",
    slug: "quarterly",
    durationDays: 90,
    priceInr: 3000,
    description:
      "Best-value 3-month commitment with structured workout splits, diet chart & progress tracking.",
    features: [
      "Everything in Monthly Grind (Save ₹600)",
      "Custom Weekly Workout Plan (Dashboard)",
      "Diet & Macro Chart + Progress Analytics",
      "Hands-on Form Demonstration by Avtar Singh",
      "Priority WhatsApp Renewal Reminders",
    ],
    isPopular: true,
  },
  {
    _id: "yearly",
    name: "Annual Elite",
    slug: "yearly",
    durationDays: 365,
    priceInr: 11000,
    description:
      "12-month strength & fitness commitment at our lowest annual price.",
    features: [
      "Full 365-Day Unrestricted Access",
      "Ongoing Workout & Diet Plan Updates",
      "1-Day Guest Trial Passes for Friends",
      "1RM & Body-Weight Goal Tracking",
      "Best Value — Save ₹3,400 Annually",
    ],
    isPopular: false,
  },
];

const getCachedPublicPlans = unstable_cache(
  async (): Promise<PublicPlan[]> => {
    await connectDB();
    let dbPlans = await Plan.find({ isActive: true })
      .sort({ durationDays: 1 })
      .lean();
    if (dbPlans.length === 0) {
      await ensureSeeded();
      dbPlans = await Plan.find({ isActive: true })
        .sort({ durationDays: 1 })
        .lean();
    }
    return dbPlans.map((p) => ({
      _id: String(p._id),
      name: p.name,
      slug: p.slug,
      durationDays: p.durationDays,
      priceInr: p.priceInr,
      description: p.description,
      features: p.features,
      isPopular: p.isPopular,
    }));
  },
  ["public-plans"],
  { revalidate: 300, tags: ["plans"] }
);

export default async function HomePage() {
  const media = getSiteMediaManifest();
  let plans: PublicPlan[] = DEFAULT_PLANS;

  try {
    const cachedPlans = await Promise.race([
      getCachedPublicPlans(),
      new Promise<PublicPlan[]>((_, reject) =>
        setTimeout(() => reject(new Error("plans timeout")), 1500)
      ),
    ]);
    if (cachedPlans.length > 0) {
      plans = cachedPlans;
    }
  } catch (err) {
    console.warn("HomePage DB fallback active:", err);
  }

  const session = await getSession();
  const baseUrl = getPublicSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    name: GYM_INFO.fullName,
    url: baseUrl,
    image: `${baseUrl}/og-image.jpg`,
    telephone: GYM_INFO.phoneDisplay,
    address: {
      "@type": "PostalAddress",
      streetAddress: "GNDU RC, Ladhewali Road, Chohak Kallan Village",
      addressLocality: "Jalandhar",
      addressRegion: "Punjab",
      postalCode: "144005",
      addressCountry: "IN",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "05:30",
        closes: "11:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "16:00",
        closes: "22:00",
      },
    ],
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: GYM_INFO.rating,
      bestRating: "5",
      ratingCount: "120",
    },
    sameAs: [GYM_INFO.instagramUrl],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPageClient
        plans={plans}
        media={media}
        session={session ? { name: session.name, role: session.role } : null}
      />
    </>
  );
}
