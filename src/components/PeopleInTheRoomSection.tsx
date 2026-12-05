"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { EventPhoto } from "@/data/event-photos";

const COLUMN_CARD_DURATIONS_MS = [7400, 8700, 7900, 8300] as const;
const MAX_FRAME_DELTA_MS = 40;
const POINTER_RESUME_DELAY_MS = 2200;
const CARD_SIZES =
  "(min-width:1216px) 286px, (min-width:768px) calc((100vw - 72px)/4), calc((100vw - 52px)/3)";

// Pre-JS / initial static cards (first 12 entries) so SSR and pre-load never look empty
function EventCard({
  photo,
  decorative = false,
  onOpen,
}: {
  photo: EventPhoto;
  decorative?: boolean;
  onOpen?: (photo: EventPhoto) => void;
}) {
  return (
    <article
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen && !decorative ? 0 : -1}
      aria-label={onOpen && !decorative ? `Open photo: ${photo.album}` : undefined}
      onClick={() => onOpen?.(photo)}
      onKeyDown={(e) => {
        if (onOpen && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen(photo);
        }
      }}
      className="group overflow-hidden rounded-[16px] border border-[#9B9BA4]/15 bg-[#16161B] shadow-[0_10px_30px_-18px_rgba(0,0,0,0.8)] shrink-0 cursor-zoom-in transition-colors duration-300 hover:border-[#B4F224]/60 focus-visible:outline-2 focus-visible:outline-[#B4F224]"
    >
      <div className="overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        srcSet={photo.srcSet}
        sizes={CARD_SIZES}
        alt={decorative ? "" : photo.alt}
        width={photo.width}
        height={photo.height}
        loading="lazy"
        decoding="async"
        fetchPriority="low"
        style={{
          aspectRatio: `${photo.width} / ${photo.height}`,
          objectPosition: photo.focus || "50% 50%",
        }}
        className="block w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
      />
      </div>
      <div className="px-4 py-3 md:px-5 md:py-4 text-sm md:text-base leading-[1.3] font-semibold text-[#FFFFFF] group-hover:text-[#B4F224] transition-colors">
        {photo.album}
      </div>
    </article>
  );
}

const STATIC_GYM_INITIAL_PHOTOS: EventPhoto[] = [
  {
    id: "pg-floor-smith-1",
    src: "/images/instagram/gallery-1.jpg",
    alt: "Smith machine, cable crossover, and free-weight floor inside Panesar Gym",
    album: "Floor, Racks & Smith Zone",
    width: 1024,
    height: 768,
    focus: "50% 50%",
  },
  {
    id: "pg-coach-member-1",
    src: "/images/instagram/gallery-2.png",
    alt: "Head Coach Avtar Singh guiding and posing with a Panesar Gym member",
    album: "Coach Avtar Singh",
    width: 141,
    height: 176,
    focus: "50% 20%",
  },
  {
    id: "pg-cardio-floor-1",
    src: "/images/instagram/about.jpg",
    alt: "Cardio deck, treadmills, and dumbbell rack inside Panesar Gym Jalandhar",
    album: "Cardio & Dumbbell Deck",
    width: 1024,
    height: 768,
    focus: "50% 45%",
  },
  {
    id: "pg-trainer-portrait-1",
    src: "/images/instagram/trainer.jpg",
    alt: "Head Coach Avtar Singh in front of gym trophies and medals at Panesar Gym",
    album: "Head Coach Avtar Singh",
    width: 765,
    height: 1020,
    focus: "50% 18%",
  },
  {
    id: "pg-gen-racks-1",
    src: "/images/generated/gallery-1.jpg",
    alt: "Calibrated barbell and dumbbell rack zone inside Panesar Gym",
    album: "Free-Weight Racks",
    width: 1200,
    height: 896,
    focus: "50% 50%",
  },
  {
    id: "pg-coach-pose-1",
    src: "/images/instagram/gallery-3.png",
    alt: "Coach Avtar Singh double biceps pose on the Panesar Gym floor",
    album: "Strength & Physique",
    width: 141,
    height: 176,
    focus: "50% 20%",
  },
  {
    id: "pg-gen-turf-1",
    src: "/images/generated/gallery-2.jpg",
    alt: "Battle ropes and functional conditioning area",
    album: "Conditioning Zone",
    width: 1200,
    height: 896,
    focus: "50% 45%",
  },
  {
    id: "pg-entrance-1",
    src: "/images/instagram/gallery-4.png",
    alt: "Panesar Gym building exterior at GNDU RC, Ladhewali Road",
    album: "Ladhewali Road Entrance",
    width: 141,
    height: 141,
    focus: "50% 50%",
  },
  {
    id: "pg-coach-red-1",
    src: "/images/instagram/gallery-5.png",
    alt: "Head Coach Avtar Singh flexing by loaded plates and benches",
    album: "Personal Guidance Floor",
    width: 141,
    height: 176,
    focus: "50% 22%",
  },
  {
    id: "pg-gen-deadlift-1",
    src: "/images/generated/gallery-3.jpg",
    alt: "Olympic lifting plates and squat rack station",
    album: "Olympic Lifting Zone",
    width: 1200,
    height: 896,
    focus: "50% 50%",
  },
  {
    id: "pg-gen-cable-1",
    src: "/images/generated/gallery-4.jpg",
    alt: "Cable crossover machines during evening training batch",
    album: "Cable & Hypertrophy",
    width: 1200,
    height: 896,
    focus: "50% 45%",
  },
  {
    id: "pg-about-gen-1",
    src: "/images/generated/about-gym.jpg",
    alt: "Evening workout crowd training across Panesar Unisex Gym floor",
    album: "Evening Batch Energy",
    width: 1200,
    height: 896,
    focus: "50% 45%",
  },
];

export function PeopleInTheRoomSection({
  id,
  mode = "gym",
  heading = "The people in the room.",
  subtitle = "Inside Panesar Gym — Floor, Racks & Conditioning Zone",
}: {
  id?: string;
  mode?: "events" | "gym";
  heading?: string;
  subtitle?: string;
} = {}) {
  const headingId = useId();
  const staticFallback = STATIC_GYM_INITIAL_PHOTOS;
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const trackRefs = useRef<Array<HTMLDivElement | null>>([]);
  const copy1Refs = useRef<Array<HTMLDivElement | null>>([]);
  const copy2Refs = useRef<Array<HTMLDivElement | null>>([]);

  // Loaded full photo dataset once within 400px of viewport
  const [photos, setPhotos] = useState<EventPhoto[] | null>(null);
  const [columnCount, setColumnCount] = useState<3 | 4>(4);
  const [isPausedByButton, setIsPausedByButton] = useState(false);
  const [lightbox, setLightbox] = useState<EventPhoto | null>(null);
  const isLightboxOpenRef = useRef(false);

  // Mutable refs for 60fps animation loop with zero React re-renders per frame
  const isNearViewportRef = useRef(false);
  const isInViewportRef = useRef(false);
  const isTabHiddenRef = useRef(false);
  const isHoverPausedRef = useRef(false);
  const isPointerPausedRef = useRef(false);
  const isButtonPausedRef = useRef(false);
  const isReducedMotionRef = useRef(false);

  const pointerResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cycleHeightsRef = useRef<number[]>([0, 0, 0, 0]);
  const pxPerMsRef = useRef<number[]>([0, 0, 0, 0]);
  const offsetsRef = useRef<number[]>([0, 0, 0, 0]);

  // Lightbox: pause reel, lock scroll, close on Escape, arrow keys navigate
  useEffect(() => {
    isLightboxOpenRef.current = !!lightbox;
    if (!lightbox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const list = photos || staticFallback;
        const idx = list.findIndex((p) => p.id === lightbox.id);
        if (idx < 0) return;
        const next = e.key === "ArrowRight" ? idx + 1 : idx - 1;
        setLightbox(list[(next + list.length) % list.length]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox, photos, staticFallback]);

  // Sync button state ref cleanly
  useEffect(() => {
    isButtonPausedRef.current = isPausedByButton;
  }, [isPausedByButton]);

  // Watch (min-width: 768px) to rebuild columns between 3 and 4
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const syncCols = () => {
      setColumnCount(mq.matches ? 4 : 3);
    };
    const initTimer = setTimeout(syncCols, 0);
    mq.addEventListener("change", syncCols);
    return () => {
      clearTimeout(initTimer);
      mq.removeEventListener("change", syncCols);
    };
  }, []);

  // Watch prefers-reduced-motion: start paused if set, follow live changes
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyReducedMotion = (reduced: boolean) => {
      isReducedMotionRef.current = reduced;
      setIsPausedByButton(reduced);
    };
    const initTimer = setTimeout(() => applyReducedMotion(mq.matches), 0);
    const onChange = (e: MediaQueryListEvent) => applyReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      clearTimeout(initTimer);
      mq.removeEventListener("change", onChange);
    };
  }, []);

  // Round-robin distribution across columns: photo i -> column i % columnCount
  const columns = useMemo(() => {
    const source = photos || staticFallback;
    const cols: EventPhoto[][] = Array.from({ length: columnCount }, () => []);
    source.forEach((photo, i) => {
      cols[i % columnCount].push(photo);
    });
    return cols;
  }, [photos, columnCount, staticFallback]);

  // Measure cycle heights & card spacing using offsetTop to derive px/ms
  const measureColumns = useCallback(
    (preserveProgress: boolean) => {
      const prevHeights = [...cycleHeightsRef.current];

      for (let i = 0; i < columnCount; i++) {
        const copy1 = copy1Refs.current[i];
        const copy2 = copy2Refs.current[i];
        const track = trackRefs.current[i];
        if (!copy1 || !copy2 || !track) continue;

        const firstCard = copy1.firstElementChild as HTMLElement | null;
        const cardCount = Math.max(1, copy1.children.length);
        const startTop = firstCard ? firstCard.offsetTop : copy1.offsetTop;
        const cycleHeight = copy2.offsetTop - startTop;
        if (cycleHeight <= 0) continue;

        // Measure one card spacing via offsetTop cleanly (or average pitch when cards vary in height)
        const cardSpacing =
          cardCount >= 2 && copy1.children[1]
            ? (copy1.children[1] as HTMLElement).offsetTop - startTop
            : cycleHeight / cardCount;

        const durationMs = COLUMN_CARD_DURATIONS_MS[i % COLUMN_CARD_DURATIONS_MS.length];
        pxPerMsRef.current[i] = cardSpacing / durationMs;

        if (preserveProgress && prevHeights[i] > 0) {
          const progress = (offsetsRef.current[i] % prevHeights[i]) / prevHeights[i];
          offsetsRef.current[i] = progress * cycleHeight;
        } else {
          offsetsRef.current[i] = offsetsRef.current[i] % cycleHeight;
        }

        cycleHeightsRef.current[i] = cycleHeight;
        track.style.transform = `translate3d(0, ${-offsetsRef.current[i]}px, 0)`;
      }
    },
    [columnCount]
  );

  // Lazy-load full photo dataset & start animation only when within ~400px of viewport
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !isNearViewportRef.current) {
            isNearViewportRef.current = true;
            const loader =
              mode === "gym"
                ? import("@/data/gym-reel-photos").then((m) => m.GYM_REEL_PHOTOS)
                : import("@/data/event-photos").then((m) => m.EVENT_PHOTOS);
            loader
              .then((loaded) => {
                setPhotos(loaded);
              })
              .catch(() => {
                setPhotos(staticFallback);
              });
            preloadObserver.disconnect();
            break;
          }
        }
      },
      { rootMargin: "400px 0px" }
    );
    preloadObserver.observe(section);

    return () => preloadObserver.disconnect();
  }, [mode, staticFallback]);

  // Track exact viewport visibility & document visibilitychange
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const visObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isInViewportRef.current = entry.isIntersecting;
        }
      },
      { threshold: 0 }
    );
    visObserver.observe(viewport);

    isTabHiddenRef.current = document.visibilityState === "hidden";
    const onVisChange = () => {
      isTabHiddenRef.current = document.visibilityState === "hidden";
    };
    document.addEventListener("visibilitychange", onVisChange);

    return () => {
      visObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
    };
  }, []);

  // ResizeObserver on the viewport: re-measure and keep proportional progress
  useEffect(() => {
    if (!photos) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const initMeasure = requestAnimationFrame(() => measureColumns(false));
    const ro = new ResizeObserver(() => {
      measureColumns(true);
    });
    ro.observe(viewport);

    return () => {
      cancelAnimationFrame(initMeasure);
      ro.disconnect();
    };
  }, [photos, columnCount, measureColumns]);

  // Release any pointer pause cleanly even if pointerup happens outside viewport
  useEffect(() => {
    const scheduleResume = () => {
      if (!isPointerPausedRef.current) return;
      if (pointerResumeTimerRef.current) clearTimeout(pointerResumeTimerRef.current);
      pointerResumeTimerRef.current = setTimeout(() => {
        isPointerPausedRef.current = false;
      }, POINTER_RESUME_DELAY_MS);
    };

    window.addEventListener("pointerup", scheduleResume);
    window.addEventListener("pointercancel", scheduleResume);
    return () => {
      window.removeEventListener("pointerup", scheduleResume);
      window.removeEventListener("pointercancel", scheduleResume);
      if (pointerResumeTimerRef.current) clearTimeout(pointerResumeTimerRef.current);
    };
  }, []);

  // Main requestAnimationFrame loop (clamped delta <= 40ms, modulo wrap, transform-only)
  useEffect(() => {
    if (!photos) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(MAX_FRAME_DELTA_MS, Math.max(0, now - lastTime));
      lastTime = now;

      const paused =
        !isInViewportRef.current ||
        isTabHiddenRef.current ||
        isHoverPausedRef.current ||
        isPointerPausedRef.current ||
        isButtonPausedRef.current ||
        isLightboxOpenRef.current ||
        isReducedMotionRef.current;

      if (!paused && dt > 0) {
        for (let i = 0; i < columnCount; i++) {
          const cycleHeight = cycleHeightsRef.current[i];
          const pxPerMs = pxPerMsRef.current[i];
          const track = trackRefs.current[i];
          if (!track || cycleHeight <= 0 || pxPerMs <= 0) continue;

          offsetsRef.current[i] = (offsetsRef.current[i] + pxPerMs * dt) % cycleHeight;
          track.style.transform = `translate3d(0, ${-offsetsRef.current[i]}px, 0)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [photos, columnCount]);

  function handleMouseEnter() {
    if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
      isHoverPausedRef.current = true;
    }
  }

  function handleMouseLeave() {
    isHoverPausedRef.current = false;
  }

  function handlePointerDown() {
    if (pointerResumeTimerRef.current) {
      clearTimeout(pointerResumeTimerRef.current);
      pointerResumeTimerRef.current = null;
    }
    isPointerPausedRef.current = true;
  }

  function handleToggleButton() {
    setIsPausedByButton((prev) => {
      const next = !prev;
      isReducedMotionRef.current = false;
      isButtonPausedRef.current = next;
      return next;
    });
  }

  return (
    <section
      id={id}
      ref={sectionRef}
      aria-labelledby={headingId}
      style={{
        fontFamily: 'var(--font-manrope), "Manrope", system-ui, sans-serif',
      }}
      className="w-full bg-[#0E0E11] py-16 md:py-24"
    >
      <div className="mx-auto max-w-[1216px] px-4 md:px-6">
        <header className="text-center">
          <h2
            id={headingId}
            style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
            className="font-display font-extrabold tracking-[-0.03em] leading-[1.05] text-[#FFFFFF]"
          >
            {heading}
          </h2>
          <p className="mt-3 text-base md:text-lg leading-[1.4] font-normal text-[#9B9BA4]">
            {subtitle}
          </p>
        </header>

        {/* Photo reel viewport: exact 40px (mt-10) below subtitle */}
        <div
          ref={viewportRef}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onPointerDown={handlePointerDown}
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 8%, black 92%, transparent 100%)",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 8%, black 92%, transparent 100%)",
          }}
          className="mt-10 h-[560px] md:h-[760px] overflow-hidden select-none"
        >
          {!photos ? (
            /* Pre-JS / Initial static grid of first 12 cards */
            <div className="grid grid-cols-3 md:grid-cols-4 gap-3 md:gap-6 items-start">
              {staticFallback.slice(0, 12).map((photo) => (
                <EventCard key={photo.id} photo={photo} onOpen={setLightbox} />
              ))}
            </div>
          ) : (
            /* Seamless upward-scrolling columns (3 below 768px, 4 at >=768px) */
            <div className="grid grid-cols-3 md:grid-cols-4 gap-3 md:gap-6 items-start">
              {columns.map((colPhotos, colIdx) => (
                <div
                  key={`col-${columnCount}-${colIdx}`}
                  ref={(el) => {
                    trackRefs.current[colIdx] = el;
                  }}
                  className="flex flex-col will-change-transform"
                >
                  <div
                    ref={(el) => {
                      copy1Refs.current[colIdx] = el;
                    }}
                    className="flex flex-col gap-6 pb-6"
                  >
                    {colPhotos.map((photo) => (
                      <EventCard key={`c1-${photo.id}`} photo={photo} onOpen={setLightbox} />
                    ))}
                  </div>
                  <div
                    ref={(el) => {
                      copy2Refs.current[colIdx] = el;
                    }}
                    aria-hidden="true"
                    className="flex flex-col gap-6 pb-6"
                  >
                    {colPhotos.map((photo) => (
                      <EventCard key={`c2-${photo.id}`} photo={photo} decorative onOpen={setLightbox} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Accessible Pause / Play control under the reel */}
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleToggleButton}
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-[#9B9BA4] hover:text-[#B4F224] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B4F224]"
          >
            {isPausedByButton ? "Play photo scrolling" : "Pause photo scrolling"}
          </button>
        </div>
      </div>
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0E0E11]/95 backdrop-blur-sm p-4 animate-[fadeIn_.25s_ease-out]"
        >
          <figure
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-5xl w-full flex flex-col items-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox.src}
              alt={lightbox.alt}
              className="max-h-[78vh] w-auto max-w-full rounded-2xl border border-[#B4F224]/30 object-contain shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
            />
            <figcaption className="mt-4 text-center">
              <span className="block font-display text-lg font-bold text-[#FFFFFF]">{lightbox.album}</span>
              <span className="block text-sm text-[#9B9BA4]">{lightbox.alt}</span>
            </figcaption>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close photo"
              className="absolute -top-2 right-0 md:-right-2 h-10 w-10 rounded-full bg-[#B4F224] text-[#0E0E11] text-xl font-black leading-none hover:scale-105 transition"
            >
              ×
            </button>
          </figure>
        </div>
      )}
    </section>
  );
}
