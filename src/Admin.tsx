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
  const { language } = useLanguage();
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {isAr ? "لوحة تحكم الإدارة" : "Admin Settings Console"}
        </h1>
        <p className="text-sm text-[var(--shell-text-muted)] mt-1">
          {isAr
            ? "إدارة الأجهزة، التسعير، قائمة الكافيه، وإعدادات النظام"
            : "Configure stations, hourly rates, café menu, and system preferences"}
        </p>
      </div>

      {/* 3-Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b app-shell-divider pb-3">
        {tabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? "bg-indigo-600 text-white"
                  : "bg-[var(--shell-elevated)]/60 text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Stations & Pricing */}
      {activeTab === "stations" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border app-shell-divider bg-[var(--shell-elevated)]/40 p-5 space-y-4">
            <h2 className="text-base font-semibold">
              {isAr ? "الأجهزة والغرف" : "Physical Stations"}
            </h2>
            <form onSubmit={handleAddStation} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newStationName}
                onChange={(e) => setNewStationName(e.target.value)}
                placeholder={isAr ? "اسم الجهاز (مثال: PS5 #3)" : "Station name (e.g. PS5 #3)"}
                className="flex-1 rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
              />
              <select
                value={newStationType}
                onChange={(e) => setNewStationType(e.target.value)}
                className="sm:w-40 rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
              >
                {Object.keys(rates).map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? "إضافة" : "Add"}</span>
              </button>
            </form>

            <div className="divide-y divide-white/5">
              {stations.map((st) => (
                <div key={st.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium">{st.name}</span>
                    <span className="ms-2 text-xs text-[var(--shell-text-muted)]">
                      ({st.stationType})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ type: "station", id: st.id, name: st.name })}
                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border app-shell-divider bg-[var(--shell-elevated)]/40 p-5 space-y-4">
            <h2 className="text-base font-semibold">
              {isAr ? "الفئات وأسعار الساعة" : "Categories & Hourly Rates"}
            </h2>
            <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder={isAr ? "اسم الفئة (مثال: VR Room)" : "New category (e.g. VR Room)"}
                className="flex-1 rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={newCategoryRate}
                onChange={(e) => setNewCategoryRate(e.target.value)}
                placeholder={isAr ? "السعر/ساعة" : "EGP/hr"}
                className="sm:w-28 rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? "إضافة فئة" : "Add"}</span>
              </button>
            </form>
            <div className="space-y-3">
              {Object.entries(rates).map(([type, price]) => (
                <div key={type} className="flex items-center justify-between gap-2">
                  <span className="text-sm truncate">{type}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      value={price}
                      onChange={(e) =>
                        setRates((prev) => ({ ...prev, [type]: Number(e.target.value) }))
                      }
                      className="w-24 rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-1.5 text-sm text-end"
                    />
                    <span className="text-xs text-[var(--shell-text-muted)]">EGP/hr</span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: "category", name: type })}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15"
                      title={isAr ? "حذف الفئة بالكامل" : "Remove entire category"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t app-shell-divider space-y-3">
              <div className="text-sm font-medium">
                {isAr ? "حساب الوقت الإضافي" : "Overtime Charging Rule"}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={overtimeMode}
                  onChange={(e) => setOvertimeMode(e.target.value as any)}
                  className="rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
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
                    className="rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
                  />
                )}
              </div>
              <button
                type="button"
                onClick={handleSaveRates}
                className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 text-sm font-semibold text-white"
              >
                {isAr ? "حفظ الأسعار" : "Save Pricing Settings"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Café Menu */}
      {activeTab === "menu" && (
        <div className="rounded-2xl border app-shell-divider bg-[var(--shell-elevated)]/40 p-5 space-y-4">
          <h2 className="text-base font-semibold">
            {isAr ? "إدارة قائمة المشروبات والمأكولات" : "Café & Snacks Menu"}
          </h2>
          <form onSubmit={handleAddMenu} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={menuName}
              onChange={(e) => setMenuName(e.target.value)}
              placeholder={isAr ? "اسم الصنف" : "Item name"}
              className="rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
            />
            <select
              value={menuCategory}
              onChange={(e) => setMenuCategory(e.target.value)}
              className="rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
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
              className="rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? "إضافة صنف" : "Add Item"}</span>
            </button>
          </form>

          <div className="divide-y divide-white/5">
            {menuItems.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium">{item.name}</span>
                  <span className="ms-2 text-xs text-[var(--shell-text-muted)]">
                    {item.category} • {item.price} EGP
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDelete({ type: "menu", id: item.id, name: item.name })}
                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: System & License */}
      {activeTab === "system" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border app-shell-divider bg-[var(--shell-elevated)]/40 p-5 space-y-4">
            <h2 className="text-base font-semibold">
              {isAr ? "حجم خط الواجهة" : "Display Font Scale"}
            </h2>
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
              <span className="text-sm font-mono w-12 text-end">{fontScale}%</span>
            </div>
            <div className="flex gap-2">
              {[95, DEFAULT_FONT_SCALE, 110, 120].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFontScale(applyFontScale(preset))}
                  className={`px-3 py-1 rounded-lg text-xs border ${
                    fontScale === preset
                      ? "border-indigo-500 bg-indigo-500/15 text-indigo-400 light:text-indigo-700"
                      : "border-white/10"
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border app-shell-divider bg-[var(--shell-elevated)]/40 p-5 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-400" />
              <span>{isAr ? "ترخيص الاشتراك" : "Subscription License"}</span>
            </h2>
            {license && (
              <div className="text-xs space-y-1 text-[var(--shell-text-secondary)]">
                <div>Plan: <strong className="text-white">{license.planName}</strong></div>
                <div>Machine ID: <span className="font-mono">{license.machineId}</span></div>
                <div>
                  Status:{" "}
                  <span className="text-slate-400 font-semibold">
                    {license.daysRemaining !== null && license.daysRemaining !== undefined
                      ? `${license.daysRemaining} days remaining`
                      : "Lifetime"}
                  </span>
                </div>
              </div>
            )}
            <form onSubmit={handleRenewLicense} className="space-y-2">
              <input
                type="text"
                value={renewKey}
                onChange={(e) => setRenewKey(e.target.value)}
                placeholder="PS1...."
                className="w-full rounded-xl border border-white/10 bg-[var(--shell-workspace)] px-3 py-2 text-xs font-mono"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 text-sm font-semibold text-white"
              >
                {isAr ? "تحديث الترخيص" : "Update / Renew License"}
              </button>
              {renewMsg && <div className="text-xs text-slate-400">{renewMsg}</div>}
            </form>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-red-500/30 light:border-red-300 bg-red-950/20 light:bg-red-50 p-5 space-y-3">
            <h2 className="text-base font-semibold text-red-400 light:text-red-700 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span>{isAr ? "منطقة الخطر" : "Danger Zone"}</span>
            </h2>
            <p className="text-xs text-[var(--shell-text-secondary)]">
              {isAr
                ? "إعادة تعيين قاعدة البيانات ستحذف جميع الجلسات والسجلات."
                : "Resetting the database wipes all operational sessions, orders, and logs."}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 max-w-md">
              <input
                type="password"
                value={techPassword}
                onChange={(e) => setTechPassword(e.target.value)}
                placeholder={isAr ? "كلمة مرور الإدارة" : "Tech Password"}
                className="flex-1 rounded-xl border border-red-500/30 light:border-red-300 bg-[var(--shell-workspace)] light:bg-white light:text-slate-900 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleResetDatabase}
                className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-semibold text-white"
              >
                {isAr ? "إعادة تعيين" : "Reset Database"}
              </button>
            </div>
            {resetMsg && <div className="text-xs text-amber-400 light:text-amber-700">{resetMsg}</div>}
          </div>
        </div>
      )}

      {confirmDelete &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">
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
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium hover:bg-white/5"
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
                  className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-semibold text-white"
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
