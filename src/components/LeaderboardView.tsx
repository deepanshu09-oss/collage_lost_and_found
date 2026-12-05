"use client";

import { Flame, Medal, Shield, Trophy } from "lucide-react";
import {
  REPUTATION_TIERS,
  getNextMilestone,
  getTierMeta,
} from "@/lib/gamification";
import { Profile } from "@/types/campusfind";

interface LeaderboardViewProps {
  profile: Profile;
  leaders: Profile[];
}

export function LeaderboardView({ profile, leaders }: LeaderboardViewProps) {
  const tierMeta = getTierMeta(profile.points);
  const { nextMilestone, progressPercent, pointsRemaining } = getNextMilestone(
    profile.points
  );

  return (
    <div className="space-y-6">
      {/* Personal Reputation & Stats Bento */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Your Campus Reputation
              </p>
              <div className="flex items-center gap-2.5 mt-1">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {profile.full_name}
                </h2>
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-bold border ${tierMeta.badgeBg} ${tierMeta.color}`}
                >
                  {tierMeta.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {tierMeta.description}
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
                {profile.points}
              </p>
              <p className="text-xs text-slate-400">Total Points</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/60 dark:border-slate-800">
              <p className="text-xs text-slate-400">Items Found</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {profile.items_found}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/60 dark:border-slate-800">
              <p className="text-xs text-slate-400">Verified Returns</p>
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {profile.items_returned}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/60 dark:border-slate-800">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500" /> Streak
              </p>
              <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                {profile.current_streak}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-600 dark:text-slate-300">
                {nextMilestone
                  ? `Next Certificate Milestone: ${nextMilestone} pts`
                  : "Maximum Certificate Milestone Reached"}
              </span>
              <span className="font-mono text-indigo-600 dark:text-indigo-400">
                {nextMilestone ? `${pointsRemaining} pts left` : "100%"}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Reputation Tiers Reference */}
        <div className="rounded-3xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Reputation Tiers
            </h3>
          </div>
          <div className="space-y-2">
            {REPUTATION_TIERS.map((tier) => (
              <div
                key={tier.level}
                className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                  profile.reputation_level === tier.level
                    ? `${tier.badgeBg}`
                    : "border-slate-200/70 dark:border-slate-800"
                }`}
              >
                <span className={`font-bold ${tier.color}`}>{tier.level}</span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {tier.maxPoints ? `${tier.minPoints}–${tier.maxPoints} pts` : `${tier.minPoints}+ pts`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Campus Leaderboard */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Live Campus Integrity Leaderboard
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Updated automatically on verified handovers
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {leaders.map((leader, idx) => {
            const meta = getTierMeta(leader.points);
            const isMe = leader.id === profile.id;
            return (
              <div
                key={leader.id}
                className={`px-6 py-3.5 flex items-center justify-between gap-4 ${
                  isMe ? "bg-indigo-500/5" : ""
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold ${
                      idx === 0
                        ? "bg-amber-500 text-white"
                        : idx === 1
                          ? "bg-slate-300 text-slate-900"
                          : idx === 2
                            ? "bg-orange-400 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {idx < 3 ? <Medal className="w-4 h-4" /> : `#${idx + 1}`}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {leader.full_name}
                        {isMe && (
                          <span className="ml-1.5 text-[10px] font-bold text-indigo-500">
                            (You)
                          </span>
                        )}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeBg} ${meta.color}`}
                      >
                        {meta.level}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {leader.student_id} • {leader.department} •{" "}
                      {leader.items_returned} returns • Streak {leader.current_streak}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-base font-black text-slate-900 dark:text-white">
                    {leader.points} pts
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
