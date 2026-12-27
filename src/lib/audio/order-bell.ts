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

  sharedAudioCtx ??= new AudioCtor();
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

function scheduleBellBurst(ctx: AudioContext, offsetSec: number): void {
  // Bright 3-note hospitality counter bell ("Ding - Dong - Ding!") with harmonic shimmer
  scheduleTone(ctx, 880, offsetSec, 0.55, 0.36, "sine");
  scheduleTone(ctx, 1760, offsetSec, 0.36, 0.14, "triangle");

  scheduleTone(ctx, 1174.66, offsetSec + 0.24, 0.55, 0.38, "sine");
  scheduleTone(ctx, 2349.32, offsetSec + 0.24, 0.36, 0.14, "triangle");

  scheduleTone(ctx, 1567.98, offsetSec + 0.48, 0.85, 0.42, "sine");
  scheduleTone(ctx, 3135.96, offsetSec + 0.48, 0.5, 0.12, "triangle");
}

/**
 * Unmistakable ~5-second hospitality order ring (3 rising bell bursts spaced cleanly)
 * so kitchen & counter staff never miss a new order even in a busy cafe/restaurant.
 */
export function playOrderBell(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => undefined);
  }

  // 3 clear bursts across ~5 seconds (0.0s, 1.7s, 3.4s — last tail rings to ~5.1s)
  scheduleBellBurst(ctx, 0);
  scheduleBellBurst(ctx, 1.7);
  scheduleBellBurst(ctx, 3.4);

  triggerVibration([250, 120, 250, 120, 250, 120, 320]);
}

function scheduleServiceChimeBurst(ctx: AudioContext, offsetSec: number): void {
  scheduleTone(ctx, 1046.5, offsetSec, 0.28, 0.24, "sine");
  scheduleTone(ctx, 1318.51, offsetSec + 0.16, 0.28, 0.26, "sine");
  scheduleTone(ctx, 1567.98, offsetSec + 0.32, 0.5, 0.28, "sine");
}

/**
 * Distinct ~3-second triple-chime for table service alerts (Waiter / Bill / Water).
 */
export function playServiceAlertBell(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => undefined);
  }

  scheduleServiceChimeBurst(ctx, 0);
  scheduleServiceChimeBurst(ctx, 1.35);

  triggerVibration([160, 80, 160, 80, 160]);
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
