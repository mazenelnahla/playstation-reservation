import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns,
  Filter,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

export type DataGridAlign = "start" | "center" | "end";
export type DataGridDensity = "compact" | "standard" | "comfortable";

export interface DataGridColumnFilterOption {
  value: string;
  label: string;
}

export interface DataGridColumn<T> {
  key: string;
  header: React.ReactNode;
  headerLabel?: string;
  /** CSS grid track size, e.g. "64px", "minmax(140px, 1.2fr)", "180px" */
  width?: string;
  minWidth?: number;
  flex?: number;
  align?: DataGridAlign;
  sortable?: boolean;
  filterable?: boolean;
  hideable?: boolean;
  noPrint?: boolean;
  /** Value used for sorting & default text filtering */
  accessor?: (row: T, index: number) => string | number | null | undefined;
  /** Optional custom filter predicate for column text/option filter */
  filterFn?: (row: T, filterText: string, optionValue: string) => boolean;
  /** Optional segmented filter options inside column popover (e.g. All / Active / Completed) */
  filterOptions?: DataGridColumnFilterOption[];
  defaultFilterOption?: string;
  render: (row: T, index: number) => React.ReactNode;
}

export interface DataGridProps<T> {
  data: T[];
  columns: DataGridColumn<T>[];
  rowKey: (row: T, index: number) => string | number;
  loading?: boolean;
  loadingMessage?: string;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T, index: number) => string;
  /** Controlled or uncontrolled page index (0-based) */
  page?: number;
  onPageChange?: (page: number) => void;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  /** Show top quick-search input inside DataGrid toolbar */
  searchable?: boolean;
  searchPlaceholder?: string;
  defaultDensity?: DataGridDensity;
  toolbarActions?: React.ReactNode;
  /** Optional print container ID & print header */
  printId?: string;
  printHeader?: (filteredRows: T[]) => React.ReactNode;
  onFilteredDataChange?: (rows: T[]) => void;
}

export function DataGrid<T>({
  data,
  columns,
  rowKey,
  loading = false,
  loadingMessage,
  emptyMessage,
  onRowClick,
  rowClassName,
  page: controlledPage,
  onPageChange,
  defaultPageSize = 15,
  pageSizeOptions = [10, 15, 25, 50, 100],
  searchable = true,
  searchPlaceholder,
  defaultDensity = "standard",
  toolbarActions,
  printId,
  printHeader,
  onFilteredDataChange,
}: DataGridProps<T>) {
  const { language } = useLanguage();
  const isAr = language === "ar";

  const [internalPage, setInternalPage] = useState(0);
  const page = controlledPage !== undefined ? controlledPage : internalPage;
  const setPage = (next: number) => {
    if (onPageChange) onPageChange(next);
    else setInternalPage(next);
  };

  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [density, setDensity] = useState<DataGridDensity>(defaultDensity);
  const [quickSearch, setQuickSearch] = useState("");
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [colFilters, setColFilters] = useState<Record<string, string>>({});
  const [colOptionFilters, setColOptionFilters] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const c of columns) {
      if (c.filterOptions && c.defaultFilterOption) {
        init[c.key] = c.defaultFilterOption;
      }
    }
    return init;
  });
  const [hiddenCols, setHiddenCols] = useState<Record<string, boolean>>({});
  const [openColMenu, setOpenColMenu] = useState<string | null>(null);
  const [colsPopoverOpen, setColsPopoverOpen] = useState(false);
  const [densityPopoverOpen, setDensityPopoverOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenColMenu(null);
        setColsPopoverOpen(false);
        setDensityPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols[c.key]),
    [columns, hiddenCols]
  );

  const gridTemplateColumns = useMemo(() => {
    return visibleColumns
      .map((col) => {
        if (col.width) return col.width;
        const minW = col.minWidth ?? 120;
        const fr = col.flex ?? 1;
        return `minmax(${minW}px, ${fr}fr)`;
      })
      .join(" ");
  }, [visibleColumns]);

  const minGridWidth = useMemo(() => {
    return visibleColumns.reduce((sum, col) => {
      if (col.minWidth) return sum + col.minWidth;
      if (col.width && col.width.endsWith("px")) {
        const parsed = parseInt(col.width, 10);
        if (!Number.isNaN(parsed)) return sum + parsed;
      }
      return sum + 120;
    }, 0);
  }, [visibleColumns]);

  const processedRows = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();

    const filtered = data.filter((row, idx) => {
      // Quick search across all columns with accessors
      if (q) {
        const matchesAny = columns.some((col) => {
          if (!col.accessor) return false;
          const v = col.accessor(row, idx);
          return v !== null && v !== undefined && String(v).toLowerCase().includes(q);
        });
        if (!matchesAny) return false;
      }

      // Per-column filters
      for (const col of columns) {
        const textVal = (colFilters[col.key] || "").trim();
        const optVal = colOptionFilters[col.key] ?? col.defaultFilterOption ?? "all";
        const hasOptFilter = Boolean(col.filterOptions && optVal !== (col.defaultFilterOption ?? "all"));

        if (!textVal && !hasOptFilter) continue;

        if (col.filterFn) {
          if (!col.filterFn(row, textVal, optVal)) return false;
        } else if (textVal && col.accessor) {
          const raw = col.accessor(row, idx);
          const str = raw !== null && raw !== undefined ? String(raw).toLowerCase() : "";
          if (!str.includes(textVal.toLowerCase())) return false;
        }
      }

      return true;
    });

    if (!sortCol) return filtered;
    const targetCol = columns.find((c) => c.key === sortCol);
    if (!targetCol || !targetCol.accessor) return filtered;

    return [...filtered].sort((a, b) => {
      const rawA = targetCol.accessor!(a, 0);
      const rawB = targetCol.accessor!(b, 0);
      const valA = typeof rawA === "number" ? rawA : String(rawA ?? "").toLowerCase();
      const valB = typeof rawB === "number" ? rawB : String(rawB ?? "").toLowerCase();
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [data, columns, quickSearch, colFilters, colOptionFilters, sortCol, sortDir]);

  useEffect(() => {
    onFilteredDataChange?.(processedRows);
  }, [processedRows, onFilteredDataChange]);

  const totalPages = Math.max(1, Math.ceil(processedRows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [processedRows.length, pageSize]);

  const activeFilterCount = useMemo(() => {
    let count = quickSearch.trim() ? 1 : 0;
    for (const col of columns) {
      if ((colFilters[col.key] || "").trim()) count++;
      const optVal = colOptionFilters[col.key] ?? col.defaultFilterOption ?? "all";
      if (col.filterOptions && optVal !== (col.defaultFilterOption ?? "all")) count++;
    }
    return count;
  }, [quickSearch, colFilters, colOptionFilters, columns]);

  const clearAllFilters = () => {
    setQuickSearch("");
    setColFilters({});
    const resetOpts: Record<string, string> = {};
    for (const c of columns) {
      if (c.filterOptions && c.defaultFilterOption) {
        resetOpts[c.key] = c.defaultFilterOption;
      }
    }
    setColOptionFilters(resetOpts);
    setSortCol(null);
    setPage(0);
  };

  const cellPadding =
    density === "compact"
      ? "px-3 py-2 text-xs"
      : density === "comfortable"
        ? "px-4 py-4 text-sm"
        : "px-3.5 py-3 text-xs sm:text-[13px]";

  const getAlignClasses = (align?: DataGridAlign) => {
    if (align === "center") return "justify-center text-center";
    if (align === "end") return "justify-end text-end";
    return "justify-start text-start";
  };

  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return (
    <div ref={rootRef} className="space-y-3">
      {/* DataGrid Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
          {searchable && (
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="h-3.5 w-3.5 text-[var(--shell-text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => {
                  setQuickSearch(e.target.value);
                  setPage(0);
                }}
                placeholder={
                  searchPlaceholder ||
                  (isAr ? "بحث سريع في الشبكة..." : "Quick filter grid...")
                }
                className="app-shell-bare-input w-full h-8 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] ps-8 pe-7 text-xs text-[var(--shell-text)] placeholder:text-[var(--shell-text-muted)] focus:outline-none focus:border-indigo-500"
              />
              {quickSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickSearch("");
                    setPage(0);
                  }}
                  className="absolute top-1/2 -translate-y-1/2 end-2 p-0.5 rounded-md text-[var(--shell-text-muted)] hover:text-[var(--shell-text)]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/12 border border-indigo-500/25 px-2.5 py-1 text-[11px] font-semibold text-indigo-400 light:text-indigo-700 tabular-nums">
            <span>{processedRows.length}</span>
            <span>{isAr ? "سجل" : processedRows.length === 1 ? "row" : "rows"}</span>
          </span>

          {(activeFilterCount > 0 || sortCol) && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-400 hover:bg-red-500/15 transition-colors"
            >
              <X className="h-3 w-3" />
              <span>{isAr ? "مسح الفلاتر" : "Reset Grid"}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {toolbarActions}

          {/* Density Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setDensityPopoverOpen((v) => !v);
                setColsPopoverOpen(false);
                setOpenColMenu(null);
              }}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] text-xs font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-hover)] transition-colors"
              title={isAr ? "كثافة الصفوف" : "Row density"}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isAr ? "الكثافة" : "Density"}</span>
            </button>

            {densityPopoverOpen && (
              <div className="app-shell-popover absolute end-0 mt-1.5 w-40 rounded-xl p-1.5 z-50 space-y-0.5">
                {(
                  [
                    { id: "compact", label: isAr ? "مضغوط" : "Compact" },
                    { id: "standard", label: isAr ? "قياسي" : "Standard" },
                    { id: "comfortable", label: isAr ? "مريح" : "Comfortable" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDensity(opt.id);
                      setDensityPopoverOpen(false);
                    }}
                    className={`w-full text-start px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      density === opt.id
                        ? "bg-indigo-600 text-white"
                        : "text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Columns Visibility Toggle */}
          {columns.some((c) => c.hideable !== false) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setColsPopoverOpen((v) => !v);
                  setDensityPopoverOpen(false);
                  setOpenColMenu(null);
                }}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] text-xs font-medium text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-hover)] transition-colors"
                title={isAr ? "الأعمدة" : "Columns"}
              >
                <Columns className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isAr ? "الأعمدة" : "Columns"}</span>
              </button>

              {colsPopoverOpen && (
                <div className="app-shell-popover absolute end-0 mt-1.5 w-48 rounded-xl p-2 z-50 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--shell-text-muted)] border-b border-[var(--shell-border)]">
                    {isAr ? "إظهار الأعمدة" : "Toggle Columns"}
                  </div>
                  {columns
                    .filter((c) => c.hideable !== false)
                    .map((col) => {
                      const isVisible = !hiddenCols[col.key];
                      const visibleCount = columns.filter((x) => !hiddenCols[x.key]).length;
                      return (
                        <label
                          key={col.key}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer hover:bg-[var(--shell-hover)]"
                        >
                          <input
                            type="checkbox"
                            checked={isVisible}
                            disabled={isVisible && visibleCount <= 2}
                            onChange={() =>
                              setHiddenCols((prev) => ({
                                ...prev,
                                [col.key]: !prev[col.key],
                              }))
                            }
                            className="w-3.5 h-3.5 rounded accent-indigo-600"
                          />
                          <span className="truncate text-[var(--shell-text)]">
                            {col.headerLabel ||
                              (typeof col.header === "string" ? col.header : col.key)}
                          </span>
                        </label>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main DataGrid Viewport */}
      <div
        id={printId}
        className={`rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] print:border-0 print:overflow-visible ${
          openColMenu ? "overflow-visible" : "overflow-x-auto shell-scroll"
        }`}
        style={{
          WebkitPrintColorAdjust: "exact",
          printColorAdjust: "exact",
        }}
      >
        {printHeader && printHeader(processedRows)}

        <div
          role="grid"
          style={{ minWidth: `${minGridWidth}px` }}
          className="w-full print:!min-w-0"
        >
          {/* Column Header Row */}
          <div
            role="row"
            style={{ gridTemplateColumns }}
            className="grid items-center border-b border-[var(--shell-border)] bg-[var(--shell-workspace)]/85 backdrop-blur-sm rounded-t-2xl select-none"
          >
            {visibleColumns.map((col) => {
              const isSorted = sortCol === col.key;
              const filterText = colFilters[col.key] || "";
              const optVal = colOptionFilters[col.key] ?? col.defaultFilterOption ?? "all";
              const isFiltered =
                Boolean(filterText.trim()) ||
                Boolean(col.filterOptions && optVal !== (col.defaultFilterOption ?? "all"));
              const isMenuOpen = openColMenu === col.key;
              const canSort = col.sortable !== false && Boolean(col.accessor);
              const canFilter = col.filterable !== false && Boolean(col.accessor || col.filterFn);

              const handleHeaderSort = () => {
                if (!canSort) return;
                if (sortCol !== col.key) {
                  setSortCol(col.key);
                  setSortDir("asc");
                } else if (sortDir === "asc") {
                  setSortDir("desc");
                } else {
                  setSortCol(null);
                }
              };

              return (
                <div
                  key={col.key}
                  role="columnheader"
                  aria-sort={
                    isSorted ? (sortDir === "asc" ? "ascending" : "descending") : "none"
                  }
                  className={`group relative flex items-center gap-1.5 px-3.5 py-3 text-[11px] font-bold uppercase tracking-wider text-[var(--shell-text-secondary)] ${getAlignClasses(
                    col.align
                  )} ${col.noPrint ? "no-print" : ""}`}
                >
                  <button
                    type="button"
                    disabled={!canSort}
                    onClick={handleHeaderSort}
                    className={`inline-flex items-center gap-1.5 truncate ${
                      canSort
                        ? "cursor-pointer hover:text-[var(--shell-text)]"
                        : "cursor-default"
                    } ${isSorted ? "text-indigo-400 light:text-indigo-600" : ""}`}
                  >
                    <span className="truncate">{col.header}</span>
                    {canSort && (
                      <span className="no-print inline-flex shrink-0">
                        {isSorted ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5 text-indigo-400 light:text-indigo-600" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-indigo-400 light:text-indigo-600" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-0 group-hover:opacity-60 transition-opacity" />
                        )}
                      </span>
                    )}
                  </button>

                  {canFilter && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenColMenu(isMenuOpen ? null : col.key);
                        setColsPopoverOpen(false);
                        setDensityPopoverOpen(false);
                      }}
                      className={`no-print p-1 rounded-md transition-all shrink-0 ${
                        isFiltered || isMenuOpen
                          ? "opacity-100 text-indigo-400 light:text-indigo-600 bg-indigo-500/15"
                          : "opacity-0 group-hover:opacity-100 text-[var(--shell-text-muted)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-hover)]"
                      }`}
                      title={isAr ? "تصفية وترتيب" : "Filter & Sort"}
                    >
                      <Filter className="h-3 w-3" />
                    </button>
                  )}

                  {isMenuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="app-shell-popover no-print absolute top-full start-2 mt-1 z-50 w-56 rounded-xl p-2.5 text-start font-normal normal-case tracking-normal text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--shell-border)] pb-1.5">
                        <span className="font-semibold text-[var(--shell-text)] truncate">
                          {col.headerLabel ||
                            (typeof col.header === "string" ? col.header : col.key)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOpenColMenu(null)}
                          className="p-0.5 rounded hover:bg-[var(--shell-hover)] text-[var(--shell-text-muted)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {canSort && (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSortCol(col.key);
                              setSortDir("asc");
                              setOpenColMenu(null);
                            }}
                            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-medium ${
                              isSorted && sortDir === "asc"
                                ? "border-indigo-500 bg-indigo-600 text-white"
                                : "border-[var(--shell-border)] hover:bg-[var(--shell-hover)]"
                            }`}
                          >
                            <ArrowUp className="h-3 w-3" /> Asc
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortCol(col.key);
                              setSortDir("desc");
                              setOpenColMenu(null);
                            }}
                            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-medium ${
                              isSorted && sortDir === "desc"
                                ? "border-indigo-500 bg-indigo-600 text-white"
                                : "border-[var(--shell-border)] hover:bg-[var(--shell-hover)]"
                            }`}
                          >
                            <ArrowDown className="h-3 w-3" /> Desc
                          </button>
                        </div>
                      )}

                      <input
                        type="text"
                        value={filterText}
                        onChange={(e) => {
                          setColFilters((prev) => ({
                            ...prev,
                            [col.key]: e.target.value,
                          }));
                          setPage(0);
                        }}
                        placeholder={
                          isAr ? "تصفية القيم..." : "Filter column..."
                        }
                        autoFocus
                        className="app-shell-bare-input w-full rounded-lg border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-2.5 py-1.5 text-xs text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
                      />

                      {col.filterOptions && (
                        <div className="flex gap-1 pt-0.5">
                          {col.filterOptions.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setColOptionFilters((prev) => ({
                                  ...prev,
                                  [col.key]: opt.value,
                                }));
                                setPage(0);
                              }}
                              className={`flex-1 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                                optVal === opt.value
                                  ? "border-indigo-500 bg-indigo-600 text-white"
                                  : "border-[var(--shell-border)] hover:bg-[var(--shell-hover)]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {(isFiltered || isSorted) && (
                        <button
                          type="button"
                          onClick={() => {
                            setColFilters((prev) => ({ ...prev, [col.key]: "" }));
                            if (col.filterOptions) {
                              setColOptionFilters((prev) => ({
                                ...prev,
                                [col.key]: col.defaultFilterOption ?? "all",
                              }));
                            }
                            if (isSorted) setSortCol(null);
                            setOpenColMenu(null);
                          }}
                          className="w-full py-1 rounded-lg text-[11px] font-medium text-red-400 hover:bg-red-500/10"
                        >
                          {isAr ? "مسح" : "Clear"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* DataGrid Body Rows */}
          <div role="rowgroup" className="divide-y divide-[var(--shell-border-subtle)]">
            {loading ? (
              <div className="px-4 py-12 text-center text-sm text-[var(--shell-text-muted)]">
                {loadingMessage || (isAr ? "جاري التحميل..." : "Loading records...")}
              </div>
            ) : processedRows.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-[var(--shell-text-muted)]">
                {emptyMessage ||
                  (isAr
                    ? "لا توجد سجلات مطابقة للبحث الحالي."
                    : "No records match the current filters.")}
              </div>
            ) : (
              processedRows.map((row, idx) => {
                const isVisibleOnPage =
                  idx >= safePage * pageSize && idx < (safePage + 1) * pageSize;
                const extraClass = rowClassName ? rowClassName(row, idx) : "";

                return (
                  <div
                    key={rowKey(row, idx)}
                    role="row"
                    style={{ gridTemplateColumns }}
                    onClick={() => onRowClick?.(row)}
                    className={`grid items-center transition-colors ${
                      onRowClick ? "cursor-pointer" : ""
                    } ${
                      extraClass ||
                      "hover:bg-[var(--shell-hover)] text-[var(--shell-text)]"
                    } ${isVisibleOnPage ? "" : "hidden print:grid"}`}
                  >
                    {visibleColumns.map((col) => (
                      <div
                        key={col.key}
                        role="gridcell"
                        className={`flex items-center min-w-0 ${cellPadding} ${getAlignClasses(
                          col.align
                        )} ${col.noPrint ? "no-print" : ""}`}
                      >
                        <div className="min-w-0 max-w-full truncate">
                          {col.render(row, idx)}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* DataGrid Footer & Pagination */}
      {!loading && processedRows.length > 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] px-4 py-2.5 text-xs text-[var(--shell-text-secondary)]">
          <div className="flex items-center gap-2">
            <span>{isAr ? "الصفوف لكل صفحة:" : "Rows per page:"}</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              className="app-shell-bare-input w-auto h-7 rounded-lg border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-2 text-xs font-semibold text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            >
              {pageSizeOptions.map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
            <span className="ms-2 tabular-nums text-[var(--shell-text-muted)]">
              {isAr
                ? `${safePage * pageSize + 1}–${Math.min(
                    (safePage + 1) * pageSize,
                    processedRows.length
                  )} من ${processedRows.length}`
                : `${safePage * pageSize + 1}–${Math.min(
                    (safePage + 1) * pageSize,
                    processedRows.length
                  )} of ${processedRows.length}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage(Math.max(0, safePage - 1))}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] text-xs font-semibold text-[var(--shell-text)] hover:bg-[var(--shell-hover)] disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <PrevIcon className="h-3.5 w-3.5" />
              <span>{isAr ? "السابق" : "Previous"}</span>
            </button>

            <span className="px-2.5 font-semibold tabular-nums text-[var(--shell-text)]">
              {safePage + 1} / {totalPages}
            </span>

            <button
              type="button"
              disabled={safePage + 1 >= totalPages}
              onClick={() => setPage(Math.min(totalPages - 1, safePage + 1))}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] text-xs font-semibold text-[var(--shell-text)] hover:bg-[var(--shell-hover)] disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <span>{isAr ? "التالي" : "Next"}</span>
              <NextIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataGrid;
