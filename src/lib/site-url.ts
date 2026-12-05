/**
 * Resolves the canonical public origin for metadata, sitemaps, robots, and JSON-LD.
 * Falls back cleanly to Vercel's automatic deployment/production domain whenever
 * NEXT_PUBLIC_APP_URL is unset or accidentally left as localhost in production.
 */
export function getPublicSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(configured);
  if (configured && !isLocal) {
    return configured;
  }

  const vercelProd = (process.env.VERCEL_PROJECT_PRODUCTION_URL || "").trim().replace(/\/+$/, "");
  if (vercelProd) {
    return vercelProd.startsWith("http") ? vercelProd : `https://${vercelProd}`;
  }

  const vercelUrl = (process.env.VERCEL_URL || "").trim().replace(/\/+$/, "");
  if (vercelUrl) {
    return vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;
  }

  if (configured) return configured;
  return "https://panesar-gym.vercel.app";
}
