import React, { useState, ReactNode, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { HeaderNavbar, MobileBottomNavbar, ActiveAlertItem } from "./ui/NavigationBars";
import { AppSidebar } from "./ui/AppSidebar";
import { RightContextPanel, ShellStationSummary } from "./ui/RightContextPanel";
import { CommandPalette } from "./ui/CommandPalette";
import { AppShellProvider, useAppShell } from "../context/AppShellContext";
import { useLanguage } from "../context/LanguageContext";
import { Bell, X } from "./ui/Icons";
import {
  isAlertsEnabled,
  setAlertsEnabledStorage,
  unlockNotificationAudio,
  playNewRequestSound,
  sendBrowserRequestNotification,
} from "../lib/requestNotifier";
import {
  applyThemePreference,
  getThemePreference,
  resolveTheme,
  setThemePreference,
  subscribeThemeUpdates,
} from "../lib/theme";
import type { LicenseStatus } from "./LicenseGuard";

interface SessionToastInfo {
  id: number;
  stationName: string;
  customerName: string;
  type: "warning" | "overdue";
}

interface LayoutProps {
  children: ReactNode;
}

const DEFAULT_SUMMARY: ShellStationSummary = {
  totalStations: 0,
  activeSessions: 0,
  maintenanceCount: 0,
  license: null,
};

function AppShellLayoutInner({ children }: LayoutProps) {
  const navigate = useNavigate();
  const { isRtl } = useLanguage();
  const {
    sidebarOpen,
    setSidebarOpen,
    toggleSidebar,
    rightPanelOpen,
    toggleRightPanel,
    commandOpen,
    setCommandOpen,
  } = useAppShell();

  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarColor, setAvatarColor] = useState(
    () => localStorage.getItem("avatarColor") || "emerald"
  );
  const [summary, setSummary] = useState<ShellStationSummary>(DEFAULT_SUMMARY);
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() => isAlertsEnabled());
  const [activeAlerts, setActiveAlerts] = useState<ActiveAlertItem[]>([]);
  const [sessionToast, setSessionToast] = useState<SessionToastInfo | null>(null);
  const alertedSessionsRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    applyThemePreference()
  );
  const [themePreference, setThemePreferenceState] = useState<"system" | "light" | "dark">(() =>
    getThemePreference()
  );

  const handleSelectTheme = (pref: "system" | "light" | "dark") => {
    setThemePreferenceState(pref);
    setTheme(setThemePreference(pref));
  };

  const toggleTheme = () => {
    const next: "dark" | "light" =
      resolveTheme(getThemePreference()) === "dark" ? "light" : "dark";
    handleSelectTheme(next);
  };

  const toggleAlerts = () => {
    setAlertsEnabled((prev) => {
      const next = !prev;
      setAlertsEnabledStorage(next);
      return next;
    });
  };

  const loadProfile = () => {
    setUsername(localStorage.getItem("username") || "User");
    setIsAdmin(localStorage.getItem("isAdmin") === "true");
    setAvatarColor(localStorage.getItem("avatarColor") || "emerald");
  };

  useEffect(() => {
    loadProfile();
    const unsubTheme = subscribeThemeUpdates(() => {
      setTheme(applyThemePreference(getThemePreference()));
    });
    window.addEventListener("profile-updated", loadProfile);
    return () => {
      unsubTheme();
      window.removeEventListener("profile-updated", loadProfile);
    };
  }, []);

  useEffect(() => {
    const unlock = () => unlockNotificationAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const fetchSummary = async () => {
      try {
        const [stationsRes, sessionsRes, maintRes, licRes] = await Promise.all([
          fetch("/api/stations"),
          fetch("/api/sessions"),
          fetch("/api/maintenance"),
          fetch("/api/license/status"),
        ]);

        const stations = stationsRes.ok ? await stationsRes.json() : [];
        const sessions = sessionsRes.ok ? await sessionsRes.json() : [];
        const maint = maintRes.ok ? await maintRes.json() : [];
        const license: LicenseStatus | null = licRes.ok
          ? await licRes.json()
          : null;

        if (!active) return;

        const activeList = Array.isArray(sessions)
          ? sessions.filter((s: any) => !s.endTime && !s.Date_out)
          : [];
        const activeSessions = activeList.length;
        const maintenanceCount = Array.isArray(maint)
          ? maint.filter((m: any) => m.status === "Under Maintenance").length
          : 0;

        // Check for sessions <= 5 min remaining or overdue
        const currentAlerts: ActiveAlertItem[] = [];
        const now = Date.now();
        for (const s of activeList) {
          const startStr = s.startTime || s.Date_in;
          const bookedHours = Number(s.gameType || s.ModelName || 0);
          if (!startStr || !bookedHours) continue;
          const endMs = new Date(startStr).getTime() + bookedHours * 3600 * 1000;
          const remainingMs = endMs - now;
          const stationName = s.stationName || s.VendorName || "Station";
          const customerName = s.customerName || s.CustomerName || "Guest";

          if (remainingMs <= 0) {
            currentAlerts.push({ id: s.id, stationName, customerName, type: "overdue" });
            if (isAlertsEnabled() && !alertedSessionsRef.current.has(`${s.id}-overdue`)) {
              alertedSessionsRef.current.add(`${s.id}-overdue`);
              void playNewRequestSound();
              setSessionToast({ id: s.id, stationName, customerName, type: "overdue" });
              sendBrowserRequestNotification({
                title: `${stationName} Time Up!`,
                body: `${customerName}'s session has exceeded booked time.`,
              });
              if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
              toastTimerRef.current = window.setTimeout(() => setSessionToast(null), 6000);
            }
          } else if (remainingMs <= 5 * 60 * 1000) {
            currentAlerts.push({ id: s.id, stationName, customerName, type: "warning" });
            if (isAlertsEnabled() && !alertedSessionsRef.current.has(`${s.id}-warn`)) {
              alertedSessionsRef.current.add(`${s.id}-warn`);
              void playNewRequestSound();
              setSessionToast({ id: s.id, stationName, customerName, type: "warning" });
              sendBrowserRequestNotification({
                title: `${stationName} Ending Soon`,
                body: `${customerName} has less than 5 minutes remaining.`,
              });
              if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
              toastTimerRef.current = window.setTimeout(() => setSessionToast(null), 6000);
            }
          }
        }
        setActiveAlerts(currentAlerts);

        setSummary({
          totalStations: Array.isArray(stations) ? stations.length : 0,
          activeSessions,
          maintenanceCount,
          license,
        });
      } catch {
        // ignore background poll errors
      }
    };

    fetchSummary();
    const interval = setInterval(fetchSummary, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    const sessionId = localStorage.getItem("sessionId");
    if (sessionId) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
      } catch {
        // ignore logout error
      }
    }
    localStorage.removeItem("sessionId");
    localStorage.removeItem("user_id");
    localStorage.removeItem("username");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("email");
    navigate("/login");
  };

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="app-shell-chrome h-screen w-full overflow-hidden flex flex-col"
    >
      <HeaderNavbar
        onToggleSidebar={toggleSidebar}
        onToggleRightPanel={toggleRightPanel}
        rightPanelOpen={rightPanelOpen}
        theme={theme}
        themePreference={themePreference}
        onSelectTheme={handleSelectTheme}
        toggleTheme={toggleTheme}
        username={username}
        isAdmin={isAdmin}
        avatarColor={avatarColor}
        alertsEnabled={alertsEnabled}
        onToggleAlerts={toggleAlerts}
        activeAlerts={activeAlerts}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-h-0 flex gap-[10px] px-0 lg:px-[10px] pb-0 lg:pb-[10px]">
        <AppSidebar
          open={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
          onToggleCollapse={toggleSidebar}
          username={username}
          isAdmin={isAdmin}
          avatarColor={avatarColor}
          activeSessionsCount={summary.activeSessions}
          onLogout={handleLogout}
        />

        <main className="app-shell-workspace flex-1 min-w-0 overflow-y-auto shell-scroll p-4 sm:p-6 pb-20 lg:pb-6">
          {children}
        </main>

        <RightContextPanel
          open={rightPanelOpen}
          onClose={toggleRightPanel}
          summary={summary}
        />
      </div>

      <MobileBottomNavbar />

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        isAdmin={isAdmin}
        theme={theme}
        toggleTheme={toggleTheme}
        toggleSidebar={toggleSidebar}
        toggleRightPanel={toggleRightPanel}
      />

      <AnimatePresence>
        {sessionToast && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            className={`fixed top-16 end-4 z-50 flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${
              sessionToast.type === "overdue"
                ? "bg-red-950/95 border-red-500/40 text-red-100"
                : "bg-amber-950/95 border-amber-500/40 text-amber-100"
            }`}
          >
            <Bell className="h-5 w-5 shrink-0 animate-bounce" />
            <div className="text-xs">
              <div className="font-semibold">
                {sessionToast.stationName} —{" "}
                {sessionToast.type === "overdue" ? "Time Up!" : "5 Min Remaining"}
              </div>
              <div className="opacity-80">{sessionToast.customerName}</div>
            </div>
            <button
              type="button"
              onClick={() => setSessionToast(null)}
              className="p-1 rounded-lg hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Layout({ children }: LayoutProps) {
  return (
    <AppShellProvider>
      <AppShellLayoutInner>{children}</AppShellLayoutInner>
    </AppShellProvider>
  );
}

export default Layout;
