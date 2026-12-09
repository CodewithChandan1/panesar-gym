import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import { Setting } from "@/models";
import { DEFAULT_ACCENT, isAccentUsable, normalizeHex } from "./theme-shared";

const THEME_KEY = "site_theme";
const CACHE_MS = 30_000;

let cache: { accent: string; at: number } | null = null;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("theme timeout")), ms)),
  ]);
}

const fetchCachedThemeAccent = unstable_cache(
  async (): Promise<string> => {
    await connectDB();
    const doc = (await Setting.collection.findOne(
      { key: THEME_KEY },
      { projection: { accentColor: 1 } }
    )) as { accentColor?: string } | null;
    const hex = normalizeHex(doc?.accentColor || "");
    return hex && isAccentUsable(hex) ? hex : DEFAULT_ACCENT;
  },
  ["site-theme-accent"],
  { revalidate: 300, tags: ["site-theme"] }
);

/** Site accent colour (falls back to Volt Green if DB is slow/unavailable). */
export async function getThemeAccent(): Promise<string> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.accent;
  try {
    const accent = await withTimeout(fetchCachedThemeAccent(), 1200);
    cache = { accent, at: Date.now() };
    return accent;
  } catch {
    // Keep serving the last known colour; retry soon.
    return cache?.accent || DEFAULT_ACCENT;
  }
}

export async function setThemeAccent(hex: string, updatedBy: string): Promise<string> {
  const accent = normalizeHex(hex);
  if (!accent || !isAccentUsable(accent)) {
    throw new Error("INVALID_ACCENT");
  }
  await connectDB();
  // Native driver so the field is always written, even if a dev server still
  // holds an older compiled Setting schema (Mongoose would silently drop it).
  await Setting.collection.updateOne(
    { key: THEME_KEY },
    {
      $set: { accentColor: accent, updatedBy, generatedAt: new Date(), updatedAt: new Date() },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  );
  cache = { accent, at: Date.now() };
  return accent;
}
