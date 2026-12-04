import React, { useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Archive,
  Gamepad2,
  LogOut,
  Shield,
  TrendingUp,
  Users,
  Wrench,
  X,
} from "./Icons";
import { useLanguage } from "../../context/LanguageContext";

interface NavItemConfig {
  to: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  end?: boolean;
}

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

export function AppSidebar({
  open,
  onCloseMobile,
  username,
  isAdmin,
  avatarColor,
  activeSessionsCount = 0,
  onLogout,
}: AppSidebarProps) {
  const { language, isRtl, t } = useLanguage();
  const location = useLocation();
  const isAr = language === "ar";

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && window.innerWidth < 1024) {
        onCloseMobile();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onCloseMobile]);

  const workspaceItems: NavItemConfig[] = [
    {
      to: "/",
      label: t("jobs"),
      Icon: Gamepad2,
      badge: activeSessionsCount > 0 ? activeSessionsCount : undefined,
      end: true,
    },
  ];

  const operationsItems: NavItemConfig[] = [
    { to: "/Reports", label: isAr ? "المالية والأرشيف" : "Finance & History", Icon: Archive },
    { to: "/Maintenance", label: t("maintenanceNav"), Icon: Wrench },
  ];

  const adminItems: NavItemConfig[] = isAdmin
    ? [
        {
          to: "/Users",
          label: isAr ? "إدارة المستخدمين" : "Users Management",
          Icon: Users,
        },
        { to: "/Admin", label: t("adminMode"), Icon: Shield },
      ]
    : [];

  const renderSection = (
    title: string,
    items: NavItemConfig[],
    collapsed: boolean,
    showDividerWhenCollapsed = false,
    isMobileDrawer = false
  ) => {
    if (items.length === 0) return null;
    return (
      <div className={collapsed ? "mb-1.5 last:mb-0" : "mb-4 last:mb-0"}>
        {collapsed ? (
          showDividerWhenCollapsed && (
            <div className="mx-2 my-2 border-t app-shell-divider" aria-hidden="true" />
          )
        ) : (
          <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--shell-text-muted)] truncate">
            {title}
          </div>
        )}

        <div className={collapsed ? "space-y-1 flex flex-col items-center" : "space-y-0.5"}>
          {items.map(({ to, label, Icon, badge, end }) => {
            const active = end
              ? location.pathname === to
              : location.pathname.toLowerCase() === to.toLowerCase();

            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onCloseMobile}
                title={collapsed ? label : undefined}
                data-active={active ? "true" : "false"}
                className={
                  collapsed
                    ? "app-shell-nav-item relative w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                    : isMobileDrawer
                      ? "app-shell-nav-item w-full text-start flex items-center justify-between gap-2.5 h-11 px-3 rounded-xl text-[15px] transition-colors cursor-pointer"
                      : "app-shell-nav-item w-full text-start flex items-center justify-between gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors cursor-pointer"
                }
              >
                {collapsed ? (
                  <>
                    <Icon className="w-[18px] h-[18px] shrink-0 opacity-90" />
                    {badge !== undefined && (
                      <span
                        className={`absolute -top-0.5 -end-0.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold tabular-nums ${
                          active
                            ? "bg-white/15 text-white light:bg-slate-900 light:text-white"
                            : "bg-amber-500 text-slate-950"
                        }`}
                      >
                        {badge > 99 ? "99+" : badge}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 opacity-85" />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge !== undefined && (
                      <span className="rounded-full bg-white/10 text-[var(--shell-text)] light:bg-slate-200 light:text-slate-900 px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                        {badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSections = (collapsed: boolean, isMobileDrawer = false) => (
    <div className="flex-1 overflow-y-auto shell-scroll">
      {renderSection(isAr ? "مساحة العمل" : "Workspace", workspaceItems, collapsed, false, isMobileDrawer)}
      {renderSection(isAr ? "العمليات" : "Operations", operationsItems, collapsed, true, isMobileDrawer)}
      {renderSection(isAr ? "الإدارة" : "Administration", adminItems, collapsed, true, isMobileDrawer)}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`app-shell-panel hidden lg:flex flex-col shrink-0 py-3 px-2 transition-all duration-200 select-none ${
          open ? "w-[252px]" : "w-[56px]"
        }`}
      >
        {renderSections(!open, false)}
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
                  <Gamepad2 className="h-5 w-5 text-[var(--shell-text)]" />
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

              {renderSections(false, true)}

              <div className="mt-auto pt-3 border-t app-shell-divider space-y-2">
                <div className="flex items-center gap-2.5 px-2 py-1.5">
                  <div
                    className={`h-7 w-7 rounded-full ${getAvatarColorClass(
                      avatarColor
                    )} flex items-center justify-center text-xs font-bold text-white shrink-0 user-avatar-letter`}
                  >
                    {(username || "U").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{username}</div>
                    <div className="truncate text-[11px] text-[var(--shell-text-muted)]">
                      {isAdmin ? (isAr ? "مدير النظام" : "Administrator") : isAr ? "موظف" : "Staff"}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="app-shell-btn w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-red-400 hover:text-red-300"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
