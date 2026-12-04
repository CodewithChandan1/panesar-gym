"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Barbell,
  Fire,
  Heart,
  PersonArmsSpread,
  PersonSimpleRun,
  Pulse,
} from "@phosphor-icons/react";

type MediaVariant = "card" | "detail" | "thumb" | "session";

function BodyPartIcon({
  bodyPart,
  size,
}: {
  bodyPart?: string;
  size: number;
}) {
  const bp = (bodyPart || "").toLowerCase();
  if (bp.includes("cardio")) {
    return <Heart size={size} weight="duotone" className="text-[#B4F224]" />;
  }
  if (bp.includes("leg")) {
    return <PersonSimpleRun size={size} weight="duotone" className="text-[#B4F224]" />;
  }
  if (bp.includes("waist") || bp.includes("core")) {
    return <Fire size={size} weight="duotone" className="text-[#B4F224]" />;
  }
  if (bp.includes("back") || bp.includes("shoulder") || bp.includes("chest")) {
    return <PersonArmsSpread size={size} weight="duotone" className="text-[#B4F224]" />;
  }
  if (bp.includes("arm")) {
    return <Pulse size={size} weight="duotone" className="text-[#B4F224]" />;
  }
  return <Barbell size={size} weight="duotone" className="text-[#B4F224]" />;
}

export function isValidExerciseGifUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

export function ExerciseMedia({
  name,
  bodyPart,
  mediaUrl,
  variant = "card",
  eager = false,
  className = "",
}: {
  name: string;
  bodyPart?: string;
  mediaUrl?: string;
  variant?: MediaVariant;
  eager?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(eager);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const validUrl = isValidExerciseGifUrl(mediaUrl) ? mediaUrl!.trim() : "";
  const showGif = Boolean(validUrl && failedSrc !== validUrl);

  useEffect(() => {
    if (eager || inView) return;
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = setTimeout(() => setInView(true), 0);
      return () => clearTimeout(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "160px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, inView]);

  const sizeClasses: Record<MediaVariant, string> = {
    card: "w-full h-44 rounded-2xl",
    detail: "w-full h-64 sm:h-72 rounded-2xl",
    thumb: "w-12 h-12 rounded-xl shrink-0",
    session: "w-24 h-24 sm:w-28 sm:h-28 rounded-2xl shrink-0",
  };

  const iconSizes: Record<MediaVariant, number> = {
    card: 38,
    detail: 52,
    thumb: 22,
    session: 32,
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden border border-[#9B9BA4]/20 bg-[#0E0E11] flex items-center justify-center ${sizeClasses[variant]} ${className}`}
    >
      {showGif && inView ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={validUrl}
          alt={`${name} form demo`}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailedSrc(validUrl)}
          className="h-full w-full object-contain bg-[#FFFFFF]"
        />
      ) : !showGif ? (
        <div className="flex flex-col items-center justify-center text-center px-2.5 py-2 gap-1.5 w-full h-full bg-[#0E0E11]">
          <BodyPartIcon bodyPart={bodyPart} size={iconSizes[variant]} />
          {variant !== "thumb" && (
            <>
              <p className="text-[11px] font-bold text-[#FFFFFF] leading-tight line-clamp-2">
                {name}
              </p>
              {bodyPart && (
                <span className="rounded-full border border-[#9B9BA4]/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#9B9BA4]">
                  {bodyPart}
                </span>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center w-full h-full bg-[#0E0E11] animate-pulse">
          <BodyPartIcon bodyPart={bodyPart} size={iconSizes[variant]} />
        </div>
      )}
    </div>
  );
}
