import React from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-volt/70 bg-[#0E0E11] shadow-[0_0_20px_color-mix(in_oklab,var(--accent-volt)_18%,transparent)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/panesar-logo-sm.webp"
          alt="Panesar Gym Unisex Logo"
          width={48}
          height={48}
          decoding="async"
          className="h-full w-full object-cover object-center scale-[1.06]"
        />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-lg font-extrabold tracking-tight text-[#FFFFFF] uppercase whitespace-nowrap">
            Panesar <span className="text-volt">Gym</span>
          </span>
          <span className="text-[10px] font-semibold tracking-[0.22em] text-[#9B9BA4] uppercase mt-1 whitespace-nowrap">
            Unisex • Jalandhar
          </span>
        </div>
      )}
    </div>
  );
}
