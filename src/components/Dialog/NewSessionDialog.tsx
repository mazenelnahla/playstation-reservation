import React, { useState, useEffect, useMemo } from "react";
import Button from "../ui/Button";
import Field from "../ui/Field";
import Label from "../ui/Label";
import Dialog, {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/Dialog";
import { PlusCircle, X, AlertTriangle } from "lucide-react";
import {
  createRecord,
  load,
  fetchMaintenanceLogs,
  SessionRecord,
} from "../../DataHandle/storage";
import { loadStations, Station } from "../../DataHandle/Station";
import { useLanguage } from "../../context/LanguageContext";

interface NewSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export default function NewSessionDialog({
  open,
  onOpenChange,
  onSuccess,
}: NewSessionDialogProps) {
  const { t, language } = useLanguage();
  const isAr = language === "ar";
  const [formKey, setFormKey] = useState(0);
  const [vendorNames, setVendorNames] = useState<Station[]>([]);
  const [downDevices, setDownDevices] = useState<Set<string>>(new Set());
  const [selectedVendor, setSelectedVendor] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [selectedStation, setSelectedStation] = useState("PS5 Station");
  const [bookedHours, setBookedHours] = useState("1");
  const [errorMsg, setErrorMsg] = useState("");

  const [hourlyRates, setHourlyRates] = useState<{ [key: string]: number }>({
    "PS5 Station": 30,
    "PS4 Station": 20,
    "VIP Room": 50,
    "Gaming PC": 25,
  });

  const loggedInEmployee = localStorage.getItem("username") || "Shift Staff";

  const [inUseDevices, setInUseDevices] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) {
      setErrorMsg("");
      Promise.all([loadStations(), fetchMaintenanceLogs(), load()])
        .then(([vNames, mLogs, records]) => {
          setVendorNames(vNames || []);
          if (vNames && vNames.length > 0) {
            setSelectedVendor(vNames[0].name);
          }

          const downSet = new Set(
            (mLogs || [])
              .filter((m) => m.status === "Under Maintenance")
              .map((m) => m.deviceName)
          );
          setDownDevices(downSet);

          const activeSet = new Set(
            (records || [])
              .filter((r: SessionRecord) => {
                const ended = r.endTime !== undefined ? r.endTime : r.Date_out;
                return !ended || ended.trim() === "";
              })
              .map((r: SessionRecord) => r.stationName || r.VendorName || "")
          );
          setInUseDevices(activeSet);
        })
        .catch(() => {
          setVendorNames([]);
          setDownDevices(new Set());
          setInUseDevices(new Set());
        });

      const savedRates = localStorage.getItem("hourly_station_rates");
      if (savedRates) {
        try {
          setHourlyRates(JSON.parse(savedRates));
        } catch (e) {}
      }
    }
  }, [open]);

  useEffect(() => {
    if (vendorNames.length > 0) {
      const matchingStationVendors = vendorNames.filter(
        (v) => (v.stationType || "").trim() === selectedStation.trim() || !v.stationType
      );
      const available = matchingStationVendors.filter(
        (v) => !inUseDevices.has(v.name) && !downDevices.has(v.name)
      );
      const candidates = available.length > 0 ? available : matchingStationVendors.length > 0 ? matchingStationVendors : vendorNames;
      if (!candidates.some((vendor) => vendor.name === selectedVendor)) {
        setSelectedVendor(candidates[0].name);
      }
    }
  }, [selectedStation, vendorNames, selectedVendor, inUseDevices, downDevices]);

  const currentRate = hourlyRates[selectedStation] || 30;
  const calculatedPrice = parseFloat(bookedHours) * currentRate;

  const stationTypes = useMemo(() => {
    const rateKeys = Object.keys(hourlyRates);
    if (rateKeys.length > 0) return rateKeys;
    return ["PS5 Station", "PS4 Station", "VIP Room", "Gaming PC"];
  }, [hourlyRates]);

  useEffect(() => {
    if (stationTypes.length > 0) {
      const activeType = stationTypes.find((st) => {
        const linked = vendorNames.filter((v) => (v.stationType || "").trim() === st.trim());
        return linked.length === 0 || linked.some((v) => !inUseDevices.has(v.name) && !downDevices.has(v.name));
      }) || stationTypes[0];

      if (selectedStation !== activeType && !stationTypes.includes(selectedStation)) {
        setSelectedStation(activeType);
      }
    }
  }, [stationTypes, selectedStation, vendorNames, inUseDevices, downDevices]);

  async function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");

    const targetVendor = selectedVendor || String(new FormData(e.currentTarget).get("VendorName") || "Standard");

    if (downDevices.has(targetVendor)) {
      setErrorMsg(` Station "${targetVendor}" is currently DOWN FOR MAINTENANCE and cannot be assigned.`);
      return;
    }

    if (inUseDevices.has(targetVendor)) {
      setErrorMsg(` Station "${targetVendor}" is CURRENTLY IN USE by another session. Please select an available station.`);
      return;
    }

    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const dateInIso = new Date().toISOString();

    const customerName = String(form.get("CustomerName") || "Guest Customer");
    const customerPhone = String(form.get("CustomerPhoneNumber") || "");
    const sessionNotes = String(form.get("issue") || "Gaming Session");
    const notes = String(form.get("Notes") || "");

    const recordData = {
      startTime: dateInIso,
      customerName,
      customerPhone,
      stationType: selectedStation,
      stationName: targetVendor,
      gameType: bookedHours,
      sessionNotes,
      hourlyRate: String(calculatedPrice),
      staffMember: loggedInEmployee,
      endTime: "",
      notes,
      // Backward compatibility aliases
      Date_in: dateInIso,
      CustomerName: customerName,
      CustomerPhoneNumber: customerPhone,
      Device_Type: selectedStation,
      VendorName: targetVendor,
      ModelName: bookedHours,
      issue: sessionNotes,
      MaintinancePrice: String(calculatedPrice),
      DoneBy: loggedInEmployee,
      Date_out: "",
      Notes: notes,
    };

    try {
      await createRecord(recordData);
      setFormKey((k) => k + 1);
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error("[NewSessionDialog addItem] failed", err);
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
        <div
          className="app-shell-popover font-sans rounded-2xl w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto shell-scroll p-6 text-slate-100 my-auto"
          role="dialog"
          aria-modal="true"
        >
          <DialogHeader>
            <div className="flex flex-row items-center justify-between border-b border-white/10 pb-4 mb-4">
              <div>
                <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                   {isAr ? "تسجيل جلسة لعب جديدة" : "Register New Gaming Session"}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-400">
                  {isAr ? "اختر الجهاز والمدة وبيانات العميل. السعر:" : "Select station, booked hours, and customer info. Rate:"}{" "}
                  <strong className="text-slate-400">{currentRate} {isAr ? "ج.م/ساعة" : "EGP/hr"}</strong>
                </DialogDescription>
              </div>
              <button
                onClick={() => onOpenChange(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </DialogHeader>

          <form key={formKey} onSubmit={addItem} className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                id="CustomerName"
                name="CustomerName"
                labelClassName="text-xs"
                label={isAr ? "اسم العميل" : "Customer Name"}
                placeholder={isAr ? "مثال: أحمد" : "e.g. Ahmed"}
                className="h-10 text-sm font-normal"
                required
              />
              <Field
                id="CustomerPhoneNumber"
                name="CustomerPhoneNumber"
                labelClassName="text-xs"
                label={isAr ? "رقم الهاتف" : "Customer Phone"}
                placeholder="010..."
                inputMode="numeric"
                maxLength={11}
                onInput={(e: React.FormEvent<HTMLInputElement>) => {
                  e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(0, 11);
                }}
                className="h-10 text-sm font-normal"
              />
              <div className="grid gap-1">
                <Label htmlFor="Device_Type" className="text-xs">
                  {isAr ? "نوع الجهاز / الغرفة" : "Station Type / Room"}
                </Label>
                <select
                  id="Device_Type"
                  name="Device_Type"
                  value={selectedStation}
                  onChange={(e) => setSelectedStation(e.target.value)}
                  className="w-full h-10 bg-slate-800 border border-white/10 rounded-xl px-3 text-sm font-normal text-white focus:outline-none focus:border-slate-500"
                >
                  {stationTypes.map((st: string) => {
                    const linkedDevices = vendorNames.filter(
                      (v) => (v.stationType || "").trim() === st.trim()
                    );
                    const hasAvailable = linkedDevices.some(
                      (v) => !inUseDevices.has(v.name) && !downDevices.has(v.name)
                    );
                    const isStationDisabled = linkedDevices.length > 0 && !hasAvailable;

                    return (
                      <option
                        key={st}
                        value={st}
                        disabled={isStationDisabled}
                        className={isStationDisabled ? "text-slate-500 bg-slate-900" : ""}
                      >
                        {st} ({hourlyRates[st] || 30} EGP/hr){" "}
                        {isStationDisabled ? " [All Devices in Use / Unavailable]" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="grid gap-1">
                <Label htmlFor="VendorName" className="text-xs">
                  {isAr ? "الموديل / الفئة" : "Device Model / Category"}
                </Label>
                <select
                  id="VendorName"
                  name="VendorName"
                  value={selectedVendor}
                  onChange={(e) => setSelectedVendor(e.target.value)}
                  className="w-full h-10 bg-slate-800 border border-white/10 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-slate-500"
                >
                  {(() => {
                    const filteredVendors = vendorNames.filter(
                      (v) => (v.stationType || "").trim() === selectedStation.trim() || !v.stationType
                    );
                    const listToDisplay = filteredVendors.length > 0 ? filteredVendors : vendorNames;

                    return listToDisplay.map((v) => {
                      const isDown = downDevices.has(v.name);
                      const isInUse = inUseDevices.has(v.name);
                      const isDisabled = isDown || isInUse;
                      return (
                        <option
                          key={v.id}
                          value={v.name}
                          disabled={isDisabled}
                          className={isDisabled ? "text-slate-500 bg-slate-900" : ""}
                        >
                          {v.name}{" "}
                          {isDown
                            ? " [Down for Maintenance]"
                            : isInUse
                            ? " [Currently in Use]"
                            : ""}
                        </option>
                      );
                    });
                  })()}
                </select>
              </div>
              <div className="grid gap-1">
                <Label htmlFor="ModelName" className="text-xs">
                  {isAr ? "المدة المحجوزة والسعر" : "Booked Duration & Calculated Price"}
                </Label>
                <select
                  id="ModelName"
                  name="ModelName"
                  value={bookedHours}
                  onChange={(e) => setBookedHours(e.target.value)}
                  className="w-full h-10 bg-slate-800 border border-slate-500/40 font-normal rounded-xl px-3 text-sm text-slate-400 focus:outline-none focus:border-slate-500"
                >
                  <option value="1">1 Hour ({currentRate * 1} EGP)</option>
                  <option value="2">2 Hours ({currentRate * 2} EGP)</option>
                  <option value="3">3 Hours ({currentRate * 3} EGP)</option>
                  <option value="4">4 Hours ({currentRate * 4} EGP)</option>
                  <option value="5">5 Hours ({currentRate * 5} EGP)</option>
                  <option value="0.5">0.5 Hour ({currentRate * 0.5} EGP)</option>
                </select>
              </div>
              <input type="hidden" name="DoneBy" value={loggedInEmployee} />
            </div>

            <div className="rounded-xl border app-shell-divider bg-[var(--shell-workspace)]/60 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                id="issue"
                name="issue"
                labelClassName="text-xs"
                label={isAr ? "ملاحظات الجلسة / الدراعات" : "Session Notes / Controllers"}
                placeholder={isAr ? "مثال: 2 دراع لاسلكي" : "e.g. 2 Wireless Controllers"}
                className="h-10 text-sm font-normal"
              />
              <Field
                id="Notes"
                name="Notes"
                labelClassName="text-xs"
                label={isAr ? "ملاحظات إضافية" : "Additional Notes"}
                placeholder={isAr ? "طلبات خاصة" : "Special requests"}
                className="h-10 text-sm font-normal"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t app-shell-divider">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-10 px-4 rounded-xl border app-shell-divider text-xs font-semibold hover:bg-[var(--shell-hover)] transition-colors"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={submitting || inUseDevices.has(selectedVendor) || downDevices.has(selectedVendor)}
                className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{isAr ? "بدء الجلسة" : "Start Session"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Dialog>
  );
}
