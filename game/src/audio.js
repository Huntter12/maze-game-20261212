// Own WebAudio sounds, no assets: wheel steps, key chime, gate rumble,
// scan-pulse sweep, plate-turn grind, countdown warning beeps and fanfares.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  step() { tone(180 + Math.random() * 60, 0.07, 'triangle', 0.03, 0, 90); },
  bump() { tone(90, 0.1, 'square', 0.05, 0, 60); },
  key() { tone(880, 0.14, 'sine', 0.12); tone(1318, 0.22, 'sine', 0.12, 0.09); },
  core() { tone(1174, 0.12, 'triangle', 0.1); tone(1568, 0.18, 'triangle', 0.1, 0.07); },
  gate() {
    tone(58, 0.7, 'sawtooth', 0.14, 0, 38);
    tone(392, 0.3, 'triangle', 0.08, 0.25);
    tone(587, 0.4, 'triangle', 0.08, 0.42);
  },
  scan() { tone(300, 0.45, 'sine', 0.12, 0, 1400); },
  belt() { tone(240, 0.25, 'sine', 0.07, 0, 520); },
  rotate() {
    tone(70, 0.55, 'sawtooth', 0.13, 0, 46);
    tone(180, 0.4, 'square', 0.05, 0.05, 320);
    tone(523, 0.18, 'triangle', 0.09, 0.42);
    tone(784, 0.24, 'triangle', 0.09, 0.54);
  },
  warn() { tone(988, 0.1, 'square', 0.07); },
  oil() { tone(140, 0.2, 'triangle', 0.06, 0, 80); },
  surge() { tone(659, 0.16, 'square', 0.06); tone(659, 0.16, 'square', 0.06, 0.22); },
  gem() { tone(1568, 0.1, 'sine', 0.1); tone(2093, 0.16, 'sine', 0.09, 0.05); },
  hurt() { tone(220, 0.28, 'sawtooth', 0.14, 0, 70); tone(110, 0.34, 'square', 0.1, 0.05, 55); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, i * 0.18)); },
};
