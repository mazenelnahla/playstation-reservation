import { useSyncExternalStore } from "react";

const ALERTS_STORAGE_KEY = "app-shell:alerts-enabled";
const ALERTS_CHANGED_EVENT = "session-alert-sound-changed";

export type SessionAlertSound = "warning" | "overdue";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function isAlertsEnabled(): boolean {
  if (typeof window === "undefined") return true;
  const saved = localStorage.getItem(ALERTS_STORAGE_KEY);
  return saved === null ? true : saved === "true";
}

export function setAlertsEnabledStorage(enabled: boolean): void {
  localStorage.setItem(ALERTS_STORAGE_KEY, String(enabled));
  window.dispatchEvent(new Event(ALERTS_CHANGED_EVENT));
  if (enabled) void playSessionAlertSound("warning");
}

function subscribeToAlertSounds(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === ALERTS_STORAGE_KEY || event.key === null) onChange();
  };
  window.addEventListener(ALERTS_CHANGED_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(ALERTS_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAlertSoundsEnabled(): boolean {
  return useSyncExternalStore(subscribeToAlertSounds, isAlertsEnabled, () => true);
}

export function unlockNotificationAudio(): void {
  if (!isAlertsEnabled() || sharedAudioCtx?.state === "running") return;
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state !== "running") void ctx.resume().catch(() => {});
  } catch {
    // Native notifications can still provide sound without Web Audio.
  }
}

export async function playSessionAlertSound(type: SessionAlertSound): Promise<void> {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state !== "running") {
      await ctx.resume();
    }

    if (!isAlertsEnabled()) return;
    const base = ctx.currentTime + 0.01;
    const pulses = type === "warning"
      ? [
          { freq: 659.25, start: 0, duration: 0.22, gain: 0.20 },
          { freq: 880, start: 0.16, duration: 0.30, gain: 0.22 },
        ]
      : [
          { freq: 880, start: 0, duration: 0.20, gain: 0.32 },
          { freq: 659.25, start: 0.20, duration: 0.20, gain: 0.32 },
          { freq: 523.25, start: 0.40, duration: 0.36, gain: 0.30 },
        ];

    for (const note of pulses) {
      const startTime = base + note.start;

      // Fundamental sine wave
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(note.freq, startTime);

      gainNode.gain.setValueAtTime(0.0001, startTime);
      gainNode.gain.exponentialRampToValueAtTime(note.gain, startTime + 0.015);
      gainNode.gain.setValueAtTime(note.gain, startTime + 0.07);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + note.duration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + note.duration + 0.03);

      // Soft bell overtone for crispness
      const overtoneOsc = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      overtoneOsc.type = "triangle";
      overtoneOsc.frequency.setValueAtTime(note.freq * 2, startTime);

      overtoneGain.gain.setValueAtTime(0.0001, startTime);
      overtoneGain.gain.exponentialRampToValueAtTime(note.gain * 0.18, startTime + 0.012);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + note.duration * 0.65);

      overtoneOsc.connect(overtoneGain);
      overtoneGain.connect(ctx.destination);
      overtoneOsc.start(startTime);
      overtoneOsc.stop(startTime + note.duration * 0.65 + 0.02);
    }
  } catch {
    // Ignore audio playback errors if blocked by browser policy
  }
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted" || Notification.permission === "denied") {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserRequestNotification(options: {
  title: string;
  body: string;
  onClick?: () => void;
  allowSound: boolean;
}): boolean {
  if (typeof window === "undefined") return false;
  // Use one native sound per batch when the app cannot play its own chime.
  const nativeSound = options.allowSound && isAlertsEnabled() && sharedAudioCtx?.state !== "running";
  if (window.desktopAlerts) {
    window.desktopAlerts.notify(options.title, options.body, nativeSound);
    return nativeSound;
  }
  if (!("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;

  const settings = { body: options.body, icon: "/favicon.png", silent: !nativeSound };
  try {
    const notification = new Notification(options.title, settings);
    notification.onclick = () => {
      window.focus();
      options.onClick?.();
      notification.close();
    };
    return nativeSound;
  } catch {
    // Mobile browsers may only support notifications through a registered worker.
    void navigator.serviceWorker?.getRegistration()
      .then((registration) => registration?.showNotification(options.title, { ...settings, silent: true }))
      .catch(() => {});
    return false;
  }
}
