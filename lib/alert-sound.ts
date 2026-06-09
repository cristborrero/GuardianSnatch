/**
 * Alert Sound Generator
 *
 * Uses the Web Audio API to generate a short alert beep.
 * No external audio files needed — works everywhere.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  return audioCtx;
}

/**
 * Play a short alert chime.
 * Called when a new realtime alert arrives.
 */
export function playAlertSound(): void {
  try {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, ctx.currentTime); // A5
    oscillator.frequency.setValueAtTime(660, ctx.currentTime + 0.15); // E5
    oscillator.frequency.setValueAtTime(880, ctx.currentTime + 0.3); // A5 again

    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.6);
  } catch {
    // Audio not available — silently fail
  }
}

/**
 * Play a more urgent sound for high/critical severity alerts.
 */
export function playUrgentSound(): void {
  try {
    const ctx = getAudioContext();

    [0, 0.15, 0.3, 0.45].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "square";
      osc.frequency.setValueAtTime(i % 2 === 0 ? 660 : 880, ctx.currentTime + offset);

      gain.gain.setValueAtTime(0.2, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + offset + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.12);
    });
  } catch {
    // Audio not available — silently fail
  }
}
