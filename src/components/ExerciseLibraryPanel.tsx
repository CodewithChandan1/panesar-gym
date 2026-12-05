"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Barbell,
  CaretLeft,
  CaretRight,
  Check,
  MagnifyingGlass,
  Plus,
  X,
} from "@phosphor-icons/react";
import { BODY_PART_OPTIONS, MuscleBodyMap } from "./MuscleBodyMap";
import { ExerciseMedia } from "./ExerciseMedia";
import { ThemedSelect } from "./ThemedSelect";

export interface LibraryExercise {
  _id?: string;
  code: string;
  name: string;
  bodyPart: string;
  target: string;
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  instructions: string[];
  tips?: string;
  mediaUrl?: string;
}

interface ExercisesApiResponse {
  total: number;
  count: number;
  page: number;
  totalPages: number;
  facets?: {
    bodyParts: string[];
    equipments: string[];
    targets: string[];
  };
  exercises: LibraryExercise[];
}

export function ExerciseLibraryPanel({
  exercises: initialExercises = [],
  pickerMode = false,
  onPickExercise,
  pickedCodes,
}: {
  exercises?: LibraryExercise[];
  pickerMode?: boolean;
  onPickExercise?: (ex: LibraryExercise) => void;
  pickedCodes?: Set<string>;
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [bodyPart, setBodyPart] = useState("all");
  const [targetMuscle, setTargetMuscle] = useState("all");
  const [equipment, setEquipment] = useState("all");
  const [page, setPage] = useState(1);

  const [showBodyMap, setShowBodyMap] = useState(true);
  const [detailEx, setDetailEx] = useState<LibraryExercise | null>(null);

  const [items, setItems] = useState<LibraryExercise[]>(initialExercises);
  const [totalCatalogue, setTotalCatalogue] = useState<number>(initialExercises.length);
  const [matchedCount, setMatchedCount] = useState<number>(initialExercises.length);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [equipmentsFacet, setEquipmentsFacet] = useState<string[]>([
    "barbell",
    "dumbbell",
    "cable",
    "leverage machine",
    "body weight",
    "smith machine",
    "kettlebell",
  ]);
  const [targetsFacet, setTargetsFacet] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 220);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function fetchExercises() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: debouncedSearch,
          bodyPart,
          target: targetMuscle,
          equipment,
          page: String(page),
          limit: "36",
        });
        const res = await fetch(`/api/exercises?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as ExercisesApiResponse;
        if (!active) return;
        setItems(json.exercises || []);
        setTotalCatalogue(json.total || 0);
        setMatchedCount(json.count || 0);
        setTotalPages(json.totalPages || 1);
        if (json.facets?.equipments?.length) {
          setEquipmentsFacet(json.facets.equipments);
        }
        if (json.facets?.targets) {
          setTargetsFacet(json.facets.targets);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error(err);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchExercises();
    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedSearch, bodyPart, targetMuscle, equipment, page]);

  return (
    <div className="space-y-5">
      {/* Header & Search */}
      <div className="rounded-3xl border border-[#9B9BA4]/20 bg-[#16161B] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#B4F224] font-mono-num">
              {totalCatalogue.toLocaleString("en-IN")} Exercises Indexed
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold">
              {pickerMode ? "Pick Exercises From Library" : "Exercise Library"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowBodyMap((v) => !v)}
            className="self-start sm:self-auto rounded-full border border-[#9B9BA4]/25 bg-[#0E0E11] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:border-[#B4F224]"
          >
            {showBodyMap ? "Hide Body Map" : "Browse By Muscle Map"}
          </button>
        </div>

        <div className="relative">
          <MagnifyingGlass
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9B9BA4]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${totalCatalogue.toLocaleString("en-IN")} exercises by name, muscle (pectorals, lats, quads), or equipment...`}
            className="w-full rounded-2xl border border-[#9B9BA4]/25 bg-[#0E0E11] pl-11 pr-4 py-3 text-sm text-[#FFFFFF] placeholder:text-[#9B9BA4]/60 focus:border-[#B4F224] focus:outline-none"
          />
        </div>

        {/* Interactive Body Map + Chips */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pt-1">
          {showBodyMap && (
            <div className="lg:col-span-4 rounded-2xl border border-[#9B9BA4]/15 bg-[#0E0E11] p-3">
              <MuscleBodyMap
                selected={bodyPart}
                onSelect={(bp) => {
                  setBodyPart((prev) => (prev === bp ? "all" : bp));
                  setTargetMuscle("all");
                  setPage(1);
                }}
              />
              <p className="text-center text-[11px] text-[#9B9BA4] mt-1">
                Tap a muscle group to filter
              </p>
            </div>
          )}

          <div className={showBodyMap ? "lg:col-span-8 space-y-4" : "lg:col-span-12 space-y-4"}>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9B9BA4] mb-2">
                By Body Part / Muscle
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BODY_PART_OPTIONS.map((bp) => {
                  const active = bodyPart === bp.id;
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => {
                        setBodyPart(bp.id);
                        setTargetMuscle("all");
                        setPage(1);
                      }}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? "bg-[#B4F224] text-[#0E0E11]"
                          : "bg-[#0E0E11] border border-[#9B9BA4]/20 text-[#9B9BA4] hover:text-[#FFFFFF]"
                      }`}
                    >
                      {bp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                  Target Muscle
                </label>
                <ThemedSelect
                  value={targetMuscle}
                  onChange={(val) => {
                    setTargetMuscle(val);
                    setPage(1);
                  }}
                  capitalize
                  triggerClassName="px-3.5 py-2.5 text-xs"
                  options={[
                    { value: "all", label: "All Target Muscles" },
                    ...targetsFacet.map((tg) => ({ value: tg, label: tg })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9B9BA4] mb-1.5">
                  Equipment Filter ({equipmentsFacet.length} types)
                </label>
                <ThemedSelect
                  value={equipment}
                  onChange={(val) => {
                    setEquipment(val);
                    setPage(1);
                  }}
                  capitalize
                  triggerClassName="px-3.5 py-2.5 text-xs"
                  options={[
                    { value: "all", label: "All Equipment" },
                    ...equipmentsFacet.map((eq) => ({ value: eq, label: eq })),
                  ]}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9B9BA4] pt-1">
              <span>
                Found{" "}
                <strong className="text-[#B4F224] font-mono-num">
                  {matchedCount.toLocaleString("en-IN")}
                </strong>{" "}
                matching exercises (Page {page} of {totalPages})
              </span>
              {(bodyPart !== "all" || targetMuscle !== "all" || equipment !== "all" || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setBodyPart("all");
                    setTargetMuscle("all");
                    setEquipment("all");
                    setSearch("");
                    setPage(1);
                  }}
                  className="text-[#B4F224] hover:underline font-semibold"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Exercise Cards */}
      {loading && items.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-[#16161B] animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-8 text-center text-sm text-[#9B9BA4]">
          No exercises match your search and filters.
        </div>
      ) : (
        <>
          <div className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 ${loading ? "opacity-60" : ""}`}>
            {items.map((ex) => {
              const alreadyPicked = pickedCodes?.has(ex.code);
              return (
                <div
                  key={ex.code}
                  className="rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] p-5 flex flex-col justify-between gap-4 hover:border-[#B4F224]/60 transition"
                >
                  <div className="space-y-2.5">
                    <ExerciseMedia
                      name={ex.name}
                      bodyPart={ex.bodyPart}
                      mediaUrl={ex.mediaUrl}
                      variant="card"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#B4F224]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B4F224]">
                        {ex.bodyPart}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0E0E11] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#9B9BA4]">
                        <Barbell size={11} className="text-[#B4F224]" />
                        {ex.equipment}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#FFFFFF] leading-snug">
                      {ex.name}
                    </h3>

                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <span className="rounded-lg bg-[#0E0E11] px-2 py-1 text-[#FFFFFF] capitalize">
                        Target: {ex.target}
                      </span>
                      {ex.secondaryMuscles?.slice(0, 2).map((sm) => (
                        <span
                          key={sm}
                          className="rounded-lg bg-[#0E0E11] px-2 py-1 text-[#9B9BA4] capitalize"
                        >
                          +{sm}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#9B9BA4]/10">
                    <button
                      type="button"
                      onClick={() => setDetailEx(ex)}
                      className="text-xs font-semibold text-[#9B9BA4] hover:text-[#FFFFFF]"
                    >
                      Form Steps →
                    </button>

                    {pickerMode && onPickExercise && (
                      <button
                        type="button"
                        onClick={() => onPickExercise(ex)}
                        className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                          alreadyPicked
                            ? "border border-[#B4F224] bg-[#0E0E11] text-[#B4F224]"
                            : "bg-[#B4F224] text-[#0E0E11] hover:brightness-105"
                        }`}
                      >
                        {alreadyPicked ? (
                          <>
                            <Check size={13} weight="bold" /> Added
                          </>
                        ) : (
                          <>
                            <Plus size={13} weight="bold" /> Add
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#9B9BA4]/20 bg-[#16161B] px-5 py-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/25 px-4 py-1.5 text-xs font-bold text-[#FFFFFF] disabled:opacity-40"
              >
                <CaretLeft size={14} /> Previous
              </button>
              <span className="font-mono-num text-xs text-[#9B9BA4]">
                Page <strong className="text-[#B4F224]">{page}</strong> / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#9B9BA4]/25 px-4 py-1.5 text-xs font-bold text-[#FFFFFF] disabled:opacity-40"
              >
                Next <CaretRight size={14} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Instructions Modal */}
      <AnimatePresence>
        {detailEx && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0E0E11]/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setDetailEx(null)}
          >
            <div
              className="max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-3xl border border-[#B4F224]/40 bg-[#16161B] p-6 sm:p-7 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#B4F224]">
                    #{detailEx.code} • {detailEx.bodyPart} • {detailEx.category}
                  </span>
                  <h3 className="mt-1 font-display text-2xl font-extrabold">
                    {detailEx.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailEx(null)}
                  className="rounded-full bg-[#0E0E11] p-2 text-[#9B9BA4] hover:text-[#FFFFFF]"
                >
                  <X size={18} />
                </button>
              </div>

              <ExerciseMedia
                name={detailEx.name}
                bodyPart={detailEx.bodyPart}
                mediaUrl={detailEx.mediaUrl}
                variant="detail"
                eager
              />

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#0E0E11] p-3">
                  <p className="text-[#9B9BA4]">Target Muscle</p>
                  <p className="mt-1 font-bold text-[#FFFFFF] capitalize">
                    {detailEx.target}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0E0E11] p-3">
                  <p className="text-[#9B9BA4]">Equipment</p>
                  <p className="mt-1 font-bold text-[#FFFFFF] capitalize">
                    {detailEx.equipment}
                  </p>
                </div>
              </div>

              {detailEx.secondaryMuscles?.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B4F224]">
                    Secondary Muscles
                  </p>
                  <p className="mt-1 text-sm text-[#9B9BA4] capitalize">
                    {detailEx.secondaryMuscles.join(", ")}
                  </p>
                </div>
              )}

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#B4F224] mb-2">
                  Step-by-Step Instructions
                </p>
                <ol className="space-y-2 text-sm list-decimal list-inside">
                  {detailEx.instructions.map((step, i) => (
                    <li key={i} className="text-[#9B9BA4] leading-relaxed">
                      <span className="text-[#FFFFFF]">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {detailEx.tips && (
                <div className="rounded-xl border border-[#B4F224]/25 bg-[#0E0E11] p-3.5 text-xs text-[#9B9BA4]">
                  <strong className="text-[#B4F224]">Overview:</strong> {detailEx.tips}
                </div>
              )}

              {detailEx.mediaUrl && (
                <p className="font-mono-num text-[11px] text-[#9B9BA4]">
                  Media reference: {detailEx.mediaUrl}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
