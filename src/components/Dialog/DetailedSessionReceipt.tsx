import { AppLogo } from "../../config/appConfig";
import React, { useEffect, useState } from "react";
import Button from "../ui/Button";
import Dialog, { DialogHeader, DialogTitle, DialogDescription } from "../ui/Dialog";
import { Gamepad2, Clock, AlertTriangle, Coffee, X, Check, UserCheck, Printer } from "lucide-react";
import { DataRecord, fetchSessionOrders, SessionOrder } from "../../DataHandle/storage";
import AddSnackDialog from "./AddSnackDialog";
import { useLanguage } from "../../context/LanguageContext";

interface DetailedSessionReceiptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: DataRecord | null;
  onCheckout: (updated: DataRecord) => void;
}

export default function DetailedSessionReceipt({
  open,
  onOpenChange,
  session,
  onCheckout,
}: DetailedSessionReceiptProps) {
  const { language, isRtl, t, formatDigits } = useLanguage();
  const isAr = language === "ar";
  const [orders, setOrders] = useState<SessionOrder[]>([]);
  const [snackDialogOpen, setSnackDialogOpen] = useState(false);

  const loadOrders = async () => {
    if (!session) return;
    try {
      const list = await fetchSessionOrders(session.id);
      setOrders(list);
    } catch (err) {
      console.error("Failed to load session orders:", err);
    }
  };

  useEffect(() => {
    if (open && session) {
      loadOrders();
    }
  }, [open, session]);

  if (!open || !session) return null;

  // Calculate times, booked hours, overtime delay
  const rawDateIn = session.Date_in || session.startTime;
  const startTime = rawDateIn ? new Date(rawDateIn) : new Date();
  const bookedHours = parseFloat(session.ModelName || "1") || 1; // ModelName stores booked hours
  const expectedEndMs = startTime.getTime() + bookedHours * 60 * 60 * 1000;
  const rawDateOut = session.Date_out || session.endTime;
  const endMs = rawDateOut ? new Date(rawDateOut).getTime() : Date.now();
  const isOverdue = endMs > expectedEndMs;
  const overdueMinutes = isOverdue ? Math.floor((endMs - expectedEndMs) / (1000 * 60)) : 0;
  
  // Base hourly price calculation using Admin configured rates
  let hourlyRate = 30; // fallback default
  const savedRates = localStorage.getItem("hourly_station_rates");
  if (savedRates) {
    try {
      const rates = JSON.parse(savedRates);
      if (session.Device_Type && rates[session.Device_Type]) {
        hourlyRate = rates[session.Device_Type];
      }
    } catch (e) {}
  }
  const baseSessionPrice = bookedHours * hourlyRate;
  
  // Overtime charging rate calculation from Admin settings
  let overtimeRateMode = "standard";
  let customRatePerMin = 1.0;
  let overtimeMultiplier = 1.5;

  const savedOvertimeCfg = localStorage.getItem("overtime_charging_rate");
  if (savedOvertimeCfg) {
    try {
      const cfg = JSON.parse(savedOvertimeCfg);
      if (cfg.mode) overtimeRateMode = cfg.mode;
      if (cfg.customRatePerMin !== undefined) customRatePerMin = parseFloat(cfg.customRatePerMin) || 1.0;
      if (cfg.multiplier !== undefined) overtimeMultiplier = parseFloat(cfg.multiplier) || 1.5;
    } catch (e) {}
  }

  let delayPenaltyFee = 0;
  if (isOverdue) {
    if (overtimeRateMode === "fixed") {
      delayPenaltyFee = Math.ceil(overdueMinutes * customRatePerMin);
    } else if (overtimeRateMode === "multiplier") {
      delayPenaltyFee = Math.ceil(overdueMinutes * ((hourlyRate * overtimeMultiplier) / 60));
    } else {
      delayPenaltyFee = Math.ceil(overdueMinutes * (hourlyRate / 60));
    }
  }

  // Snacks and Drinks Total
  const snacksTotal = orders.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Grand Total Calculation
  const grandTotal = baseSessionPrice + delayPenaltyFee + snacksTotal;

  // Staff on duty
  const loggedInEmployee = localStorage.getItem("username") || session.DoneBy || (isAr ? "موظف الشفت" : "Shift Staff");

  const handleConfirmCheckout = () => {
    const nowIso = new Date().toISOString();
    const finalNotes = overdueMinutes > 0 
      ? (isAr ? `تأخير ${overdueMinutes} دقيقة. الغرامة: ${delayPenaltyFee} ج.م. ${session.Notes || session.notes || ""}` : `Overdue by ${overdueMinutes} mins. Penalty: ${delayPenaltyFee} EGP. ${session.Notes || session.notes || ""}`)
      : (session.Notes || session.notes || "");

    const updated: DataRecord = {
      ...session,
      endTime: nowIso,
      Date_out: nowIso,
      staffMember: loggedInEmployee,
      DoneBy: loggedInEmployee,
      hourlyRate: String(grandTotal),
      MaintinancePrice: String(grandTotal),
      notes: finalNotes,
      Notes: finalNotes,
    };
    onCheckout(updated);
  };

  const handlePrint = () => {
    window.print();
  };

  const currencyLabel = isAr ? "ج.م" : "EGP";
  const now = new Date();
  const dateLocale = isAr ? "ar-EG-u-nu-latn" : "en-US";
  const printDateStr = formatDigits(now.toLocaleDateString(dateLocale, { year: 'numeric', month: 'short', day: 'numeric' }));
  const printTimeStr = formatDigits(now.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' }));

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div id="print-area" dir={isRtl ? "rtl" : "ltr"} className="bg-slate-900 light:bg-white border border-slate-500/30 light:border-slate-300 rounded-2xl shadow-2xl w-[96vw] max-w-xl max-h-[92vh] overflow-y-auto p-4 md:p-6 text-slate-100 light:text-slate-900 print:bg-white print:text-black print:border-0 print:shadow-none print:w-full print:max-w-none print:p-0">
            
            {/* Top Logo & Date/Time Header - PRINT ONLY (Hidden on screen dialog view) */}
            <div className="hidden print:block text-center border-b border-dashed border-slate-300 pb-3 mb-4">
              <div className="mx-auto w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-black mb-1.5 print:flex print:items-center print:justify-center">
                <AppLogo className="h-10 w-10 grid place-items-center" iconClassName="w-7 h-7 text-black" />
              </div>
              <h2 className="text-xl font-black tracking-tight text-black">
                {t("appName")}
              </h2>
              <p className="text-xs text-slate-700 font-semibold mt-0.5">
                {t("appSub")}
              </p>
              <div className="mt-2 flex items-center justify-center gap-3 text-xs text-slate-800 font-medium print:flex print:items-center print:justify-center">
                <span> {printDateStr}</span>
                <span>•</span>
                <span>⏰ {printTimeStr}</span>
              </div>
            </div>

            <DialogHeader>
              <div className="flex items-center justify-between border-b border-white/10 light:border-slate-200 pb-3 mb-4 no-print">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-slate-500/20 light:bg-slate-100 border border-slate-500/30 text-slate-400 light:text-slate-700">
                    <Gamepad2 className="w-6 h-6" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
                      {isAr ? "فاتورة الجلسة وإنهاء الحساب" : "Station Receipt & Checkout"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-400 light:text-slate-600">
                      {isAr ? "الجهاز / الغرفة: " : "Station: "}<strong className="text-slate-400 light:text-slate-700">{session.Device_Type} - {session.VendorName}</strong>
                    </DialogDescription>
                  </div>
                </div>
                <button
                  onClick={() => onOpenChange(false)}
                  className="p-2 rounded-lg text-slate-400 light:text-slate-600 hover:text-white light:hover:text-slate-900 hover:bg-slate-800 light:hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </DialogHeader>

            <div className="space-y-4">
              {/* Customer & Staff Info */}
              <div className="grid grid-cols-2 gap-3 bg-slate-800/60 light:bg-slate-100 p-3 rounded-xl border border-white/5 light:border-slate-200 text-xs print:bg-slate-50 print:border-slate-300 print:text-black">
                <div>
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 block">{isAr ? "اسم العميل:" : "Customer Name:"}</span>
                  <strong className="text-white light:text-slate-900 print:text-black text-sm">{session.CustomerName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 block">{isAr ? "رقم الهاتف:" : "Phone Number:"}</span>
                  <strong className="text-slate-300 light:text-slate-800 print:text-black">{session.CustomerPhoneNumber || (isAr ? "غير متوفر" : "N/A")}</strong>
                </div>
                <div>
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 block">{isAr ? "وقت البدء:" : "Start Time:"}</span>
                  <strong className="text-slate-300 light:text-slate-800 print:text-black">{formatDigits(startTime.toLocaleTimeString(isAr ? dateLocale : [], { hour: '2-digit', minute: '2-digit' }))}</strong>
                </div>
                <div>
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 block">{isAr ? "الموظف المسجل (الشفت):" : "Registered Employee (Shift):"}</span>
                  <strong className="text-blue-400 light:text-blue-700 print:text-black flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 no-print" />
                    {loggedInEmployee}
                  </strong>
                </div>
              </div>

              {/* Session Time & Overtime Delay Status */}
              <div className="bg-slate-800/80 light:bg-slate-100 p-4 rounded-xl border border-white/10 light:border-slate-200 space-y-2 print:bg-slate-50 print:border-slate-300 print:text-black">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 light:text-slate-600 print:text-slate-600 flex items-center gap-1">
                    <Clock className="w-4 h-4 text-blue-400 light:text-blue-600 no-print" />
                    {isAr ? "المدة المحجوزة:" : "Booked Duration:"}
                  </span>
                  <span className="font-bold text-white light:text-slate-900 print:text-black">{formatDigits(bookedHours)} {isAr ? "ساعة" : "Hour(s)"} ({formatDigits(baseSessionPrice)} {currencyLabel})</span>
                </div>

                {isOverdue && (
                  <div className="flex items-center justify-between text-xs bg-red-500/20 light:bg-red-50 p-2.5 rounded-lg border border-red-500/40 light:border-red-200 text-red-300 light:text-red-800 print:bg-red-50 print:text-red-800 print:border-red-300">
                    <span className="flex items-center gap-1 font-semibold">
                      <AlertTriangle className="w-4 h-4 text-red-400 light:text-red-600 animate-pulse no-print" />
                      {isAr ? `وقت التأخير الإضافي (${formatDigits(overdueMinutes)} دقيقة تأخير):` : `Overdue Delay (${overdueMinutes} mins overstay):`}
                    </span>
                    <strong className="text-red-400 light:text-red-700 print:text-red-800 font-bold">+ {formatDigits(delayPenaltyFee)} {currencyLabel}</strong>
                  </div>
                )}
              </div>

              {/* Snacks & Drinks Breakdown */}
              <div className="bg-slate-800/80 light:bg-slate-100 p-4 rounded-xl border border-white/10 light:border-slate-200 space-y-3 print:bg-slate-50 print:border-slate-300 print:text-black">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-amber-400 light:text-amber-700 print:text-black flex items-center gap-1.5 uppercase tracking-wider">
                    <Coffee className="w-4 h-4 no-print" />
                    {isAr ? "المأكولات والمشروبات المطلوبة" : "Ordered Snacks & Drinks"}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setSnackDialogOpen(true)}
                    className="text-xs font-semibold text-amber-300 light:text-amber-800 hover:text-amber-200 bg-amber-500/20 light:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-500/30 light:border-amber-300 flex items-center gap-1 no-print"
                  >
                    {isAr ? "+ إضافة / تعديل الطلبات" : "+ Add / Edit Snacks"}
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="text-xs text-slate-500 light:text-slate-500 italic text-center py-2">{isAr ? "لم يتم إضافة مأكولات أو مشروبات لهذه الفاتورة." : "No snacks or beverages added to receipt."}</p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
                    {orders.map((item) => (
                      <div key={item.id} className="flex justify-between text-xs text-slate-300 light:text-slate-800 print:text-black bg-slate-900/60 light:bg-white p-2 rounded border border-white/5 light:border-slate-200">
                        <span>{formatDigits(item.quantity)}x {item.itemName}</span>
                        <strong className="text-amber-300 light:text-amber-700 print:text-black">{formatDigits(item.price * item.quantity)} {currencyLabel}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Financial Grand Total */}
              <div className="bg-slate-950/80 light:bg-slate-50 p-4 rounded-xl border border-slate-500/40 light:border-slate-300 text-slate-300 light:text-slate-950 space-y-2">
                <div className="flex justify-between text-xs text-slate-300 light:text-slate-700">
                  <span>{isAr ? "تكلفة حجز اللعب الأساسية:" : "Base Gaming Session:"}</span>
                  <span className="font-semibold text-slate-100 light:text-slate-900">{formatDigits(baseSessionPrice)} {currencyLabel}</span>
                </div>
                {delayPenaltyFee > 0 && (
                  <div className="flex justify-between text-xs text-red-300 light:text-red-700">
                    <span>{isAr ? "غرامة الوقت الإضافي:" : "Overtime Penalty Fee:"}</span>
                    <span className="font-semibold text-red-400 light:text-red-700">+{formatDigits(delayPenaltyFee)} {currencyLabel}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-amber-300 light:text-amber-800">
                  <span>{isAr ? "إجمالي المشروبات والمأكولات:" : "Drinks & Snacks Total:"}</span>
                  <span className="font-semibold text-amber-400 light:text-amber-800">+{formatDigits(snacksTotal)} {currencyLabel}</span>
                </div>
                <div className="border-t border-slate-500/30 light:border-slate-300 pt-2 flex justify-between items-center text-lg font-extrabold text-white light:text-slate-900">
                  <span className="text-white light:text-slate-900">{isAr ? "إجمالي الفاتورة النهائية:" : "Grand Total Bill:"}</span>
                  <span className="text-2xl text-slate-400 light:text-slate-700 font-black">{formatDigits(grandTotal)} {currencyLabel}</span>
                </div>
              </div>

              {/* Receipt Action Buttons */}
              <div className="flex items-center gap-3 pt-2 no-print">
                <Button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="w-1/4 h-10 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button
                  type="button"
                  onClick={handlePrint}
                  className="w-1/3 h-10 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  {isAr ? "طباعة الفاتورة" : "Print Receipt"}
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmCheckout}
                  className="flex-1 h-10 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-slate-600/30"
                >
                  <Check className="w-4 h-4" />
                  {isAr ? "تأكيد الحساب والإنهاء" : "Confirm Checkout"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Dialog>

      <AddSnackDialog
        open={snackDialogOpen}
        onOpenChange={setSnackDialogOpen}
        session={session}
        onOrdersUpdated={loadOrders}
      />
    </>
  );
}

