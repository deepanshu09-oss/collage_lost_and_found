import { ReputationLevel } from "@/types/campusfind";

export const CERTIFICATE_MILESTONES = [100, 250, 500] as const;

export interface ReputationTier {
  level: ReputationLevel;
  minPoints: number;
  maxPoints: number | null;
  color: string;
  badgeBg: string;
  description: string;
}

export const REPUTATION_TIERS: ReputationTier[] = [
  {
    level: "Campus Helper",
    minPoints: 0,
    maxPoints: 49,
    color: "text-emerald-600 dark:text-emerald-400",
    badgeBg: "bg-emerald-500/15 border-emerald-500/30",
    description: "Starting contributor helping peers recover lost essentials.",
  },
  {
    level: "Honest Scout",
    minPoints: 50,
    maxPoints: 149,
    color: "text-sky-600 dark:text-sky-400",
    badgeBg: "bg-sky-500/15 border-sky-500/30",
    description: "Trusted student finder actively spotting & tagging items.",
  },
  {
    level: "Campus Guardian",
    minPoints: 150,
    maxPoints: 299,
    color: "text-violet-600 dark:text-violet-400",
    badgeBg: "bg-violet-500/15 border-violet-500/30",
    description: "Dedicated campus protector with multiple verified returns.",
  },
  {
    level: "Campus Hero",
    minPoints: 300,
    maxPoints: null,
    color: "text-amber-600 dark:text-amber-400",
    badgeBg: "bg-amber-500/15 border-amber-500/30",
    description: "Elite integrity ambassador honored by the Campus Incharge.",
  },
];

export function getReputationLevel(points: number): ReputationLevel {
  if (points >= 300) return "Campus Hero";
  if (points >= 150) return "Campus Guardian";
  if (points >= 50) return "Honest Scout";
  return "Campus Helper";
}

export function getTierMeta(points: number): ReputationTier {
  const level = getReputationLevel(points);
  return REPUTATION_TIERS.find((t) => t.level === level) ?? REPUTATION_TIERS[0];
}

export function getNextMilestone(points: number): {
  nextMilestone: number | null;
  progressPercent: number;
  pointsRemaining: number;
} {
  for (const milestone of CERTIFICATE_MILESTONES) {
    if (points < milestone) {
      const prev =
        CERTIFICATE_MILESTONES[CERTIFICATE_MILESTONES.indexOf(milestone) - 1] ?? 0;
      const span = milestone - prev;
      const done = Math.max(0, points - prev);
      return {
        nextMilestone: milestone,
        progressPercent: Math.min(100, Math.round((done / span) * 100)),
        pointsRemaining: milestone - points,
      };
    }
  }
  return { nextMilestone: null, progressPercent: 100, pointsRemaining: 0 };
}

export function calculateHandoverPoints(params: {
  taggedIncharge: boolean;
  isUrgent: boolean;
  category: string;
  createdAt: string;
}): { total: number; breakdown: { label: string; points: number }[] } {
  const breakdown: { label: string; points: number }[] = [
    { label: "Verified Item Return", points: 25 },
  ];

  if (params.taggedIncharge) {
    breakdown.push({ label: "Tagged @Incharge Handover", points: 15 });
  }

  const highValueCategories = ["Electronics", "ID Cards & Wallets", "Keys"];
  if (params.isUrgent || highValueCategories.includes(params.category)) {
    breakdown.push({ label: "Urgent / High-Value Priority Bonus", points: 15 });
  }

  const hoursElapsed =
    (Date.now() - new Date(params.createdAt).getTime()) / (1000 * 60 * 60);
  if (hoursElapsed <= 24) {
    breakdown.push({ label: "Rapid Return (< 24h)", points: 10 });
  }

  const total = breakdown.reduce((sum, item) => sum + item.points, 0);
  return { total, breakdown };
}

export function generateVerificationCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CERT-CF-${new Date().getFullYear()}-${suffix}`;
}

export function generateHandoverCode(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `CF-${digits}`;
}
