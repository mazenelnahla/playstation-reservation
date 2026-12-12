import React, { useEffect, useState } from "react";
import { Gamepad2, Timer, CheckCircle2, Wallet } from "lucide-react";
import StationGrid from "./components/StationGrid";
import DataEntryDialog from "./components/Dialog/DataEntryDialog";
import { load, updateRecord, DataRecord } from "./DataHandle/storage";
import { useLanguage } from "./context/LanguageContext";

export default function HomePage() {
  const { t, language, formatDigits } = useLanguage();
  const isAr = language === "ar";
  const username = localStorage.getItem("username") || "";
  const hour = new Date().getHours();
  const greeting = isAr
    ? hour < 12
      ? "صباح الخير"
      : "مساء الخير"
    : hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";

  const [items, setItems] = useState<DataRecord[]>([]);
  const [dataEntryOpen, setDataEntryOpen] = useState(false);

  const refreshRecords = async () => {
    try {
      const updated = await load();
      setItems(updated);
    } catch (err) {
      console.warn("[HomePage refreshRecords] failed", err);
    }
  };

  useEffect(() => {
    load()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);

  async function saveOut(updated: DataRecord) {
    try {
      await updateRecord(updated.id, updated);
      await refreshRecords();
    } catch (err) {
      console.warn("[HomePage saveOut] failed", err);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const completedToday = items.filter((r) => r.Date_out?.startsWith(today));
  const activeCount = items.filter((r) => !r.Date_out?.trim()).length;
  const revenue = items
    .filter((r) => (r.Date_out || r.Date_in || "").startsWith(today))
    .reduce(
      (sum, r) =>
        sum + (parseFloat(String(r.MaintinancePrice).replace(/[^0-9.-]+/g, "")) || 0),
      0
    );

  const metrics = [
    { label: t("activeSessionsCard"), value: activeCount, Icon: Timer, tone: "emerald" },
    {
      label: t("currentCapacityCard"),
      value: `${Math.min(100, Math.round((activeCount / 10) * 100))}%`,
      Icon: Gamepad2,
      tone: "violet",
    },
    {
      label: t("completedTodayCard"),
      value: completedToday.length,
      Icon: CheckCircle2,
      tone: "blue",
    },
    {
      label: t("todaysRevenue"),
      value: `EGP ${revenue.toFixed(2)}`,
      Icon: Wallet,
      tone: "amber",
    },
  ];

  return (
    <div className="staff-dashboard w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white light:text-slate-900">
            {username ? `${greeting}, ${username}` : greeting}
          </h1>
          <p className="staff-dashboard-muted text-xs sm:text-sm">{t("homeSub")}</p>
        </div>

        <button
          type="button"
          onClick={() => setDataEntryOpen(true)}
          aria-haspopup="dialog"
          className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <span>+</span>
          <span>{t("addJob")}</span>
        </button>
      </div>

      <dl className="staff-dashboard-metrics">
        {metrics.map(({ label, value, Icon, tone }) => (
          <div key={label} className="staff-dashboard-metric" data-tone={tone}>
            <dt>
              <Icon size={17} aria-hidden="true" />
              {label}
            </dt>
            <dd>{formatDigits(value)}</dd>
          </div>
        ))}
      </dl>

      <StationGrid
        sessions={items}
        onRefresh={refreshRecords}
        onSaveOut={saveOut}
      />

      <DataEntryDialog
        open={dataEntryOpen}
        onOpenChange={setDataEntryOpen}
        onSuccess={refreshRecords}
      />
    </div>
  );
}
