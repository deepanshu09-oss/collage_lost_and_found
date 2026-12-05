"use client";

import { AtSign, Clock, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { CampusItem } from "@/types/campusfind";

interface ItemCardProps {
  item: CampusItem;
  onSelect: (item: CampusItem) => void;
}

export function ItemCard({ item, onSelect }: ItemCardProps) {
  const isReturned = item.status === "returned";

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group text-left w-full rounded-3xl p-4 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/60 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3"
    >
      <div className="space-y-3">
        {item.image_url && (
          <div className="w-full h-36 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image_url}
              alt={item.title}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                isReturned
                  ? "bg-slate-500/15 text-slate-600 dark:text-slate-300"
                  : item.type === "lost"
                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {isReturned ? "Returned" : item.type}
            </span>
            {item.is_urgent && !isReturned && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-bold">
                <Sparkles className="w-2.5 h-2.5" /> Urgent
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
            <span
              className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
              style={{ backgroundColor: item.color_hex }}
            />
            {item.color_name}
          </span>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
            {item.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
            {item.description || `${item.category} • ${item.brand_marks || "No marks listed"}`}
          </p>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300 truncate">
            <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            {item.campus_zone}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            <Clock className="w-3 h-3" />
            {new Date(item.created_at).toLocaleDateString()}
          </span>
        </div>

        {item.tagged_incharge && (
          <div className="flex items-center justify-between text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
            <span className="flex items-center gap-1">
              <AtSign className="w-3 h-3" /> Tagged Incharge
            </span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              {item.handover_status === "submitted_desk"
                ? "At Desk"
                : item.handover_status === "returned"
                  ? "Verified"
                  : "With Finder"}
            </span>
          </div>
        )}
      </div>
    </button>
  );
}
