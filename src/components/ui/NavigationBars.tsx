import { AppLogo } from "../../config/appConfig";
import React, { useRef, useState } from "react";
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
import type { ThemePreference } from "../../lib/theme";

export type ActiveAlertItem = {
  id: number;
  stationName: string;
  customerName: string;
} & ({ type: "overdue" } | { type: "warning"; remainingMinutes: number });

interface HeaderNavbarProps {
  sidebarOpen: boolean;
  onToggleCommand: () => void;
  commandOpen: boolean;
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
  onToggleCommand,
  commandOpen,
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

  const [openSection, setOpenSection] = useState<"alerts" | "account" | null>(null);
  const notificationsOpen = openSection === "alerts";
  const accountOpen = openSection === "account";
  const alertsButton = useRef<HTMLButtonElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const alertCount = activeAlerts.length;
  const alertLabel = isAr ? "التنبيهات" : "Notifications";
  const alertCountLabel = isAr
    ? `التنبيهات النشطة: ${formatDigits(alertCount)}`
    : `${alertCount} active ${alertCount === 1 ? "alert" : "alerts"}`;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || !openSection) return;
    setOpenSection(null);
    (accountOpen ? accountButton : alertsButton).current?.focus();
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
      <div className="flex h-14 items-center justify-between gap-2 px-2.5 sm:px-3 lg:h-[var(--shell-topbar-h)]">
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
          <button
            type="button"
            onClick={onToggleCommand}
            aria-expanded={commandOpen}
            aria-controls={commandOpen ? "shell-quick-jump" : undefined}
            className="app-shell-btn flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg sm:h-8 sm:w-8 xl:w-auto xl:px-2.5"
            aria-label={isAr ? "انتقال سريع" : "Quick jump"}
            aria-keyshortcuts="Control+K Meta+K"
          >
            <Search className="h-[18px] w-[18px]" />
            <span className="hidden text-xs font-medium xl:inline">{isAr ? "انتقال سريع" : "Quick jump"}</span>
          </button>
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
        </div>
      </div>

      {accountOpen && (
        <section
          id="shell-account-options"
          aria-label={isAr ? "خيارات الحساب" : "Account options"}
          className="flex flex-wrap items-center gap-2 border-t app-shell-divider px-3 py-2"
        >
          <Link
            to="/Profile"
            onClick={() => setOpenSection(null)}
            className="app-shell-btn inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm"
          >
            <User className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("profileTitle")}
          </Link>
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={isAr ? "التبديل إلى الإنجليزية" : "Switch to Arabic"}
            className="app-shell-btn inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm"
          >
            <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("switchLanguage")}
          </button>
          <fieldset className="flex min-w-0 flex-wrap items-center gap-1 px-2">
            <legend className="sr-only">{isAr ? "المظهر" : "Theme"}</legend>
            <span aria-hidden="true" className="me-1 text-sm text-[var(--shell-text-muted)]">{isAr ? "المظهر" : "Theme"}</span>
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
                className="app-shell-btn min-h-9 rounded-lg px-2 text-sm"
              >
                {label}
              </button>
            ))}
          </fieldset>
        </section>
      )}

      <span role="status" className="sr-only">{alertCountLabel}</span>

      {notificationsOpen && (
        <section
          id="shell-session-alerts"
          aria-labelledby="shell-session-alerts-title"
          className="space-y-2 border-t app-shell-divider bg-[var(--shell-elevated)] px-3 py-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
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
                {isAr ? "صوت التنبيهات" : "Alert sound"}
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
          {alertCount === 0 ? (
            <p className="flex items-center gap-2 rounded-lg border app-shell-divider px-3 py-2 text-sm text-[var(--shell-text-muted)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {isAr ? "لا توجد تنبيهات نشطة" : "No active session alerts"}
            </p>
          ) : (
            <ul className="grid max-h-[22dvh] gap-2 overflow-y-auto shell-scroll sm:grid-cols-2 lg:grid-cols-3">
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
