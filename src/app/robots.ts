import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://panesargym.in";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/signup", "/privacy", "/terms", "/events-reel"],
        disallow: ["/api/", "/owner", "/dashboard", "/complete-profile", "/attendance"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
