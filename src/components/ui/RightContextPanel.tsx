import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "./Button";
import { Gamepad2, KeyRound, Wrench, X } from "./Icons";
import { useLanguage } from "../../context/LanguageContext";
import { useAppShell } from "../../context/AppShellContext";
import { openLicenseDialog, type LicenseStatus } from "../LicenseGuard";

export interface ShellStationSummary {
  totalStations: number;
  activeSessions: number;
  maintenanceCount: number;
  license?: LicenseStatus | null;
}

interface RightContextPanelProps {
  open: boolean;
  onClose: () => void;
  summary: ShellStationSummary;
}

export function RightContextPanel({
  open,
  onClose,
  summary,
}: RightContextPanelProps) {
  const { language } = useLanguage();
  const { rightPanelOverride } = useAppShell();
  const isAr = language === "ar";

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 300, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="app-shell-context app-shell-panel hidden xl:flex flex-col shrink-0 overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b app-shell-divider shrink-0">
            <div className="min-w-0">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--shell-text-muted)] truncate">
                {rightPanelOverride
                  ? rightPanelOverride.title
                  : isAr
                    ? "ملخص الصالة المباشر"
                    : "Live Lounge Status"}
              </h3>
              {rightPanelOverride?.subtitle && (
                <p className="text-[11px] text-[var(--shell-text-muted)] truncate">
                  {rightPanelOverride.subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="app-shell-btn p-1 rounded-lg"
              title="Close panel (])"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto shell-scroll p-4 space-y-4">
            {rightPanelOverride ? (
              rightPanelOverride.content
            ) : (
              <div className="divide-y divide-[var(--shell-border)] rounded-xl border border-[var(--shell-border)] bg-[var(--shell-elevated)]">
                <div className="space-y-3 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--shell-text-secondary)] flex items-center gap-2">
                      <Gamepad2 className="h-4 w-4 text-indigo-400 light:text-indigo-600" />
                      {isAr ? "الأجهزة النشطة" : "Active Stations"}
                    </span>
                    <span className="text-sm font-semibold text-indigo-400 light:text-indigo-600">
                      {summary.activeSessions} / {summary.totalStations}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 light:bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
                      style={{
                        width: `${
                          summary.totalStations > 0
                            ? Math.min(
                                100,
                                Math.round(
                                  (summary.activeSessions / summary.totalStations) *
                                    100
                                )
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 p-3.5">
                  <span className="text-xs text-[var(--shell-text-secondary)] flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-amber-400" />
                    {isAr ? "تحت الصيانة" : "Under Maintenance"}
                  </span>
                  <span className="text-sm font-semibold text-amber-400">
                    {summary.maintenanceCount}
                  </span>
                </div>

                {summary.license && (
                  <div className="space-y-2 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--shell-text-secondary)] flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-amber-400 light:text-amber-700" />
                        {isAr ? "الاشتراك" : "Subscription"}
                      </span>
                      <span className="text-xs font-semibold text-[var(--shell-text-secondary)]">
                        {summary.license.planName || "Active"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="text-[11px] text-[var(--shell-text-muted)]">
                        {summary.license.daysRemaining !== null &&
                        summary.license.daysRemaining !== undefined
                          ? isAr
                            ? `متبقي ${summary.license.daysRemaining} يوم`
                            : `${summary.license.daysRemaining} days remaining`
                          : isAr
                            ? "ترخيص مدى الحياة"
                            : "Lifetime license"}
                      </div>
                      <Button
                        type="button"
                        size="mini"
                        variant="outline"
                        className="border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 light:text-amber-800"
                        onClick={openLicenseDialog}
                        aria-haspopup="dialog"
                      >
                        {isAr ? "تغيير الخطة" : "Switch Plan"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
