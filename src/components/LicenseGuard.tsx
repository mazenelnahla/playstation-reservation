import { useLanguage } from "../context/LanguageContext";
import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Copy, Check, ShieldAlert, Sparkles, X } from "lucide-react";

export function openLicenseDialog() {
  window.dispatchEvent(new CustomEvent("open-license-dialog"));
}

export interface LicenseStatus {
  licensed: boolean;
  status: "active" | "expired" | "missing" | "tampered";
  machineId: string;
  planName?: string;
  customerName?: string;
  activatedAt?: string;
  expiresAt?: string | null;
  daysRemaining?: number | null;
}

export function LicenseGuard({ children }: { children: React.ReactNode }) {
  const { t, language } = useLanguage();
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [licenseKey, setLicenseKey] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<"Weekly" | "Monthly" | "Yearly">("Monthly");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedRequest, setCopiedRequest] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [acknowledgedTampering, setAcknowledgedTampering] = useState(false);

  useEffect(() => {
    const handler = () => setShowModal(true);
    window.addEventListener("open-license-dialog", handler);
    return () => window.removeEventListener("open-license-dialog", handler);
  }, []);

  const checkLicense = useCallback(async () => {
    try {
      const res = await fetch("/api/license/status");
      const data = await res.json();
      setStatus(data);
      setAcknowledgedTampering(false);
      setLicenseKey("");
      setShowModal(false);
    } catch {
      setStatus({
        licensed: false,
        status: "missing",
        machineId: "UNKNOWN",
      });
    }
  }, []);

  useEffect(() => {
    checkLicense();
  }, [checkLicense]);

  useEffect(() => {
    if (!status?.licensed) return;

    const controller = new AbortController();
    async function refreshLicense() {
      try {
        const res = await fetch("/api/license/status", { signal: controller.signal });
        if (!res.ok) return;
        const latest: LicenseStatus = await res.json();
        if (!controller.signal.aborted && latest.licensed === false) {
          setStatus(current => current === status ? latest : current);
        }
      } catch {
        // The server still checks the license on every protected request.
      }
    }

    const interval = window.setInterval(refreshLicense, 2000);
    return () => {
      window.clearInterval(interval);
      controller.abort();
    };
  }, [status]);

  const handleCopyMachineId = async () => {
    if (!status?.machineId) return;
    try {
      await navigator.clipboard.writeText(status.machineId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const requestCode = status?.machineId
    ? `REQ-${selectedPlan.toUpperCase()}-${status.machineId}`
    : "";

  const handleCopyRequestCode = async () => {
    if (!requestCode) return;
    try {
      await navigator.clipboard.writeText(requestCode);
      setCopiedRequest(true);
      setTimeout(() => setCopiedRequest(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKey.trim()) {
      setError("Please enter your subscription license key.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/license/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ licenseKey: licenseKey.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid license key.");
        return;
      }
      setStatus(data);
      setAcknowledgedTampering(false);
      setLicenseKey("");
      setShowModal(false);
    } catch {
      setError("Failed to connect to license service.");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === null) {
    return (
      <div className="min-h-screen bg-[#f5f3ee] text-stone-600 flex items-center justify-center font-sans">
        <div className="animate-pulse text-sm">Verifying subscription license...</div>
      </div>
    );
  }

  if (status.licensed && !showModal) {
    return <>{children}</>;
  }

  if (status.status === "tampered" && !acknowledgedTampering) {
    const isArabic = language === "ar";
    return (
      <main className="min-h-screen bg-[#f5f3ee] text-stone-900 flex items-center justify-center p-4 font-sans">
        <section className="w-full max-w-md rounded-2xl border border-stone-200 bg-white shadow-xl p-5 space-y-4">
          <ShieldAlert className="h-6 w-6 text-amber-700" aria-hidden="true" />
          <h1 className="text-xl font-semibold">{isArabic ? "تم حظر الترخيص" : "License Blocked"}</h1>
          <p className="text-sm text-stone-600">
            {isArabic
              ? "تم اكتشاف تلاعب غير مصرح به في الترخيص. تم حظر ترخيصك. يرجى التواصل مع البائع."
              : "Unauthorized license tampering was detected. Your license has been blocked. Contact the seller."}
          </p>
          <button
            type="button"
            onClick={() => setAcknowledgedTampering(true)}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white"
          >
            {isArabic ? "حسنًا، فهمت" : "Okay, I understand"}
          </button>
        </section>
      </main>
    );
  }

  const isExpired = status.status === "expired";
  const isSwitchMode = status.licensed && showModal;

  const dialogCard = (
    <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white shadow-xl p-4 sm:p-5 space-y-4 relative">
      {isSwitchMode && (
        <button
          type="button"
          onClick={() => setShowModal(false)}
          aria-label="Close"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
        <div className="flex items-start gap-3.5">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              isExpired
                ? "bg-amber-50 border-amber-200 text-amber-600"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
          >
            {isExpired ? (
              <ShieldAlert className="h-6 w-6" />
            ) : (
              <KeyRound className="h-6 w-6" />
            )}
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-stone-900 tracking-tight">
              {isExpired ? "Subscription Expired" : "Activate Subscription"}
            </h1>
            <p className="text-xs leading-relaxed text-stone-600">
              {isExpired
                ? "Sorry, the licence expired. Contact support for a new licence."
                : `Enter your subscription license key to unlock ${t("appName")}.`}
            </p>
          </div>
        </div>

        <form onSubmit={handleActivate} className="space-y-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-stone-700">
              Subscription Plan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["Weekly", "Monthly", "Yearly"] as const).map((plan) => (
                <button
                  key={plan}
                  type="button"
                  onClick={() => setSelectedPlan(plan)}
                  className={`py-2 rounded-xl border text-xs font-semibold transition-all ${
                    selectedPlan === plan
                      ? "border-slate-500 bg-slate-50 text-slate-700"
                      : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100 hover:text-stone-900 hover:border-stone-300"
                  }`}
                >
                  {plan}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
            <div className="flex items-center justify-between text-xs text-stone-600">
              <span className="font-medium text-slate-800">Request Code (Send to Seller)</span>
              <button
                type="button"
                onClick={handleCopyRequestCode}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-slate-800 transition-colors"
              >
                {copiedRequest ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedRequest ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="font-mono text-sm text-stone-900 tracking-wider select-all break-all">
              {requestCode}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-stone-700">
              License Key
            </label>
            <textarea
              rows={2}
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="PS2..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-mono text-stone-900 placeholder-stone-400 focus:outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 transition-all"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white transition-all"
          >
            <Sparkles className="h-4 w-4" />
            <span>{submitting ? "Activating..." : "Activate License"}</span>
          </button>
        </form>
      </div>
  );

  if (isSwitchMode) {
    return (
      <>
        {children}
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm text-stone-900 flex items-center justify-center p-4 font-sans overflow-y-auto">
          {dialogCard}
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f3ee] text-stone-900 flex items-center justify-center p-4 font-sans">
      {dialogCard}
    </div>
  );
}
