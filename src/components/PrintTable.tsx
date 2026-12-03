import React, { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import Button from "./ui/Button";
import Input from "./ui/Input";
import {
  Pencil,
  Trash2,
  Copy,
  Check,
  Gamepad2,
  LogOutIcon,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
} from "lucide-react";
import { DataRecord } from "../DataHandle/storage";
import { useLanguage } from "../context/LanguageContext";
/* ====== Types ====== */
type RecordItem = DataRecord;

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
  setOut: (record: RecordItem | null) => void;
  setEditing: (record: RecordItem | null) => void;
  handleDeleteRecord: (s: RecordItem) => void;
  onRowClick?: (r: RecordItem) => void;
}

export default function PrintTable({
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
            {" — "} {format(new Date(), "yyyy-MM-dd")} —{" "}
            {formatTime12h(format(new Date(), "HH:mm"))}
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
                          className="h-8 px-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg"
                          onClick={() => setOut(r)}
                          title={t("checkout")}
                        >
                          <LogOutIcon className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          className="h-8 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-white/10"
                          onClick={() => setEditing(r)}
                          title={t("edit")}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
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
