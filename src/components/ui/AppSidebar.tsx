import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Archive,
  Gamepad2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  TrendingUp,
  User,
  Users,
  Wrench,
  X,
} from "./Icons";
import { useLanguage } from "../../context/LanguageContext";

interface AppSidebarProps {
  open: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  username: string;
  isAdmin: boolean;
  avatarColor: string;
  activeSessionsCount?: number;
  onLogout: () => void;
}

const getAvatarGradient = (color: string) => {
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
      return "bg-emerald-600";
  }
};

export function AppSidebar({
  open,
  onCloseMobile,
  onToggleCollapse,
  username,
  isAdmin,
  avatarColor,
  activeSessionsCount = 0,
  onLogout,
}: AppSidebarProps) {
  const { language, isRtl, t } = useLanguage();
  const navigate = useNavigate();
  const isAr = language === "ar";

  const mainLinks = [
    {
      to: "/",
      label: t("jobs"),
      Icon: Gamepad2,
      badge: activeSessionsCount > 0 ? activeSessionsCount : undefined,
      end: true,
    },
    {
      to: "/Search",
      label: t("archiveTable"),
      Icon: Archive,
    },
    {
      to: "/Profits",
      label: t("profits"),
      Icon: TrendingUp,
    },
    {
      to: "/Maintenance",
      label: t("maintenanceNav"),
      Icon: Wrench,
    },
  ];

  const adminLinks = isAdmin
    ? [
        {
          to: "/Users",
          label: isAr ? "إدارة المستخدمين" : "Users Management",
          Icon: Users,
        },
        {
          to: "/Admin",
          label: t("adminMode"),
          Icon: Shield,
        },
      ]
    : [];

  const renderLinks = (collapsed: boolean) => (
    <div className="flex flex-col gap-1">
      {!collapsed && (
        <div className="px-2.5 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--shell-text-muted)]">
          {isAr ? "العمليات" : "Operations"}
        </div>
      )}
      {mainLinks.map(({ to, label, Icon, badge, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onCloseMobile}
          title={collapsed ? label : undefined}
        >
          {({ isActive }) => (
            <div
              data-active={isActive ? "true" : "false"}
              className={`app-shell-nav-item flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition-colors ${
                collapsed ? "justify-center" : "justify-between"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </div>
              {!collapsed && badge !== undefined && (
                <span className="rounded-full bg-emerald-500/20 text-emerald-400 px-2 py-0.5 text-[11px] font-semibold">
                  {badge}
                </span>
              )}
            </div>
          )}
        </NavLink>
      ))}

      {adminLinks.length > 0 && (
        <>
          <div className="my-2 border-t app-shell-divider" />
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--shell-text-muted)]">
              {isAr ? "الإدارة" : "Administration"}
            </div>
          )}
          {adminLinks.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} onClick={onCloseMobile}>
              {({ isActive }) => (
                <div
                  data-active={isActive ? "true" : "false"}
                  title={collapsed ? label : undefined}
                  className={`app-shell-nav-item flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition-colors ${
                    collapsed ? "justify-center" : ""
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </div>
              )}
            </NavLink>
          ))}
        </>
      )}
    </div>
  );

  const renderFooter = (collapsed: boolean) => (
    <div className="mt-auto pt-3 border-t app-shell-divider space-y-1.5">
      <button
        type="button"
        onClick={() => {
          navigate("/Profile");
          onCloseMobile();
        }}
        title={collapsed ? t("profile") : undefined}
        className={`app-shell-btn w-full flex items-center gap-2.5 rounded-xl px-2 py-2 text-sm ${
          collapsed ? "justify-center" : ""
        }`}
      >
        <div
          className={`h-7 w-7 rounded-full ${getAvatarGradient(
            avatarColor
          )} flex items-center justify-center text-xs font-bold text-white shrink-0 user-avatar-letter`}
        >
          {(username || "U").charAt(0).toUpperCase()}
        </div>
        {!collapsed && (
          <div className="min-w-0 text-start">
            <div className="truncate text-xs font-semibold text-[var(--shell-text)]">
              {username}
            </div>
            <div className="truncate text-[11px] text-[var(--shell-text-muted)]">
              {isAdmin ? (isAr ? "مدير النظام" : "Administrator") : isAr ? "موظف" : "Staff"}
            </div>
          </div>
        )}
      </button>

      <button
        type="button"
        onClick={onLogout}
        title={collapsed ? (isAr ? "تسجيل الخروج" : "Sign Out") : undefined}
        className={`app-shell-btn w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-red-400 hover:text-red-300 ${
          collapsed ? "justify-center" : ""
        }`}
      >
        <LogOut className="h-4 w-4 shrink-0" />
        {!collapsed && <span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`app-shell-panel hidden lg:flex flex-col shrink-0 py-3 px-2 transition-all duration-200 select-none ${
          open ? "w-[252px]" : "w-[60px]"
        }`}
      >
        <div className="flex-1 overflow-y-auto shell-scroll">
          {renderLinks(!open)}
        </div>

        {renderFooter(!open)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          >
            <motion.aside
              initial={{ x: isRtl ? 280 : -280 }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? 280 : -280 }}
              transition={{ type: "spring", damping: 26, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="app-shell-drawer app-shell-panel h-full w-[264px] border-e p-4 flex flex-col"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="h-5 w-5 text-emerald-400" />
                  <span className="font-semibold text-sm">
                    {isAr ? "بلايستيشن لاونج" : "PlayStation Lounge"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="app-shell-btn p-1.5 rounded-lg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto shell-scroll">
                {renderLinks(false)}
              </div>

              {renderFooter(false)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
