const ALERTS_STORAGE_KEY = "app-shell:alerts-enabled";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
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
}

export function unlockNotificationAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
}

/**
 * Plays a clear, unmistakable front-desk double chime (warm harmonic triad) via Web Audio API.
 * Awaits AudioContext.resume() before scheduling notes so audio is never silently dropped.
 */
export async function playNewRequestSound(): Promise<void> {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    const base = ctx.currentTime + 0.01;
    // Two-pulse front-desk chime so staff hear it clearly even in a busy hall
    const pulses = [
      { freq: 880, overtone: 1760, start: 0.0, duration: 0.28, gain: 0.34 },     // A5
      { freq: 1108.73, overtone: 2217.46, start: 0.12, duration: 0.30, gain: 0.34 }, // C#6
      { freq: 1318.51, overtone: 2637.02, start: 0.24, duration: 0.45, gain: 0.32 }, // E6
      { freq: 1318.51, overtone: 2637.02, start: 0.52, duration: 0.48, gain: 0.26 }, // Echo E6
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
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + note.duration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + note.duration + 0.03);

      // Soft bell overtone for crispness
      const overtoneOsc = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      overtoneOsc.type = "triangle";
      overtoneOsc.frequency.setValueAtTime(note.overtone, startTime);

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
}): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const uniqueTag = `bowling-new-request-${Date.now()}`;

  // Prefer Service Worker showNotification (works on installed mobile & desktop PWAs with OS sound)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => {
        const swOptions: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
          body: options.body,
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          tag: uniqueTag,
          silent: false,
          renotify: true,
          vibrate: [200, 100, 200],
          data: { url: "/requests" },
        };
        return registration.showNotification(options.title, swOptions);
      })
      .catch(() => {
        try {
          const notification = new Notification(options.title, {
            body: options.body,
            icon: "/icons/icon-192.png",
            tag: uniqueTag,
            silent: false,
          });
          notification.onclick = () => {
            window.focus();
            options.onClick?.();
            notification.close();
          };
        } catch {
          // Ignore notification errors in restricted contexts
        }
      });
    return;
  }

  try {
    const notification = new Notification(options.title, {
      body: options.body,
      icon: "/icons/icon-192.png",
      tag: uniqueTag,
      silent: false,
    });
    notification.onclick = () => {
      window.focus();
      options.onClick?.();
      notification.close();
    };
  } catch {
    // Ignore notification errors in restricted contexts
  }
}
