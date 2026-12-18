/* Soft sounds, made in code with Web Audio (no sound files). Off unless the user turns them on in Settings. */
export type SoundName = "pop" | "pour" | "chime";

let on = false;
let ctx: AudioContext | undefined;

export function setSoundsOn(value: boolean) {
  on = value;
}

function audio() {
  if (typeof window === "undefined") return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  a: AudioContext,
  freq: number,
  start: number,
  length: number,
  volume: number,
  type: OscillatorType = "sine",
  slideTo?: number,
) {
  const osc = a.createOscillator();
  const gain = a.createGain();
  const t = a.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

/** Plays a short, quiet sound if sounds are on. Safe to call anywhere. */
export function play(name: SoundName, force = false) {
  if (!on && !force) return;
  try {
    const a = audio();
    if (!a) return;
    if (name === "pop") tone(a, 520, 0, 0.12, 0.12, "sine", 880);
    if (name === "pour") {
      // three small bubbles rising
      [0, 0.07, 0.14].forEach((s, i) =>
        tone(a, 300 + i * 90, s, 0.1, 0.07, "sine", 600 + i * 120),
      );
    }
    if (name === "chime") {
      [523.25, 659.25, 783.99].forEach((f, i) =>
        tone(a, f, i * 0.12, 0.6, 0.08, "triangle"),
      );
    }
  } catch {
    // Audio is a nice extra; never let it break the app.
  }
}
