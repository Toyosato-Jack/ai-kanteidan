// 生成？なんともいえんAI鑑定団 — Three.js browser game (procedural assets only)
import * as THREE from './vendor/three.module.js';

const Q = new URLSearchParams(location.search);
const FAST = Q.has('fast');            // test mode: shorter waits
const TS = FAST ? 0.25 : 1;
const FORCE_AWAKEN = Q.has('awaken');  // debug: force 覚醒
const FORCE_END = Q.get('ending');     // debug: 'shabby' | 'happy' | 'big'
const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const yen = (n) => Math.round(n).toLocaleString('ja-JP') + '円';
function yenKanji(n) {
  n = Math.round(n);
  if (n >= 1e8) { const o = Math.floor(n / 1e8), m = Math.floor((n % 1e8) / 1e4); return o + '億' + (m ? m + '万' : '') + '円'; }
  if (n >= 1e4) { const m = Math.floor(n / 1e4), r = n % 1e4; return m + '万' + (r ? r : '') + '円'; }
  return n + '円';
}
const G = window.__game = { phase: 'loading', waiting: null, jumpReady: false, errors: [] };
function setPhase(p) { G.phase = p; }

// ============================================================ AUDIO
let AC = null, master = null, noiseBuf = null, muted = false;
function initAudio() {
  if (AC) { AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.55; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { AC = null; }
}
function tone(f, dur, o = {}) {
  if (!AC || muted) return;
  const { type = 'square', vol = 0.12, to = null, delay = 0, attack = 0.005, filter = null } = o;
  const t = AC.currentTime + delay;
  const osc = AC.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + attack + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
  let node = osc;
  if (filter) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filter; osc.connect(fl); node = fl; }
  node.connect(g).connect(master); osc.start(t); osc.stop(t + attack + dur + 0.05);
}
function noise(dur, o = {}) {
  if (!AC || muted) return;
  const { vol = 0.2, freq = 1000, q = 1, type = 'bandpass', delay = 0, attack = 0.002, to = null } = o;
  const t = AC.currentTime + delay;
  const src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(freq, t); fl.Q.value = q;
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
  src.connect(fl).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + attack + dur + 0.05);
}
const SFX = {
  click() { tone(880, 0.05, { vol: 0.07 }); },
  tick() { tone(1400, 0.025, { vol: 0.04 }); },
  type() { tone(rand(700, 900), 0.02, { vol: 0.025, type: 'triangle' }); },
  reelStop() { tone(260, 0.09, { vol: 0.14 }); noise(0.06, { freq: 2500, vol: 0.15 }); },
  select() { tone(660, 0.08, { vol: 0.1 }); tone(990, 0.14, { vol: 0.1, delay: 0.07 }); },
  up() { [523, 659, 784].forEach((f, i) => tone(f, 0.1, { vol: 0.08, delay: i * 0.06, type: 'triangle' })); },
  fanfare() {
    const n = [[523, 0], [523, .12], [523, .24], [659, .36], [784, .6], [659, .78], [1047, .96]];
    n.forEach(([f, d]) => { tone(f, 0.16, { vol: 0.09, delay: d, type: 'square', filter: 3000 }); tone(f / 2, 0.16, { vol: 0.07, delay: d, type: 'triangle' }); });
    tone(1047, 0.6, { vol: 0.08, delay: 1.1, type: 'square', filter: 3000 }); tone(784, 0.6, { vol: 0.06, delay: 1.1, type: 'triangle' });
    noise(1.0, { type: 'highpass', freq: 6000, vol: 0.12, delay: 1.1 });
  },
  awaken() {
    tone(180, 0.8, { type: 'sawtooth', vol: 0.12, to: 1800, filter: 4000 });
    noise(0.9, { freq: 500, to: 6000, vol: 0.2, q: 2 });
    for (let i = 0; i < 10; i++) tone(rand(1500, 3200), 0.12, { vol: 0.05, delay: 0.5 + i * 0.06, type: 'sine' });
    tone(130, 1.2, { type: 'square', vol: 0.08, delay: 0.75, filter: 900 });
  },
  cymbal() { noise(1.3, { type: 'highpass', freq: 5000, vol: 0.28 }); tone(98, 0.5, { type: 'sine', vol: 0.25, to: 50 }); },
  boing() { tone(140, 0.45, { type: 'sine', vol: 0.3, to: 700 }); tone(280, 0.3, { type: 'triangle', vol: 0.1, to: 900 }); },
  splat() { noise(0.3, { type: 'lowpass', freq: 900, vol: 0.5 }); tone(110, 0.25, { type: 'sine', vol: 0.35, to: 40 }); noise(0.12, { freq: 3000, vol: 0.2, q: 3 }); },
  whoosh() { noise(0.55, { freq: 400, to: 3500, vol: 0.25, q: 1.5 }); },
  whip() { noise(0.7, { freq: 300, to: 5000, vol: 0.3, q: 1 }); tone(300, 0.5, { type: 'sawtooth', to: 1200, vol: 0.05, filter: 2000 }); },
  punch() { noise(0.18, { type: 'lowpass', freq: 1500, vol: 0.7 }); tone(140, 0.3, { type: 'square', vol: 0.3, to: 45, filter: 1200 }); noise(0.05, { freq: 4000, vol: 0.3, q: 2, delay: 0.01 }); },
  twinkle() { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.25, { vol: 0.07, delay: i * 0.08, type: 'sine' })); },
  applause(dur = 2.2) { if (!AC || muted) return; for (let i = 0; i < dur * 45; i++) noise(0.04, { freq: rand(1500, 4500), q: 2, vol: rand(0.03, 0.09), delay: Math.random() * dur * (1 - Math.random() * 0.3) }); },
  cheer() { this.applause(2.5); for (let i = 0; i < 6; i++) tone(rand(300, 600), 0.5, { type: 'sawtooth', vol: 0.015, to: rand(500, 900), delay: rand(0, .5), filter: 1200 }); },
  shock() { [300, 280, 260].forEach((f, i) => tone(f, 0.25, { type: 'sawtooth', vol: 0.03, delay: i * 0.05, to: f * 0.7, filter: 1500 })); noise(0.6, { freq: 800, vol: 0.06 }); },
  scratch() { noise(0.35, { freq: 3000, to: 300, vol: 0.4, q: 3 }); tone(900, 0.3, { type: 'sawtooth', to: 150, vol: 0.08, filter: 3000 }); },
  pop() { tone(500, 0.08, { type: 'sine', vol: 0.2, to: 1000 }); },
  blank() { tone(220, 0.15, { type: 'triangle', vol: 0.15, to: 110 }); },
  thud() { tone(90, 0.35, { type: 'sine', vol: 0.45, to: 35 }); noise(0.2, { type: 'lowpass', freq: 500, vol: 0.4 }); },
  button() { tone(200, 0.12, { type: 'square', vol: 0.15, to: 80, filter: 1500 }); tone(1200, 0.1, { vol: 0.08, delay: 0.08 }); },
  sad() { [[392, 0], [370, .45], [349, .9], [330, 1.35]].forEach(([f, d], i) => tone(f, i === 3 ? 1.1 : 0.4, { type: 'sawtooth', vol: 0.09, delay: d, filter: 900, to: i === 3 ? f * 0.9 : null })); },
  happy() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.14, { vol: 0.09, delay: i * 0.1, type: 'square', filter: 3500 })); },
  climb(n) { tone(300 + n * 25, 0.05, { vol: 0.08, type: 'square' }); },
  lights() { tone(70, 0.6, { type: 'square', vol: 0.15, filter: 400 }); noise(0.3, { type: 'lowpass', freq: 600, vol: 0.3 }); },
  jingle() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, { vol: 0.07, delay: i * 0.07, type: 'triangle' })); },
};
let rollTimer = null;
function drumrollStart() {
  drumrollStop();
  if (!AC) return;
  let k = 0;
  rollTimer = setInterval(() => { k++; noise(0.045, { freq: rand(1600, 2400), q: 0.8, vol: rand(0.07, 0.14) }); if (k % 2) noise(0.04, { type: 'lowpass', freq: 250, vol: 0.12 }); }, 38);
}
function drumrollStop() { if (rollTimer) { clearInterval(rollTimer); rollTimer = null; } }
