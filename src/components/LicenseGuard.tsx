import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Copy, Check, ShieldAlert, Sparkles } from "lucide-react";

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

  const checkLicense = useCallback(async () => {
    try {
      const res = await fetch("/api/license/status");
      const data = await res.json();
      setStatus(data);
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
    } catch {
      setError("Failed to connect to license service.");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === null) {
    return (
      <div className="min-h-screen bg-[#121110] text-slate-400 flex items-center justify-center font-sans">
        <div className="animate-pulse text-sm">Verifying subscription license...</div>
      </div>
    );
  }

  if (status.licensed) {
    return <>{children}</>;
  }

  const isExpired = status.status === "expired";

  return (
    <div className="min-h-screen bg-[#121110] text-white flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#1b1a18] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          {isExpired ? (
            <ShieldAlert className="h-6 w-6 text-amber-400 shrink-0" />
          ) : (
            <KeyRound className="h-6 w-6 text-emerald-400 shrink-0" />
          )}
          <div>
            <h1 className="text-lg font-semibold text-white">
              {isExpired ? "Subscription Expired" : "Activate Subscription"}
            </h1>
            <p className="text-xs text-slate-400">
              {isExpired
                ? "Your PlayStation Lounge subscription has ended. Enter a renewal key to continue."
                : "Enter your subscription license key to unlock PlayStation Lounge Manager."}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#161513] p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Machine ID</span>
            <button
              type="button"
              onClick={handleCopyMachineId}
              className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <div className="font-mono text-sm text-white tracking-wider select-all">
            {status.machineId}
          </div>
        </div>

        <form onSubmit={handleActivate} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Subscription Plan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["Weekly", "Monthly", "Yearly"] as const).map((plan) => (
                <button
                  key={plan}
                  type="button"
                  onClick={() => setSelectedPlan(plan)}
                  className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    selectedPlan === plan
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                      : "border-white/10 bg-[#161513] text-slate-400 hover:text-white"
                  }`}
                >
                  {plan}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              License Key
            </label>
            <textarea
              rows={3}
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="PS1.eyJrIjoi..."
              className="w-full rounded-xl border border-white/10 bg-[#161513] px-3.5 py-2.5 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            <span>{submitting ? "Activating..." : "Activate License"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
