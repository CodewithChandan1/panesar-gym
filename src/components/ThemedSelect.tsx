"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";

export interface ThemedSelectOption {
  value: string;
  label: string;
}

export function ThemedSelect({
  value,
  onChange,
  options,
  placeholder = "Select option",
  className = "",
  triggerClassName = "",
  menuClassName = "",
  capitalize = false,
  disabled = false,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: ThemedSelectOption[];
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  capitalize?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  useEffect(() => {
    if (!open) return;

    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        const currentIdx = Math.max(0, options.findIndex((o) => o.value === value));
        setFocusedIdx(currentIdx);
      } else {
        setFocusedIdx((prev) => (prev + 1) % Math.max(1, options.length));
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        const currentIdx = Math.max(0, options.findIndex((o) => o.value === value));
        setFocusedIdx(currentIdx);
      } else {
        setFocusedIdx((prev) => (prev - 1 + options.length) % Math.max(1, options.length));
      }
    } else if (e.key === "Enter" && open && focusedIdx >= 0 && options[focusedIdx]) {
      e.preventDefault();
      onChange(options[focusedIdx].value);
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => {
            const next = !v;
            if (next) {
              setFocusedIdx(Math.max(0, options.findIndex((o) => o.value === value)));
            }
            return next;
          });
        }}
        className={`w-full flex items-center justify-between gap-2.5 rounded-xl border px-4 py-2.5 text-left text-sm transition focus:outline-none disabled:opacity-50 ${
          open
            ? "border-[#B4F224] ring-1 ring-[#B4F224]/30"
            : "border-[#9B9BA4]/25 hover:border-[#9B9BA4]/55"
        } bg-[#0E0E11] text-[#FFFFFF] ${capitalize ? "capitalize" : ""} ${triggerClassName}`}
      >
        <span className="truncate">
          {selectedOption ? (
            selectedOption.label
          ) : (
            <span className="text-[#9B9BA4]">{placeholder}</span>
          )}
        </span>
        <CaretDown
          size={15}
          weight="bold"
          className={`shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-[#B4F224]" : "text-[#9B9BA4]"
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 z-50 mt-1.5 min-w-full rounded-2xl border border-[#B4F224]/35 bg-[#16161B] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] max-h-60 overflow-y-auto ${menuClassName}`}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-[#9B9BA4]">No options</div>
          ) : (
            options.map((opt, idx) => {
              const selected = opt.value === value;
              const keyboardActive = idx === focusedIdx;
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setFocusedIdx(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                    capitalize ? "capitalize" : ""
                  } ${
                    selected
                      ? "bg-[#B4F224] text-[#0E0E11] font-extrabold"
                      : keyboardActive
                        ? "bg-[#0E0E11] text-[#FFFFFF] font-semibold"
                        : "text-[#FFFFFF] hover:bg-[#0E0E11] font-medium"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && (
                    <Check size={14} weight="bold" className="shrink-0 text-[#0E0E11]" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
