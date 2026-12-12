import { requestBrowserNotificationPermission } from "../../lib/requestNotifier";
import { AppLogo } from "../../config/appConfig";
import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Globe,
  LogOut,
  Menu,
  PanelLeft,
  Search,
  TrendingUp,
  User,
  Wrench,
  X,
} from "./Icons";
import { useLanguage } from "../../context/LanguageContext";
import { getAvatarColorClass } from "../../lib/avatarColors";
import type { ResolvedTheme, ThemePreference } from "../../lib/theme";
import { CommandPalette } from "./CommandPalette";

export type ActiveAlertItem = {
  id: number;
  stationName: string;
  customerName: string;
} & ({ type: "overdue" } | { type: "warning"; remainingMinutes: number });

interface HeaderNavbarProps {
  sidebarOpen: boolean;
  isAdmin: boolean;
  theme: ResolvedTheme;
  onToggleTheme: () => void;
  onLogout: () => void;
  onToggleSidebar: () => void;
  themePreference: ThemePreference;
  onSelectTheme: (preference: ThemePreference) => void;
  username: string;
  avatarColor: string;
  alertsEnabled: boolean;
  onToggleAlerts: () => void;
  activeAlerts?: ActiveAlertItem[];
}

export function HeaderNavbar({
  sidebarOpen,
  isAdmin,
  theme,
  onToggleTheme,
  onLogout,
  onToggleSidebar,
  themePreference,
  onSelectTheme,
  username,
  avatarColor,
  alertsEnabled,
  onToggleAlerts,
  activeAlerts = [],
}: HeaderNavbarProps) {
  const { language, toggleLanguage, t, isRtl, formatDigits } = useLanguage();
  const location = useLocation();
  const isAr = language === "ar";

  const [openSection, setOpenSection] = useState<"search" | "alerts" | "account" | null>(null);
  const commandOpen = openSection === "search";
  const [permission, setPermission] = useState(() =>
    !window.desktopAlerts && "Notification" in window ? Notification.permission : undefined
  );
  const notificationsOpen = openSection === "alerts";
  const accountOpen = openSection === "account";
  const searchButton = useRef<HTMLButtonElement>(null);
  const alertsButton = useRef<HTMLButtonElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const bubbleRef = useRef<HTMLElement>(null);
  const activeTrigger = accountOpen ? accountButton : notificationsOpen ? alertsButton : searchButton;
  const alertCount = activeAlerts.length;
  const alertLabel = isAr ? "التنبيهات" : "Notifications";
  const alertCountLabel = isAr
    ? `التنبيهات النشطة: ${formatDigits(alertCount)}`
    : `${alertCount} active ${alertCount === 1 ? "alert" : "alerts"}`;

  useEffect(() => {
    if (!openSection) return;

    const dismissOutside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && !activeTrigger.current?.contains(target) && !bubbleRef.current?.contains(target)) {
        setOpenSection(null);
      }
    };

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
    };
  }, [openSection, activeTrigger]);

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (event.repeat) return;
      setOpenSection(commandOpen ? null : "search");
      if (commandOpen) searchButton.current?.focus();
    };

    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, [commandOpen]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || !openSection) return;
    event.preventDefault();
    setOpenSection(null);
    activeTrigger.current?.focus();
  };

  const getCurrentBreadcrumb = (): string => {
    switch (location.pathname.toLowerCase().replace(/\/$/, "") || "/") {
      case "/":
        return t("jobs");
      case "/reports":
        return isAr ? "المالية والأرشيف" : "Finance & History";
      case "/maintenance":
        return t("maintenanceNav");
      case "/users":
        return isAr ? "إدارة المستخدمين" : "Users Management";
      case "/admin":
        return t("adminMode");
      case "/profile":
        return t("profile");
      default:
        return "";
    }
  };

  const breadcrumb = getCurrentBreadcrumb();
  const BreadcrumbSeparator = isRtl ? ChevronLeft : ChevronRight;

  return (
    <header onKeyDown={handleKeyDown} className="app-shell-header w-full shrink-0 select-none pt-[env(safe-area-inset-top)]">
      <div className={`flex h-14 items-center justify-between gap-2 px-2.5 sm:px-3 lg:h-[var(--shell-topbar-h)] ${
        sidebarOpen ? "" : "lg:ps-[calc(10px_+_var(--shell-sidebar-collapsed-w)/2_-_1rem)]"
      }`}>
        {/* Left: Sidebar Toggle + Brand + Breadcrumb */}
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="app-shell-btn grid h-10 w-10 shrink-0 place-items-center rounded-lg lg:h-8 lg:w-8"
            aria-label={isAr ? "تبديل القائمة" : "Toggle navigation"}
            aria-expanded={sidebarOpen}
            title={isAr ? "تبديل القائمة" : "Toggle navigation ([)"}
          >
            <Menu className="h-5 w-5 lg:hidden" />
            <PanelLeft className="h-4 w-4 hidden lg:block" />
          </button>

          <NavLink to="/" className="flex items-center gap-2 min-w-0">
            <AppLogo className="h-5 w-5 shrink-0" iconClassName="h-5 w-5 text-[var(--shell-text)]" />
            <span className="text-sm font-semibold tracking-tight truncate">
              {t("appName")}
            </span>
          </NavLink>

          {breadcrumb && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[var(--shell-text-muted)] min-w-0">
              <BreadcrumbSeparator className="h-3.5 w-3.5 shrink-0 opacity-60 light:opacity-100" />
              <span className="font-medium text-[var(--shell-text-secondary)] truncate">
                {breadcrumb}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              ref={searchButton}
              onClick={() => setOpenSection(commandOpen ? null : "search")}
              data-active={commandOpen}
              aria-expanded={commandOpen}
              aria-controls={commandOpen ? "shell-quick-jump" : undefined}
              className="app-shell-btn flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg sm:h-8 sm:w-8 xl:w-auto xl:px-2.5"
              aria-label={isAr ? "انتقال سريع" : "Quick jump"}
              aria-keyshortcuts="Control+K Meta+K"
            >
              <Search className="h-[18px] w-[18px]" />
              <span className="hidden text-xs font-medium xl:inline">{isAr ? "انتقال سريع" : "Quick jump"}</span>
            </button>
            {commandOpen && (
              <CommandPalette
                sectionRef={bubbleRef}
                onClose={() => {
                  setOpenSection(null);
                  searchButton.current?.focus();
                }}
                isAdmin={isAdmin}
                theme={theme}
                toggleTheme={onToggleTheme}
                toggleSidebar={onToggleSidebar}
              />
            )}
          </div>
          <div className="relative">
            <button
              type="button"
              ref={alertsButton}
              onClick={() => setOpenSection(notificationsOpen ? null : "alerts")}
              data-active={notificationsOpen ? "true" : "false"}
              className="app-shell-btn relative grid h-9 w-9 place-items-center rounded-lg sm:h-8 sm:w-8"
              aria-label={alertCount > 0 ? `${alertLabel} · ${alertCountLabel}` : alertLabel}
              aria-expanded={notificationsOpen}
              aria-controls={notificationsOpen ? "shell-session-alerts" : undefined}
            >
              {alertsEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
              {alertCount > 0 && (
                <span aria-hidden="true" className="absolute end-0 top-0 min-w-4 rounded-full bg-amber-300 px-0.5 text-center text-[10px] font-bold leading-4 text-amber-950">
                  {formatDigits(alertCount > 99 ? "99+" : alertCount)}
                </span>
              )}
            </button>
            {notificationsOpen && (
              <section
                ref={bubbleRef}
                id="shell-session-alerts"
                aria-labelledby="shell-session-alerts-title"
                className="app-shell-navbar-bubble w-[min(22rem,calc(100vw-4.5rem))] space-y-2.5 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-b app-shell-divider pb-2">
                  <h2 id="shell-session-alerts-title" className="flex items-center gap-2 text-sm font-semibold">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    {isAr ? "تنبيهات الجلسات" : "Session alerts"}
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleAlerts}
                      aria-pressed={alertsEnabled}
                      className="app-shell-btn inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs"
                    >
                      {alertsEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                      {alertsEnabled ? (isAr ? "الصوت مفعّل" : "Sound on") : (isAr ? "الصوت مكتوم" : "Muted")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenSection(null);
                        alertsButton.current?.focus();
                      }}
                      aria-label={isAr ? "إغلاق التنبيهات" : "Close notifications"}
                      className="app-shell-btn grid h-8 w-8 place-items-center rounded-lg"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {permission === "default" && (
                  <button
                    type="button"
                    className="app-shell-btn w-full rounded-lg p-2 text-start text-xs"
                    onClick={async () => {
                      const result = await requestBrowserNotificationPermission();
                      if (result !== "unsupported") setPermission(result);
                    }}
                  >
                    {isAr ? "تفعيل إشعارات المتصفح" : "Enable browser notifications"}
                  </button>
                )}
                {permission === "denied" && (
                  <p className="text-xs text-[var(--shell-text-muted)]">
                    {isAr ? "الإشعارات محظورة في إعدادات المتصفح" : "Notifications are blocked in browser settings."}
                  </p>
                )}
                {alertCount === 0 ? (
                  <p className="flex items-center gap-2 rounded-lg border app-shell-divider px-3 py-2 text-sm text-[var(--shell-text-muted)]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {isAr ? "لا توجد تنبيهات نشطة" : "No active session alerts"}
                  </p>
                ) : (
                  <ul className="grid max-h-[min(20rem,50dvh)] gap-2 overflow-y-auto overscroll-contain shell-scroll">
                    {activeAlerts.map((alert) => (
                      <li
                        key={`${alert.id}-${alert.type}`}
                        className={`flex min-w-0 gap-2 rounded-lg border p-2.5 ${alert.type === "overdue"
                          ? "border-red-500/30 bg-red-500/10 text-red-300 light:text-red-800"
                          : "border-amber-500/30 bg-amber-500/10 text-amber-300 light:text-amber-900"}`}
                      >
                        <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                            <p className="break-words text-sm font-semibold text-[var(--shell-text)]">{alert.stationName}</p>
                            <p className="shrink-0 text-xs font-semibold">
                              {alert.type === "overdue"
                                ? (isAr ? "انتهى الوقت" : "Time up")
                                : (isAr
                                  ? `الوقت المتبقي بالدقائق: ${formatDigits(alert.remainingMinutes)}`
                                  : `${alert.remainingMinutes} min left`)}
                            </p>
                          </div>
                          <p className="break-words text-xs text-[var(--shell-text-secondary)]">{alert.customerName}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              ref={accountButton}
              onClick={() => setOpenSection(accountOpen ? null : "account")}
              data-active={accountOpen}
              className="app-shell-btn flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg sm:h-8 sm:w-auto sm:px-2"
              aria-label={isAr ? "خيارات الحساب" : "Account options"}
              aria-expanded={accountOpen}
              aria-controls={accountOpen ? "shell-account-options" : undefined}
            >
              <span className={`user-avatar-letter flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white sm:h-6 sm:w-6 ${getAvatarColorClass(avatarColor)}`}>
                {(username || "U").charAt(0).toUpperCase()}
              </span>
              <span className="hidden max-w-[100px] truncate text-xs font-medium sm:inline">{username}</span>
            </button>
            {accountOpen && (
              <section
                ref={bubbleRef}
                id="shell-account-options"
                aria-label={isAr ? "خيارات الحساب" : "Account options"}
                className="app-shell-navbar-bubble w-[min(16rem,calc(100vw-1.25rem))] space-y-1 p-2"
              >
                <Link
                  to="/Profile"
                  onClick={() => setOpenSection(null)}
                  className="app-shell-btn flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-start text-sm"
                >
                  <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("profileTitle")}
                </Link>
                <button
                  type="button"
                  onClick={toggleLanguage}
                  aria-label={isAr ? "التبديل إلى الإنجليزية" : "Switch to Arabic"}
                  className="app-shell-btn flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-start text-sm"
                >
                  <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("switchLanguage")}
                </button>
                <fieldset className="mt-1 min-w-0 space-y-1.5 border-t app-shell-divider px-2.5 pt-2 pb-1">
                  <legend className="sr-only">{isAr ? "المظهر" : "Theme"}</legend>
                  <span aria-hidden="true" className="text-xs font-medium text-[var(--shell-text-muted)]">{isAr ? "المظهر" : "Theme"}</span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--shell-workspace)] p-1">
                    {([
                      { value: "system", label: isAr ? "النظام" : "System" },
                      { value: "light", label: isAr ? "فاتح" : "Light" },
                      { value: "dark", label: isAr ? "داكن" : "Dark" },
                    ] as const).map(({ value, label }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => onSelectTheme(value)}
                        aria-pressed={themePreference === value}
                        data-active={themePreference === value}
                        className="app-shell-btn min-h-8 rounded-md px-1 text-xs"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="border-t app-shell-divider pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenSection(null);
                      onLogout();
                    }}
                    className="app-shell-btn app-shell-sign-out flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-start text-sm"
                  >
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {isAr ? "تسجيل الخروج" : "Sign Out"}
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      <span role="status" className="sr-only">{alertCountLabel}</span>
    </header>
  );
}

export function MobileBottomNavbar() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const links = [
    { to: "/", label: isAr ? "الأجهزة" : "Stations", Icon: Gamepad2, end: true },
    { to: "/Reports", label: isAr ? "المالية" : "Reports", Icon: TrendingUp },
    { to: "/Maintenance", label: isAr ? "الصيانة" : "Repair", Icon: Wrench },
    { to: "/Profile", label: isAr ? "حسابي" : "Profile", Icon: User },
  ];

  return (
    <nav aria-label={isAr ? "التنقل السريع" : "Quick navigation"} className="app-shell-nav app-shell-mobile-nav grid shrink-0 grid-cols-4 items-stretch gap-0.5 px-1.5 pt-1.5 select-none lg:hidden">
      {links.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className="app-shell-mobile-link flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11.5px] leading-tight font-medium transition-colors"
        >
          <Icon className="h-5 w-5 shrink-0" />
          <span className="max-w-full truncate">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
