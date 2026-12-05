"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Award,
  Bell,
  Compass,
  Filter,
  LogIn,
  LogOut,
  Map as MapIcon,
  Moon,
  PackageSearch,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Trophy,
} from "lucide-react";
import { AuthModal } from "@/components/AuthModal";
import { CampusMap } from "@/components/CampusMap";
import { CelebrationModal } from "@/components/CelebrationModal";
import { CertificatesView } from "@/components/CertificatesView";
import { ColorSwatchPicker } from "@/components/ColorSwatchPicker";
import { InchargeConsole } from "@/components/InchargeConsole";
import { ItemCard } from "@/components/ItemCard";
import { ItemDetailModal } from "@/components/ItemDetailModal";
import { LeaderboardView } from "@/components/LeaderboardView";
import { ReportItemModal } from "@/components/ReportItemModal";
import {
  CERTIFICATE_MILESTONES,
  calculateHandoverPoints,
  generateHandoverCode,
  generateVerificationCode,
  getReputationLevel,
} from "@/lib/gamification";
import {
  PREVIEW_ALERTS,
  PREVIEW_CERTIFICATES,
  PREVIEW_CLAIMS,
  PREVIEW_ITEMS,
  PREVIEW_NOTIFICATIONS,
  PREVIEW_PROFILES,
  PREVIEW_SIGHTINGS,
} from "@/lib/previewSeed";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  CAMPUS_ZONES,
  CampusAlert,
  CampusItem,
  CampusNotification,
  Certificate,
  Claim,
  ITEM_CATEGORIES,
  Profile,
  Sighting,
  UserRole,
  getZoneCoordinates,
} from "@/types/campusfind";

type ActiveTab =
  | "lost"
  | "found"
  | "map"
  | "alerts"
  | "leaderboard"
  | "certificates"
  | "incharge";

interface CampusFindAppProps {
  supabaseConfigured: boolean;
  mapsConfigured: boolean;
  campusName: string;
}

export function CampusFindApp({
  supabaseConfigured,
  mapsConfigured,
  campusName,
}: CampusFindAppProps) {
  const isPreviewMode = !supabaseConfigured;

  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("lost");
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "returned">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [colorFilter, setColorFilter] = useState("all");
  const [zoneFilter, setZoneFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState<"all" | "24h" | "7d" | "30d">("all");

  // Data state
  const [items, setItems] = useState<CampusItem[]>(
    isPreviewMode ? PREVIEW_ITEMS : []
  );
  const [alerts, setAlerts] = useState<CampusAlert[]>(
    isPreviewMode ? PREVIEW_ALERTS : []
  );
  const [claims, setClaims] = useState<Claim[]>(
    isPreviewMode ? PREVIEW_CLAIMS : []
  );
  const [sightings, setSightings] = useState<Sighting[]>(
    isPreviewMode ? PREVIEW_SIGHTINGS : []
  );
  const [leaders, setLeaders] = useState<Profile[]>(
    isPreviewMode ? PREVIEW_PROFILES : []
  );
  const [certificates, setCertificates] = useState<Certificate[]>(
    isPreviewMode ? PREVIEW_CERTIFICATES : []
  );
  const [notifications, setNotifications] = useState<CampusNotification[]>(
    isPreviewMode ? PREVIEW_NOTIFICATIONS : []
  );
  const [currentUser, setCurrentUser] = useState<Profile | null>(
    isPreviewMode ? PREVIEW_PROFILES[0] : null
  );

  // Modals & Toasts
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportDefaultType, setReportDefaultType] = useState<"lost" | "found">("lost");
  const [selectedItem, setSelectedItem] = useState<CampusItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
    pointsAwarded?: number;
    certificate?: Certificate | null;
  }>({ open: false, title: "", subtitle: "" });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  // Theme Sync
  useEffect(() => {
    const saved = localStorage.getItem("campusfind-theme");
    const prefersDark =
      saved === "dark" ||
      (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDarkMode(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  function toggleDarkMode() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("campusfind-theme", next ? "dark" : "light");
  }

  // Live Supabase Fetching
  const fetchLiveData = useCallback(async () => {
    if (isPreviewMode) return;

    const [itemsRes, alertsRes, leadersRes] = await Promise.all([
      fetch("/api/items").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/alerts").then((r) => (r.ok ? r.json() : { alerts: [] })),
      fetch("/api/leaderboard").then((r) =>
        r.ok ? r.json() : { leaderboard: [] }
      ),
    ]);

    setItems(itemsRes.items ?? []);
    setAlerts(alertsRes.alerts ?? []);
    setLeaders(leadersRes.leaderboard ?? []);

    const meRes = await fetch("/api/me");
    if (meRes.ok) {
      const meData = (await meRes.json()) as {
        profile: Profile;
        certificates: Certificate[];
        notifications: CampusNotification[];
      };
      setCurrentUser(meData.profile);
      setCertificates(meData.certificates ?? []);
      setNotifications(meData.notifications ?? []);

      const claimsRes = await fetch("/api/claims");
      if (claimsRes.ok) {
        const claimsData = (await claimsRes.json()) as { claims: Claim[] };
        setClaims(claimsData.claims ?? []);
      }
    } else {
      setCurrentUser(null);
      setCertificates([]);
      setNotifications([]);
      setClaims([]);
    }
  }, [isPreviewMode]);

  useEffect(() => {
    fetchLiveData();
  }, [fetchLiveData]);

  // Supabase Realtime Subscriptions
  useEffect(() => {
    if (isPreviewMode) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("campusfind-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "items" },
        () => {
          fetchLiveData();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "alerts" },
        (payload: { new: Record<string, unknown> }) => {
          const alertTitle =
            typeof payload.new?.title === "string"
              ? payload.new.title
              : "New Campus Alert";
          showToast(`URGENT ALERT: ${alertTitle}`);
          fetchLiveData();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        () => {
          fetchLiveData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchLiveData, isPreviewMode, showToast]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (activeTab === "lost" && item.type !== "lost") return false;
      if (activeTab === "found" && item.type !== "found") return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter)
        return false;
      if (colorFilter !== "all" && item.color_name !== colorFilter)
        return false;
      if (zoneFilter !== "all" && item.campus_zone !== zoneFilter) return false;

      if (timeFilter !== "all") {
        const hours =
          timeFilter === "24h" ? 24 : timeFilter === "7d" ? 168 : 720;
        if (
          Date.now() - new Date(item.created_at).getTime() >
          hours * 3600 * 1000
        ) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title} ${item.description} ${item.brand_marks} ${item.campus_zone} ${item.color_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    activeTab,
    categoryFilter,
    colorFilter,
    items,
    searchQuery,
    statusFilter,
    timeFilter,
    zoneFilter,
  ]);

  const activeGuestOrUser: Profile = currentUser ?? {
    id: "guest",
    email: "guest@campus.edu",
    full_name: "Campus Guest",
    student_id: "GUEST",
    role: "student",
    department: "General",
    preferred_zone: "Library",
    points: 0,
    items_found: 0,
    items_returned: 0,
    current_streak: 0,
    reputation_level: "Campus Helper",
    created_at: new Date().toISOString(),
  };

  async function handleSignOut() {
    if (isPreviewMode) {
      setAuthModalOpen(true);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    await supabase?.auth.signOut();
    setCurrentUser(null);
    showToast("Signed out.");
  }

  function handleOpenReport(type: "lost" | "found") {
    if (!currentUser && !isPreviewMode) {
      setAuthModalOpen(true);
      return;
    }
    setReportDefaultType(type);
    setReportModalOpen(true);
  }

  // Incharge Actions (Live + Preview Mode)
  async function handleBroadcastAlert(payload: {
    title: string;
    message: string;
    campus_zone: string;
    severity: "urgent" | "nearby" | "info";
  }) {
    if (isPreviewMode) {
      const coords = getZoneCoordinates(payload.campus_zone);
      const newAlert: CampusAlert = {
        id: `alert-${Date.now()}`,
        title: payload.title,
        message: payload.message,
        severity: payload.severity,
        campus_zone: payload.campus_zone,
        item_id: null,
        lat: coords.lat,
        lng: coords.lng,
        created_by: activeGuestOrUser.id,
        created_by_name: activeGuestOrUser.full_name,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      setAlerts((prev) => [newAlert, ...prev]);
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          user_id: null,
          target_role: "all",
          title: `CAMPUS ALERT: ${newAlert.title}`,
          body: `${newAlert.message} (${newAlert.campus_zone})`,
          kind: "broadcast_alert",
          related_item_id: null,
          is_read: false,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(`Broadcasted: ${payload.title}`);
      return;
    }

    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(`Broadcasted: ${payload.title}`);
      await fetchLiveData();
    }
  }

  async function handleDismissAlert(id: string) {
    if (isPreviewMode) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      showToast("Alert resolved.");
      return;
    }
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, is_active: false }),
    });
    await fetchLiveData();
  }

  async function handleIssueCode(claimId: string) {
    if (isPreviewMode) {
      const code = generateHandoverCode();
      setClaims((prev) =>
        prev.map((c) =>
          c.id === claimId
            ? { ...c, handover_code: code, status: "code_issued" }
            : c
        )
      );
      showToast(`Issued Handover Code: ${code}`);
      return;
    }

    const res = await fetch("/api/incharge/handover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "issue_code", claim_id: claimId }),
    });
    const data = (await res.json()) as { handoverCode?: string };
    if (res.ok) {
      showToast(`Issued Handover Code: ${data.handoverCode}`);
      await fetchLiveData();
    }
  }

  async function handleVerifyHandover(params: {
    claimId?: string;
    itemId?: string;
    matchedLostItemId?: string;
  }) {
    if (isPreviewMode) {
      const foundItem = items.find((i) => i.id === params.itemId);
      if (!foundItem) return;
      const calc = calculateHandoverPoints({
        taggedIncharge: foundItem.tagged_incharge,
        isUrgent: foundItem.is_urgent,
        category: foundItem.category,
        createdAt: foundItem.created_at,
      });

      setItems((prev) =>
        prev.map((i) =>
          i.id === foundItem.id || i.id === params.matchedLostItemId
            ? { ...i, status: "returned", handover_status: "returned" }
            : i
        )
      );
      if (params.claimId) {
        setClaims((prev) =>
          prev.map((c) =>
            c.id === params.claimId ? { ...c, status: "approved" } : c
          )
        );
      }

      const targetFinder = leaders.find((p) => p.id === foundItem.reporter_id);
      let unlockedCert: Certificate | null = null;

      if (targetFinder) {
        const newPoints = targetFinder.points + calc.total;
        const newLevel = getReputationLevel(newPoints);

        for (const milestone of CERTIFICATE_MILESTONES) {
          if (
            newPoints >= milestone &&
            !certificates.some(
              (c) =>
                c.user_id === targetFinder.id &&
                c.milestone_points === milestone
            )
          ) {
            unlockedCert = {
              id: `cert-${Date.now()}`,
              user_id: targetFinder.id,
              user_name: targetFinder.full_name,
              student_id: targetFinder.student_id,
              milestone_points: milestone,
              points_at_issue: newPoints,
              reputation_level: newLevel,
              verification_code: generateVerificationCode(),
              issued_at: new Date().toISOString(),
              incharge_signer: activeGuestOrUser.full_name,
            };
          }
        }

        const updatedProfile: Profile = {
          ...targetFinder,
          points: newPoints,
          items_returned: targetFinder.items_returned + 1,
          current_streak: targetFinder.current_streak + 1,
          reputation_level: newLevel,
        };

        setLeaders((prev) =>
          prev
            .map((p) => (p.id === targetFinder.id ? updatedProfile : p))
            .sort((a, b) => b.points - a.points)
        );
        if (currentUser?.id === targetFinder.id) {
          setCurrentUser(updatedProfile);
        }
      }

      if (unlockedCert) {
        setCertificates((prev) => [...prev, unlockedCert!]);
      }

      setCelebration({
        open: true,
        title: unlockedCert
          ? "Milestone Certificate Unlocked!"
          : "Handover Verified & Points Awarded!",
        subtitle: `${foundItem.reporter_name} earned +${calc.total} Finder Points for returning "${foundItem.title}".`,
        pointsAwarded: calc.total,
        certificate: unlockedCert,
      });
      return;
    }

    const res = await fetch("/api/incharge/handover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "verify_handover",
        claim_id: params.claimId,
        item_id: params.itemId,
        matched_lost_item_id: params.matchedLostItemId,
      }),
    });
    const data = (await res.json()) as {
      pointsAwarded?: number;
      newCertificates?: Certificate[];
      levelUp?: { from: string; to: string } | null;
      error?: string;
    };

    if (!res.ok) {
      showToast(data.error || "Verification failed.");
      return;
    }

    const firstCert = data.newCertificates?.[0] ?? null;
    setCelebration({
      open: true,
      title: firstCert
        ? "Milestone Certificate Unlocked!"
        : data.levelUp
          ? `Reputation Level Up: ${data.levelUp.to}!`
          : "Handover Verified!",
      subtitle: `Finder received +${data.pointsAwarded ?? 25} points.`,
      pointsAwarded: data.pointsAwarded,
      certificate: firstCert,
    });
    await fetchLiveData();
  }

  async function handleConfirmDeskDrop(itemId: string) {
    if (isPreviewMode) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, handover_status: "submitted_desk" } : i
        )
      );
      showToast("Confirmed item received at Incharge Desk.");
      return;
    }
    await fetch("/api/incharge/handover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm_desk_drop", item_id: itemId }),
    });
    await fetchLiveData();
  }

  async function handleRejectClaim(claimId: string) {
    if (isPreviewMode) {
      setClaims((prev) =>
        prev.map((c) => (c.id === claimId ? { ...c, status: "rejected" } : c))
      );
      showToast("Claim rejected.");
      return;
    }
    await fetch("/api/incharge/handover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reject_claim", claim_id: claimId }),
    });
    await fetchLiveData();
  }

  async function handleLinkMatch(lostId: string, foundId: string) {
    if (isPreviewMode) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === lostId
            ? { ...i, matched_item_id: foundId, status: "claimed" }
            : i.id === foundId
              ? { ...i, matched_item_id: lostId, status: "claimed" }
              : i
        )
      );
      showToast("Match linked & owner notified!");
      return;
    }
    await fetch("/api/incharge/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lost_item_id: lostId, found_item_id: foundId }),
    });
    showToast("Match linked & owner notified!");
    await fetchLiveData();
  }

  const navTabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    inchargeOnly?: boolean;
  }[] = [
    {
      id: "lost",
      label: "Lost",
      icon: PackageSearch,
      badge: items.filter((i) => i.type === "lost" && i.status === "active").length,
    },
    {
      id: "found",
      label: "Found",
      icon: Compass,
      badge: items.filter((i) => i.type === "found" && i.status !== "returned").length,
    },
    { id: "map", label: "Live Map", icon: MapIcon },
    {
      id: "alerts",
      label: "Alerts",
      icon: Bell,
      badge: alerts.length,
    },
    { id: "leaderboard", label: "Leaderboard", icon: Trophy },
    { id: "certificates", label: "Certificates", icon: Award },
    {
      id: "incharge",
      label: "Incharge",
      icon: ShieldCheck,
      inchargeOnly: true,
    },
  ];

  const visibleTabs = navTabs.filter(
    (t) => !t.inchargeOnly || activeGuestOrUser.role === "incharge"
  );

  return (
    <div className="min-h-screen pb-24 lg:pb-10">
      {/* Live Urgent Alert Ticker */}
      {alerts.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white px-4 py-2 text-xs font-semibold">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 truncate">
              <AlertTriangle className="w-4 h-4 shrink-0 animate-pulse" />
              <span className="truncate">
                <strong>LIVE ALERT ({alerts[0].campus_zone}):</strong>{" "}
                {alerts[0].title} — {alerts[0].message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("alerts")}
              className="px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-[11px] font-bold shrink-0 cursor-pointer"
            >
              View All ({alerts.length})
            </button>
          </div>
        </div>
      )}

      {/* Preview / Setup Banner when .env.local keys are missing */}
      {(isPreviewMode || !mapsConfigured) && (
        <div className="bg-indigo-600/10 dark:bg-indigo-950/50 border-b border-indigo-500/20 px-4 py-2 text-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-indigo-900 dark:text-indigo-200">
            <span>
              <strong>
                {isPreviewMode ? "Interactive Preview Mode" : "Live Database Connected"}:
              </strong>{" "}
              {isPreviewMode
                ? "Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY & SUPABASE_SERVICE_ROLE_KEY in .env.local for live auth & storage."
                : "Add NEXT_PUBLIC_MAP_API_KEY in .env.local to activate live Google Maps tiles."}
            </span>
            {isPreviewMode && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px] cursor-pointer"
              >
                Switch Student / Incharge Role
              </button>
            )}
          </div>
        </div>
      )}

      {/* Top Glass Header */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-white/80 dark:bg-slate-950/80 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                CampusFind
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {campusName}
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {typeof tab.badge === "number" && tab.badge > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[10px]">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenReport("lost")}
              className="hidden sm:flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Report Lost
            </button>
            <button
              type="button"
              onClick={() => handleOpenReport("found")}
              className="hidden sm:flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Report Found
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              title="Toggle Theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer"
              >
                <span className="hidden md:inline text-slate-700 dark:text-slate-200">
                  {currentUser.full_name}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold">
                  {currentUser.role === "incharge"
                    ? "Incharge"
                    : `${currentUser.points} pts`}
                </span>
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Quick Mobile CTA */}
        <div className="flex sm:hidden gap-2">
          <button
            type="button"
            onClick={() => handleOpenReport("lost")}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" /> Report Lost
          </button>
          <button
            type="button"
            onClick={() => handleOpenReport("found")}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" /> Report Found
          </button>
        </div>

        {/* Search & Smart Filters Bar for Lost, Found, and Live Map */}
        {(activeTab === "lost" || activeTab === "found" || activeTab === "map") && (
          <div className="rounded-3xl p-4 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search items, brands, unique marks, buildings..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "all" | "active" | "returned")
                }
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="returned">Returned</option>
              </select>

              <select
                value={zoneFilter}
                onChange={(e) => setZoneFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium outline-none"
              >
                <option value="all">All Campus Zones</option>
                {CAMPUS_ZONES.map((z) => (
                  <option key={z.name} value={z.name}>
                    {z.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                  showFilters
                    ? "border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Filter className="w-3.5 h-3.5" /> Color & Time Filters
              </button>
            </div>

            {showFilters && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none"
                  >
                    <option value="all">All Categories</option>
                    {ITEM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    value={timeFilter}
                    onChange={(e) =>
                      setTimeFilter(
                        e.target.value as "all" | "24h" | "7d" | "30d"
                      )
                    }
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none"
                  >
                    <option value="all">Any Time</option>
                    <option value="24h">Last 24 Hours</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                  </select>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                    Filter by Color Swatch:
                  </p>
                  <ColorSwatchPicker
                    allowAll
                    compact
                    selectedColor={colorFilter}
                    onSelect={(swatch) =>
                      setColorFilter(swatch ? swatch.name : "all")
                    }
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Animated Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {(activeTab === "lost" || activeTab === "found") && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {activeTab === "lost"
                      ? "Lost Items Across Campus"
                      : "Found Items & @Incharge Handovers"}
                  </h2>
                  <span className="text-xs text-slate-500">
                    {filteredItems.length} item{filteredItems.length === 1 ? "" : "s"}
                  </span>
                </div>

                {filteredItems.length === 0 ? (
                  <div className="rounded-3xl p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      No matching {activeTab} items found.
                    </p>
                    <p className="text-xs text-slate-400">
                      Try clearing a filter or report a new item.
                    </p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredItems.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        onSelect={setSelectedItem}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "map" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Real-Time Campus Discovery Map
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Click any pin to inspect item details, post sightings, or claim.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                    Showing {filteredItems.length} live pins
                  </span>
                </div>
                <CampusMap
                  items={filteredItems}
                  alerts={alerts}
                  mode="discover"
                  onSelectItem={setSelectedItem}
                  heightClass="h-[520px]"
                />
              </div>
            )}

            {activeTab === "alerts" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-amber-500" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Urgent Incharge Campus Alerts ({alerts.length})
                    </h2>
                  </div>
                  {alerts.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No active campus alerts right now.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {alerts.map((a) => (
                        <div
                          key={a.id}
                          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-1"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold text-amber-700 dark:text-amber-300">
                              {a.title}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-white/70 dark:bg-slate-900/70 text-[10px] font-bold">
                              {a.campus_zone}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300">
                            {a.message}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Broadcast by {a.created_by_name} •{" "}
                            {new Date(a.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-indigo-500" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Live Notification Feed ({notifications.length})
                    </h2>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Notifications for nearby lost items, sightings & rewards appear here.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 space-y-1"
                        >
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {n.body}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {new Date(n.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "leaderboard" && (
              <LeaderboardView profile={activeGuestOrUser} leaders={leaders} />
            )}

            {activeTab === "certificates" && (
              <CertificatesView
                profile={activeGuestOrUser}
                certificates={certificates}
                campusName={campusName}
                isPreviewMode={isPreviewMode}
              />
            )}

            {activeTab === "incharge" &&
              activeGuestOrUser.role === "incharge" && (
                <InchargeConsole
                  items={items}
                  claims={claims}
                  alerts={alerts}
                  onBroadcastAlert={handleBroadcastAlert}
                  onDismissAlert={handleDismissAlert}
                  onIssueCode={handleIssueCode}
                  onVerifyHandover={handleVerifyHandover}
                  onConfirmDeskDrop={handleConfirmDeskDrop}
                  onRejectClaim={handleRejectClaim}
                  onLinkMatch={handleLinkMatch}
                />
              )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-xl bg-white/90 dark:bg-slate-950/90 border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-bold transition ${
                isActive
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Live Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-2xl border border-slate-700/40"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={fetchLiveData}
        isPreviewMode={isPreviewMode}
        onSwitchPreviewUser={(role: UserRole) => {
          const found = PREVIEW_PROFILES.find((p) => p.role === role);
          if (found) {
            setCurrentUser(found);
            if (role === "incharge") setActiveTab("incharge");
            showToast(`Switched preview role to ${found.full_name} (${role})`);
          }
        }}
      />

      {reportModalOpen && (
        <ReportItemModal
          isOpen={reportModalOpen}
          defaultType={reportDefaultType}
          onClose={() => setReportModalOpen(false)}
          isPreviewMode={isPreviewMode}
          currentUserId={activeGuestOrUser.id}
          currentUserName={activeGuestOrUser.full_name}
          currentStudentId={activeGuestOrUser.student_id}
          onCreated={(newItem) => {
            setItems((prev) => [newItem, ...prev]);
            if (newItem.tagged_incharge) {
              showToast("Found report published & @Incharge notified!");
            } else {
              showToast(
                `${newItem.type === "lost" ? "Lost" : "Found"} report published!`
              );
            }
            setActiveTab(newItem.type);
          }}
        />
      )}

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        isPreviewMode={isPreviewMode}
        previewSightings={sightings}
        onAddPreviewSighting={(s) => setSightings((prev) => [s, ...prev])}
        onAddPreviewClaim={(c) => setClaims((prev) => [c, ...prev])}
        currentUserId={activeGuestOrUser.id}
        currentUserName={activeGuestOrUser.full_name}
        currentStudentId={activeGuestOrUser.student_id}
        isAuthenticated={Boolean(currentUser)}
        onRequireAuth={() => {
          setSelectedItem(null);
          setAuthModalOpen(true);
        }}
        onToast={showToast}
      />

      <CelebrationModal
        isOpen={celebration.open}
        onClose={() => setCelebration((prev) => ({ ...prev, open: false }))}
        title={celebration.title}
        subtitle={celebration.subtitle}
        pointsAwarded={celebration.pointsAwarded}
        certificate={celebration.certificate}
        campusName={campusName}
      />
    </div>
  );
}
