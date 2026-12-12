import React, { useState, ReactNode, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { HeaderNavbar, MobileBottomNavbar, ActiveAlertItem } from "./ui/NavigationBars";
import { AppSidebar } from "./ui/AppSidebar";
import { CommandPalette } from "./ui/CommandPalette";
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
import type { LicenseStatus } from "./LicenseGuard";

interface LayoutProps {
  children: ReactNode;
}

function AppShellLayoutInner({ children }: LayoutProps) {
  const navigate = useNavigate();
  const { isRtl } = useLanguage();
  const {
    sidebarOpen,
    setSidebarOpen,
    toggleSidebar,
    commandOpen,
    setCommandOpen,
  } = useAppShell();

  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarColor, setAvatarColor] = useState(
    () => localStorage.getItem("avatarColor") || "emerald"
  );
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
  const [license, setLicense] = useState<LicenseStatus | null>(null);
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
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const fetchShellStatus = async () => {
      try {
        const [sessionsRes, licRes] = await Promise.all([
          fetch("/api/sessions"),
          fetch("/api/license/status"),
        ]);

        const sessions = sessionsRes.ok ? await sessionsRes.json() : [];
        const license: LicenseStatus | null = licRes.ok
          ? await licRes.json()
          : null;

        if (!active) return;

        const activeList = Array.isArray(sessions)
          ? sessions.filter((s: any) => !s.endTime && !s.Date_out)
          : [];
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
              void playSessionAlertSound("overdue");
              sendBrowserRequestNotification({
                title: `${stationName} Time Up!`,
                body: `${customerName}'s session has exceeded booked time.`,
              });
            }
          } else if (remainingMs <= 5 * 60 * 1000) {
            currentAlerts.push({
              id: s.id,
              stationName,
              customerName,
              type: "warning",
              remainingMinutes: Math.ceil(remainingMs / 60000),
            });
            if (isAlertsEnabled() && !alertedSessionsRef.current.has(`${s.id}-warn`)) {
              alertedSessionsRef.current.add(`${s.id}-warn`);
              void playSessionAlertSound("warning");
              sendBrowserRequestNotification({
                title: `${stationName} Ending Soon`,
                body: `${customerName} has less than 5 minutes remaining.`,
              });
            }
          }
        }
        currentAlerts.sort((a, b) => {
          const priority = (alert: ActiveAlertItem) => alert.type === "overdue" ? 0 : alert.remainingMinutes;
          return priority(a) - priority(b);
        });
        setActiveAlerts(currentAlerts);

        setActiveSessionsCount(activeList.length);
        setLicense(license);
      } catch {
        // ignore background poll errors
      }
    };

    fetchShellStatus();
    const interval = setInterval(fetchShellStatus, 10000);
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
      className="app-shell-chrome h-dvh w-full overflow-hidden flex flex-col"
    >
      <HeaderNavbar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        onToggleCommand={() => setCommandOpen((open) => !open)}
        commandOpen={commandOpen}
        themePreference={themePreference}
        onSelectTheme={setThemePreference}
        username={username}
        avatarColor={avatarColor}
        alertsEnabled={alertsEnabled}
        onToggleAlerts={toggleAlerts}
        activeAlerts={activeAlerts}
      />

      <div dir="ltr" className="flex flex-1 min-h-0 flex-col lg:flex-row gap-0 lg:gap-[10px] lg:px-[10px] lg:pb-[10px]">
        <AppSidebar
          open={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
          isAdmin={isAdmin}
          activeSessionsCount={activeSessionsCount}
          license={license}
          onLogout={handleLogout}
        />

        <main dir={isRtl ? "rtl" : "ltr"} className="app-shell-workspace flex-1 min-w-0 overflow-y-auto shell-scroll p-4 sm:p-6">
          <CommandPalette
            open={commandOpen}
            onClose={() => setCommandOpen(false)}
            isAdmin={isAdmin}
            theme={theme}
            toggleTheme={toggleTheme}
            toggleSidebar={toggleSidebar}
          />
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
