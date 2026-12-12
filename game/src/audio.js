// audio.js — synthesized WebAudio only: card snaps, hits, banking chimes,
// a low ember drone under menus. No audio files, no network. Sounds start
// after the first user gesture, as browsers require.

let ctx = null;
let drone = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noiseBurst(0.07, 0.06); tone(520, 0.08, "triangle", 0.05, 760); },
  hit(big = false) { noiseBurst(big ? 0.22 : 0.12, big ? 0.2 : 0.13); tone(big ? 110 : 150, 0.18, "sawtooth", 0.08, 55); },
  block() { tone(240, 0.12, "square", 0.05, 180); noiseBurst(0.06, 0.05); },
  burn() { noiseBurst(0.3, 0.07); tone(340, 0.25, "sawtooth", 0.03, 620); },
  bank(n = 1) { for (let i = 0; i < Math.min(n, 5); i++) tone(660 + i * 140, 0.14, "sine", 0.07, null, i * 0.05); },
  spend() { tone(880, 0.16, "triangle", 0.08, 440); },
  hurt() { tone(180, 0.22, "sawtooth", 0.12, 80); noiseBurst(0.15, 0.12); },
  coin() { tone(990, 0.09, "square", 0.04); tone(1320, 0.14, "square", 0.04, null, 0.07); },
  heal() { tone(523, 0.2, "sine", 0.07); tone(784, 0.28, "sine", 0.07, null, 0.1); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.09, null, i * 0.11)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.09, null, i * 0.16)); },
  click() { tone(700, 0.05, "triangle", 0.04); },
  select() { tone(880, 0.07, "triangle", 0.05, 1100); },
};

export function startDrone() {
  if (drone || muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const osc2 = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = "sine"; osc.frequency.value = 73;
  osc2.type = "triangle"; osc2.frequency.value = 110;
  amp.gain.value = 0.016;
  osc.connect(amp); osc2.connect(amp); amp.connect(ac.destination);
  osc.start(); osc2.start();
  drone = { osc, osc2, amp };
}

export function toggleMute() {
  muted = !muted;
  if (muted && drone) {
    drone.osc.stop(); drone.osc2.stop(); drone = null;
  } else if (!muted) {
    startDrone();
  }
  return muted;
}
export function isMuted() { return muted; }
