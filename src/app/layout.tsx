import type { Metadata } from "next";
import "./globals.css";
import { getThemeAccent } from "@/lib/theme";
import { getPublicSiteUrl } from "@/lib/site-url";

// Theme accent is stored in the database (Owner → Theme), so render per request.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getPublicSiteUrl();
  const ogImageUrl = `${siteUrl}/og-image.jpg`;
  const title = "Panesar Gym (Unisex Gym) | GNDU RC, Ladhewali Road, Jalandhar";
  const description =
    "Best 4.8-star rated Unisex Gym near GNDU RC, Ladhewali Road & Chohak Kallan, Jalandhar for strength training, weight loss, and muscle building. Direct floor guidance by 5× Mr India Coach Avtar Singh, custom workouts, diet PDFs & daily batches till 10 PM.";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: "%s | Panesar Gym Jalandhar",
    },
    description,
    keywords: [
      "Panesar Gym",
      "Unisex gym in Jalandhar",
      "Best gym near GNDU RC Jalandhar",
      "Gym on Ladhewali Road Jalandhar",
      "Strength training & weight loss gym Jalandhar",
      "Chohak Kallan unisex fitness center",
      "Avtar Singh gym coach Jalandhar",
    ],
    authors: [{ name: "Panesar Gym (Unisex Gym)" }],
    creator: "Panesar Gym",
    publisher: "Panesar Gym",
    alternates: {
      canonical: siteUrl,
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: siteUrl,
      siteName: "Panesar Gym (Unisex Gym)",
      title,
      description:
        "4.8-star rated Unisex Gym in Jalandhar. Direct guidance by 5× Mr India Head Coach Avtar Singh, custom workout & diet plans, QR Gate attendance & easy cash/UPI membership.",
      images: [
        {
          url: ogImageUrl,
          ...(siteUrl.startsWith("https://") ? { secureUrl: ogImageUrl } : {}),
          type: "image/jpeg",
          width: 1200,
          height: 630,
          alt: "Panesar Gym (Unisex Gym) in Jalandhar",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Panesar Gym (Unisex Gym) | Jalandhar",
      description:
        "Unisex Gym near GNDU RC, Ladhewali Road, Jalandhar — open daily 5:30 AM–11:00 AM & 4:00 PM–10:00 PM.",
      images: [ogImageUrl],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const accent = await getThemeAccent();
  return (
    <html lang="en" className="dark">
      <head>
        <style id="panesar-theme">{`:root:root{--accent-volt:${accent};}`}</style>
        <meta name="theme-color" content="#0E0E11" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Manrope:wght@400;500;600;700;800&family=Outfit:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#0E0E11] text-[#FFFFFF] antialiased selection:bg-volt selection:text-[#0E0E11]">
        {children}
      </body>
    </html>
  );
}
