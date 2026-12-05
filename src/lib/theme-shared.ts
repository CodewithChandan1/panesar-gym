/** Theme helpers safe for both server and client. */

export const DEFAULT_ACCENT = "#B4F224";
/** Dark text/background used on and around the accent. */
export const ACCENT_CONTRAST_BASE = "#0E0E11";
/**
 * Minimum contrast ratio between the accent and Charcoal (#0E0E11).
 * Keeps black text on accent buttons readable and the accent visible on the
 * dark background (WCAG AA is 4.5; we ask for a bit more for a premium look).
 */
export const MIN_ACCENT_CONTRAST = 6;

export const ACCENT_PRESETS: { name: string; hex: string }[] = [
  { name: "Volt Green", hex: "#B4F224" },
  { name: "Electric Cyan", hex: "#22D3EE" },
  { name: "Sunset Orange", hex: "#FF8A3D" },
  { name: "Champion Gold", hex: "#FFC83D" },
  { name: "Hot Pink", hex: "#FF5FA8" },
  { name: "Mint", hex: "#3DFFB0" },
  { name: "Lavender", hex: "#B69CFF" },
  { name: "Ice White", hex: "#E8E8EE" },
];

export function normalizeHex(input: string): string | null {
  const v = (input || "").trim().replace(/^#?/, "#");
  if (/^#[0-9a-f]{3}$/i.test(v)) {
    return ("#" + v.slice(1).split("").map((c) => c + c).join("")).toUpperCase();
  }
  return /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : null;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function isAccentUsable(hex: string): boolean {
  return contrastRatio(hex, ACCENT_CONTRAST_BASE) >= MIN_ACCENT_CONTRAST;
}
