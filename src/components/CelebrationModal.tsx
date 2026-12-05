"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { Award, Download, Sparkles, X } from "lucide-react";
import { downloadCertificatePdf } from "@/lib/pdfCertificate";
import { Certificate } from "@/types/campusfind";

interface CelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  pointsAwarded?: number;
  certificate?: Certificate | null;
  campusName: string;
}

export function CelebrationModal({
  isOpen,
  onClose,
  title,
  subtitle,
  pointsAwarded,
  certificate,
  campusName,
}: CelebrationModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    confetti({
      particleCount: 95,
      spread: 75,
      origin: { y: 0.6 },
    });
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-amber-400/40 shadow-2xl p-6 text-center space-y-4"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/30">
          {certificate ? (
            <Award className="w-8 h-8" />
          ) : (
            <Sparkles className="w-8 h-8" />
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {title}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">{subtitle}</p>
        </div>

        {typeof pointsAwarded === "number" && pointsAwarded > 0 && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-sm font-bold">
            +{pointsAwarded} Finder Points Awarded
          </div>
        )}

        {certificate && (
          <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-left space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Unlocked Milestone Certificate ({certificate.milestone_points} pts)
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {certificate.user_name} • {certificate.student_id}
            </p>
            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              ID: {certificate.verification_code}
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          {certificate && (
            <button
              type="button"
              onClick={() => downloadCertificatePdf(certificate, campusName)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-sm transition cursor-pointer"
          >
            Continue
          </button>
        </div>
      </motion.div>
    </div>
  );
}
