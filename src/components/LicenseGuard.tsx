import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Copy, Check, ShieldAlert, Sparkles, X } from "lucide-react";

export function openLicenseDialog() {
  window.dispatchEvent(new CustomEvent("open-license-dialog"));
}

export interface LicenseStatus {
  licensed: boolean;
  status: "active" | "expired" | "missing";
  machineId: string;
  planName?: string;
  customerName?: string;
  activatedAt?: string;
  expiresAt?: string | null;
  daysRemaining?: number | null;
}

export function LicenseGuard({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [licenseKey, setLicenseKey] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<"Weekly" | "Monthly" | "Yearly">("Monthly");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedRequest, setCopiedRequest] = useState(false);
  const [showModal, setShowModal] = useState(false);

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
      <div className="min-h-screen bg-[#121110] text-stone-300 flex items-center justify-center font-sans">
        <div className="animate-pulse text-sm">Verifying subscription license...</div>
      </div>
    );
  }

  if (status.licensed && !showModal) {
    return <>{children}</>;
  }

  const isExpired = status.status === "expired";
  const isSwitchMode = status.licensed && showModal;

  const dialogCard = (
    <div className="w-full max-w-md rounded-2xl border border-stone-700/80 bg-[#1c1b19] p-6 sm:p-8 space-y-6 relative">
      {isSwitchMode && (
        <button
          type="button"
          onClick={() => setShowModal(false)}
          aria-label="Close"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
        <div className="flex items-start gap-3.5">
          <div
            className={`p-2.5 rounded-xl border shrink-0 ${
              isExpired
                ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
                : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
            }`}
          >
            {isExpired ? (
              <ShieldAlert className="h-6 w-6" />
            ) : (
              <KeyRound className="h-6 w-6" />
            )}
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-white tracking-tight">
              {isExpired ? "Subscription Expired" : "Activate Subscription"}
            </h1>
            <p className="text-xs leading-relaxed text-stone-300">
              {isExpired
                ? "Sorry, the licence expired. Contact support for a new licence."
                : "Enter your subscription license key to unlock PlayStation Lounge Manager."}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-stone-700/80 bg-[#252320] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-300">
            <span className="font-medium">Machine ID</span>
            <button
              type="button"
              onClick={handleCopyMachineId}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-700/70 hover:bg-stone-700 px-2.5 py-1 text-emerald-300 hover:text-emerald-200 transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <div className="font-mono text-sm text-white tracking-wider select-all break-all">
            {status.machineId}
          </div>
        </div>

        <form onSubmit={handleActivate} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-stone-200">
              Subscription Plan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["Weekly", "Monthly", "Yearly"] as const).map((plan) => (
                <button
                  key={plan}
                  type="button"
                  onClick={() => setSelectedPlan(plan)}
                  className={`py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    selectedPlan === plan
                      ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                      : "border-stone-700 bg-[#252320] text-stone-300 hover:bg-[#2d2a26] hover:text-white hover:border-stone-600"
                  }`}
                >
                  {plan}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-medium text-emerald-300">Request Code (Send to Seller)</span>
              <button
                type="button"
                onClick={handleCopyRequestCode}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 px-2.5 py-1 text-emerald-300 hover:text-emerald-200 transition-colors"
              >
                {copiedRequest ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedRequest ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="font-mono text-sm text-white tracking-wider select-all break-all">
              {requestCode}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-stone-200">
              License Key
            </label>
            <textarea
              rows={3}
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="PS1.eyJrIjoi..."
              className="w-full rounded-xl border border-stone-700 bg-[#141311] px-3.5 py-2.5 text-sm font-mono text-stone-100 placeholder-stone-500 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-stone-950 transition-all"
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
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm text-stone-100 flex items-center justify-center p-4 font-sans overflow-y-auto">
          {dialogCard}
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#121110] text-stone-100 flex items-center justify-center p-4 font-sans">
      {dialogCard}
    </div>
  );
}
