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

const navbarPopover = "app-shell-popover absolute end-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl p-2 space-y-1";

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
    if (!openSection || openSection === "search") return;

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
              aria-haspopup="dialog"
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
                triggerRef={searchButton}
                onClose={() => setOpenSection(null)}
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
                className={`${navbarPopover} w-[min(21rem,calc(100vw-4.5rem))]`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-b app-shell-divider px-2.5 py-2">
                  <h2 id="shell-session-alerts-title" className="flex items-center gap-2 text-xs font-semibold">
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAr ? "تنبيهات الجلسات" : "Session alerts"}
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleAlerts}
                      aria-pressed={alertsEnabled}
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-xl px-2 text-xs hover:bg-[var(--shell-hover)]"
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
                      className="grid h-8 w-8 place-items-center rounded-xl hover:bg-[var(--shell-hover)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {permission === "default" && (
                  <button
                    type="button"
                    className="w-full rounded-xl px-2.5 py-2 text-start text-xs hover:bg-[var(--shell-hover)]"
                    onClick={async () => {
                      const result = await requestBrowserNotificationPermission();
                      if (result !== "unsupported") setPermission(result);
                    }}
                  >
                    {isAr ? "تفعيل إشعارات المتصفح" : "Enable browser notifications"}
                  </button>
                )}
                {permission === "denied" && (
                  <p className="px-2.5 py-2 text-[11px] text-[var(--shell-text-muted)]">
                    {isAr ? "الإشعارات محظورة في إعدادات المتصفح" : "Notifications are blocked in browser settings."}
                  </p>
                )}
                {alertCount === 0 ? (
                  <p className="flex items-center gap-2.5 px-2.5 py-2 text-xs status-success">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {isAr ? "لا توجد تنبيهات نشطة" : "No active session alerts"}
                  </p>
                ) : (
                  <ul className="grid grid-cols-1 max-h-[min(20rem,50dvh)] gap-1 overflow-y-auto overscroll-contain shell-scroll">
                    {activeAlerts.map((alert) => (
                      <li
                        key={`${alert.id}-${alert.type}`}
                        className={`flex min-w-0 gap-2.5 rounded-xl px-2.5 py-2 ${alert.type === "overdue"
                          ? "bg-red-500/10 text-red-300 light:text-red-800"
                          : "bg-amber-500/10 text-amber-300 light:text-amber-900"}`}
                      >
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                            <p className="min-w-0 break-words text-xs font-semibold text-[var(--shell-text)]">{alert.stationName}</p>
                            <p className="text-[11px] font-semibold">
                              {alert.type === "overdue"
                                ? (isAr ? "انتهى الوقت" : "Time up")
                                : (isAr
                                  ? `الوقت المتبقي بالدقائق: ${formatDigits(alert.remainingMinutes)}`
                                  : `${alert.remainingMinutes} min left`)}
                            </p>
                          </div>
                          <p className="break-words text-[11px] text-[var(--shell-text-muted)]">{alert.customerName}</p>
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
              aria-label={isAr ? "قائمة الحساب" : "Account menu"}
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
                aria-label={isAr ? "قائمة الحساب" : "Account menu"}
                className={`${navbarPopover} w-52`}
              >
                <div className="px-2.5 py-2 border-b app-shell-divider">
                  <div className="text-xs font-semibold truncate">{username}</div>
                  <div className="text-[11px] text-[var(--shell-text-muted)]">
                    {isAdmin
                      ? isAr
                        ? "مدير النظام"
                        : "Administrator"
                      : isAr
                        ? "موظف"
                        : "Staff"}
                  </div>
                </div>

                <Link
                  to="/Profile"
                  onClick={() => setOpenSection(null)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs hover:bg-[var(--shell-hover)]"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>{t("profile")}</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    toggleLanguage();
                    setOpenSection(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs hover:bg-[var(--shell-hover)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Globe className="h-3.5 w-3.5" />
                    <span>{isAr ? "اللغة" : "Language"}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--shell-text-muted)]">
                    {isAr ? "EN" : "AR"}
                  </span>
                </button>

                <div className="px-2.5 py-2 space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--shell-text-muted)]">
                    {isAr ? "المظهر" : "Theme"}
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/20 light:bg-slate-200/70 p-1">
                    {(
                      [
                        { id: "system", label: isAr ? "النظام" : "System" },
                        { id: "light", label: isAr ? "فاتح" : "Light" },
                        { id: "dark", label: isAr ? "داكن" : "Dark" },
                      ] as const
                    ).map((opt) => {
                      const active = themePreference === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onSelectTheme(opt.id)}
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                            active
                              ? "bg-indigo-600 text-white"
                              : "text-[var(--shell-text-muted)] hover:bg-[var(--shell-hover)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpenSection(null);
                    onLogout();
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-red-500/10 transition-colors ${
                    theme === "light" ? "text-red-600" : "text-red-400"
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>
                </button>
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
