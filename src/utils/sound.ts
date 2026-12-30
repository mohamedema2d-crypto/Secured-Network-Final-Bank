/**
 * Lightweight synthesized Web Audio feedback cues (no external assets required).
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delayMs = 0
): void {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const start = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationMs / 1000 + 0.02);
  } catch {
    // Gracefully ignore audio errors on restricted devices
  }
}

export function playCorrectSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 120, 'sine', 0.055, 0); // D5
  playTone(880, 180, 'sine', 0.05, 85); // A5
}

export function playWrongSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(260, 160, 'triangle', 0.055, 0);
  playTone(210, 210, 'triangle', 0.045, 110);
}

export function playFlipSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 65, 'sine', 0.025, 0);
}
