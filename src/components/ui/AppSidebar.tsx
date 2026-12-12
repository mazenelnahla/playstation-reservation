import React, { useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  Archive,
  Gamepad2,
  KeyRound,
  LogOut,
  Shield,
  User,
  Users,
  Wrench,
} from "./Icons";
import { openLicenseDialog, type LicenseStatus } from "../LicenseGuard";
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
  license: LicenseStatus | null;
  onLogout: () => void;
}

export function AppSidebar({
  open,
  onCloseMobile,
  isAdmin,
  activeSessionsCount = 0,
  license,
  onLogout,
}: AppSidebarProps) {
  const { language, isRtl, t, formatDigits } = useLanguage();
  const isAr = language === "ar";
  const licenseLabel = isAr ? "الترخيص" : "Licence";
  const planName = license?.planName || (isAr ? "نشط" : "Active");
  const remaining = license?.daysRemaining;
  const expiryLabel = remaining == null
    ? (isAr ? "ترخيص مدى الحياة" : "Lifetime licence")
    : (isAr ? `متبقٍ ${formatDigits(remaining)} يوم` : `${remaining} days remaining`);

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
          {license && (
            <button
              type="button"
              onClick={() => {
                if (mobile) onCloseMobile();
                openLicenseDialog();
              }}
              aria-haspopup="dialog"
              aria-label={`${licenseLabel} · ${planName} · ${expiryLabel}`}
              title={`${planName} · ${expiryLabel}`}
              className={`app-shell-nav-item flex min-h-11 items-center gap-2 rounded-xl text-start ${collapsed ? "mx-auto w-10 justify-center" : "w-full border app-shell-divider p-2.5"}`}
            >
              <KeyRound className="h-[18px] w-[18px] shrink-0 text-amber-400 light:text-amber-700" />
              {!collapsed && (
                <span className="min-w-0 space-y-0.5">
                  <span className="block text-sm font-semibold [overflow-wrap:anywhere]">{licenseLabel} · {planName}</span>
                  <span className="block text-xs text-[var(--shell-text-muted)]">{expiryLabel}</span>
                  <span className="block text-xs text-[var(--shell-active-text)]">{isAr ? "تغيير الخطة" : "Switch plan"}</span>
                </span>
              )}
            </button>
          )}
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

      {open && (
        <aside dir={isRtl ? "rtl" : "ltr"} className="app-shell-panel flex max-h-[38dvh] shrink-0 flex-col border-b app-shell-divider p-2 lg:hidden">
          {renderNavigation(false, true)}
        </aside>
      )}
    </>
  );
}
