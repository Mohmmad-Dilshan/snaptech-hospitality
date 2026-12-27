/**
 * Zero-dependency Web Audio API restaurant bell & alert chime engine.
 * Works offline & online across desktop browsers, tablets, Android, and iPhone
 * once unlocked by a single tap on the Sound toggle or Test Bell button.
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtor();
  }
  return sharedAudioCtx;
}

export function unlockOrderBellAudio(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {
      // Browser may require a direct user gesture before resuming audio.
    });
  }
  return true;
}

function scheduleTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = "triangle",
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.05);
}

function triggerVibration(pattern: number[]) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported devices.
    }
  }
}

/**
 * Bright two-tone hospitality counter bell ("Ding-Dong!") for new incoming orders.
 */
export function playOrderBell(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => undefined);
  }

  // First bright ding (A5 + harmonic overtone)
  scheduleTone(ctx, 880, 0, 0.55, 0.34, "sine");
  scheduleTone(ctx, 1760, 0, 0.38, 0.14, "triangle");
  // Second higher dong (D6 + harmonic overtone)
  scheduleTone(ctx, 1174.66, 0.24, 0.72, 0.36, "sine");
  scheduleTone(ctx, 2349.32, 0.24, 0.48, 0.12, "triangle");

  triggerVibration([180, 90, 220]);
}

/**
 * Distinct soft triple-chime for table service alerts (Waiter / Bill / Water).
 */
export function playServiceAlertBell(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => undefined);
  }

  scheduleTone(ctx, 1046.5, 0, 0.25, 0.22, "sine");
  scheduleTone(ctx, 1318.51, 0.14, 0.25, 0.22, "sine");
  scheduleTone(ctx, 1567.98, 0.28, 0.42, 0.26, "sine");

  triggerVibration([120, 60, 120]);
}

export function showBrowserOrderNotification(title: string, body: string): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, {
      body,
      tag: "snaptech-live-order",
    });
  } catch {
    // Some mobile browsers require Service Worker for Notification constructor.
  }
}
