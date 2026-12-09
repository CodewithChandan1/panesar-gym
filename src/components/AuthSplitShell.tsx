import React from "react";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { AuthPageGuard } from "./AuthPageGuard";

interface AuthSplitShellProps {
  imageSrc: string;
  imageAlt: string;
  imageFocus?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * High-contrast 50/50 split authentication layout styled in Panesar Gym's dark
 * theme: full-bleed dark generated gym artwork on the left, charcoal form panel on the right.
 */
export function AuthSplitShell({
  imageSrc,
  imageAlt,
  imageFocus = "50% 50%",
  maxWidthClass = "max-w-[400px]",
  children,
}: AuthSplitShellProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#0E0E11] text-[#FFFFFF]">
      <AuthPageGuard />
      {/* Left 50%: Full-bleed generated gym artwork + subtle back button */}
      <div className="relative hidden lg:block min-h-screen overflow-hidden bg-[#0E0E11] border-r border-[#9B9BA4]/15">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          style={{ objectPosition: imageFocus }}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E0E11]/55 via-transparent to-[#0E0E11]/70" />

        <Link
          href="/"
          aria-label="Back to home"
          className="absolute top-6 left-6 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0E0E11]/75 border border-[#FFFFFF]/20 text-[#FFFFFF] backdrop-blur-md hover:border-volt hover:text-volt transition"
        >
          <ArrowLeft size={18} weight="bold" />
        </Link>
      </div>

      {/* Right 50%: Sleek charcoal dark form panel */}
      <div className="min-h-screen bg-[#0E0E11] text-[#FFFFFF] flex flex-col justify-center px-6 sm:px-12 lg:px-14 py-10">
        <div className={`w-full ${maxWidthClass} mx-auto space-y-6`}>
          {/* Mobile-only back navigation */}
          <div className="flex items-center justify-between lg:hidden pb-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9B9BA4] hover:text-volt"
            >
              <ArrowLeft size={15} weight="bold" />
              Back to Home
            </Link>
            <span className="font-display text-sm font-black uppercase tracking-tight text-[#FFFFFF]">
              Panesar <span className="text-volt">Gym</span>
            </span>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
