"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  AtSign,
  CheckCircle2,
  KeyRound,
  Link2,
  Megaphone,
  PackageCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { computeSmartMatches } from "@/lib/matching";
import {
  CAMPUS_ZONES,
  CampusAlert,
  CampusItem,
  Claim,
  SmartMatch,
} from "@/types/campusfind";

interface InchargeConsoleProps {
  items: CampusItem[];
  claims: Claim[];
  alerts: CampusAlert[];
  onBroadcastAlert: (payload: {
    title: string;
    message: string;
    campus_zone: string;
    severity: "urgent" | "nearby" | "info";
  }) => Promise<void>;
  onDismissAlert: (id: string) => Promise<void>;
  onIssueCode: (claimId: string) => Promise<void>;
  onVerifyHandover: (params: {
    claimId?: string;
    itemId?: string;
    matchedLostItemId?: string;
  }) => Promise<void>;
  onConfirmDeskDrop: (itemId: string) => Promise<void>;
  onRejectClaim: (claimId: string) => Promise<void>;
  onLinkMatch: (lostId: string, foundId: string) => Promise<void>;
}

export function InchargeConsole({
  items,
  claims,
  alerts,
  onBroadcastAlert,
  onDismissAlert,
  onIssueCode,
  onVerifyHandover,
  onConfirmDeskDrop,
  onRejectClaim,
  onLinkMatch,
}: InchargeConsoleProps) {
  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");
  const [alertZone, setAlertZone] = useState("Main Block");
  const [busyId, setBusyId] = useState<string | null>(null);

  const smartMatches: SmartMatch[] = useMemo(
    () => computeSmartMatches(items),
    [items]
  );

  const taggedFoundItems = useMemo(
    () =>
      items.filter(
        (i) => i.type === "found" && i.tagged_incharge && i.status !== "returned"
      ),
    [items]
  );

  const pendingClaims = useMemo(
    () => claims.filter((c) => c.status === "pending" || c.status === "code_issued"),
    [claims]
  );

  async function handleQuickBroadcast(preset: {
    title: string;
    message: string;
    zone: string;
  }) {
    setBusyId("broadcast");
    try {
      await onBroadcastAlert({
        title: preset.title,
        message: preset.message,
        campus_zone: preset.zone,
        severity: "urgent",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCustomBroadcast(e: React.FormEvent) {
    e.preventDefault();
    if (!alertTitle.trim() || !alertMessage.trim()) return;
    setBusyId("broadcast");
    try {
      await onBroadcastAlert({
        title: alertTitle.trim(),
        message: alertMessage.trim(),
        campus_zone: alertZone,
        severity: "urgent",
      });
      setAlertTitle("");
      setAlertMessage("");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Command Center Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-400">Active Lost</p>
          <p className="text-2xl font-black text-rose-500">
            {items.filter((i) => i.type === "lost" && i.status === "active").length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-400">Tagged Found</p>
          <p className="text-2xl font-black text-emerald-500">
            {taggedFoundItems.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-400">Pending Claims</p>
          <p className="text-2xl font-black text-indigo-500">
            {pendingClaims.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-400">Smart Matches</p>
          <p className="text-2xl font-black text-violet-500">
            {smartMatches.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-400">Live Alerts</p>
          <p className="text-2xl font-black text-amber-500">{alerts.length}</p>
        </div>
      </div>

      {/* Broadcast Campus Alerts */}
      <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Broadcast High-Priority Campus Alert
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                One-click urgent alerts appear in the live banner, notification feed & map.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyId === "broadcast"}
              onClick={() =>
                handleQuickBroadcast({
                  title: "Urgent: Missing Student ID Card",
                  message:
                    "Student ID card lost near Main Block / Canteen corridor. Please submit to Main Block Incharge Desk.",
                  zone: "Main Block",
                })
              }
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold cursor-pointer transition"
            >
              + Lost ID Card
            </button>
            <button
              type="button"
              disabled={busyId === "broadcast"}
              onClick={() =>
                handleQuickBroadcast({
                  title: "Urgent: Missing Laptop / Electronics",
                  message:
                    "High-value laptop/device reported missing in Library / Labs. Report sightings immediately!",
                  zone: "Library",
                })
              }
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer transition"
            >
              + Lost Laptop
            </button>
            <button
              type="button"
              disabled={busyId === "broadcast"}
              onClick={() =>
                handleQuickBroadcast({
                  title: "Urgent: Missing Vehicle / Hostel Keys",
                  message:
                    "Keychain reported missing near Parking / Hostels. Contact Incharge Desk if found.",
                  zone: "Parking",
                })
              }
              className="px-3 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-bold cursor-pointer transition"
            >
              + Lost Keys
            </button>
          </div>
        </div>

        <form onSubmit={handleCustomBroadcast} className="grid sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={alertTitle}
            onChange={(e) => setAlertTitle(e.target.value)}
            placeholder="Alert headline..."
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none focus:border-amber-500"
          />
          <input
            type="text"
            required
            value={alertMessage}
            onChange={(e) => setAlertMessage(e.target.value)}
            placeholder="Urgent broadcast details..."
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none focus:border-amber-500"
          />
          <div className="flex gap-2">
            <select
              value={alertZone}
              onChange={(e) => setAlertZone(e.target.value)}
              className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none"
            >
              {CAMPUS_ZONES.map((z) => (
                <option key={z.name} value={z.name}>
                  {z.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busyId === "broadcast"}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition"
            >
              Broadcast
            </button>
          </div>
        </form>

        {alerts.length > 0 && (
          <div className="space-y-2 pt-2">
            {alerts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {a.title}
                    </span>{" "}
                    <span className="text-slate-500 dark:text-slate-400">
                      ({a.campus_zone}) — {a.message}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDismissAlert(a.id)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-500 cursor-pointer shrink-0"
                >
                  Resolve
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Smart Auto-Matching Queue */}
      <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-violet-500" />
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Smart Auto-Matching Engine (Lost ↔ Found)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automatically flags matches by category, color swatch, zone proximity & keywords.
            </p>
          </div>
        </div>

        {smartMatches.length === 0 ? (
          <p className="text-xs text-slate-400">
            No high-confidence matches detected right now.
          </p>
        ) : (
          <div className="space-y-3">
            {smartMatches.map((m) => (
              <div
                key={`${m.lostItem.id}-${m.foundItem.id}`}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300 text-xs font-extrabold">
                      {m.score}% Match
                    </span>
                    {m.reasons.map((r) => (
                      <span
                        key={r}
                        className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-200">
                    <span className="font-bold text-rose-500">LOST:</span>{" "}
                    {m.lostItem.title} ({m.lostItem.reporter_name}) ↔{" "}
                    <span className="font-bold text-emerald-500">FOUND:</span>{" "}
                    {m.foundItem.title} ({m.foundItem.reporter_name})
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onLinkMatch(m.lostItem.id, m.foundItem.id)
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer transition"
                  >
                    <Link2 className="w-3.5 h-3.5" /> Link & Notify Owner
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onVerifyHandover({
                        itemId: m.foundItem.id,
                        matchedLostItemId: m.lostItem.id,
                      })
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verify Return & Award Points
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Claims & Tagged Found Items Two-Column Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pending Claims */}
        <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Claims & Handover Codes ({pendingClaims.length})
            </h3>
          </div>

          {pendingClaims.length === 0 ? (
            <p className="text-xs text-slate-400">No pending claims.</p>
          ) : (
            <div className="space-y-3">
              {pendingClaims.map((claim) => {
                const targetItem =
                  claim.item ?? items.find((i) => i.id === claim.item_id);
                return (
                  <div
                    key={claim.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {targetItem?.title || "Found Item"}
                      </p>
                      {claim.handover_code && (
                        <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-mono text-[11px] font-bold">
                          Code: {claim.handover_code}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Claimant: <strong>{claim.claimant_name}</strong> (
                      {claim.claimant_student_id})
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200/70 dark:border-slate-800">
                      Proof: &ldquo;{claim.verification_answer}&rdquo;
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {!claim.handover_code && (
                        <button
                          type="button"
                          onClick={() => onIssueCode(claim.id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" /> Issue Handover Code
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onVerifyHandover({
                            claimId: claim.id,
                            itemId: claim.item_id,
                          })
                        }
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Award Points
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectClaim(claim.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tagged Found Items Queue */}
        <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <AtSign className="w-5 h-5 text-emerald-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Found Items Tagged @Incharge ({taggedFoundItems.length})
            </h3>
          </div>

          {taggedFoundItems.length === 0 ? (
            <p className="text-xs text-slate-400">
              All tagged found items have been processed.
            </p>
          ) : (
            <div className="space-y-3">
              {taggedFoundItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold">
                      {item.handover_status === "submitted_desk"
                        ? "At Incharge Desk"
                        : "With Finder"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Finder: <strong>{item.reporter_name}</strong> ({item.reporter_student_id}) •{" "}
                    {item.campus_zone}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.handover_status !== "submitted_desk" && (
                      <button
                        type="button"
                        onClick={() => onConfirmDeskDrop(item.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <PackageCheck className="w-3.5 h-3.5" /> Confirm Desk Drop
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onVerifyHandover({ itemId: item.id })}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify Return & Award Points
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
