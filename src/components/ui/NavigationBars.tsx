import React from "react";
import { NavLink } from "react-router-dom";
import {
  Archive,
  Gamepad2,
  Globe,
  Menu,
  Moon,
  PanelLeft,
  PanelRight,
  Sun,
  TrendingUp,
  Wrench,
} from "./Icons";
import { useLanguage } from "../../context/LanguageContext";

interface HeaderNavbarProps {
  onToggleSidebar: () => void;
  onToggleRightPanel: () => void;
  rightPanelOpen: boolean;
  onOpenCommand: () => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
}

export function HeaderNavbar({
  onToggleSidebar,
  onToggleRightPanel,
  rightPanelOpen,
  onOpenCommand,
  theme,
  toggleTheme,
}: HeaderNavbarProps) {
  const { language, toggleLanguage } = useLanguage();
  const isAr = language === "ar";

  return (
    <header className="app-shell-header flex items-center justify-between gap-3 px-3 sm:px-4 py-2 shrink-0 select-none">
      <div className="flex items-center gap-2.5 min-w-0">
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

        <NavLink to="/" className="flex items-center gap-2.5 min-w-0">
          <Gamepad2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <div className="min-w-0 hidden sm:block">
            <div className="text-sm font-semibold tracking-tight truncate">
              {isAr ? "بلايستيشن لاونج" : "PlayStation Lounge"}
            </div>
          </div>
        </NavLink>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">

        <button
          type="button"
          onClick={toggleLanguage}
          className="app-shell-btn flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium"
          title={isAr ? "Switch to English" : "التبديل إلى العربية"}
        >
          <Globe className="h-4 w-4" />
          <span className="hidden sm:inline">{isAr ? "EN" : "AR"}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="app-shell-btn p-2 rounded-xl"
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleRightPanel}
          data-active={rightPanelOpen ? "true" : "false"}
          className="app-shell-btn hidden xl:flex p-2 rounded-xl"
          title="Toggle live status panel (])"
        >
          <PanelRight className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}

export function MobileBottomNavbar() {
  const { t } = useLanguage();
  const links = [
    { to: "/", label: t("jobs"), Icon: Gamepad2, end: true },
    { to: "/Search", label: t("archiveTable"), Icon: Archive },
    { to: "/Profits", label: t("profits"), Icon: TrendingUp },
    { to: "/Maintenance", label: t("maintenanceNav"), Icon: Wrench },
  ];

  return (
    <nav className="app-shell-mobile-nav lg:hidden fixed bottom-0 inset-x-0 z-40 border-t app-shell-divider app-shell-chrome px-2 py-1.5 flex items-center justify-around">
      {links.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium transition-colors ${
              isActive
                ? "text-[var(--shell-active-accent)]"
                : "text-[var(--shell-text-muted)]"
            }`
          }
        >
          <Icon className="h-4 w-4" />
          <span className="truncate max-w-[72px]">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
