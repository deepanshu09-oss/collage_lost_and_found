"use client";

import { Check } from "lucide-react";
import { COLOR_SWATCHES, ColorSwatch } from "@/types/campusfind";

interface ColorSwatchPickerProps {
  selectedColor: string;
  onSelect: (swatch: ColorSwatch | null) => void;
  allowAll?: boolean;
  compact?: boolean;
}

export function ColorSwatchPicker({
  selectedColor,
  onSelect,
  allowAll = false,
  compact = false,
}: ColorSwatchPickerProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {allowAll && (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
              selectedColor === "all"
                ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white shadow-sm"
                : "bg-white/70 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400"
            }`}
          >
            All Colors
          </button>
        )}

        {COLOR_SWATCHES.map((swatch) => {
          const isSelected = selectedColor === swatch.name;
          const isLight =
            swatch.hex === "#F9FAFB" || swatch.hex === "#CBD5E1";

          return (
            <button
              key={swatch.name}
              type="button"
              title={swatch.name}
              onClick={() => onSelect(swatch)}
              className={`group relative flex items-center gap-1.5 rounded-full border transition-all cursor-pointer ${
                compact ? "p-1" : "pl-1.5 pr-2.5 py-1"
              } ${
                isSelected
                  ? "border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/40"
                  : "border-slate-200 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/60 hover:border-slate-400"
              }`}
            >
              <span
                className={`flex items-center justify-center rounded-full shrink-0 ${
                  compact ? "w-5 h-5" : "w-4 h-4"
                } ${isLight ? "border border-slate-300" : ""}`}
                style={{ backgroundColor: swatch.hex }}
              >
                {isSelected && (
                  <Check
                    className={`w-3 h-3 ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}
                    strokeWidth={3}
                  />
                )}
              </span>
              {!compact && (
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  {swatch.name}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {compact && selectedColor && selectedColor !== "all" && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Selected color:{" "}
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {selectedColor}
          </span>
        </p>
      )}
    </div>
  );
}
