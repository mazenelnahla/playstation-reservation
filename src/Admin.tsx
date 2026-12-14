import { Clock3 } from "lucide-react";
import AppNameSettings from "./components/AppNameSettings";
import { deleteMenuItem } from "./DataHandle/storage";
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "./context/LanguageContext";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Coffee,
  Gamepad2,
  Plus,
  Settings,
  Trash2,
} from "./components/ui/Icons";
import DataGrid from "./components/ui/DataGrid";
import { SubscriptionSummary } from "./components/ui/SubscriptionSummary";

interface StationItem {
  id: number;
  name: string;
  stationType: string;
}

interface MenuItem {
  id: number;
  name: string;
  category: string;
  price: number;
}

const DEFAULT_RATES: Record<string, number> = {
  "PS5 Station": 30,
  "PS4 Station": 20,
  "VIP Room": 50,
  "Gaming PC": 25,
};

function SectionHeader({ icon: Icon, title, description, count }: {
  icon: typeof Gamepad2;
  title: string;
  description: string;
  count: string;
}) {
  return (
    <header className="flex items-center gap-3 border-b border-[var(--shell-border)] pb-4">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-500/15 text-indigo-400 light:text-indigo-700">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-semibold text-[var(--shell-text)]">{title}</h2>
        <p className="text-xs text-[var(--shell-text-muted)]">{description}</p>
      </div>
      <span className="rounded-lg bg-[var(--shell-workspace)] px-2.5 py-1 text-sm font-semibold tabular-nums text-[var(--shell-text-secondary)]">
        {count}
      </span>
    </header>
  );
}

export default function AdminPage() {
  const { language, formatDigits, formatWholeNumber } = useLanguage();
  const isAr = language === "ar";
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab");
  const activeTab = tab === "menu" || tab === "system" ? tab : "stations";

  // Stations & Rates
  const [stations, setStations] = useState<StationItem[]>([]);
  const [newStationName, setNewStationName] = useState("");
  const [newStationType, setNewStationType] = useState("PS5 Station");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryRate, setNewCategoryRate] = useState("");
  const [rates, setRates] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("hourly_station_rates");
      return saved ? { ...DEFAULT_RATES, ...JSON.parse(saved) } : DEFAULT_RATES;
    } catch {
      return DEFAULT_RATES;
    }
  });
  const [overtimeMode, setOvertimeMode] = useState<"standard" | "fixed" | "multiplier">(() => {
    try {
      const saved = localStorage.getItem("overtime_charging_rate");
      return saved ? JSON.parse(saved).mode || "standard" : "standard";
    } catch {
      return "standard";
    }
  });
  const [overtimeValue, setOvertimeValue] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("overtime_charging_rate");
      return saved ? Number(JSON.parse(saved).value || 1) : 1;
    } catch {
      return 1;
    }
  });

  // Café Menu
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuName, setMenuName] = useState("");
  const [menuCategory, setMenuCategory] = useState("Beverage");
  const [menuPrice, setMenuPrice] = useState("");

  // System & License
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "station" | "category" | "menu";
    id?: number;
    name: string;
  } | null>(null);
  const [techPassword, setTechPassword] = useState("");
  const [resetMsg, setResetMsg] = useState<{ success: boolean; text: string } | null>(null);

  const fetchAll = async () => {
    try {
      const [stRes, mnRes] = await Promise.all([
        fetch("/api/stations"),
        fetch("/api/menu"),
      ]);
      if (stRes.ok) setStations(await stRes.json());
      if (mnRes.ok) setMenuItems(await mnRes.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleAddStation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStationName.trim()) return;
    const res = await fetch("/api/stations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newStationName.trim(), stationType: newStationType }),
    });
    if (res.ok) {
      setNewStationName("");
      fetchAll();
    }
  };

  const handleDeleteStation = async (id: number) => {
    const res = await fetch(`/api/stations/${id}`, { method: "DELETE" });
    if (res.ok) fetchAll();
  };

  const handleSaveRates = () => {
    localStorage.setItem("hourly_station_rates", JSON.stringify(rates));
    localStorage.setItem(
      "overtime_charging_rate",
      JSON.stringify({ mode: overtimeMode, value: overtimeValue })
    );
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCategoryName.trim();
    const price = Number(newCategoryRate);
    if (!name || !Number.isFinite(price) || price < 0) return;
    const next = { ...rates, [name]: price };
    setRates(next);
    localStorage.setItem("hourly_station_rates", JSON.stringify(next));
    if (!newStationType) setNewStationType(name);
    setNewCategoryName("");
    setNewCategoryRate("");
  };

  const handleRemoveCategory = async (category: string) => {
    const next = { ...rates };
    delete next[category];
    setRates(next);
    localStorage.setItem("hourly_station_rates", JSON.stringify(next));
    if (newStationType === category) {
      setNewStationType(Object.keys(next)[0] || "");
    }
    const matching = stations.filter((s) => s.stationType === category);
    for (const st of matching) {
      await fetch(`/api/stations/${st.id}`, { method: "DELETE" });
    }
    if (matching.length > 0) fetchAll();
  };

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuName.trim() || !menuPrice) return;
    const res = await fetch("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: menuName.trim(),
        category: menuCategory,
        price: Number(menuPrice),
      }),
    });
    if (res.ok) {
      setMenuName("");
      setMenuPrice("");
      fetchAll();
    }
  };

  const handleDeleteMenu = async (id: number) => {
    const res = await fetch(`/api/menu/${id}`, { method: "DELETE" });
    if (res.ok) fetchAll();
  };

  const handleResetDatabase = async () => {
    if (!techPassword.trim()) return;
    setResetMsg(null);
    const res = await fetch("/api/admin/reset-database", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: techPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setTechPassword("");
      setResetMsg({ success: true, text: isAr ? "تمت إعادة تعيين قاعدة البيانات" : "Database reset complete" });
      fetchAll();
    } else {
      setResetMsg({ success: false, text: data.error || "Reset failed" });
    }
  };

  const tabs = [
    { id: "stations" as const, short: isAr ? "الأجهزة" : "Stations", label: isAr ? "الأجهزة والأسعار" : "Stations & Pricing", Icon: Gamepad2 },
    { id: "menu" as const, short: isAr ? "الكافيه" : "Café", label: isAr ? "قائمة الكافيه" : "Café Menu", Icon: Coffee },
    { id: "system" as const, short: isAr ? "النظام" : "System", label: isAr ? "النظام والترخيص" : "System & License", Icon: Settings },
  ];

  return (
    <div className="admin-panel w-full space-y-4 sm:space-y-5">
      <div className="admin-heading flex flex-col gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--shell-text)]">
          {isAr ? "إعدادات الإدارة" : "Admin settings"}
        </h1>
        <nav aria-label={isAr ? "أقسام الإدارة" : "Admin sections"}
          className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-1">
          {tabs.map(({ id, label, short, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-pressed={active}
                onClick={() => setSearchParams((params) => {
                  const next = new URLSearchParams(params);
                  if (id === "stations") next.delete("tab");
                  else next.set("tab", id);
                  return next;
                }, { replace: true })}
                className={`admin-tab flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-hover)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="admin-tab-short">{short}</span>
                <span className="admin-tab-full hidden">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab 1: Stations & Pricing */}
      {activeTab === "stations" && (
        <div className="admin-columns grid grid-cols-1 gap-4 sm:gap-5">
          {/* Physical Stations Card */}
          <div className="admin-card min-w-0 space-y-4 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-4 sm:p-5">
            <SectionHeader
              icon={Gamepad2}
              title={isAr ? "الأجهزة والغرف" : "Stations & rooms"}
              description={isAr ? "إدارة أجهزة الصالة وفئاتها" : "Manage stations and their categories"}
              count={formatDigits(stations.length)}
            />

            <form onSubmit={handleAddStation} className="admin-add grid gap-2">
              <input
                type="text"
                value={newStationName}
                onChange={(e) => setNewStationName(e.target.value)}
                placeholder={isAr ? "اسم الجهاز" : "Station name"}
                className="min-w-0 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              />
              <select
                aria-label={isAr ? "فئة الجهاز" : "Station category"}
                value={newStationType}
                onChange={(e) => setNewStationType(e.target.value)}
                className="min-w-0 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              >
                {Object.keys(rates).map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? "إضافة" : "Add"}</span>
              </button>
            </form>

            {stations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--shell-border)] py-8 text-center text-xs text-[var(--shell-text-muted)]">
                {isAr ? "لا توجد أجهزة مضافة بعد" : "No stations added yet"}
              </div>
            ) : (
              <div className="divide-y divide-[var(--shell-border-subtle)] max-h-[30rem] overflow-y-auto shell-scroll">
                {stations.map((st) => (
                  <div
                    key={st.id}
                    className="py-2.5 px-1 rounded-lg hover:bg-[var(--shell-hover)] flex items-center justify-between gap-3 text-sm transition-colors"
                  >
                    <div className="grid flex-1 grid-cols-2 items-center gap-2 min-w-0">
                      <span title={st.name} className="font-semibold text-[var(--shell-text)] truncate">
                        {st.name}
                      </span>
                      <span title={st.stationType} className="max-w-full truncate justify-self-start rounded-md bg-[var(--shell-workspace)] border border-[var(--shell-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--shell-text-secondary)]">
                        {st.stationType}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: "station", id: st.id, name: st.name })}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition-colors shrink-0"
                      title={isAr ? "حذف" : "Delete"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Categories & Hourly Rates Card */}
          <div className="admin-card min-w-0 space-y-4 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-4 sm:p-5">
            <SectionHeader
              icon={Clock3}
              title={isAr ? "الفئات وأسعار الساعة" : "Categories & hourly rates"}
              description={isAr ? "تحديد سعر الساعة لكل فئة" : "Set the hourly rate for each category"}
              count={formatDigits(Object.keys(rates).length)}
            />

            <form onSubmit={handleAddCategory} className="admin-add grid gap-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder={isAr ? "اسم الفئة" : "Category name"}
                className="min-w-0 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              />
              <input
                type="number"
                value={newCategoryRate}
                onChange={(e) => setNewCategoryRate(e.target.value)}
                placeholder={isAr ? "السعر/ساعة" : "EGP/hr"}
                className="min-w-0 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? "إضافة فئة" : "Add"}</span>
              </button>
            </form>

            <div className="divide-y divide-[var(--shell-border-subtle)]">
              {Object.entries(rates).map(([type, price]) => (
                <div key={type} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[var(--shell-text)] truncate">{type}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      value={price}
                      onChange={(e) =>
                        setRates((prev) => ({ ...prev, [type]: Number(e.target.value) }))
                      }
                      aria-label={type}
                      className="w-16 sm:w-24 h-9 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-end font-semibold tabular-nums text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
                    />
                    <span className="text-xs text-[var(--shell-text-muted)] w-12">{isAr ? "ج.م/ساعة" : "EGP/hr"}</span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: "category", name: type })}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition-colors"
                      title={isAr ? "حذف الفئة بالكامل" : "Remove entire category"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] p-3 space-y-3">
              <div className="text-sm font-semibold text-[var(--shell-text)]">
                {isAr ? "حساب الوقت الإضافي" : "Overtime pricing"}
              </div>
              <div className={`grid gap-2 ${overtimeMode !== "standard" ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
                <select
                  aria-label={isAr ? "حساب الوقت الإضافي" : "Overtime pricing"}
                  value={overtimeMode}
                  onChange={(e) => setOvertimeMode(e.target.value as any)}
                  className="h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
                >
                  <option value="standard">{isAr ? `سعر الساعة ÷ ${formatDigits(60)}` : "Hourly rate ÷ 60"}</option>
                  <option value="fixed">{isAr ? "سعر ثابت (ج.م/دقيقة)" : "Fixed EGP / min"}</option>
                  <option value="multiplier">{isAr ? "مضاعف السعر" : "Multiplier"}</option>
                </select>
                {overtimeMode !== "standard" && (
                  <input
                    type="number"
                    step="0.1"
                    aria-label={isAr ? "قيمة الوقت الإضافي" : "Overtime value"}
                    value={overtimeValue}
                    onChange={(e) => setOvertimeValue(Number(e.target.value))}
                    className="h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
                  />
                )}
              </div>
              <button
                type="button"
                onClick={handleSaveRates}
                className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors"
              >
                {isAr ? "حفظ الأسعار" : "Save Pricing Settings"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Café Menu */}
      {activeTab === "menu" && (
        <div className="admin-card min-w-0 space-y-4 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-4 sm:p-5">
          <SectionHeader
            icon={Coffee}
            title={isAr ? "قائمة الكافيه" : "Café menu"}
            description={isAr ? "إدارة الأصناف المتاحة للطلبات" : "Manage items available during sessions"}
            count={formatDigits(menuItems.length)}
          />

          <form onSubmit={handleAddMenu} className="admin-menu-add grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={menuName}
              onChange={(e) => setMenuName(e.target.value)}
              placeholder={isAr ? "اسم الصنف" : "Item name"}
              className="col-span-2 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            />
            <select
              aria-label={isAr ? "فئة الصنف" : "Item category"}
              value={menuCategory}
              onChange={(e) => setMenuCategory(e.target.value)}
              className="min-w-0 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            >
              <option value="Beverage">{isAr ? "مشروبات" : "Beverage"}</option>
              <option value="Snack">{isAr ? "وجبات خفيفة" : "Snack"}</option>
              <option value="Other">{isAr ? "أخرى" : "Other"}</option>
            </select>
            <input
              type="number"
              value={menuPrice}
              onChange={(e) => setMenuPrice(e.target.value)}
              placeholder={isAr ? "السعر (جنيه)" : "Price (EGP)"}
              className="min-w-0 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="col-span-2 h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? "إضافة صنف" : "Add Item"}</span>
            </button>
          </form>

          <DataGrid<MenuItem>
            data={menuItems}
            bulkDelete={{ remove: (item) => deleteMenuItem(item.id), refresh: fetchAll }}
            rowKey={(item) => item.id}
            searchPlaceholder={isAr ? "البحث في قائمة الكافيه…" : "Search the café menu…"}
            emptyMessage={menuItems.length ? undefined : (isAr ? "لا توجد أصناف في القائمة بعد" : "No menu items added yet")}
            cardsOnSmallScreens
            columns={[
              {
                key: "name",
                header: isAr ? "الصنف" : "Item",
                minWidth: 140,
                flex: 2,
                accessor: (item) => item.name,
                render: (item) => <span className="font-semibold">{item.name}</span>,
              },
              {
                key: "category",
                header: isAr ? "الفئة" : "Category",
                minWidth: 100,
                accessor: (item) => item.category,
                render: (item) => item.category,
              },
              {
                key: "price",
                header: isAr ? "السعر" : "Price",
                minWidth: 100,
                accessor: (item) => item.price,
                render: (item) => <bdi>{formatWholeNumber(item.price)} {isAr ? "ج.م" : "EGP"}</bdi>,
              },
              {
                key: "actions",
                header: isAr ? "إجراءات" : "Actions",
                width: "88px",
                align: "center",
                hideable: false,
                render: (item) => (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ type: "menu", id: item.id, name: item.name })}
                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition-colors"
                    aria-label={isAr ? `حذف ${item.name}` : `Remove ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* Tab 3: System & License */}
      {activeTab === "system" && (
        <div className="admin-system grid items-start gap-4 sm:gap-5">
          <AppNameSettings />
          <section className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-3">
            <SubscriptionSummary />
          </section>

          {/* Reset database Card */}
          <div className="min-w-0 rounded-2xl border border-red-500/30 light:border-red-300 bg-red-950/20 light:bg-red-50 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-red-400 light:text-red-700 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>{isAr ? "إعادة تعيين قاعدة البيانات" : "Reset database"}</span>
              </h2>
              <p className="text-xs text-[var(--shell-text-secondary)] mt-1">
                {isAr
                  ? "إعادة تعيين قاعدة البيانات ستحذف جميع الجلسات والسجلات."
                  : "Resetting the database wipes all operational sessions, orders, and logs."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <input
                type="password"
                value={techPassword}
                onChange={(e) => setTechPassword(e.target.value)}
                placeholder={isAr ? "كلمة مرور الإدارة" : "Tech Password"}
                className="min-w-0 basis-40 grow h-10 rounded-xl border border-red-500/30 light:border-red-300 bg-[var(--shell-workspace)] light:bg-white light:text-slate-900 px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleResetDatabase}
                className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors shrink-0"
              >
                {isAr ? "إعادة تعيين" : "Reset Database"}
              </button>
            </div>
            {resetMsg && (
              <div role="status" className={`text-xs font-medium ${resetMsg.success ? "status-success" : "text-red-400 light:text-red-700"}`}>
                {resetMsg.text}
              </div>
            )}
          </div>
        </div>
      )}

      {confirmDelete &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="app-shell-popover w-full max-w-sm rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400 shrink-0">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[var(--shell-text)]">
                    {isAr ? "تأكيد الحذف" : "Confirm Delete"}
                  </h3>
                  <p className="text-xs text-[var(--shell-text-muted)]">
                    {isAr
                      ? `هل أنت متأكد من حذف "${confirmDelete.name}"؟`
                      : `Are you sure you want to delete "${confirmDelete.name}"?`}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="h-9 px-4 rounded-xl border border-[var(--shell-border)] text-sm font-medium hover:bg-[var(--shell-hover)] transition-colors"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = confirmDelete;
                    setConfirmDelete(null);
                    if (target.type === "station" && target.id != null) {
                      await handleDeleteStation(target.id);
                    } else if (target.type === "category") {
                      await handleRemoveCategory(target.name);
                    } else if (target.type === "menu" && target.id != null) {
                      await handleDeleteMenu(target.id);
                    }
                  }}
                  className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors"
                >
                  {isAr ? "حذف" : "Delete"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
