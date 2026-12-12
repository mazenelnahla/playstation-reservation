import React, { useState, ReactNode, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { HeaderNavbar, MobileBottomNavbar, ActiveAlertItem } from "./ui/NavigationBars";
import { AppSidebar } from "./ui/AppSidebar";
import { AppShellProvider, useAppShell } from "../context/AppShellContext";
import { useLanguage } from "../context/LanguageContext";
import {
  isAlertsEnabled,
  setAlertsEnabledStorage,
  unlockNotificationAudio,
  playSessionAlertSound,
  useAlertSoundsEnabled,
  sendBrowserRequestNotification,
} from "../lib/requestNotifier";
import {
  applyThemePreference,
  getThemePreference,
  resolveTheme,
  setThemePreference,
  subscribeThemeUpdates,
} from "../lib/theme";

interface LayoutProps {
  children: ReactNode;
}

function AppShellLayoutInner({ children }: LayoutProps) {
  const navigate = useNavigate();
  const { isRtl, formatDigits } = useLanguage();
  const {
    sidebarOpen,
    setSidebarOpen,
    toggleSidebar,
  } = useAppShell();

  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarColor, setAvatarColor] = useState(
    () => localStorage.getItem("avatarColor") || "emerald"
  );
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
  const alertsEnabled = useAlertSoundsEnabled();
  const [activeAlerts, setActiveAlerts] = useState<ActiveAlertItem[]>([]);
  const alertedSessionsRef = useRef<Set<string>>(new Set());
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    applyThemePreference()
  );

  const [themePreference, setThemePreferenceState] = useState(getThemePreference);

  const toggleTheme = () => {
    const next: "dark" | "light" =
      resolveTheme(getThemePreference()) === "dark" ? "light" : "dark";
    setThemePreference(next);
  };

  const toggleAlerts = () => {
    setAlertsEnabledStorage(!isAlertsEnabled());
  };

  const loadProfile = () => {
    setUsername(localStorage.getItem("username") || "User");
    setIsAdmin(localStorage.getItem("isAdmin") === "true");
    setAvatarColor(localStorage.getItem("avatarColor") || "emerald");
  };

  useEffect(() => {
    loadProfile();
    const unsubTheme = subscribeThemeUpdates(() => {
      const preference = getThemePreference();
      setThemePreferenceState(preference);
      setTheme(applyThemePreference(preference));
    });
    window.addEventListener("profile-updated", loadProfile);
    return () => {
      unsubTheme();
      window.removeEventListener("profile-updated", loadProfile);
    };
  }, []);

  useEffect(() => {
    const unlock = () => unlockNotificationAudio();
    window.addEventListener("click", unlock, true);
    window.addEventListener("keydown", unlock, true);
    return () => {
      window.removeEventListener("click", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
  }, []);

  useEffect(() => {
    let controller: AbortController | undefined;
    let sessions: import("../DataHandle/storage").SessionRecord[] = [];

    const updateAlerts = () => {
      const now = Date.now();
      const alerts: ActiveAlertItem[] = [];
      const currentKeys = new Set<string>();
      let nativeSound = false;
      let sound: ActiveAlertItem["type"] | undefined;
      for (const session of sessions) {
        const start = Date.parse(session.startTime || session.Date_in || "");
        const hours = Number(session.gameType || session.ModelName);
        const remaining = start + hours * 3600000 - now;
        if (!Number.isFinite(remaining) || hours <= 0 || remaining > 300000) continue;
        const stationName = session.stationName || session.VendorName || (isRtl ? "جهاز" : "Station");
        const customerName = session.customerName || session.CustomerName || (isRtl ? "ضيف" : "Guest");
        const details = { id: session.id, stationName, customerName };
        const minutes = Math.ceil(remaining / 60000);
        const alert: ActiveAlertItem = remaining <= 0
          ? { ...details, type: "overdue" }
          : { ...details, type: "warning", remainingMinutes: minutes };
        alerts.push(alert);
        const key = `${session.id}-${start}-${hours}-${alert.type}`;
        currentKeys.add(key);
        if (alertedSessionsRef.current.has(key)) continue;
        if (sound !== "overdue") sound = alert.type;
        const message = alert.type === "overdue"
          ? (isRtl ? "انتهى الوقت" : "Time up")
          : (isRtl ? `الوقت المتبقي بالدقائق: ${formatDigits(minutes)}` : `${minutes} min left`);
        const sounded = sendBrowserRequestNotification({
          title: stationName,
          body: `${customerName} · ${message}`,
          allowSound: !nativeSound,
        });
        if (sounded) nativeSound = true;
      }
      alertedSessionsRef.current = currentKeys;
      if (sound && !nativeSound && isAlertsEnabled()) void playSessionAlertSound(sound);
      const priority = (alert: ActiveAlertItem) => alert.type === "overdue" ? 0 : alert.remainingMinutes;
      setActiveAlerts(alerts.sort((a, b) => priority(a) - priority(b)));
    };

    const refresh = async () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const response = await fetch("/api/sessions", { signal });
        if (!response.ok) return;
        const data = await response.json();
        if (signal.aborted || !Array.isArray(data)) return;
        sessions = data.filter((s) => !s.endTime && !s.Date_out);
        setActiveSessionsCount(sessions.length);
        updateAlerts();
      } catch {
        // Retain the last successful snapshot while offline.
      }
    };

    void refresh();
    const poll = window.setInterval(refresh, 10000);
    const clock = window.setInterval(() => {
      if (sessions.length) updateAlerts();
    }, 1000);
    window.addEventListener("sessions-changed", refresh);
    return () => {
      controller?.abort();
      window.clearInterval(poll);
      window.clearInterval(clock);
      window.removeEventListener("sessions-changed", refresh);
    };
  }, [isRtl, formatDigits]);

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
      className="app-shell-chrome h-dvh w-full overflow-hidden flex flex-col"
    >
      <HeaderNavbar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        isAdmin={isAdmin}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
        themePreference={themePreference}
        onSelectTheme={setThemePreference}
        username={username}
        avatarColor={avatarColor}
        alertsEnabled={alertsEnabled}
        onToggleAlerts={toggleAlerts}
        activeAlerts={activeAlerts}
      />

      <div className="flex flex-1 min-h-0 flex-col lg:flex-row gap-0 lg:gap-[10px] lg:px-[10px] lg:pb-[10px]">
        <AppSidebar
          open={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
          isAdmin={isAdmin}
          activeSessionsCount={activeSessionsCount}
          onLogout={handleLogout}
        />

        <main dir={isRtl ? "rtl" : "ltr"} className="app-shell-workspace flex-1 min-w-0 overflow-y-auto shell-scroll p-4 sm:p-6">
          {children}
        </main>
      </div>

      <MobileBottomNavbar />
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
