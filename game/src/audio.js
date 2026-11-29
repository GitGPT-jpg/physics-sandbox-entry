// Tumbleworks — Gravity Yard: synthesized sound, no audio files.
// One job: short WebAudio blips for thuds, snaps and clicks. Silent until
// the player's first gesture, and never loaded in screenshot scenes.

let ctx = null;
let enabled = false;

export function enableAudio() {
  if (enabled) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    enabled = true;
  } catch {
    enabled = false;
  }
}

function blip(freq, dur, type, gain) {
  if (!enabled || !ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.4), ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

/** A dull thud scaled by impact speed; throttled by the caller. */
export function thud(strength) {
  blip(90 + strength * 60, 0.12, 'sine', Math.min(0.25, 0.05 + strength * 0.15));
}

export function snap() {
  blip(520, 0.08, 'square', 0.08);
}

export function pop() {
  blip(660, 0.07, 'triangle', 0.1);
}

export function chime() {
  blip(880, 0.25, 'sine', 0.12);
  setTimeout(() => blip(1318, 0.3, 'sine', 0.1), 90);
}
