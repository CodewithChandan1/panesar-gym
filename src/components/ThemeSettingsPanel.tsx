"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowCounterClockwise, CheckCircle, Palette, Star, Warning } from "@phosphor-icons/react";
import {
  ACCENT_CONTRAST_BASE,
  ACCENT_PRESETS,
  DEFAULT_ACCENT,
  MIN_ACCENT_CONTRAST,
  contrastRatio,
  normalizeHex,
} from "@/lib/theme-shared";

function applyAccent(hex: string) {
  document.documentElement.style.setProperty("--accent-volt", hex);
  window.dispatchEvent(new Event("panesar:accent-change"));
}

export function ThemeSettingsPanel({ onMessage }: { onMessage: (msg: string) => void }) {
  const [saved, setSaved] = useState<string>(DEFAULT_ACCENT);
  const [draft, setDraft] = useState<string>(DEFAULT_ACCENT);
  const [hexInput, setHexInput] = useState<string>(DEFAULT_ACCENT);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/owner/theme", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.accent) {
          setSaved(json.accent);
          setDraft(json.accent);
          setHexInput(json.accent);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const ratio = useMemo(() => contrastRatio(draft, ACCENT_CONTRAST_BASE), [draft]);
  const usable = ratio >= MIN_ACCENT_CONTRAST;
  const changed = draft.toUpperCase() !== saved.toUpperCase();

  function pick(hex: string) {
    const n = normalizeHex(hex);
    if (!n) return;
    setDraft(n);
    setHexInput(n);
  }

  async function save(hex: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/owner/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accent: hex }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onMessage(json.error || "Unable to save theme.");
        return;
      }
      setSaved(json.accent);
      setDraft(json.accent);
      setHexInput(json.accent);
      applyAccent(json.accent);
      onMessage("Theme saved! Website, member dashboard aur admin panel — sab jagah naya colour lag gaya hai.");
    } finally {
      setSaving(false);
    }
  }

  // Preview box uses the draft colour without touching the live site
  const previewStyle = { ["--accent-volt" as string]: draft } as React.CSSProperties;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-volt">
              <Palette size={14} weight="bold" /> Website Theme
            </span>
            <h2 className="mt-1 font-display text-2xl font-extrabold">Accent Colour</h2>
            <p className="mt-1 max-w-2xl text-sm text-[#9B9BA4]">
              Ye colour buttons, prices, icons, highlights aur active tabs par lagta hai — landing page, member
              dashboard aur admin panel teeno par ek saath badlega. Background (charcoal), white aur grey same rahenge.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-[#9B9BA4]/20 bg-[#0E0E11] px-4 py-2.5">
            <span className="h-6 w-6 rounded-full border border-[#FFFFFF]/20" style={{ background: saved }} />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#9B9BA4]">Live colour</p>
              <p className="font-mono-num text-sm font-bold text-[#FFFFFF]">{saved}</p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#9B9BA4]">Ready colours</p>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ACCENT_PRESETS.map((p) => {
              const active = draft.toUpperCase() === p.hex.toUpperCase();
              return (
                <button
                  key={p.hex}
                  type="button"
                  onClick={() => pick(p.hex)}
                  className={`flex items-center gap-3 rounded-2xl border bg-[#0E0E11] p-3 text-left transition hover:-translate-y-0.5 ${
                    active ? "border-[#FFFFFF]" : "border-[#9B9BA4]/20 hover:border-[#9B9BA4]/60"
                  }`}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: p.hex }}
                  >
                    {active && <CheckCircle size={18} weight="fill" className="text-[#0E0E11]" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-[#FFFFFF]">
                      {p.name}
                      {p.hex === DEFAULT_ACCENT && <span className="ml-1 text-[10px] text-[#9B9BA4]">(default)</span>}
                    </span>
                    <span className="block font-mono-num text-[11px] text-[#9B9BA4]">{p.hex}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#9B9BA4]">Custom colour</p>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="color"
                aria-label="Pick custom accent colour"
                value={draft}
                onChange={(e) => pick(e.target.value)}
                className="h-11 w-14 cursor-pointer rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] p-1"
              />
              <input
                type="text"
                value={hexInput}
                maxLength={7}
                onChange={(e) => {
                  setHexInput(e.target.value);
                  const n = normalizeHex(e.target.value);
                  if (n && e.target.value.replace("#", "").length === 6) setDraft(n);
                }}
                className="w-32 rounded-xl border border-[#9B9BA4]/25 bg-[#0E0E11] px-3 py-2.5 font-mono-num text-sm uppercase text-[#FFFFFF]"
              />
            </div>
          </div>
          <p
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs ${
              usable ? "border-[#9B9BA4]/20 text-[#9B9BA4]" : "border-[#FFFFFF]/40 text-[#FFFFFF]"
            }`}
          >
            {usable ? <CheckCircle size={14} weight="fill" style={{ color: draft }} /> : <Warning size={14} weight="fill" />}
            Readability {ratio.toFixed(1)}:1 {usable ? "— good" : `— too dark, needs ${MIN_ACCENT_CONTRAST}:1 or more`}
          </p>
        </div>
      </div>

      {/* Live preview with the draft colour */}
      <div style={previewStyle} className="rounded-3xl border border-volt/40 bg-[#16161B] p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-volt">Preview</p>
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#0E0E11] p-5">
            <p className="font-display text-2xl font-black text-[#FFFFFF]">
              Train Hard. <span className="text-volt">Stay Consistent.</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-volt px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11]">
                Join Now
              </span>
              <span className="rounded-full border border-volt px-4 py-2 text-xs font-bold uppercase tracking-wider text-volt">
                Free Trial
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-volt bg-volt p-5 text-[#0E0E11]">
            <span className="rounded-full bg-[#0E0E11] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-volt">
              Most Popular
            </span>
            <p className="mt-3 text-xs font-bold uppercase">Quarterly</p>
            <p className="font-mono-num text-3xl font-black">₹3,000</p>
          </div>
          <div className="rounded-2xl bg-[#0E0E11] p-5 space-y-3">
            <div className="flex items-center gap-1 text-volt">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={16} weight="fill" />
              ))}
              <span className="ml-2 font-mono-num text-lg font-black">4.8</span>
            </div>
            <div className="rounded-xl bg-volt px-3 py-2 text-sm font-bold text-[#0E0E11]">Active tab</div>
            <div className="rounded-xl border border-volt/40 bg-volt/10 px-3 py-2 text-sm text-[#FFFFFF]">
              Highlight card
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!changed || !usable || saving}
          onClick={() => save(draft)}
          style={{ background: usable ? draft : undefined }}
          className="inline-flex items-center gap-2 rounded-full bg-volt px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E0E11] transition hover:brightness-105 disabled:opacity-40"
        >
          <CheckCircle size={16} weight="bold" />
          {saving ? "Saving..." : "Save & Apply Everywhere"}
        </button>
        {changed && (
          <button
            type="button"
            onClick={() => pick(saved)}
            className="rounded-full border border-[#9B9BA4]/30 px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:border-[#FFFFFF]"
          >
            Cancel
          </button>
        )}
        {saved.toUpperCase() !== DEFAULT_ACCENT && (
          <button
            type="button"
            disabled={saving}
            onClick={() => save(DEFAULT_ACCENT)}
            className="inline-flex items-center gap-2 rounded-full border border-[#9B9BA4]/30 px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:border-[#FFFFFF]"
          >
            <ArrowCounterClockwise size={15} weight="bold" /> Reset to Volt Green
          </button>
        )}
      </div>
      <p className="text-xs text-[#9B9BA4]">
        Note: Gate QR aur UPI QR images bhi naye colour mein dikhenge. Purana printed Gate QR kaam karta rahega —
        naye colour wala poster chahiye to dobara print kar lena. Diet PDFs pehle se bani hain, wo Volt Green hi rahengi.
      </p>
    </div>
  );
}
