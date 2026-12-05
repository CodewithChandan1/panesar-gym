"use client";

import { useEffect, useState } from "react";
import { DEFAULT_ACCENT } from "./theme-shared";

/**
 * Current site accent colour as a real hex value (for SVG attributes / canvas,
 * where CSS variables are not reliable on every browser).
 */
export function useAccentColor(): string {
  const [accent, setAccent] = useState<string>(DEFAULT_ACCENT);
  useEffect(() => {
    const read = () => {
      const v = getComputedStyle(document.documentElement).getPropertyValue("--accent-volt").trim();
      if (/^#[0-9a-f]{6}$/i.test(v)) setAccent(v);
    };
    read();
    window.addEventListener("panesar:accent-change", read);
    return () => window.removeEventListener("panesar:accent-change", read);
  }, []);
  return accent;
}
