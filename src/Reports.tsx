import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { isValid } from "date-fns";
import {
  Award,
  Calendar,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Clock,
  DollarSign,
  Gamepad2,
  Layers,
  Plus,
  Receipt,
  Search as SearchIcon,
  Trash2,
  User,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Filter,
  X,
} from "lucide-react";
import {
  DataRecord,
  deleteRecord,
  fetchMaintenanceLogs,
  load,
  MaintenanceLog,
} from "./DataHandle/storage";
import { useLanguage } from "./context/LanguageContext";
import Input from "./components/ui/Input";
import Button from "./components/ui/Button";
import DeleteDialog from "./components/Dialog/DeleteDialog";
import DataEntryDialog from "./components/Dialog/DataEntryDialog";
import DetailedSessionReceipt from "./components/Dialog/DetailedSessionReceipt";

type RecordItem = DataRecord;

function parsePrice(priceStr: string | number | undefined): number {
  if (priceStr == null) return 0;
  if (typeof priceStr === "number") return priceStr;
  const cleaned = String(priceStr).replace(/[^0-9.-]+/g, "");
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
}

export default function Reports() {
  const { t, language } = useLanguage();
  const isAr = language === "ar";

  const [records, setRecords] = useState<RecordItem[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Shared filter controls
  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [dateField, setDateField] = useState<"Date_out" | "Date_in">("Date_out");

  // Search & table state
  const [query, setQuery] = useState("");
  const [showMissingOut, setShowMissingOut] = useState(false);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 10;

  // Breakdown UI state
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  // Dialog states
  const [receiptRecord, setReceiptRecord] = useState<RecordItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RecordItem | null>(null);
  const [dataEntryOpen, setDataEntryOpen] = useState(false);

  const refreshData = useCallback(async () => {
    try {
      const [data, mLogs] = await Promise.all([load(), fetchMaintenanceLogs()]);
      setRecords(data || []);
      setMaintenanceLogs(mLogs || []);
    } catch (err) {
      console.error("Failed to load reports data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const getRecordDateString = useCallback(
    (record: RecordItem): string => {
      const raw = dateField === "Date_out" ? record.Date_out : record.Date_in;
      if (!raw) return "";
      const trimmed = raw.trim();
      if (trimmed.match(/^\d{4}-\d{2}-\d{2}/)) {
        return trimmed.substring(0, 10);
      }
      const d = new Date(trimmed);
      if (isValid(d)) {
        return d.toISOString().substring(0, 10);
      }
      return trimmed;
    },
    [dateField],
  );

  const getRecordMonthString = useCallback(
    (record: RecordItem): string => {
      const dateStr = getRecordDateString(record);
      return dateStr && dateStr.length >= 7 ? dateStr.substring(0, 7) : "";
    },
    [getRecordDateString],
  );

  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, []);

  // Available months dropdown options
  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>([currentMonth]);
    records.forEach((r) => {
      const m = getRecordMonthString(r);
      if (m && m.length === 7) monthsSet.add(m);
    });
    return Array.from(monthsSet).sort().reverse();
  }, [records, currentMonth, getRecordMonthString]);

  // Scope records by selectedMonth ("ALL" means all records)
  const periodRecords = useMemo(() => {
    if (selectedMonth === "ALL") return records;
    return records.filter((r) => getRecordMonthString(r) === selectedMonth);
  }, [records, selectedMonth, getRecordMonthString]);

  const todayRecords = useMemo(
    () => records.filter((r) => getRecordDateString(r) === todayStr),
    [records, todayStr, getRecordDateString],
  );

  // Revenues & Maintenance Expenses
  const todayGross = useMemo(
    () => todayRecords.reduce((acc, r) => acc + parsePrice(r.MaintinancePrice), 0),
    [todayRecords],
  );
  const periodGross = useMemo(
    () => periodRecords.reduce((acc, r) => acc + parsePrice(r.MaintinancePrice), 0),
    [periodRecords],
  );
  const allTimeGross = useMemo(
    () => records.reduce((acc, r) => acc + parsePrice(r.MaintinancePrice), 0),
    [records],
  );

  const todayExpense = useMemo(
    () =>
      maintenanceLogs
        .filter((m) => m.createdAt && m.createdAt.substring(0, 10) === todayStr)
        .reduce((acc, m) => acc + (m.cost || 0), 0),
    [maintenanceLogs, todayStr],
  );
  const periodExpense = useMemo(
    () =>
      maintenanceLogs
        .filter((m) =>
          selectedMonth === "ALL"
            ? true
            : m.createdAt && m.createdAt.substring(0, 7) === selectedMonth,
        )
        .reduce((acc, m) => acc + (m.cost || 0), 0),
    [maintenanceLogs, selectedMonth],
  );
  const allTimeExpense = useMemo(
    () => maintenanceLogs.reduce((acc, m) => acc + (m.cost || 0), 0),
    [maintenanceLogs],
  );

  const netToday = todayGross - todayExpense;
  const netPeriod = periodGross - periodExpense;
  const netAllTime = allTimeGross - allTimeExpense;

  // Filtered rows for the History table (respects selectedMonth + search + showMissingOut)
  const filteredRecords = useMemo(() => {
    const arr = periodRecords
      .filter((r) =>
        showMissingOut ? !r.Date_out || r.Date_out.toString().trim() === "" : true,
      )
      .filter((r) => includesAllFields(r, query))
      .slice();

    arr.sort((a, b) => {
      const dateA = a.Date_in || a.startTime;
      const dateB = b.Date_in || b.startTime;
      const da = dateA ? new Date(dateA).getTime() : 0;
      const db = dateB ? new Date(dateB).getTime() : 0;
      return db - da;
    });
    return arr;
  }, [periodRecords, showMissingOut, query]);

  // Daily breakdown for selected period
  const dailyHistory = useMemo(() => {
    const map = new Map<string, { date: string; total: number; count: number; items: RecordItem[] }>();
    periodRecords.forEach((r) => {
      const day = getRecordDateString(r);
      if (!day) return;
      const price = parsePrice(r.MaintinancePrice);
      if (!map.has(day)) map.set(day, { date: day, total: 0, count: 0, items: [] });
      const entry = map.get(day)!;
      entry.total += price;
      entry.count += 1;
      entry.items.push(r);
    });
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [periodRecords, getRecordDateString]);

  // Staff / technician breakdown
  const techBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; total: number; count: number }>();
    periodRecords.forEach((r) => {
      const tech = r.DoneBy?.trim() || "Unassigned";
      const price = parsePrice(r.MaintinancePrice);
      if (!map.has(tech)) map.set(tech, { name: tech, total: 0, count: 0 });
      const entry = map.get(tech)!;
      entry.total += price;
      entry.count += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [periodRecords]);

  async function confirmDeleteRecordAction() {
    if (!confirmDelete) return;
    try {
      await deleteRecord(confirmDelete.id);
      await refreshData();
      setConfirmDelete(null);
    } catch (err) {
      console.warn("[confirmDeleteRecordAction] failed", err);
    }
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Unified Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 light:border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white light:text-slate-900 tracking-tight">
            {isAr ? "المالية والأرشيف" : "Finance & History"}
          </h1>
          <p className="text-xs text-slate-400 light:text-slate-500">
            {isAr
              ? "ملخص الأرباح المالية وسجل الجلسات الكامل في شاشة واحدة"
              : "Unified financial summary, daily breakdown, and searchable session archive"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Month Filter */}
          <div className="flex items-center gap-2 bg-slate-800/80 light:bg-transparent px-3 py-1.5 rounded-xl border border-white/10 light:border-slate-300">
            <CalendarRange className="w-4 h-4 text-emerald-400 light:text-emerald-600" />
            <select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setPage(0);
              }}
              className="bg-transparent text-white light:text-slate-900 text-xs sm:text-sm font-semibold border-none outline-none cursor-pointer focus:ring-0"
            >
              <option value="ALL" className="bg-slate-900 light:bg-white text-white light:text-slate-900">
                {isAr ? "كل الشهور" : "All Months"}
              </option>
              {availableMonths.map((m) => (
                <option key={m} value={m} className="bg-slate-900 light:bg-white text-white light:text-slate-900">
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Row 1: 3 Financial KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Today */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl bg-slate-900 light:bg-white border border-emerald-500/30 light:border-emerald-300 p-5"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 light:text-emerald-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {t("todaysNetProfit")}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 light:bg-emerald-100 text-emerald-300 light:text-emerald-800">
              {todayStr}
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white light:text-slate-900 my-1.5">
            EGP {netToday.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-400 light:text-slate-600 space-y-1 pt-2 border-t border-white/10 light:border-slate-200">
            <div className="flex justify-between">
              <span>{t("grossRevenue")}</span>
              <span className="font-semibold text-slate-200 light:text-slate-900">EGP {todayGross.toFixed(2)}</span>
            </div>
            {todayExpense > 0 && (
              <div className="flex justify-between text-red-400 light:text-red-600">
                <span>{t("equipmentRepairs")}</span>
                <span className="font-semibold">- EGP {todayExpense.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-emerald-300 light:text-emerald-700 font-semibold">
              <span>{t("completedSessionsCount")}</span>
              <span>{todayRecords.length} {t("sessionsCount")}</span>
            </div>
          </div>
        </motion.div>

        {/* Selected Period */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
          className="relative overflow-hidden rounded-2xl bg-slate-900 light:bg-white border border-white/15 light:border-slate-300 p-5"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 light:text-amber-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> {t("monthNetProfit")}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 light:bg-amber-100 text-amber-300 light:text-amber-800">
              {selectedMonth === "ALL" ? (isAr ? "الكل" : "All") : selectedMonth}
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white light:text-slate-900 my-1.5">
            EGP {netPeriod.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-400 light:text-slate-600 space-y-1 pt-2 border-t border-white/10 light:border-slate-200">
            <div className="flex justify-between">
              <span>{t("grossRevenue")}</span>
              <span className="font-semibold text-slate-200 light:text-slate-900">EGP {periodGross.toFixed(2)}</span>
            </div>
            {periodExpense > 0 && (
              <div className="flex justify-between text-red-400 light:text-red-600">
                <span>{t("equipmentRepairs")}</span>
                <span className="font-semibold">- EGP {periodExpense.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-amber-300 light:text-amber-700 font-semibold">
              <span>{t("completedSessionsCount")}</span>
              <span>{periodRecords.length} {t("sessionsCount")}</span>
            </div>
          </div>
        </motion.div>

        {/* All-Time */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="relative overflow-hidden rounded-2xl bg-slate-900 light:bg-white border border-white/15 light:border-slate-300 p-5"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-400 light:text-purple-700 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> {t("allTimeNetProfit")}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/20 light:bg-purple-100 text-purple-300 light:text-purple-800">
              {t("overall")}
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white light:text-slate-900 my-1.5">
            EGP {netAllTime.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-400 light:text-slate-600 space-y-1 pt-2 border-t border-white/10 light:border-slate-200">
            <div className="flex justify-between">
              <span>{t("grossRevenue")}</span>
              <span className="font-semibold text-slate-200 light:text-slate-900">EGP {allTimeGross.toFixed(2)}</span>
            </div>
            {allTimeExpense > 0 && (
              <div className="flex justify-between text-red-400 light:text-red-600">
                <span>{t("equipmentRepairs")}</span>
                <span className="font-semibold">- EGP {allTimeExpense.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-purple-300 light:text-purple-700 font-semibold">
              <span>{t("totalLoggedSessions")}</span>
              <span>{records.length} {t("sessionsCount")}</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Row 2: Main Analytical Split — History Table (2/3) + Financial Breakdowns (1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Full Searchable Session History */}
        <div className="xl:col-span-2 rounded-2xl bg-slate-900/90 light:bg-white border border-white/10 light:border-slate-300 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 light:border-slate-200 pb-4">
            <div className="relative flex-1 max-w-sm">
              <Input
                className="w-full h-10 text-sm pl-9"
                placeholder={t("searchPlaceholder")}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
              <SearchIcon className="w-4 h-4 absolute left-3 top-3 text-slate-400 pointer-events-none" />
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setShowMissingOut((s) => !s);
                  setPage(0);
                }}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                  showMissingOut
                    ? "bg-amber-500 text-slate-950 border-amber-400"
                    : "bg-slate-800/80 light:bg-slate-100 text-slate-200 light:text-slate-800 border-white/10 light:border-slate-300 hover:bg-slate-700/80"
                }`}
              >
                <Gamepad2 className="h-4 w-4" />
                <span>{t("underMaintenance")}</span>
              </button>

              <span className="text-xs font-semibold text-slate-400 light:text-slate-600">
                {t("showingRecords")}{" "}
                <span className="text-white light:text-slate-900 font-bold">{filteredRecords.length}</span>{" "}
                {t("records")}
              </span>
            </div>
          </div>

          <PrintTable
            filtered={filteredRecords}
            page={page}
            setPage={setPage}
            PAGE_SIZE={PAGE_SIZE}
            handleDeleteRecord={setConfirmDelete}
            onRowClick={setReceiptRecord}
          />
        </div>

        {/* Right 1 Column: Daily Profit Log + Staff Contribution */}
        <div className="space-y-5">
          {/* Daily Profit Breakdown */}
          <div className="rounded-2xl bg-slate-900/90 light:bg-white border border-white/10 light:border-slate-300 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 light:border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-white light:text-slate-900 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-400 light:text-emerald-600" />
                  <span>{t("dailyProfitHistory")}</span>
                </h2>
                <p className="text-[11px] text-slate-400 light:text-slate-500">
                  {dailyHistory.length} {t("activeDays")}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">{t("loadingProfitHistory")}</div>
            ) : dailyHistory.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">{t("noProfitRecordsMonth")}</div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 shell-scroll">
                {dailyHistory.map((dayGroup) => {
                  const isToday = dayGroup.date === todayStr;
                  const isExpanded = expandedDay === dayGroup.date;

                  return (
                    <div
                      key={dayGroup.date}
                      className={`border rounded-xl overflow-hidden transition-all ${
                        isToday
                          ? "border-emerald-500/40 light:border-emerald-300 bg-emerald-950/20 light:bg-emerald-50"
                          : "border-white/10 light:border-slate-200 bg-slate-800/40 light:bg-slate-50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedDay(isExpanded ? null : dayGroup.date)}
                        className="w-full p-3 flex items-center justify-between text-left"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white light:text-slate-900 flex items-center gap-1.5">
                            <span>{dayGroup.date}</span>
                            {isToday && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase bg-emerald-500 text-slate-950 rounded-full">
                                {t("todayTag")}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 light:text-slate-500">
                            {dayGroup.count} {t("sessionsCount")}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-emerald-400 light:text-emerald-700">
                            EGP {dayGroup.total.toFixed(0)}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="border-t border-white/10 light:border-slate-200 bg-slate-900/60 light:bg-white px-3 py-2 space-y-1.5"
                          >
                            {dayGroup.items.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setReceiptRecord(item)}
                                className="w-full flex items-center justify-between text-[11px] py-1 px-1.5 rounded-lg hover:bg-white/5 light:hover:bg-slate-100 transition-colors"
                              >
                                <span className="truncate text-slate-200 light:text-slate-800 font-medium">
                                  {item.CustomerName || "—"} · {item.ModelName || item.Device_Type || "PS"}
                                </span>
                                <span className="inline-flex items-center gap-1.5 shrink-0 font-bold text-emerald-400 light:text-emerald-700">
                                  <span>EGP {parsePrice(item.MaintinancePrice).toFixed(0)}</span>
                                  <Receipt className="w-3 h-3" />
                                </span>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Staff / Technician Breakdown */}
          <div className="rounded-2xl bg-slate-900/90 light:bg-white border border-white/10 light:border-slate-300 p-5 space-y-4">
            <div className="border-b border-white/10 light:border-slate-200 pb-3">
              <h2 className="text-base font-bold text-white light:text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-400 light:text-emerald-600" />
                <span>{t("techProfitTitle")}</span>
              </h2>
              <p className="text-[11px] text-slate-400 light:text-slate-500">
                {t("revenueContribPerTech")}
              </p>
            </div>

            {techBreakdown.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">{t("noTechDataMonth")}</div>
            ) : (
              <div className="space-y-3">
                {techBreakdown.map((tech, idx) => {
                  const percent = periodGross > 0 ? (tech.total / periodGross) * 100 : 0;
                  return (
                    <div
                      key={tech.name}
                      className="p-3 rounded-xl bg-slate-800/40 light:bg-slate-50 border border-white/5 light:border-slate-200"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 light:bg-emerald-100 text-emerald-300 light:text-emerald-800 text-[10px] font-bold flex items-center justify-center">
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-white light:text-slate-900">
                            {tech.name}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-emerald-400 light:text-emerald-700">
                          EGP {tech.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>

                      <div className="w-full bg-slate-700/50 light:bg-slate-200 h-1.5 rounded-full overflow-hidden my-1.5">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 light:text-slate-500">
                        <span>{tech.count} {t("sessionsCount")}</span>
                        <span>{percent.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Shared Dialogs */}
      <DetailedSessionReceipt
        session={receiptRecord}
        open={!!receiptRecord}
        onOpenChange={(open) => !open && setReceiptRecord(null)}
        onCheckout={() => setReceiptRecord(null)}
      />

      <DeleteDialog
        open={!!confirmDelete}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        setItems={setRecords}
        handleDeleteRecord={setConfirmDelete}
        confirmDeleteRecordAction={confirmDeleteRecordAction}
        setConfirmDelete={setConfirmDelete}
        confirmDelete={confirmDelete}
        Button={Button}
        Trash2={Trash2}
      />

      <DataEntryDialog
        open={dataEntryOpen}
        onOpenChange={setDataEntryOpen}
        onSuccess={refreshData}
      />
    </div>
  );
}


const FIELD_ORDER: (keyof RecordItem)[] = [
  "id",
  "Date_in",
  "CustomerName",
  "CustomerPhoneNumber",
  "Device_Type",
  "VendorName",
  "ModelName",
  "issue",
  "MaintinancePrice",
  "Date_out",
  "DoneBy",
  "Notes",
];

function normalize(val: unknown): string {
  if (val == null) return "";
  if (typeof val === "number") return String(val);
  if (typeof val === "string") return val;
  if (val instanceof Date) return val.toISOString();
  return JSON.stringify(val);
}
export function includesAllFields(item: RecordItem, q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const blob = FIELD_ORDER.map((k) => normalize(item[k]))
    .join(" | ")
    .toLowerCase();
  return blob.includes(needle);
}

function formatTime12h(time: string) {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const ampm = hours >= 12 ? "PM" : "AM";
  const h = hours % 12 || 12;
  return `${h}:${minutes.toString().padStart(2, "0")} ${ampm}`;
}

function formatCompactDateTime(dateStr: string | undefined) {
  if (!dateStr || dateStr.trim() === "") return { date: "—", time: "" };
  const str = dateStr.trim();

  // If string contains ISO timestamp format "2026-07-28T16:16:25" or space
  if (str.includes("T") || str.includes(" ")) {
    const parts = str.split(/[T ]/);
    const datePart = parts[0];
    const timePart = parts[1] ? parts[1].substring(0, 5) : "";
    return {
      date: datePart,
      time: timePart ? formatTime12h(timePart) : "",
    };
  }

  return { date: str, time: "" };
}

interface PrintTableProps {
  filtered: RecordItem[];
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  PAGE_SIZE: number;
  setOut?: (record: RecordItem | null) => void;
  setEditing?: (record: RecordItem | null) => void;
  handleDeleteRecord: (s: RecordItem) => void;
  onRowClick?: (r: RecordItem) => void;
}

export function PrintTable({
  filtered,
  page,
  setPage,
  PAGE_SIZE,
  setOut,
  setEditing,
  handleDeleteRecord,
  onRowClick,
}: PrintTableProps) {
  const { t } = useLanguage();
  const printRef = useRef<HTMLDivElement | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [openMenuCol, setOpenMenuCol] = useState<string | null>(null);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [colDateIn, setColDateIn] = useState("");
  const [colCustomer, setColCustomer] = useState("");
  const [colStation, setColStation] = useState("");
  const [colTotal, setColTotal] = useState("");
  const [colDateOut, setColDateOut] = useState("");
  const [colOutStatus, setColOutStatus] = useState<"all" | "active" | "completed">("all");
  const [showMissingOut, setShowMissingOut] = useState(false);

  const copyToClipboard = async (text: string, recordId: number) => {
    try {
      // Use modern clipboard API in secure contexts (HTTPS, localhost)
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for non-secure contexts (HTTP)
        const textArea = document.createElement("textarea");
        textArea.value = text;
        // Make the textarea out of sight
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopiedId(recordId);
      setTimeout(() => setCopiedId(null), 2000); // Reset after 2 seconds
    } catch (err) {
      console.error("Failed to copy text: ", err);
      // You might want to show a user-facing error message here
    }
  };

  // compute displayList applying quick filter and optional Date_out range
  const displayList = filtered
    .filter((r) => {
      if (colDateIn.trim() && !(r.Date_in || "").toLowerCase().includes(colDateIn.trim().toLowerCase())) return false;
      if (colCustomer.trim() && !(r.CustomerName || "").toLowerCase().includes(colCustomer.trim().toLowerCase())) return false;
      if (colStation.trim() && !(r.VendorName || "").toLowerCase().includes(colStation.trim().toLowerCase())) return false;
      if (colTotal.trim() && !String(r.MaintinancePrice || "").toLowerCase().includes(colTotal.trim().toLowerCase())) return false;
      if (colDateOut.trim()) {
        const outText = !r.Date_out || r.Date_out.toString().trim() === "" ? "active session" : r.Date_out;
        if (!outText.toLowerCase().includes(colDateOut.trim().toLowerCase())) return false;
      }
      if (colOutStatus === "active" && r.Date_out && r.Date_out.toString().trim() !== "") return false;
      if (colOutStatus === "completed" && (!r.Date_out || r.Date_out.toString().trim() === "")) return false;
      return true;
    })
    .sort((a, b) => {
      if (!sortCol) return 0;
      let valA: string | number = "";
      let valB: string | number = "";
      if (sortCol === "dateIn") {
        valA = a.Date_in || "";
        valB = b.Date_in || "";
      } else if (sortCol === "customer") {
        valA = (a.CustomerName || "").toLowerCase();
        valB = (b.CustomerName || "").toLowerCase();
      } else if (sortCol === "station") {
        valA = (a.VendorName || "").toLowerCase();
        valB = (b.VendorName || "").toLowerCase();
      } else if (sortCol === "total") {
        valA = Number(a.MaintinancePrice || 0);
        valB = Number(b.MaintinancePrice || 0);
      } else if (sortCol === "dateOut") {
        valA = a.Date_out || "";
        valB = b.Date_out || "";
      }
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    })
    // apply showMissingOut first if active
    .filter((r) =>
      showMissingOut
        ? !r.Date_out || r.Date_out.toString().trim() === ""
        : true,
    )
    // apply Date_out range if either boundary is set
    .filter((r) => {
      // if record has no Date_out, exclude when range is set
      if (!r.Date_out || r.Date_out.toString().trim() === "") return false;
      const rec = new Date(r.Date_out);
      // normalize times by zeroing time portion
      const recTime = new Date(
        rec.getFullYear(),
        rec.getMonth(),
        rec.getDate(),
      ).getTime();
      return true;
    });

  // new: sum MaintinancePrice safely (handles string or number)
  const totalProfit = displayList.reduce((acc, r) => {
    const v = (r as any).MaintinancePrice;
    let num = 0;
    if (typeof v === "number") num = v;
    else if (typeof v === "string") {
      const cleaned = v.replace(/[^0-9.-]+/g, "");
      const parsed = parseFloat(cleaned);
      num = isFinite(parsed) ? parsed : 0;
    }
    return acc + (isFinite(num) ? num : 0);
  }, 0);

  const totalProfitFormatted = totalProfit.toFixed(2);

  return (
    <div>

      <div
        className={`rounded-2xl border border-white/10 light:border-slate-300 shadow-xl print:border-0 print:overflow-visible bg-slate-900/90 light:bg-white min-h-[260px] ${
          openMenuCol ? "overflow-visible" : "overflow-x-auto"
        }`}
        id="print-area"
        ref={printRef}
        style={{
          WebkitPrintColorAdjust: "exact",
          printColorAdjust: "exact",
        }}
      >
        {/* Compact print header */}
        <div className="mb-2 hidden print:flex print:justify-between print:items-center p-2">
          <div className="text-base font-bold text-slate-900">
            Session & Gaming Records History ({displayList.length} items)
          </div>
          <div className="text-xs text-slate-700">
            Total Revenue:{" "}
            <span className="font-bold text-emerald-700">
              EGP {totalProfitFormatted}
            </span>
          </div>
        </div>

        <table className="w-full text-xs md:text-sm print-table text-slate-200 light:text-slate-900 border-collapse">
          <thead className="bg-slate-950 light:bg-slate-100 text-slate-300 light:text-slate-800 text-center font-bold">
            {/* Column headers */}
            <tr className="border-b border-white/10 light:border-slate-300">
              <th className="px-3 py-3 font-extrabold uppercase text-[11px] tracking-wider text-emerald-400 light:text-emerald-800">#</th>
              {[
                { key: "dateIn", label: t("colDateIn"), value: colDateIn, setValue: setColDateIn, color: "text-slate-300 light:text-slate-800" },
                { key: "customer", label: t("colCustomerName"), value: colCustomer, setValue: setColCustomer, color: "text-slate-300 light:text-slate-800" },
                { key: "station", label: t("colVendor"), value: colStation, setValue: setColStation, color: "text-slate-300 light:text-slate-800" },
                { key: "total", label: t("colCost"), value: colTotal, setValue: setColTotal, color: "text-emerald-400 light:text-emerald-800" },
                { key: "dateOut", label: t("colDateOut"), value: colDateOut, setValue: setColDateOut, color: "text-slate-300 light:text-slate-800" },
              ].map((col) => {
                const isFiltered = Boolean(col.value.trim()) || (col.key === "dateOut" && colOutStatus !== "all");
                const isSorted = sortCol === col.key;
                const isOpen = openMenuCol === col.key;
                return (
                  <th key={col.key} className={`group relative px-3 py-3 font-extrabold uppercase text-[11px] tracking-wider ${col.color}`}>
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <span>{col.label}</span>
                      <button
                        type="button"
                        onClick={() => setOpenMenuCol(isOpen ? null : col.key)}
                        className={`no-print p-1 rounded-md transition-opacity ${
                          isFiltered || isSorted || isOpen
                            ? "opacity-100 text-emerald-400 bg-emerald-500/15"
                            : "opacity-0 group-hover:opacity-100 text-slate-400 hover:text-white hover:bg-white/10"
                        }`}
                        title="Sort & Filter"
                      >
                        {isSorted ? (
                          sortDir === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />
                        ) : isFiltered ? (
                          <Filter className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    {isOpen && (
                      <div
                        className="no-print absolute top-full start-1/2 -translate-x-1/2 mt-1 z-40 w-52 rounded-xl border border-white/15 bg-slate-900 light:bg-white p-2.5 text-start font-normal normal-case tracking-normal text-xs shadow-xl space-y-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                          <span className="font-semibold text-slate-200 light:text-slate-800">{col.label}</span>
                          <button type="button" onClick={() => setOpenMenuCol(null)} className="p-0.5 rounded hover:bg-white/10">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => { setSortCol(col.key); setSortDir("asc"); setOpenMenuCol(null); }}
                            className={`flex-1 flex items-center justify-center gap-1 py-1 rounded-lg border text-[11px] ${
                              isSorted && sortDir === "asc" ? "border-emerald-500 bg-emerald-500/15 text-emerald-400" : "border-white/10 hover:bg-white/5"
                            }`}
                          >
                            <ArrowUp className="h-3 w-3" /> Asc
                          </button>
                          <button
                            type="button"
                            onClick={() => { setSortCol(col.key); setSortDir("desc"); setOpenMenuCol(null); }}
                            className={`flex-1 flex items-center justify-center gap-1 py-1 rounded-lg border text-[11px] ${
                              isSorted && sortDir === "desc" ? "border-emerald-500 bg-emerald-500/15 text-emerald-400" : "border-white/10 hover:bg-white/5"
                            }`}
                          >
                            <ArrowDown className="h-3 w-3" /> Desc
                          </button>
                        </div>

                        <input
                          type="text"
                          value={col.value}
                          onChange={(e) => col.setValue(e.target.value)}
                          placeholder={`Search ${col.label}...`}
                          autoFocus
                          className="w-full rounded-lg border border-white/10 bg-slate-950/70 px-2.5 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                        />

                        {col.key === "dateOut" && (
                          <div className="flex gap-1 pt-0.5">
                            {(["all", "active", "completed"] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setColOutStatus(st)}
                                className={`flex-1 py-1 rounded-lg text-[10px] font-semibold capitalize border ${
                                  colOutStatus === st ? "border-emerald-500 bg-emerald-500/15 text-emerald-400" : "border-white/10 hover:bg-white/5"
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        )}

                        {(isFiltered || isSorted) && (
                          <button
                            type="button"
                            onClick={() => {
                              col.setValue("");
                              if (col.key === "dateOut") setColOutStatus("all");
                              if (isSorted) setSortCol(null);
                              setOpenMenuCol(null);
                            }}
                            className="w-full py-1 rounded-lg text-[11px] text-red-400 hover:bg-red-500/10"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    )}
                  </th>
                );
              })}
              <th className="px-3 py-3 font-extrabold uppercase text-[11px] tracking-wider text-slate-300 light:text-slate-800 no-print">{t("colActions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 light:divide-slate-200">
            {displayList.length === 0 && (
              <tr>
                <td
                  colSpan={20}
                  className="px-4 py-8 text-center text-slate-400 light:text-slate-500 font-medium"
                >
                  No session records found matching current query or filters.
                </td>
              </tr>
            )}
            <AnimatePresence>
              {displayList.map((r, idx) => {
                const displayIndex = idx + 1; // UI-only index (1-based)
                const isVisible =
                  idx >= page * PAGE_SIZE && idx < (page + 1) * PAGE_SIZE;
                const isMissingDateOut =
                  !r.Date_out || r.Date_out.toString().trim() === "";
                return (
                  <motion.tr
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    style={{
                      WebkitPrintColorAdjust: "exact",
                      printColorAdjust: "exact",
                    }}
                    onClick={() => onRowClick?.(r)}
                    className={`cursor-pointer ${
                      isMissingDateOut
                        ? "bg-amber-950/40 light:bg-amber-100/90 text-white light:text-slate-900 border-l-4 border-l-amber-500"
                        : "hover:bg-white/5 light:hover:bg-slate-100 bg-slate-900/40 light:bg-white text-slate-200 light:text-slate-900"
                    } ${isVisible ? "" : "hidden print:table-row"}`}
                  >
                    <td className="px-3 py-3 font-bold text-center text-emerald-400 light:text-emerald-700">{displayIndex}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {(() => {
                        const { date, time } = formatCompactDateTime(r.Date_in);
                        return (
                          <div className="flex flex-col text-xs">
                            <span className="font-semibold text-slate-200 light:text-slate-900">{date}</span>
                            {time && <span className="text-[11px] font-mono text-emerald-400 light:text-emerald-700">{time}</span>}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-3 font-semibold text-white light:text-slate-900">{r.CustomerName || "—"}</td>
                    <td className="px-3 py-3 font-medium text-slate-300 light:text-slate-700">{r.VendorName || "—"}</td>
                    <td className="px-3 py-3 font-extrabold text-emerald-400 light:text-emerald-700 text-right whitespace-nowrap">
                      {r.MaintinancePrice ? `EGP ${r.MaintinancePrice}` : "—"}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {isMissingDateOut ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Active Session
                        </span>
                      ) : (
                        (() => {
                          const { date, time } = formatCompactDateTime(r.Date_out);
                          return (
                            <div className="flex flex-col text-xs">
                              <span className="font-semibold text-slate-200 light:text-slate-900">{date}</span>
                              {time && <span className="text-[11px] font-mono text-blue-400 light:text-blue-700">{time}</span>}
                            </div>
                          );
                        })()
                      )}
                    </td>
                    <td
                      className="px-3 py-3 no-print whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1.5 justify-center">
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-8 px-2 bg-red-600/80 hover:bg-red-600 rounded-lg"
                          onClick={() => {
                            handleDeleteRecord(r);
                          }}
                          title={t("delete")}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
      {/* Pagination controls outside table, not printed */}
      {displayList.length > PAGE_SIZE && (
        <div className="flex items-center justify-between mt-4 no-print bg-slate-900/80 light:bg-slate-100 p-3 rounded-xl border border-white/10 light:border-slate-300">
          <Button
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="h-9 px-4 bg-slate-800 hover:bg-slate-700 text-white rounded-lg disabled:opacity-40"
          >
            Previous
          </Button>
          <span className="text-xs font-semibold text-slate-300 light:text-slate-800">
            Page <span className="text-white light:text-slate-900 font-bold">{page + 1}</span> of {Math.ceil(displayList.length / PAGE_SIZE)}
          </span>
          <Button
            size="sm"
            disabled={(page + 1) * PAGE_SIZE >= displayList.length}
            onClick={() => setPage((p) => p + 1)}
            className="h-9 px-4 bg-slate-800 hover:bg-slate-700 text-white rounded-lg disabled:opacity-40"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
