import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Archive,
  Bell,
  BellOff,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Globe,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  PanelRight,
  Sun,
  TrendingUp,
  User,
  Wrench,
} from "./Icons";
import { useLanguage } from "../../context/LanguageContext";

export interface ActiveAlertItem {
  id: number;
  stationName: string;
  customerName: string;
  type: "warning" | "overdue";
}

interface HeaderNavbarProps {
  onToggleSidebar: () => void;
  onToggleRightPanel: () => void;
  rightPanelOpen: boolean;
  theme: "dark" | "light";
  themePreference: "system" | "light" | "dark";
  onSelectTheme: (pref: "system" | "light" | "dark") => void;
  toggleTheme: () => void;
  username: string;
  isAdmin: boolean;
  avatarColor: string;
  alertsEnabled: boolean;
  onToggleAlerts: () => void;
  activeAlerts?: ActiveAlertItem[];
  onLogout: () => void;
}

const getAvatarColorClass = (color: string) => {
  switch (color) {
    case "blue":
      return "bg-blue-600";
    case "purple":
      return "bg-purple-600";
    case "amber":
      return "bg-amber-600";
    case "rose":
      return "bg-rose-600";
    case "cyan":
      return "bg-cyan-600";
    default:
      return "bg-indigo-600";
  }
};

export function HeaderNavbar({
  onToggleSidebar,
  onToggleRightPanel,
  rightPanelOpen,
  theme,
  themePreference,
  onSelectTheme,
  toggleTheme,
  username,
  isAdmin,
  avatarColor,
  alertsEnabled,
  onToggleAlerts,
  activeAlerts = [],
  onLogout,
}: HeaderNavbarProps) {
  const { language, toggleLanguage, t, isRtl } = useLanguage();
  const location = useLocation();
  const isAr = language === "ar";

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileMenuOpen && !notificationsOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
      if (
        notificationsOpen &&
        notificationsRef.current &&
        !notificationsRef.current.contains(e.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileMenuOpen(false);
        setNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileMenuOpen, notificationsOpen]);

  const getCurrentBreadcrumb = (): string => {
    switch (location.pathname) {
      case "/":
        return t("jobs");
      case "/Search":
        return t("archiveTable");
      case "/Profits":
        return t("profits");
      case "/Maintenance":
        return t("maintenanceNav");
      case "/Users":
        return isAr ? "إدارة المستخدمين" : "Users Management";
      case "/Admin":
        return t("adminMode");
      case "/Profile":
        return t("profile");
      default:
        return "";
    }
  };

  const breadcrumb = getCurrentBreadcrumb();
  const BreadcrumbSeparator = isRtl ? ChevronLeft : ChevronRight;

  return (
    <header className="app-shell-header flex items-center justify-between gap-3 px-3 sm:px-4 py-2 shrink-0 select-none">
      {/* Left: Sidebar Toggle + Brand + Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="app-shell-btn p-2 rounded-xl"
          aria-label="Toggle navigation"
          title="Toggle sidebar ([)"
        >
          <Menu className="h-5 w-5 lg:hidden" />
          <PanelLeft className="h-4 w-4 hidden lg:block" />
        </button>

        <NavLink to="/" className="flex items-center gap-2 min-w-0">
          <Gamepad2 className="h-5 w-5 text-[var(--shell-text)] shrink-0" />
          <span className="text-sm font-semibold tracking-tight truncate">
            {isAr ? "بلايستيشن لاونج" : "PlayStation Lounge"}
          </span>
        </NavLink>

        {breadcrumb && (
          <div className="hidden md:flex items-center gap-1.5 text-xs text-[var(--shell-text-muted)] min-w-0">
            <BreadcrumbSeparator className="h-3.5 w-3.5 shrink-0 opacity-60" />
            <span className="font-medium text-[var(--shell-text-secondary)] truncate">
              {breadcrumb}
            </span>
          </div>
        )}
      </div>

      {/* Right: Notifications, Language, Theme, Context Panel, Profile Menu */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Notifications Bell */}
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            data-active={notificationsOpen ? "true" : "false"}
            className="app-shell-btn relative p-2 rounded-xl"
            title={isAr ? "التنبيهات" : "Notifications"}
          >
            {alertsEnabled ? (
              <Bell className="h-4 w-4" />
            ) : (
              <BellOff className="h-4 w-4 text-[var(--shell-text-muted)]" />
            )}
            {activeAlerts.length > 0 && (
              <span className="absolute top-1 end-1 h-2 w-2 rounded-full bg-amber-400" />
            )}
          </button>

          {notificationsOpen && (
            <div className="app-shell-popover absolute end-0 mt-2 w-72 rounded-2xl p-3 z-50 space-y-2.5">
              <div className="flex items-center justify-between border-b app-shell-divider pb-2">
                <span className="text-xs font-semibold">
                  {isAr ? "تنبيهات الجلسات" : "Session Alerts"}
                </span>
                <button
                  type="button"
                  onClick={onToggleAlerts}
                  className="text-[11px] font-medium text-slate-400 hover:underline"
                >
                  {alertsEnabled
                    ? isAr
                      ? "كتم الصوت"
                      : "Mute sound"
                    : isAr
                      ? "تفعيل الصوت"
                      : "Enable sound"}
                </button>
              </div>
              {activeAlerts.length === 0 ? (
                <div className="py-4 text-center text-xs text-[var(--shell-text-muted)]">
                  {isAr ? "لا توجد تنبيهات نشطة" : "No active session alerts"}
                </div>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto shell-scroll">
                  {activeAlerts.map((a) => (
                    <div
                      key={`${a.id}-${a.type}`}
                      className={`rounded-xl px-2.5 py-2 text-xs border ${
                        a.type === "overdue"
                          ? "bg-red-500/10 border-red-500/30 text-red-300"
                          : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                      }`}
                    >
                      <div className="font-semibold">
                        {a.stationName} — {a.type === "overdue" ? "Time Up" : "5 Min Left"}
                      </div>
                      <div className="opacity-80">{a.customerName}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleRightPanel}
          data-active={rightPanelOpen ? "true" : "false"}
          className="app-shell-btn hidden xl:flex p-2 rounded-xl"
          title="Toggle live status panel (])"
        >
          <PanelRight className="h-4 w-4" />
        </button>

        {/* User Avatar Dropdown */}
        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            className="app-shell-btn flex items-center gap-2 rounded-xl p-1 pe-2"
          >
            <div
              className={`h-7 w-7 rounded-full ${getAvatarColorClass(
                avatarColor
              )} flex items-center justify-center text-xs font-bold text-white shrink-0 user-avatar-letter`}
            >
              {(username || "U").charAt(0).toUpperCase()}
            </div>
            <span className="hidden sm:inline text-xs font-medium truncate max-w-[100px]">
              {username}
            </span>
          </button>

          {profileMenuOpen && (
            <div className="app-shell-popover absolute end-0 mt-2 w-52 rounded-2xl p-2 z-50 space-y-1">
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
                onClick={() => setProfileMenuOpen(false)}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs hover:bg-[var(--shell-hover)]"
              >
                <User className="h-3.5 w-3.5" />
                <span>{t("profile")}</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  toggleLanguage();
                  setProfileMenuOpen(false);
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
                        onClick={() => {
                          onSelectTheme(opt.id);
                        }}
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
                  setProfileMenuOpen(false);
                  onLogout();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-red-500/10 transition-colors ${
                  theme === "light" ? "text-red-600" : "text-red-400"
                }`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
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
  ];

  return (
    <nav className="app-shell-mobile-nav lg:hidden fixed bottom-0 inset-x-0 z-40 border-t app-shell-divider app-shell-chrome px-2 py-1.5 flex items-center justify-around">
      {links.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium transition-colors ${
              isActive
                ? "text-[var(--shell-active-accent)]"
                : "text-[var(--shell-text-muted)]"
            }`
          }
        >
          <Icon className="h-4 w-4" />
          <span className="whitespace-nowrap">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
