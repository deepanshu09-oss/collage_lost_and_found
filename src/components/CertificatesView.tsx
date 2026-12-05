"use client";

import { useState } from "react";
import { Award, CheckCircle2, Download, Lock, Search, ShieldCheck } from "lucide-react";
import { CERTIFICATE_MILESTONES, getNextMilestone } from "@/lib/gamification";
import { downloadCertificatePdf } from "@/lib/pdfCertificate";
import { Certificate, Profile } from "@/types/campusfind";

interface CertificatesViewProps {
  profile: Profile;
  certificates: Certificate[];
  campusName: string;
  isPreviewMode: boolean;
}

export function CertificatesView({
  profile,
  certificates,
  campusName,
  isPreviewMode,
}: CertificatesViewProps) {
  const [verifyCode, setVerifyCode] = useState("");
  const [verifiedResult, setVerifiedResult] = useState<Certificate | null | "not_found">(
    null
  );
  const { nextMilestone, progressPercent, pointsRemaining } = getNextMilestone(
    profile.points
  );

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = verifyCode.trim().toUpperCase();
    if (!trimmed) return;

    if (isPreviewMode) {
      const found = certificates.find(
        (c) => c.verification_code.toUpperCase() === trimmed
      );
      setVerifiedResult(found ?? "not_found");
      return;
    }

    const res = await fetch(
      `/api/certificates?code=${encodeURIComponent(trimmed)}`
    );
    const data = (await res.json()) as { certificate?: Certificate | null };
    setVerifiedResult(data.certificate ?? "not_found");
  }

  return (
    <div className="space-y-6">
      {/* Progress Banner */}
      <div className="rounded-3xl p-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-500/30 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Award className="w-4 h-4" /> Milestone Certificates
            </span>
            <h2 className="text-2xl font-extrabold">
              {profile.points} Finder Points Earned
            </h2>
            <p className="text-xs text-slate-300">
              {nextMilestone
                ? `${pointsRemaining} more points to unlock your ${nextMilestone}-Point Certificate of Appreciation.`
                : "All milestone certificates unlocked! You are a Campus Legend."}
            </p>
          </div>
          <div className="text-left md:text-right">
            <p className="text-xs text-slate-400">Current Tier</p>
            <p className="text-lg font-bold text-amber-300">
              {profile.reputation_level}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono text-slate-300">
            <span>0 pts</span>
            {CERTIFICATE_MILESTONES.map((m) => (
              <span
                key={m}
                className={
                  profile.points >= m ? "text-emerald-300 font-bold" : ""
                }
              >
                {m} pts {profile.points >= m ? "✓" : ""}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Milestone Cards Grid */}
      <div className="grid md:grid-cols-3 gap-4">
        {CERTIFICATE_MILESTONES.map((milestone) => {
          const unlocked = certificates.find(
            (c) => c.milestone_points === milestone
          );

          return (
            <div
              key={milestone}
              className={`rounded-3xl p-5 border transition ${
                unlocked
                  ? "bg-white dark:bg-slate-900 border-amber-400/50 shadow-lg shadow-amber-500/5"
                  : "bg-slate-50/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-80"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    unlocked
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                  }`}
                >
                  {milestone} Points Milestone
                </span>
                {unlocked ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-400" />
                )}
              </div>

              {unlocked ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-white dark:from-slate-950 dark:to-slate-900 border border-amber-200/70 dark:border-amber-800/40">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
                      Certificate of Appreciation
                    </p>
                    <p className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                      {unlocked.user_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ID: {unlocked.student_id} • {unlocked.reputation_level}
                    </p>
                    <div className="mt-3 pt-2 border-t border-amber-200/60 dark:border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-500">
                      <span>{unlocked.verification_code}</span>
                      <span>
                        {new Date(unlocked.issued_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => downloadCertificatePdf(unlocked, campusName)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Download Printable PDF
                  </button>
                </div>
              ) : (
                <div className="py-6 text-center space-y-1">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    Locked Milestone
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Earn {Math.max(0, milestone - profile.points)} more points via verified handovers to unlock.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Public Certificate Verification Lookup */}
      <div className="rounded-3xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-indigo-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Verify Certificate Authenticity
          </h3>
        </div>
        <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              placeholder="Enter Verification ID (e.g., CERT-CF-2026-A94K2P)"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono outline-none focus:border-indigo-500 uppercase"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
          >
            Verify ID
          </button>
        </form>

        {verifiedResult === "not_found" && (
          <p className="text-xs text-rose-500 font-medium">
            No certificate matched that verification ID.
          </p>
        )}
        {verifiedResult && verifiedResult !== "not_found" && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
            Verified Authentic: Issued to{" "}
            <strong>{verifiedResult.user_name}</strong> ({verifiedResult.student_id})
            for {verifiedResult.milestone_points} pts • Signed by{" "}
            {verifiedResult.incharge_signer}.
          </div>
        )}
      </div>
    </div>
  );
}
