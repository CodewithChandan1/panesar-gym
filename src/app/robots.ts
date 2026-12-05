import type { MetadataRoute } from "next";
import { getPublicSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getPublicSiteUrl();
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
