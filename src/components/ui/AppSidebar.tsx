import React, { useEffect, useRef } from "react";
import { AppLogo } from "../../config/appConfig";
import { NavLink } from "react-router-dom";
import {
  Archive,
  Gamepad2,
  LogOut,
  Shield,
  User,
  Users,
  Wrench,
  X,
} from "./Icons";
import { SubscriptionSummary } from "./SubscriptionSummary";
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
  isAdmin: boolean;
  activeSessionsCount?: number;
  onLogout: () => void;
}

export function AppSidebar({
  open,
  onCloseMobile,
  isAdmin,
  activeSessionsCount = 0,
  onLogout,
}: AppSidebarProps) {
  const { language, isRtl, t, formatDigits } = useLanguage();
  const isAr = language === "ar";
  const drawerRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;

    const desktop = window.matchMedia("(min-width: 1024px)");
    const syncDrawer = () => {
      const shouldShow = open && !desktop.matches;
      if (shouldShow && !drawer.open) drawer.showModal();
      if (!shouldShow && drawer.open) drawer.close();
    };

    syncDrawer();
    desktop.addEventListener("change", syncDrawer);
    return () => desktop.removeEventListener("change", syncDrawer);
  }, [open]);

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

  const renderLink = ({ to, label, Icon, badge, end }: NavItemConfig, collapsed: boolean, mobile: boolean) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={mobile ? onCloseMobile : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={`app-shell-nav-item relative flex min-h-11 items-center gap-3 rounded-xl text-sm transition-colors ${
        collapsed ? "w-10 justify-center" : "w-full px-3"
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
      {badge !== undefined && (
        <span className={`app-shell-nav-badge ${collapsed ? "absolute top-0 end-0" : ""}`}>
          {formatDigits(badge > 99 ? "99+" : badge)}
        </span>
      )}
    </NavLink>
  );

  const renderNavigation = (collapsed: boolean, mobile = false) => {
    const sections = [
      { title: isAr ? "مساحة العمل" : "Workspace", items: [...workspaceItems, ...operationsItems] },
      { title: isAr ? "الإدارة" : "Administration", items: adminItems },
    ];
    const signOut = isAr ? "تسجيل الخروج" : "Sign Out";

    return (
      <nav className="app-shell-nav shell-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto" aria-label={isAr ? "التنقل الرئيسي" : "Main navigation"}>
        <div className="flex-1 space-y-3">
          {sections.filter(({ items }) => items.length > 0).map(({ title, items }) => (
            <div key={title} className={`flex flex-col gap-1 ${collapsed ? "items-center" : ""}`}>
              {!collapsed && (
                <div className="px-3 pb-1 text-xs font-semibold text-[var(--shell-text-muted)]">{title}</div>
              )}
              {items.map((item) => renderLink(item, collapsed, mobile))}
            </div>
          ))}
        </div>

        <div className={`app-shell-sidebar-divider flex shrink-0 flex-col gap-1 border-t app-shell-divider pt-3 ${collapsed ? "items-center" : ""}`}>
          {renderLink({ to: "/Profile", label: t("profile"), Icon: User }, collapsed, mobile)}
          <SubscriptionSummary collapsed={collapsed} onOpen={mobile ? onCloseMobile : undefined} />
          <button
            type="button"
            onClick={onLogout}
            aria-label={collapsed ? signOut : undefined}
            title={collapsed ? signOut : undefined}
            className={`app-shell-nav-item app-shell-sign-out flex min-h-11 items-center gap-3 rounded-xl text-sm ${
              collapsed ? "w-10 justify-center" : "w-full px-3"
            }`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>{signOut}</span>}
          </button>
        </div>
      </nav>
    );
  };

  return (
    <>
      <aside
        dir={isRtl ? "rtl" : "ltr"}
        className={`app-shell-panel hidden lg:flex flex-col shrink-0 py-3 px-2 transition-[width] duration-200 select-none ${open
          ? "w-[var(--shell-sidebar-w)]"
          : "w-[var(--shell-sidebar-collapsed-w)]"}`}
      >
        {renderNavigation(!open)}
      </aside>

      <dialog
        ref={drawerRef}
        dir={isRtl ? "rtl" : "ltr"}
        aria-labelledby="mobile-nav-title"
        onCancel={(event) => {
          event.preventDefault();
          onCloseMobile();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) onCloseMobile();
        }}
        className="app-shell-mobile-drawer lg:hidden"
      >
        <div className="app-shell-panel app-shell-mobile-drawer-panel flex h-full min-h-0 flex-col p-4">
          <div className="mb-4 flex shrink-0 items-center gap-2">
            <AppLogo className="h-5 w-5 shrink-0" iconClassName="h-5 w-5" />
            <h2 id="mobile-nav-title" className="min-w-0 flex-1 truncate text-sm font-semibold">{t("appName")}</h2>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={isAr ? "إغلاق القائمة" : "Close navigation"}
              className="app-shell-btn grid h-10 w-10 shrink-0 place-items-center rounded-lg"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {renderNavigation(false, true)}
        </div>
      </dialog>
    </>
  );
}
