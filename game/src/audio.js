// Tiny synthesized sound: no audio files, just WebAudio blips. The
// context wakes on the first key or click, as browsers require.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const NOTES = {
  start: [392, 523, 659],
  gem: [880],
  key: [659, 880, 1175],
  gate: [523, 659, 784, 1047],
  locked: [196, 185],
  hurt: [220, 147],
  ping: [740],
  sonar: [1175, 1568],
  win: [523, 659, 784, 1047, 1319],
  lose: [392, 330, 262, 196],
};

export function sfx(name, combo = 1) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const notes = NOTES[name] || [440];
  notes.forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const t0 = ac.currentTime + i * 0.09;
    osc.type = name === 'hurt' || name === 'locked' ? 'sawtooth' : 'sine';
    osc.frequency.value = name === 'gem' ? freq * Math.pow(1.059, Math.min(combo, 12)) : freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.25);
  });
}
