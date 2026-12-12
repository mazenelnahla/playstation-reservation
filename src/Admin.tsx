import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "./context/LanguageContext";
import {
  applyFontScale,
  DEFAULT_FONT_SCALE,
  getStoredFontScale,
  MAX_FONT_SCALE,
  MIN_FONT_SCALE,
} from "./lib/fontScale";
import {
  AlertTriangle,
  Coffee,
  Gamepad2,
  KeyRound,
  Plus,
  Settings,
  Shield,
  Trash2,
} from "./components/ui/Icons";
import type { LicenseStatus } from "./components/LicenseGuard";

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

export default function AdminPage() {
  const { language, formatDigits } = useLanguage();
  const isAr = language === "ar";
  const [activeTab, setActiveTab] = useState<"stations" | "menu" | "system">("stations");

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
  const [fontScale, setFontScale] = useState<number>(() => getStoredFontScale());
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "station" | "category" | "menu";
    id?: number;
    name: string;
  } | null>(null);
  const [license, setLicense] = useState<LicenseStatus | null>(null);
  const [renewKey, setRenewKey] = useState("");
  const [renewPlan, setRenewPlan] = useState<"Weekly" | "Monthly" | "Yearly">("Monthly");
  const [renewMsg, setRenewMsg] = useState("");
  const [techPassword, setTechPassword] = useState("");
  const [resetMsg, setResetMsg] = useState("");

  const fetchAll = async () => {
    try {
      const [stRes, mnRes, licRes] = await Promise.all([
        fetch("/api/stations"),
        fetch("/api/menu"),
        fetch("/api/license/status"),
      ]);
      if (stRes.ok) setStations(await stRes.json());
      if (mnRes.ok) setMenuItems(await mnRes.json());
      if (licRes.ok) setLicense(await licRes.json());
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

  const handleRenewLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    setRenewMsg("");
    const res = await fetch("/api/license/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ licenseKey: renewKey.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      setLicense(data);
      setRenewKey("");
      setRenewMsg(isAr ? "تم تفعيل الاشتراك بنجاح" : "Subscription updated successfully");
    } else {
      setRenewMsg(data.error || "Invalid license key");
    }
  };

  const handleResetDatabase = async () => {
    if (!techPassword.trim()) return;
    setResetMsg("");
    const res = await fetch("/api/admin/reset-database", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: techPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setTechPassword("");
      setResetMsg(isAr ? "تمت إعادة تعيين قاعدة البيانات" : "Database reset complete");
      fetchAll();
    } else {
      setResetMsg(data.error || "Reset failed");
    }
  };

  const tabs = [
    { id: "stations" as const, label: isAr ? "الأجهزة والأسعار" : "Stations & Pricing", Icon: Gamepad2 },
    { id: "menu" as const, label: isAr ? "قائمة الكافيه" : "Café Menu", Icon: Coffee },
    { id: "system" as const, label: isAr ? "النظام والترخيص" : "System & License", Icon: Settings },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--shell-border)] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--shell-text)]">
            {isAr ? "لوحة تحكم الإدارة" : "Admin Settings Console"}
          </h1>
          <p className="text-sm text-[var(--shell-text-muted)] mt-1">
            {isAr
              ? "إدارة الأجهزة، التسعير، قائمة الكافيه، وإعدادات النظام"
              : "Configure stations, hourly rates, café menu, and system preferences"}
          </p>
        </div>

        {/* 3-Tab Segmented Navigation */}
        <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-1 self-start sm:self-auto">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-[var(--shell-text-secondary)] hover:text-[var(--shell-text)] hover:bg-[var(--shell-hover)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Stations & Pricing */}
      {activeTab === "stations" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          {/* Physical Stations Card */}
          <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 light:text-indigo-600">
                  <Gamepad2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--shell-text)]">
                    {isAr ? "الأجهزة والغرف" : "Physical Stations"}
                  </h2>
                  <p className="text-xs text-[var(--shell-text-muted)]">
                    {isAr ? "إضافة أو حذف أجهزة الصالة" : "Add or remove lounge consoles"}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-indigo-500/15 border border-indigo-500/25 px-2.5 py-0.5 text-xs font-semibold text-indigo-400 light:text-indigo-700 tabular-nums">
                {formatDigits(stations.length)}
              </span>
            </div>

            <form onSubmit={handleAddStation} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newStationName}
                onChange={(e) => setNewStationName(e.target.value)}
                placeholder={isAr ? "اسم الجهاز (مثال: PS5 #3)" : "Station name (e.g. PS5 #3)"}
                className="flex-1 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              />
              <select
                value={newStationType}
                onChange={(e) => setNewStationType(e.target.value)}
                className="sm:w-36 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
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
              <div className="divide-y divide-[var(--shell-border-subtle)] max-h-[380px] overflow-y-auto shell-scroll pe-1">
                {stations.map((st) => (
                  <div
                    key={st.id}
                    className="py-2.5 px-2 -mx-2 rounded-xl hover:bg-[var(--shell-hover)] flex items-center justify-between gap-3 text-sm transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-semibold text-[var(--shell-text)] truncate">
                        {st.name}
                      </span>
                      <span className="shrink-0 rounded-md bg-[var(--shell-workspace)] border border-[var(--shell-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--shell-text-secondary)]">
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
          <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[var(--shell-text)]">
                  {isAr ? "الفئات وأسعار الساعة" : "Categories & Hourly Rates"}
                </h2>
                <p className="text-xs text-[var(--shell-text-muted)]">
                  {isAr ? "تحديد أسعار الساعة وقواعد الوقت الإضافي" : "Manage hourly pricing tiers and overtime rules"}
                </p>
              </div>
              <span className="rounded-full bg-indigo-500/15 border border-indigo-500/25 px-2.5 py-0.5 text-xs font-semibold text-indigo-400 light:text-indigo-700 tabular-nums">
                {formatDigits(Object.keys(rates).length)}
              </span>
            </div>

            <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder={isAr ? "اسم الفئة (مثال: VR Room)" : "New category (e.g. VR Room)"}
                className="flex-1 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              />
              <input
                type="number"
                value={newCategoryRate}
                onChange={(e) => setNewCategoryRate(e.target.value)}
                placeholder={isAr ? "السعر/ساعة" : "EGP/hr"}
                className="sm:w-28 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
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
                      className="w-24 h-9 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-end font-semibold tabular-nums text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
                    />
                    <span className="text-xs text-[var(--shell-text-muted)] w-12">EGP/hr</span>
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

            <div className="pt-4 border-t border-[var(--shell-border)] space-y-3">
              <div className="text-sm font-semibold text-[var(--shell-text)]">
                {isAr ? "حساب الوقت الإضافي" : "Overtime Charging Rule"}
              </div>
              <div className={`grid gap-2 ${overtimeMode !== "standard" ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
                <select
                  value={overtimeMode}
                  onChange={(e) => setOvertimeMode(e.target.value as any)}
                  className="h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
                >
                  <option value="standard">Standard (Hourly / 60)</option>
                  <option value="fixed">Fixed EGP / min</option>
                  <option value="multiplier">Multiplier</option>
                </select>
                {overtimeMode !== "standard" && (
                  <input
                    type="number"
                    step="0.1"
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
        <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 light:text-indigo-600">
                <Coffee className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--shell-text)]">
                  {isAr ? "إدارة قائمة المشروبات والمأكولات" : "Café & Snacks Menu"}
                </h2>
                <p className="text-xs text-[var(--shell-text-muted)]">
                  {isAr ? "إضافة أو حذف الأصناف المتاحة للطلبات" : "Manage items available for in-session snack orders"}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-indigo-500/15 border border-indigo-500/25 px-2.5 py-0.5 text-xs font-semibold text-indigo-400 light:text-indigo-700 tabular-nums">
              {formatDigits(menuItems.length)}
            </span>
          </div>

          <form onSubmit={handleAddMenu} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={menuName}
              onChange={(e) => setMenuName(e.target.value)}
              placeholder={isAr ? "اسم الصنف" : "Item name"}
              className="sm:col-span-5 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            />
            <select
              value={menuCategory}
              onChange={(e) => setMenuCategory(e.target.value)}
              className="sm:col-span-3 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            >
              <option value="Beverage">Beverage</option>
              <option value="Snack">Snack</option>
              <option value="Other">Other</option>
            </select>
            <input
              type="number"
              value={menuPrice}
              onChange={(e) => setMenuPrice(e.target.value)}
              placeholder={isAr ? "السعر (جنيه)" : "Price (EGP)"}
              className="sm:col-span-2 h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-sm text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="sm:col-span-2 h-10 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? "إضافة صنف" : "Add Item"}</span>
            </button>
          </form>

          {menuItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--shell-border)] py-10 text-center text-xs text-[var(--shell-text-muted)]">
              {isAr ? "لا توجد أصناف في القائمة بعد" : "No menu items added yet"}
            </div>
          ) : (
            <div className="divide-y divide-[var(--shell-border-subtle)] max-h-[420px] overflow-y-auto shell-scroll pe-1">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 px-2 -mx-2 rounded-xl hover:bg-[var(--shell-hover)] flex items-center justify-between gap-3 text-sm transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-semibold text-[var(--shell-text)] truncate">
                      {item.name}
                    </span>
                    <span className="shrink-0 rounded-md bg-[var(--shell-workspace)] border border-[var(--shell-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--shell-text-secondary)]">
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-indigo-400 light:text-indigo-600 tabular-nums">
                      {formatDigits(item.price)} EGP
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: "menu", id: item.id, name: item.name })}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition-colors"
                      title={isAr ? "حذف" : "Delete"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: System & License */}
      {activeTab === "system" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Display Font Scale Card */}
          <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[var(--shell-text)]">
                {isAr ? "حجم خط الواجهة" : "Display Font Scale"}
              </h2>
              <p className="text-xs text-[var(--shell-text-muted)] mt-0.5">
                {isAr ? "تعديل حجم النصوص في جميع الصفحات" : "Adjust global typography scale across the interface"}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min={MIN_FONT_SCALE}
                max={MAX_FONT_SCALE}
                step={5}
                value={fontScale}
                onChange={(e) => setFontScale(applyFontScale(Number(e.target.value)))}
                className="flex-1 accent-indigo-500"
              />
              <span className="text-sm font-mono font-semibold w-14 text-end text-[var(--shell-text)] tabular-nums">
                {fontScale}%
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[95, DEFAULT_FONT_SCALE, 110, 120].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFontScale(applyFontScale(preset))}
                  className={`h-9 rounded-xl text-xs font-semibold border transition-colors ${
                    fontScale === preset
                      ? "border-indigo-500 bg-indigo-600 text-white"
                      : "border-[var(--shell-border)] bg-[var(--shell-workspace)] text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)]"
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>

          {/* Subscription License Card */}
          <div className="rounded-2xl border border-[var(--shell-border)] bg-[var(--shell-elevated)] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 light:text-indigo-600">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--shell-text)]">
                  {isAr ? "ترخيص الاشتراك" : "Subscription License"}
                </h2>
                <p className="text-xs text-[var(--shell-text-muted)]">
                  {isAr ? "عرض أو تجديد مفتاح الترخيص" : "View active plan details or apply a new license key"}
                </p>
              </div>
            </div>

            {license && (
              <div className="rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--shell-text-muted)]">Plan</span>
                  <strong className="text-[var(--shell-text)]">{license.planName}</strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--shell-text-muted)]">Machine ID</span>
                  <span className="font-mono text-[var(--shell-text-secondary)] truncate max-w-[200px]">
                    {license.machineId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--shell-text-muted)]">Status</span>
                  <span className="font-semibold text-indigo-400 light:text-indigo-600">
                    {license.daysRemaining !== null && license.daysRemaining !== undefined
                      ? (isAr ? `متبقٍ ${formatDigits(license.daysRemaining)} يوم` : `${license.daysRemaining} days remaining`)
                      : "Lifetime"}
                  </span>
                </div>
              </div>
            )}

            <form onSubmit={handleRenewLicense} className="space-y-2.5">
              <input
                type="text"
                value={renewKey}
                onChange={(e) => setRenewKey(e.target.value)}
                placeholder="PS2...."
                className="w-full h-10 rounded-xl border border-[var(--shell-border)] bg-[var(--shell-workspace)] px-3 text-xs font-mono text-[var(--shell-text)] focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition-colors"
              >
                {isAr ? "تحديث الترخيص" : "Update / Renew License"}
              </button>
              {renewMsg && (
                <div className="text-xs text-indigo-400 light:text-indigo-600 font-medium">
                  {renewMsg}
                </div>
              )}
            </form>
          </div>

          {/* Danger Zone Card */}
          <div className="lg:col-span-2 rounded-2xl border border-red-500/30 light:border-red-300 bg-red-950/20 light:bg-red-50 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-red-400 light:text-red-700 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>{isAr ? "منطقة الخطر" : "Danger Zone"}</span>
              </h2>
              <p className="text-xs text-[var(--shell-text-secondary)] mt-1">
                {isAr
                  ? "إعادة تعيين قاعدة البيانات ستحذف جميع الجلسات والسجلات."
                  : "Resetting the database wipes all operational sessions, orders, and logs."}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
              <input
                type="password"
                value={techPassword}
                onChange={(e) => setTechPassword(e.target.value)}
                placeholder={isAr ? "كلمة مرور الإدارة" : "Tech Password"}
                className="flex-1 h-10 rounded-xl border border-red-500/30 light:border-red-300 bg-[var(--shell-workspace)] light:bg-white light:text-slate-900 px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleResetDatabase}
                className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition-colors shrink-0"
              >
                {isAr ? "إعادة تعيين" : "Reset Database"}
              </button>
            </div>
            {resetMsg && <div className="text-xs text-amber-400 light:text-amber-700 font-medium">{resetMsg}</div>}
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
