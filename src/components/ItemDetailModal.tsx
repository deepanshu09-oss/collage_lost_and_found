"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AtSign,
  CheckCircle2,
  Clock,
  Eye,
  KeyRound,
  MapPin,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  CAMPUS_ZONES,
  CampusItem,
  Claim,
  Sighting,
  getZoneCoordinates,
} from "@/types/campusfind";

interface ItemDetailModalProps {
  item: CampusItem | null;
  onClose: () => void;
  isPreviewMode: boolean;
  previewSightings: Sighting[];
  onAddPreviewSighting: (sighting: Sighting) => void;
  onAddPreviewClaim: (claim: Claim) => void;
  currentUserId: string;
  currentUserName: string;
  currentStudentId: string;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export function ItemDetailModal({
  item,
  onClose,
  isPreviewMode,
  previewSightings,
  onAddPreviewSighting,
  onAddPreviewClaim,
  currentUserId,
  currentUserName,
  currentStudentId,
  isAuthenticated,
  onRequireAuth,
  onToast,
}: ItemDetailModalProps) {
  const [sightings, setSightings] = useState<Sighting[]>([]);
  const [sightingZone, setSightingZone] = useState("Library");
  const [sightingNote, setSightingNote] = useState("");
  const [claimAnswer, setClaimAnswer] = useState("");
  const [handoverCode, setHandoverCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!item) return;
    setSightingZone(item.campus_zone);

    if (isPreviewMode) {
      setSightings(previewSightings.filter((s) => s.item_id === item.id));
      return;
    }

    fetch(`/api/items/${item.id}/sightings`)
      .then((r) => r.json())
      .then((data: { sightings?: Sighting[] }) => {
        setSightings(data.sightings ?? []);
      })
      .catch(() => {});
  }, [isPreviewMode, item, previewSightings]);

  if (!item) return null;

  async function handleSightingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!item || !sightingNote.trim()) return;
    if (!isAuthenticated && !isPreviewMode) {
      onRequireAuth();
      return;
    }

    if (isPreviewMode) {
      const coords = getZoneCoordinates(sightingZone);
      const newSighting: Sighting = {
        id: `sighting-${Date.now()}`,
        item_id: item.id,
        reporter_id: currentUserId,
        reporter_name: currentUserName,
        campus_zone: sightingZone,
        note: sightingNote.trim(),
        lat: coords.lat,
        lng: coords.lng,
        created_at: new Date().toISOString(),
      };
      onAddPreviewSighting(newSighting);
      setSightings((prev) => [newSighting, ...prev]);
      setSightingNote("");
      onToast("Sighting posted! Owner has been notified.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/items/${item.id}/sightings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campus_zone: sightingZone,
          note: sightingNote.trim(),
        }),
      });
      const data = (await res.json()) as { sighting?: Sighting; error?: string };
      if (!res.ok || !data.sighting) {
        throw new Error(data.error || "Failed to post sighting.");
      }
      setSightings((prev) => [data.sighting!, ...prev]);
      setSightingNote("");
      onToast("Sighting submitted & owner notified!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not add sighting.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!item || !claimAnswer.trim()) return;
    if (!isAuthenticated && !isPreviewMode) {
      onRequireAuth();
      return;
    }

    if (isPreviewMode) {
      const newClaim: Claim = {
        id: `claim-${Date.now()}`,
        item_id: item.id,
        claimant_id: currentUserId,
        claimant_name: currentUserName,
        claimant_student_id: currentStudentId,
        verification_answer: claimAnswer.trim(),
        handover_code: handoverCode.trim().toUpperCase() || null,
        status: "pending",
        reviewed_by: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      onAddPreviewClaim(newClaim);
      setClaimAnswer("");
      setHandoverCode("");
      onToast("Claim submitted for Incharge verification!");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: item.id,
          verification_answer: claimAnswer.trim(),
          handover_code: handoverCode.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Claim submission failed.");
      }
      setClaimAnswer("");
      setHandoverCode("");
      onToast("Claim sent to Campus Incharge for verification!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Claim failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl my-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                  item.status === "returned"
                    ? "bg-slate-500/15 text-slate-600 dark:text-slate-300"
                    : item.type === "lost"
                      ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {item.status === "returned" ? "Returned" : item.type}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                {item.category}
              </span>
              {item.tagged_incharge && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[11px] font-semibold">
                  <AtSign className="w-3 h-3" /> Tagged {item.incharge_name || "Incharge"}
                </span>
              )}
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {item.image_url && (
            <div className="w-full h-52 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image_url}
                alt={item.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 flex items-center gap-2.5">
              <span
                className="w-5 h-5 rounded-full border border-slate-300 shrink-0"
                style={{ backgroundColor: item.color_hex }}
              />
              <div>
                <p className="text-slate-400">Color & Brand</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {item.color_name}
                  {item.brand_marks ? ` • ${item.brand_marks}` : ""}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
              <div>
                <p className="text-slate-400">Campus Location</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {item.campus_zone}
                  {item.location_detail ? ` • ${item.location_detail}` : ""}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <p className="text-slate-400">Reported By</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {item.reporter_name} ({item.reporter_student_id})
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <div>
                <p className="text-slate-400">Handover Status</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
                  {item.handover_status === "submitted_desk"
                    ? "Submitted to Incharge Desk"
                    : item.handover_status === "with_finder"
                      ? "With Finder"
                      : item.handover_status === "returned"
                        ? "Verified & Returned"
                        : "Awaiting Sighting / Match"}
                </p>
              </div>
            </div>
          </div>

          {item.description && (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {item.description}
            </p>
          )}

          {/* Claim Verification Section for Found Items */}
          {item.type === "found" && item.status !== "returned" && (
            <form
              onSubmit={handleClaimSubmit}
              className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 space-y-3"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Claim This Found Item
                </h3>
              </div>
              {item.verification_question && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Verification Prompt:{" "}
                  <span className="font-semibold">
                    {item.verification_question}
                  </span>
                </p>
              )}
              <div className="grid sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={claimAnswer}
                  onChange={(e) => setClaimAnswer(e.target.value)}
                  placeholder="Enter unique proof / serial / detail..."
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none focus:border-indigo-500"
                />
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={handoverCode}
                    onChange={(e) => setHandoverCode(e.target.value)}
                    placeholder="Handover Code (opt)"
                    className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none uppercase"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
              >
                Submit Claim for Verification
              </button>
            </form>
          )}

          {/* Sightings ("I saw this / Found it") */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Nearby Sightings & Tips ({sightings.length})
              </h3>
            </div>

            <form onSubmit={handleSightingSubmit} className="flex flex-col sm:flex-row gap-2">
              <select
                value={sightingZone}
                onChange={(e) => setSightingZone(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none"
              >
                {CAMPUS_ZONES.map((z) => (
                  <option key={z.name} value={z.name}>
                    {z.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={sightingNote}
                onChange={(e) => setSightingNote(e.target.value)}
                placeholder='Submit "I saw this / Found it" update...'
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={busy}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Post Sighting
              </button>
            </form>

            {sightings.length > 0 ? (
              <div className="space-y-2">
                {sightings.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 text-xs flex items-start justify-between gap-3"
                  >
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {s.reporter_name}
                      </span>{" "}
                      <span className="text-indigo-500 font-medium">
                        @{s.campus_zone}
                      </span>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        {s.note}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">
                      {new Date(s.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No sightings logged yet. Be the first to help!
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
