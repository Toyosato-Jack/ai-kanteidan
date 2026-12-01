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

// ============================================================ RENDERER / SCENE
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: FAST });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
$('app').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x150a30);
scene.fog = new THREE.Fog(0x150a30, 35, 80);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
camera.rotation.order = 'YXZ';
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 0.8 ? 74 : camera.aspect < 1.2 ? 62 : 50;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

const matCache = {};
function M(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!matCache[key]) matCache[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...o });
  return matCache[key];
}
function mesh(geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  if (parent) parent.add(m); return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { canvas: c, ctx }; return t;
}
const FONT = '"Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans CJK JP","Noto Sans JP","Yu Gothic",sans-serif';
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

// lights
scene.add(new THREE.HemisphereLight(0xc8d8ff, 0x402060, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(8, 22, 10); sun.target.position.set(0, 0, 8);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 26, bottom: -26, near: 1, far: 70 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);
const colorSpots = [];
[[0xff3fa8, -6], [0x3fe0ff, 6], [0xffd60a, 0]].forEach(([c, x]) => {
  const s = new THREE.SpotLight(c, 3, 30, 0.5, 0.6, 0); s.position.set(x, 12, 0); s.target.position.set(x * 0.3, 0, -5);
  scene.add(s, s.target); colorSpots.push(s);
});

// ============================================================ STUDIO SET
const studio = new THREE.Group(); scene.add(studio);
mesh(new THREE.PlaneGeometry(160, 160), M(0x1a1033, { roughness: 0.9 }), studio, 0, -0.01, 0).rotation.x = -Math.PI / 2;
const floorTex = canvasTex(512, 512, (c, w, h) => {
  const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
  g.addColorStop(0, '#6a2bbf'); g.addColorStop(0.6, '#3a1580'); g.addColorStop(1, '#1d0a45');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#ffd60a88'; c.lineWidth = 6;
  for (let r = 60; r < 260; r += 55) { c.beginPath(); c.arc(w / 2, h / 2, r, 0, Math.PI * 2); c.stroke(); }
  c.strokeStyle = '#ff3fa866'; c.lineWidth = 3;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * 256, h / 2 + Math.sin(a) * 256); c.stroke(); }
});
const stageFloor = mesh(new THREE.CircleGeometry(15, 64), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.25, metalness: 0.2 }), studio, 0, 0.01, -3);
stageFloor.rotation.x = -Math.PI / 2;

const backTex = canvasTex(1024, 512, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a0640'); g.addColorStop(1, '#4b1290');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`; c.fillRect(Math.random() * w, Math.random() * h * 0.7, 2, 2); }
  c.strokeStyle = '#ffffff22'; c.lineWidth = 2;
  for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, h * 0.55); c.lineTo(w / 2 + (x - w / 2) * 2, h); c.stroke(); }
});
mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.8 }), studio, 0, 7, -12, false);
for (const x of [-9, 9]) {
  mesh(new THREE.BoxGeometry(1.2, 11, 1.2), M(0x2a1060, { metalness: 0.4, roughness: 0.3 }), studio, x, 5.5, -11.2);
  mesh(new THREE.BoxGeometry(0.15, 10.5, 0.15), M(0xff3fa8, { emissive: 0xff3fa8, emissiveIntensity: 2 }), studio, x - 0.62, 5.5, -10.6, false);
  mesh(new THREE.BoxGeometry(0.15, 10.5, 0.15), M(0x3fe0ff, { emissive: 0x3fe0ff, emissiveIntensity: 2 }), studio, x + 0.62, 5.5, -10.6, false);
}
const titleTex = canvasTex(1024, 192, (c, w, h) => {
  c.fillStyle = '#12002a'; roundRect(c, 4, 4, w - 8, h - 8, 40); c.fill();
  c.lineWidth = 8; c.strokeStyle = '#ffd60a'; roundRect(c, 4, 4, w - 8, h - 8, 40); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `900 46px ${FONT}`; c.fillStyle = '#7ef9ff'; c.shadowColor = '#3fe0ff'; c.shadowBlur = 16;
  c.fillText('生成？なんともいえん', w / 2, 58);
  c.font = `900 84px ${FONT}`; c.fillStyle = '#ffd60a'; c.shadowColor = '#ff8a00'; c.shadowBlur = 24;
  c.fillText('AI鑑定団', w / 2, 132);
});
mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: titleTex, transparent: true }), studio, 0, 9.4, -11.8, false);

const cones = [];
for (let i = 0; i < 6; i++) {
  const col = [0xff3fa8, 0x3fe0ff, 0xffd60a][i % 3];
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12, 24, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const pivot = new THREE.Group(); pivot.position.set(-10 + i * 4, 13, -6 + (i % 2) * 3); cone.position.y = -6; pivot.add(cone); studio.add(pivot);
  cones.push({ pivot, ph: i * 1.3 });
}

// ---------------- VISION BOARD (鑑定金額ビジョン)
const NDIG = 9;
const board = { digits: Array(NDIG).fill('0'), spin: Array(NDIG).fill(false), yenLit: true, label: '鑑定金額', flash: 0, dirty: true, lastDraw: 0 };
const boardTex = canvasTex(1024, 300, () => { });
function drawBoard(now) {
  const c = boardTex.userData.ctx, w = 1024, h = 300;
  c.clearRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a0008'); g.addColorStop(1, '#0a0000');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.lineWidth = 14; c.strokeStyle = board.flash > 0 && Math.floor(now / 120) % 2 ? '#ffffff' : '#d4a017'; c.strokeRect(7, 7, w - 14, h - 14);
  c.lineWidth = 3; c.strokeStyle = '#ffe9a0'; c.strokeRect(22, 22, w - 44, h - 44);
  c.font = `900 34px ${FONT}`; c.fillStyle = '#ffd60a'; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText(board.label, 44, 56);
  c.textAlign = 'right'; c.font = `700 24px ${FONT}`; c.fillStyle = '#ffd60a99'; c.fillText('なんともいえんAI鑑定団', w - 44, 56);
  const cw = 86, gap = 6, x0 = 44, y0 = 90, ch = 180;
  c.textAlign = 'center';
  for (let i = 0; i < NDIG; i++) {
    const x = x0 + i * (cw + gap);
    c.fillStyle = '#1a0000'; c.fillRect(x, y0, cw, ch);
    c.strokeStyle = '#5a1a00'; c.lineWidth = 2; c.strokeRect(x, y0, cw, ch);
    let d = board.digits[i];
    if (board.spin[i]) d = String(Math.floor(Math.random() * 10));
    c.font = `900 150px "Courier New", monospace`; c.fillStyle = '#2e0800'; c.fillText('8', x + cw / 2, y0 + ch / 2 + 8);
    if (d !== ' ') {
      c.fillStyle = board.spin[i] ? '#ffb000' : '#ffd60a'; c.shadowColor = '#ff9000'; c.shadowBlur = 22;
      c.fillText(d, x + cw / 2, y0 + ch / 2 + 8); c.shadowBlur = 0;
    }
    if ((NDIG - i - 1) % 3 === 0 && i < NDIG - 1) { c.fillStyle = '#ffd60a88'; c.fillRect(x + cw + 1, y0 + ch - 10, 4, 10); }
  }
  const yx = x0 + NDIG * (cw + gap) + 50;
  c.font = `900 110px ${FONT}`; c.fillStyle = board.yenLit ? '#ffd60a' : '#3a1000';
  if (board.yenLit) { c.shadowColor = '#ff9000'; c.shadowBlur = 20; }
  c.fillText('円', yx, y0 + ch / 2 + 6); c.shadowBlur = 0;
  boardTex.needsUpdate = true;
}
const boardGroup = new THREE.Group(); boardGroup.position.set(0, 5.6, -10.6); studio.add(boardGroup);
mesh(new THREE.BoxGeometry(10.6, 3.4, 0.5), M(0xb8860b, { metalness: 0.8, roughness: 0.3 }), boardGroup, 0, 0, -0.1);
mesh(new THREE.PlaneGeometry(10.2, 2.99), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false }), boardGroup, 0, 0, 0.16, false);
const bulbs = [];
for (let i = 0; i < 28; i++) {
  const t = i / 28; let x, y;
  if (t < 0.5) { x = -5.3 + t * 2 * 10.6; y = 1.78; } else { x = 5.3 - (t - 0.5) * 2 * 10.6; y = -1.78; }
  bulbs.push(mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffaa }), boardGroup, x, y, 0.2, false));
}
const buttonGroup = new THREE.Group(); buttonGroup.position.set(-2.6, 0, -4.4); studio.add(buttonGroup);
mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.0, 20), M(0xeeeeee, { metalness: 0.3 }), buttonGroup, 0, 0.5, 0);
mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), M(0xffd60a, { metalness: 0.6, roughness: 0.3 }), buttonGroup, 0, 1.02, 0);
const bigButton = mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xff1a3a, { emissive: 0xff0020, emissiveIntensity: 0.4, roughness: 0.2 }), buttonGroup, 0, 1.05, 0);

// ---------------- APPEAL SLOTS
const STATS = [
  { key: 'reason', name: '推論力', icon: '推', color: '#4aa8ff' },
  { key: 'gen', name: '生成力', icon: '生', color: '#ff5fb8' },
  { key: 'speed', name: '処理速度', icon: '速', color: '#ffb800' },
  { key: 'halluc', name: 'ハルシネーション耐性', icon: '耐', color: '#2fc85a' },
  { key: 'data', name: '学習データ量', icon: '学', color: '#a95af2' },
  { key: 'multi', name: 'マルチモーダル', icon: '多', color: '#ff7a1a' },
  { key: 'buzz', name: 'バズり力', icon: '映', color: '#ff3b3b' },
];
const AWK = { key: 'awaken', name: '覚醒', icon: '覚', color: '#ffd60a' };
const SYMS = [...STATS, AWK];
const JUMP_W = { speed: 1.2, data: 0.6, reason: 0.4, multi: 0.4, gen: 0.25, halluc: 0.1, buzz: 0.1 };
const symTex = {};
SYMS.forEach((s) => {
  symTex[s.key] = canvasTex(256, 140, (c, w, h) => {
    const awk = s.key === 'awaken';
    const g = c.createLinearGradient(0, 0, 0, h);
    if (awk) { g.addColorStop(0, '#fff6a0'); g.addColorStop(0.5, '#ffbf00'); g.addColorStop(1, '#c76a00'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dfe6f5'); }
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = s.color; roundRect(c, 14, 14, 112, 112, 18); c.fill();
    c.font = `900 84px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = awk ? '#7a2a00' : '#fff';
    c.fillText(s.icon, 70, 74);
    c.fillStyle = awk ? '#7a2a00' : '#222'; c.textAlign = 'left';
    const nm = s.name.length > 6 ? s.name.replace('ハルシネーション', 'ハルシネ\n').replace('マルチモーダル', 'マルチ\nモーダル').replace('学習データ量', '学習\nデータ量') : s.name;
    const lines = nm.split('\n');
    c.font = `900 ${lines.length > 1 || nm.length > 4 ? 24 : 30}px ${FONT}`;
    lines.forEach((ln, i) => c.fillText(ln, 136, 72 + (i - (lines.length - 1) / 2) * 28));
    c.strokeStyle = '#0003'; c.lineWidth = 4; c.strokeRect(0, 0, w, h);
  });
});
const slotGroup = new THREE.Group(); slotGroup.position.set(0, 1.75, -7.2); studio.add(slotGroup);
mesh(new THREE.BoxGeometry(5.4, 2.6, 1.4), M(0x2a0a5a, { metalness: 0.4, roughness: 0.4 }), slotGroup, 0, 0, -0.6);
mesh(new THREE.BoxGeometry(5.6, 0.25, 1.6), M(0xd4a017, { metalness: 0.8, roughness: 0.3 }), slotGroup, 0, 1.35, -0.5);
mesh(new THREE.BoxGeometry(5.6, 0.25, 1.6), M(0xd4a017, { metalness: 0.8, roughness: 0.3 }), slotGroup, 0, -1.35, -0.5);
const slotLabel = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#ff2fa0'; roundRect(c, 0, 0, w, h, 30); c.fill(); c.font = `900 56px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('アピールスロット', w / 2, h / 2 + 2); });
mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshBasicMaterial({ map: slotLabel, transparent: true }), slotGroup, 0, 1.85, 0.1, false);
const slotBulbs = [];
for (let i = 0; i < 14; i++) slotBulbs.push(mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), slotGroup, -2.6 + i * 0.4, 1.35, 0.32, false));
const NPAN = 8, REEL_R = 0.8, PAN_H = 2 * REEL_R * Math.tan(Math.PI / NPAN) * 0.98;
const reels = [];
for (let r = 0; r < 3; r++) {
  const g = new THREE.Group(); g.position.set(-1.7 + r * 1.7, 0, -0.55); slotGroup.add(g);
  const order = SYMS.map((s) => s.key).sort(() => Math.random() - 0.5);
  order.forEach((k, i) => {
    const a = i / NPAN * Math.PI * 2;
    const p = mesh(new THREE.PlaneGeometry(1.5, PAN_H), new THREE.MeshStandardMaterial({ map: symTex[k], roughness: 0.4, emissive: 0xffffff, emissiveMap: symTex[k], emissiveIntensity: 0.35 }), g, 0, Math.sin(a) * REEL_R, Math.cos(a) * REEL_R, false);
    p.rotation.x = -a;
  });
  mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), M(0xd4a017, { metalness: 0.8 }), slotGroup, -1.7 + r * 1.7 - 0.8, 0, 0.32);
  mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), M(0xd4a017, { metalness: 0.8 }), slotGroup, -1.7 + r * 1.7 + 0.8, 0, 0.32);
  reels.push({ g, order, angle: Math.random() * 6, speed: 0, spinning: false, stopping: false, result: null });
}
mesh(new THREE.BoxGeometry(5.4, 0.7, 0.3), M(0x2a0a5a, { metalness: 0.4 }), slotGroup, 0, 0.95, 0.25);
mesh(new THREE.BoxGeometry(5.4, 0.7, 0.3), M(0x2a0a5a, { metalness: 0.4 }), slotGroup, 0, -0.95, 0.25);

// appraiser desk
const deskGroup = new THREE.Group(); deskGroup.position.set(5.4, 0, -6.2); deskGroup.rotation.y = -0.5; studio.add(deskGroup);
mesh(new THREE.BoxGeometry(2.4, 0.9, 1.0), M(0x7a1a1a, { roughness: 0.4 }), deskGroup, 0, 0.45, 0.6);
mesh(new THREE.BoxGeometry(2.6, 0.08, 1.15), M(0xd4a017, { metalness: 0.7 }), deskGroup, 0, 0.92, 0.6);
const deskSign = canvasTex(256, 80, (c, w, h) => { c.fillStyle = '#fff8e0'; c.fillRect(0, 0, w, h); c.font = `900 44px ${FONT}`; c.fillStyle = '#7a1a1a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('鑑定士', w / 2, h / 2 + 2); });
mesh(new THREE.PlaneGeometry(1.2, 0.38), new THREE.MeshBasicMaterial({ map: deskSign }), deskGroup, 0, 0.5, 1.11, false);
function tvCam(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; studio.add(g);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), M(0x333333), g, 0, 0.7, 0);
  mesh(new THREE.BoxGeometry(0.5, 0.45, 0.8), M(0x222222), g, 0, 1.55, 0);
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.4, 12), M(0x111111), g, 0, 1.55, -0.55).rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff0000 }), g, 0.18, 1.8, 0.2, false);
}
tvCam(-6.5, 3.5, -0.6); tvCam(6.5, 3.5, 0.6);

// ============================================================ PEOPLE
const people = [];
function makePerson(o) {
  const g = new THREE.Group();
  const skin = M(o.skin || 0xffd8b8), shirt = M(o.shirt || 0x3355aa), pants = M(o.pants || 0x222233), hair = M(o.hair || 0x2a1a10), shoe = M(0x1a1a1a);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
  const parts = {};
  const hips = new THREE.Group(); hips.position.y = 0.9; g.add(hips); parts.hips = hips;
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.11 * s, 0, 0); hips.add(leg);
    mesh(cap(0.075, 0.62), o.skirt ? skin : pants, leg, 0, -0.42, 0);
    mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), shoe, leg, 0, -0.85, 0.05);
    parts[s < 0 ? 'legL' : 'legR'] = leg;
  }
  const torso = new THREE.Group(); hips.add(torso); parts.torso = torso;
  const body = mesh(cap(0.2, 0.42), shirt, torso, 0, 0.36, 0); body.scale.set(1, 1, 0.75); parts.body = body;
  if (o.skirt) parts.skirt = mesh(new THREE.ConeGeometry(0.3, 0.42, 16, 1, true), M(o.skirt, { side: THREE.DoubleSide }), torso, 0, 0.0, 0);
  if (o.tie) mesh(new THREE.BoxGeometry(0.06, 0.3, 0.02), M(o.tie), torso, 0, 0.42, 0.155, false);
  if (o.bowtie) mesh(new THREE.BoxGeometry(0.18, 0.07, 0.03), M(o.bowtie), torso, 0, 0.62, 0.16, false);
  if (o.badge) { const bt = canvasTex(64, 40, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 40); c.fillStyle = '#e0006e'; c.font = `900 26px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.badge, 32, 21); }); mesh(new THREE.PlaneGeometry(0.14, 0.09), new THREE.MeshBasicMaterial({ map: bt }), torso, -0.09, 0.45, 0.158, false); }
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(0.27 * s, 0.6, 0); torso.add(arm);
    mesh(cap(0.06, 0.46), shirt, arm, 0, -0.27, 0); mesh(new THREE.SphereGeometry(0.065, 8, 8), skin, arm, 0, -0.55, 0);
    parts[s < 0 ? 'armL' : 'armR'] = arm;
  }
  const head = new THREE.Group(); head.position.y = 0.86; torso.add(head); parts.head = head;
  mesh(new THREE.SphereGeometry(0.19, 20, 16), skin, head, 0, 0, 0);
  const eyeM = M(0x111111);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeM, head, 0.07 * s, 0.02, 0.17, false); e.scale.y = 1.4; }
  parts.mouth = mesh(new THREE.BoxGeometry(0.07, 0.015, 0.01), M(0x8a2020), head, 0, -0.08, 0.18, false);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.03, 8, 8), M(0xff9a9a, { transparent: true, opacity: 0.6 }), head, 0.11 * s, -0.04, 0.15, false);
  const hairCap = mesh(new THREE.SphereGeometry(0.205, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, head, 0, 0.02, -0.01); hairCap.rotation.x = -0.25;
  if (o.longHair) mesh(new THREE.BoxGeometry(0.4, 0.45, 0.16), hair, head, 0, -0.16, -0.11);
  if (o.ponytail) mesh(cap(0.07, 0.25), hair, head, 0, 0, -0.24).rotation.x = 0.6;
  if (o.sideHair) for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.07, 8, 8), hair, head, 0.17 * s, -0.02, -0.02);
  if (o.glasses) for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 16), M(0x111111), head, 0.07 * s, 0.02, 0.185, false);
  if (o.beard) mesh(new THREE.SphereGeometry(0.1, 10, 8), M(0xdddddd), head, 0, -0.14, 0.12).scale.set(1.2, 0.8, 0.6);
  if (o.mic) { const m = mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.2, 8), M(0x222222), parts.armR, 0, -0.62, 0.06); m.rotation.x = 1.2; mesh(new THREE.SphereGeometry(0.045, 8, 8), M(0x888888, { metalness: 0.8 }), m, 0, 0.12, 0); }
  if (o.scale) g.scale.setScalar(o.scale);
  g.userData = { parts, anim: 'idle', ph: Math.random() * 10, talk: false, mats: { shirt, pants } };
  scene.add(g); people.push(g);
  return g;
}
const host = makePerson({ shirt: 0x1d2b5a, pants: 0x1d2b5a, hair: 0x101010, bowtie: 0xff2fa0, mic: true, sideHair: true });
const asst = makePerson({ shirt: 0xff7ab8, skirt: 0xff7ab8, hair: 0x5a2a10, longHair: true, scale: 0.94 });
const client = makePerson({ shirt: 0x24305e, skirt: 0x24305e, hair: 0x3a2010, ponytail: true, glasses: true, badge: 'PM', scale: 0.96 });
const appr = makePerson({ shirt: 0x6b4a2a, pants: 0x3a2a1a, hair: 0xbbbbbb, glasses: true, beard: true, tie: 0x7a1a1a });
const clientMats = client.userData.mats;
const clientSkirtMat = client.userData.parts.skirt.material;
const velcroMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 1 });
const clientShirtMat = new THREE.MeshStandardMaterial({ color: 0x24305e, roughness: 0.55 });
client.userData.parts.body.material = clientShirtMat;

// audience (案件関係者)
const audience = [];
const audColors = [0x2a3355, 0x3a3a3a, 0x55607a, 0x8a2a4a, 0x2a6a5a, 0xd0d0d0, 0x704a90, 0x1d4a8a, 0xb06a2a];
const audGeoBody = new THREE.CapsuleGeometry(0.2, 0.45, 4, 8), audGeoHead = new THREE.SphereGeometry(0.17, 12, 10), audGeoArm = new THREE.CapsuleGeometry(0.055, 0.4, 3, 6);
const audGeoHair = new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
const audHair = [0x111111, 0x3a2010, 0x5a3a20, 0x888888, 0x111111];
function audPerson(parent, x, y, z, ry) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  const col = pick(audColors);
  mesh(audGeoBody, M(col), g, 0, 0.55, 0).scale.set(1, 1, 0.75);
  const hd = mesh(audGeoHead, M(pick([0xffd8b8, 0xf0c0a0, 0xe0b090])), g, 0, 1.15, 0);
  mesh(audGeoHair, M(pick(audHair)), hd, 0, 0.02, -0.01, false);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.02, 6, 6), M(0x111111), hd, 0.06 * s, 0.02, 0.155, false);
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(0.25 * s, 0.85, 0); g.add(a); mesh(audGeoArm, M(col), a, 0, -0.22, 0, false); arms.push(a); }
  if (Math.random() < 0.3) mesh(new THREE.BoxGeometry(0.3, 0.02, 0.22), M(0x999999, { metalness: 0.6 }), g, 0, 0.7, 0.22, false);
  parent.add(g); audience.push({ g, arms, ph: Math.random() * 10, base: y });
}
for (const side of [-1, 1]) {
  for (let row = 0; row < 4; row++) {
    const rx = side * (9.5 + row * 1.3), ry = row * 0.55;
    mesh(new THREE.BoxGeometry(1.3, ry + 0.3, 13), M(row % 2 ? 0x3a1a70 : 0x2a1060), studio, rx, (ry + 0.3) / 2, -1.5);
    mesh(new THREE.BoxGeometry(0.05, 0.05, 13), M(0x3fe0ff, { emissive: 0x3fe0ff, emissiveIntensity: 1.5 }), studio, rx - side * 0.66, ry + 0.3, -1.5, false);
    for (let k = 0; k < 9; k++) audPerson(studio, rx, ry + 0.3, -7 + k * 1.4 + rand(-0.15, 0.15), -side * Math.PI / 2 + rand(-0.2, 0.2));
  }
}
const audSignTex = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#0a0030'; roundRect(c, 0, 0, w, h, 20); c.fill(); c.strokeStyle = '#3fe0ff'; c.lineWidth = 5; roundRect(c, 3, 3, w - 6, h - 6, 18); c.stroke(); c.font = `900 50px ${FONT}`; c.fillStyle = '#7ef9ff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('案件関係者席', w / 2, h / 2 + 2); });
for (const side of [-1, 1]) { const s = mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshBasicMaterial({ map: audSignTex, transparent: true }), studio, side * 14.6, 4.2, -1.5, false); s.rotation.y = -side * Math.PI / 2; }
let audMode = 'idle';

const clientSuitMats = [clientShirtMat, M(0x24305e), clientSkirtMat];
function setVelcro(on) { for (const m of clientSuitMats) m.color.setHex(on ? 0xf4f4f4 : 0x24305e); }

// ============================================================ WALL CRASH AREA (behind the camera, +z)
const wallArea = new THREE.Group(); scene.add(wallArea);
const WALL_Z = 30, WALL_H = 8.4, TRAMP_Z = 25.6;
const ZONES = [
  { y: 0, label: '1万円', price: 10000, color: '#3a7bff' },
  { y: 1.8, label: '10万円', price: 100000, color: '#2fc85a' },
  { y: 3.2, label: '100万円', price: 1000000, color: '#ffb800' },
  { y: 4.6, label: '1000万円', price: 10000000, color: '#ff7a1a' },
  { y: 6.0, label: '5000万円', price: 50000000, color: '#ff2fa0' },
  { y: 7.2, label: '1億円', price: 100000000, color: '#d4a017' },
];
function zoneAt(y) { let z = ZONES[0]; for (const zn of ZONES) if (y >= zn.y) z = zn; return z; }
const wallTex = canvasTex(512, 720, (c, w, h) => {
  const s = h / WALL_H;
  ZONES.forEach((zn, i) => {
    const top = i < ZONES.length - 1 ? ZONES[i + 1].y : WALL_H;
    const y0 = h - top * s, y1 = h - zn.y * s;
    c.fillStyle = zn.color; c.fillRect(0, y0, w, y1 - y0);
    c.fillStyle = 'rgba(255,255,255,0.14)'; for (let k = 0; k < 700; k++) c.fillRect(Math.random() * w, y0 + Math.random() * (y1 - y0), 2, 2);
    c.fillStyle = 'rgba(0,0,0,0.14)'; for (let k = 0; k < 700; k++) c.fillRect(Math.random() * w, y0 + Math.random() * (y1 - y0), 2, 2);
    c.fillStyle = '#ffffff'; c.fillRect(0, y0, w, 4);
    c.font = `900 ${i === 5 ? 64 : 52}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.lineWidth = 8; c.strokeStyle = '#0006'; c.strokeText(zn.label, 18, (y0 + y1) / 2); c.fillStyle = '#fff'; c.fillText(zn.label, 18, (y0 + y1) / 2);
  });
});
// front face of the wall (facing -z, toward the runway)
const wallFront = mesh(new THREE.PlaneGeometry(6.4, WALL_H), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1 }), wallArea, 0, WALL_H / 2, WALL_Z, false);
wallFront.rotation.y = Math.PI; wallFront.receiveShadow = true;
mesh(new THREE.BoxGeometry(6.4, WALL_H, 0.5), M(0x666677), wallArea, 0, WALL_H / 2, WALL_Z + 0.26);
for (const x of [-3.5, 3.5]) mesh(new THREE.BoxGeometry(0.6, WALL_H + 0.6, 0.8), M(0xd4a017, { metalness: 0.7, roughness: 0.3 }), wallArea, x, (WALL_H + 0.6) / 2, WALL_Z + 0.3);
mesh(new THREE.BoxGeometry(7.6, 0.6, 0.8), M(0xd4a017, { metalness: 0.7, roughness: 0.3 }), wallArea, 0, WALL_H + 0.3, WALL_Z + 0.3);
const wallSign = { text: '？？？' };
const wallSignTex = canvasTex(768, 160, () => { });
function drawWallSign() {
  const c = wallSignTex.userData.ctx, w = 768, h = 160;
  c.fillStyle = '#100020'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff2fa0'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
  c.font = `900 34px ${FONT}`; c.fillStyle = '#7ef9ff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ウォールクラッシュ買取価格', w / 2, 40);
  c.font = `900 76px ${FONT}`; c.fillStyle = '#ffd60a'; c.shadowColor = '#ff8a00'; c.shadowBlur = 20; c.fillText(wallSign.text, w / 2, 108); c.shadowBlur = 0;
  wallSignTex.needsUpdate = true;
}
mesh(new THREE.PlaneGeometry(6, 1.25), new THREE.MeshBasicMaterial({ map: wallSignTex, toneMapped: false }), wallArea, 0, WALL_H + 1.4, WALL_Z - 0.1, false).rotation.y = Math.PI;
const runTex = canvasTex(128, 1024, (c, w, h) => { c.fillStyle = '#1d4aa0'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h); c.fillStyle = '#ffd60a'; for (let y = 0; y < h; y += 80) c.fillRect(w / 2 - 4, y, 8, 40); });
mesh(new THREE.PlaneGeometry(2.2, 18), new THREE.MeshStandardMaterial({ map: runTex, roughness: 0.8 }), wallArea, 0, 0.03, 18.5).rotation.x = -Math.PI / 2;
mesh(new THREE.PlaneGeometry(9, 8), M(0x2a6ad0, { roughness: 0.9 }), wallArea, 0, 0.02, 27).rotation.x = -Math.PI / 2;
const tramp = new THREE.Group(); tramp.position.set(0, 0, TRAMP_Z); wallArea.add(tramp);
const trampBoard = mesh(new THREE.BoxGeometry(1.6, 0.1, 1.4), M(0xffd60a, { roughness: 0.4 }), tramp, 0, 0.3, 0); trampBoard.rotation.x = -0.25;
mesh(new THREE.BoxGeometry(1.7, 0.25, 0.2), M(0xff2fa0), tramp, 0, 0.12, 0.6);
mesh(new THREE.BoxGeometry(1.7, 0.12, 0.2), M(0xff2fa0), tramp, 0, 0.06, -0.6);
const wallSpots = [];
for (const [x, c] of [[-5, 0xffffff], [5, 0xffffff], [0, 0xff8ad0]]) {
  const s = new THREE.SpotLight(c, 0, 40, 0.45, 0.5, 0); s.position.set(x, 14, 20); s.target.position.set(0, 3, WALL_Z); scene.add(s, s.target); wallSpots.push(s);
}
const wallTitleTex = canvasTex(768, 128, (c, w, h) => { c.fillStyle = '#ff2fa0'; roundRect(c, 0, 0, w, h, 40); c.fill(); c.font = `900 72px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ウォールクラッシュ', w / 2, h / 2 + 4); });
mesh(new THREE.PlaneGeometry(5, 0.83), new THREE.MeshBasicMaterial({ map: wallTitleTex, transparent: true, toneMapped: false }), wallArea, 0, WALL_H + 2.6, WALL_Z - 0.1, false).rotation.y = Math.PI;
const wallBackTex = canvasTex(1024, 512, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a2a6a'); g.addColorStop(1, '#3a7bd0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff18'; for (let x = 0; x < w; x += 48) c.fillRect(x, 0, 24, h);
  for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.6})`; c.fillRect(Math.random() * w, Math.random() * h * 0.6, 2, 2); }
});
mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshStandardMaterial({ map: wallBackTex, roughness: 0.9, emissive: 0x112244, emissiveIntensity: 0.6 }), wallArea, 0, 8, 34, false).rotation.y = Math.PI;
const wFloorTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#1c3c8a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff22'; c.lineWidth = 3; for (let i = 0; i < w; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } });
wFloorTex.wrapS = wFloorTex.wrapT = THREE.RepeatWrapping; wFloorTex.repeat.set(4, 4);
mesh(new THREE.PlaneGeometry(24, 26), new THREE.MeshStandardMaterial({ map: wFloorTex, roughness: 0.4, metalness: 0.1 }), wallArea, 0, 0.012, 22).rotation.x = -Math.PI / 2;
for (const x of [-11, 11]) { mesh(new THREE.BoxGeometry(0.3, 12, 0.3), M(0xff3fa8, { emissive: 0xff3fa8, emissiveIntensity: 2 }), wallArea, x, 6, 33.5, false); }
const wallFill = new THREE.PointLight(0xffffff, 0, 30, 0); wallFill.position.set(0, 6, 22); scene.add(wallFill);
for (const side of [-1, 1]) for (let k = 0; k < 6; k++) audPerson(wallArea, side * 5.5, 0, 16 + k * 1.6, -side * Math.PI / 2);

// ============================================================ PARTICLES
let now = 0;
function makeParticles(max, size, additive, tex) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(max * 3).fill(-999), col = new Float32Array(max * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, map: tex, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, alphaTest: additive ? 0 : 0.3 });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  return { geo, pos, col, vel: new Float32Array(max * 3), life: new Float32Array(max), grav: new Float32Array(max), max, next: 0, flutter: !additive };
}
const dotTex = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const sqTex = canvasTex(32, 32, (c) => { c.fillStyle = '#fff'; c.fillRect(6, 10, 20, 12); });
const sparks = makeParticles(2500, 0.18, true, dotTex);
const confetti = makeParticles(1500, 0.22, false, sqTex);
function emit(sys, p, n, o = {}) {
  const { speed = 4, up = 2, grav = 6, life = 1.4, colors = [0xffd60a, 0xffffff, 0xff8a00], spread = 0.3 } = o;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const k = sys.next; sys.next = (sys.next + 1) % sys.max;
    sys.pos[k * 3] = p.x + rand(-spread, spread); sys.pos[k * 3 + 1] = p.y + rand(-spread, spread); sys.pos[k * 3 + 2] = p.z + rand(-spread, spread);
    const th = Math.random() * Math.PI * 2, ph = Math.acos(rand(-1, 1)), s = speed * rand(0.3, 1);
    sys.vel[k * 3] = Math.sin(ph) * Math.cos(th) * s; sys.vel[k * 3 + 1] = Math.abs(Math.cos(ph)) * s * 0.6 + up * rand(0.5, 1.2); sys.vel[k * 3 + 2] = Math.sin(ph) * Math.sin(th) * s;
    c.set(pick(colors)); sys.col[k * 3] = c.r; sys.col[k * 3 + 1] = c.g; sys.col[k * 3 + 2] = c.b;
    sys.life[k] = life * rand(0.6, 1.2); sys.grav[k] = grav;
  }
}
function updParticles(sys, dt) {
  for (let k = 0; k < sys.max; k++) {
    if (sys.life[k] <= 0) continue;
    sys.life[k] -= dt;
    if (sys.life[k] <= 0) { sys.pos[k * 3 + 1] = -999; continue; }
    sys.vel[k * 3 + 1] -= sys.grav[k] * dt;
    if (sys.flutter) { sys.vel[k * 3] *= 0.98; sys.vel[k * 3 + 2] *= 0.98; if (sys.vel[k * 3 + 1] < -1.5) sys.vel[k * 3 + 1] = -1.5; sys.vel[k * 3] += Math.sin(now * 3 + k) * 0.05; }
    sys.pos[k * 3] += sys.vel[k * 3] * dt; sys.pos[k * 3 + 1] += sys.vel[k * 3 + 1] * dt; sys.pos[k * 3 + 2] += sys.vel[k * 3 + 2] * dt;
  }
  sys.geo.attributes.position.needsUpdate = true; sys.geo.attributes.color.needsUpdate = true;
}
function clearParticles() { for (const s of [sparks, confetti]) { s.life.fill(0); for (let k = 0; k < s.max; k++) s.pos[k * 3 + 1] = -999; } }
const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
ring.rotation.x = Math.PI / 2; scene.add(ring);
const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 2.4, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
scene.add(aura);
let auraOn = 0, ringT = -1;
const starTex = canvasTex(64, 64, (c) => { c.fillStyle = '#ffe14a'; c.strokeStyle = '#a35b00'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = i / 10 * Math.PI * 2 - Math.PI / 2; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); });
const stars = [];
function spawnStars(p, n) {
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); s.scale.setScalar(rand(0.3, 0.6)); s.position.copy(p);
    s.userData = { v: new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), life: rand(0.8, 1.5) }; scene.add(s); stars.push(s);
  }
}
// orbiting dizzy stars (follow a target)
const dizzy = []; let dizzyTarget = null;
for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); s.scale.setScalar(0.35); s.visible = false; scene.add(s); dizzy.push(s); }
const twinkle = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, opacity: 0 })); scene.add(twinkle);

// ============================================================ TWEENS / CAMERA
const tweens = [];
const ease = { lin: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3), inOut: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, in: (t) => t * t * t, back: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) };
function tween(dur, fn, e = ease.inOut) {
  dur *= TS;
  return new Promise((res) => { tweens.push({ t: 0, dur: Math.max(dur, 0.001), fn, e, res }); });
}
function updTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t += dt; const k = Math.min(1, tw.t / tw.dur);
    tw.fn(tw.e(k), k);
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
}
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000 * TS));
const cam = { pos: new THREE.Vector3(0, 5, 10), yaw: 0, pitch: -0.2, shake: 0, follow: null };
let camTween = 0;
function lookAngles(pos, look) { const d = new THREE.Vector3().subVectors(look, pos).normalize(); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(clamp(d.y, -1, 1)) }; }
function setCam(pos, look) { cam.pos.copy(pos); const a = lookAngles(pos, look); cam.yaw = a.yaw; cam.pitch = a.pitch; }
function moveCam(pos, look, dur = 1.2, e = ease.inOut, dir = 0) {
  cam.follow = null; const id = ++camTween;
  const p0 = cam.pos.clone(), y0 = cam.yaw, pt0 = cam.pitch, a = lookAngles(pos, look);
  let dy = a.yaw - y0; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
  if (dir && Math.sign(dy) !== dir && Math.abs(dy) > 0.01) dy += dir * Math.PI * 2;
  return tween(dur, (t) => { if (id !== camTween) return; cam.pos.lerpVectors(p0, pos, t); cam.yaw = y0 + dy * t; cam.pitch = lerp(pt0, a.pitch, t); }, e);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SHOTS = {
  wide: [V(0, 5.2, 10), V(0, 2.8, -6)],
  client: [V(2.5, 1.85, 0.3), V(1.8, 1.45, -3.4)],
  host: [V(-3.6, 1.9, -0.6), V(-4.3, 1.5, -3.4)],
  two: [V(-1.2, 2.4, 3.2), V(-0.6, 1.6, -4.2)],
  slots: [V(0, 2.3, -1.9), V(0, 1.6, -7.2)],
  board: [V(0, 4.2, -1.6), V(0, 5.5, -10.6)],
  button: [V(-1.4, 2.2, -1.4), V(-2.8, 1.2, -4.4)],
  appr: [V(3.6, 2.0, -2.6), V(5.4, 1.4, -6.6)],
  punch: [V(1.0, 2.2, -1.0), V(3.6, 1.3, -5.0)],
  audL: [V(-2, 3, 1), V(-11, 2, -2)],
  audR: [V(2, 3, 1), V(11, 2, -2)],
  wallWide: [V(0, 4.2, 12.5), V(0, 3.4, 28)],
  wallHost: [V(-1.4, 1.9, 19.6), V(-3.4, 1.5, 22)],
};
function slotShot() { // keep the 5.4m-wide slot machine in frame on any aspect ratio
  const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  const d = clamp(3.1 / Math.tan(hf / 2), 3.3, 9);
  return [V(0, 1.9 + d * 0.08, -7.2 + d), V(0, 1.6, -7.2)];
}
function boardShot() {
  const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  const d = clamp(5.7 / Math.tan(hf / 2), 9.4, 22);
  return [V(0, 4.2 + (d - 9.4) * 0.05, -10.6 + d), V(0, 5.5, -10.6)];
}
const shot = (name, dur = 1.0, e, dir) => { const s = name === 'slots' ? slotShot() : name === 'board' ? boardShot() : SHOTS[name]; return moveCam(s[0], s[1], dur, e, dir); };

// ============================================================ PERSON HELPERS
function faceTo(p, x, z) { p.rotation.y = Math.atan2(x - p.position.x, z - p.position.z); }
async function walkTo(p, x, z, speed = 1.7, anim = 'walk') {
  const sx = p.position.x, sz = p.position.z, d = Math.hypot(x - sx, z - sz); if (d < 0.01) return;
  faceTo(p, x, z); p.userData.anim = anim;
  await tween(d / speed, (t) => { p.position.x = lerp(sx, x, t); p.position.z = lerp(sz, z, t); }, ease.lin);
  p.userData.anim = 'idle';
}
function resetPose(p) {
  const P = p.userData.parts;
  for (const k of ['armL', 'armR', 'legL', 'legR', 'torso', 'head']) P[k].rotation.set(0, 0, 0);
  P.hips.position.y = 0.9; P.hips.rotation.set(0, 0, 0);
}
function animPerson(p) {
  const u = p.userData, P = u.parts, t = now + u.ph;
  P.mouth.scale.y = u.talk ? 1 + Math.abs(Math.sin(now * 18)) * 4 : 1;
  if (u.anim === 'manual') return;
  resetPose(p);
  switch (u.anim) {
    case 'idle':
      P.torso.rotation.z = Math.sin(t * 1.5) * 0.02; P.hips.position.y = 0.9 + Math.sin(t * 2) * 0.005;
      P.armL.rotation.z = -0.08; P.armR.rotation.z = 0.08;
      if (u.talk) { P.armR.rotation.x = -0.6 + Math.sin(t * 5) * 0.4; P.armR.rotation.z = 0.25; P.head.rotation.x = Math.sin(t * 7) * 0.06; P.armL.rotation.x = -0.2 + Math.sin(t * 4) * 0.2; }
      break;
    case 'walk': case 'run': {
      const r = u.anim === 'run', f = r ? 14 : 8, a = r ? 1.0 : 0.5;
      P.legL.rotation.x = Math.sin(t * f) * a; P.legR.rotation.x = -Math.sin(t * f) * a;
      P.armL.rotation.x = -Math.sin(t * f) * a * 0.9; P.armR.rotation.x = Math.sin(t * f) * a * 0.9;
      P.hips.position.y = 0.9 + Math.abs(Math.sin(t * f)) * (r ? 0.08 : 0.03); if (r) P.torso.rotation.x = 0.25; break;
    }
    case 'cheer':
      P.armL.rotation.z = -2.6 + Math.sin(t * 10) * 0.3; P.armR.rotation.z = 2.6 - Math.sin(t * 10) * 0.3; P.hips.position.y = 0.9 + Math.abs(Math.sin(t * 6)) * 0.12; break;
    case 'shock':
      P.armL.rotation.z = -0.9; P.armR.rotation.z = 0.9; P.armL.rotation.x = -0.6; P.armR.rotation.x = -0.6; P.torso.rotation.x = -0.15; P.head.rotation.x = -0.15 + Math.sin(t * 30) * 0.03; break;
    case 'shiver':
      P.armL.rotation.z = -0.2; P.armR.rotation.z = 0.2; P.torso.rotation.z = Math.sin(t * 40) * 0.04; P.head.rotation.x = 0.35; P.torso.rotation.x = 0.15; break;
    case 'stuck':
      P.armL.rotation.z = -2.2; P.armR.rotation.z = 2.2; P.legL.rotation.z = -0.4; P.legR.rotation.z = 0.4; P.head.rotation.z = Math.sin(t * 2) * 0.05; break;
    case 'climb':
      P.armL.rotation.z = -2.6 + Math.sin(t * 16) * 0.5; P.armR.rotation.z = 2.6 + Math.sin(t * 16) * 0.5; P.legL.rotation.z = -0.3 + Math.sin(t * 16) * 0.3; P.legR.rotation.z = 0.3 + Math.sin(t * 16) * 0.3; break;
    case 'air':
      P.armL.rotation.z = -2.8; P.armR.rotation.z = 2.8; P.legL.rotation.x = -0.5; P.legR.rotation.x = 0.3; break;
    case 'flail':
      P.armL.rotation.z = -1.5 + Math.sin(t * 25) * 1.2; P.armR.rotation.z = 1.5 - Math.sin(t * 25) * 1.2; P.legL.rotation.x = Math.sin(t * 25); P.legR.rotation.x = -Math.sin(t * 25); break;
    case 'point':
      P.armR.rotation.x = -1.4; P.armR.rotation.z = 0.2; P.armL.rotation.z = -0.1; break;
    case 'fist':
      P.armL.rotation.x = -1.6; P.armR.rotation.x = -1.6; P.armL.rotation.z = 0.3; P.armR.rotation.z = -0.3; P.torso.rotation.z = Math.sin(t * 30) * 0.03; break;
    case 'clap':
      P.armL.rotation.x = -1.2; P.armR.rotation.x = -1.2; P.armL.rotation.z = 0.3 + Math.sin(t * 20) * 0.2; P.armR.rotation.z = -0.3 - Math.sin(t * 20) * 0.2; break;
    case 'slump':
      P.armL.rotation.z = -0.05; P.armR.rotation.z = 0.05; P.torso.rotation.x = 0.45; P.head.rotation.x = 0.5; P.hips.position.y = 0.86; break;
  }
}
function updAudience() {
  for (const a of audience) {
    const t = now + a.ph; a.g.position.y = a.base; a.arms[0].rotation.set(0, 0, 0); a.arms[1].rotation.set(0, 0, 0);
    if (audMode === 'cheer') { a.g.position.y = a.base + Math.abs(Math.sin(t * 7)) * 0.15; a.arms[0].rotation.z = -2.5 + Math.sin(t * 9) * 0.3; a.arms[1].rotation.z = 2.5 - Math.sin(t * 9) * 0.3; }
    else if (audMode === 'clap') { a.arms[0].rotation.x = -1.2; a.arms[1].rotation.x = -1.2; a.arms[0].rotation.z = 0.3 + Math.sin(t * 22) * 0.25; a.arms[1].rotation.z = -0.3 - Math.sin(t * 22) * 0.25; }
    else if (audMode === 'shock') { a.arms[0].rotation.x = -2.6; a.arms[1].rotation.x = -2.6; a.g.position.y = a.base + Math.sin(t * 30) * 0.01; }
    else { a.g.position.y = a.base + Math.sin(t * 1.3) * 0.01; }
  }
}

// ============================================================ UI HELPERS
let autoMode = false;
let pending = null; // {kind, resolve}
function waitInput(kind) { G.waiting = kind; return new Promise((resolve) => { pending = { kind, resolve }; }); }
function resolveInput(v) { if (!pending) return; const p = pending; pending = null; G.waiting = null; p.resolve(v); }
let typing = null;
const CAST = {
  host: { name: '司会・大喜利マサル', p: () => host, col: '#ffd60a' },
  asst: { name: 'アシスタント・押野ボタ子', p: () => asst, col: '#ff7ab8' },
  client: { name: '依頼者・相田ミライ（AIスタートアップPM）', p: () => client, col: '#7ef9ff' },
  appr: { name: '鑑定士・ジピ島テ之助', p: () => appr, col: '#e0a060' },
  crowd: { name: '案件関係者一同', p: () => null, col: '#bbbbbb' },
  na: { name: 'ナレーション', p: () => null, col: '#ffffff' },
};
async function say(who, text) {
  const c = CAST[who]; $('sub').classList.remove('hidden'); $('subName').textContent = c.name; $('subName').style.background = c.col;
  const person = c.p(); if (person) person.userData.talk = true;
  const el = $('subText'); el.textContent = ''; $('subNext').style.visibility = 'hidden';
  G.waiting = 'typing';
  await new Promise((res) => {
    let i = 0;
    const tp = { timer: 0, done: false };
    tp.finish = () => { if (tp.done) return; tp.done = true; clearTimeout(tp.timer); el.textContent = text; typing = null; res(); };
    typing = tp;
    const step = () => {
      if (tp.done) return;
      i++; el.textContent = text.slice(0, i); if (i % 2) SFX.type();
      if (i >= text.length) { tp.finish(); return; }
      tp.timer = setTimeout(step, FAST ? 2 : 30);
    };
    step();
  });
  if (person) person.userData.talk = false;
  $('subNext').style.visibility = 'visible';
  let autoT = null;
  const p = waitInput('advance');
  if (autoMode) autoT = setTimeout(() => resolveInput('auto'), (900 + text.length * 45) * TS);
  await p;
  clearTimeout(autoT);
  SFX.click();
}
function hideSub() { $('sub').classList.add('hidden'); }
function bigText(t, gold = false) { const b = $('big'); b.textContent = t; b.className = ''; void b.offsetWidth; b.className = 'show' + (gold ? ' gold' : ''); }
function flash(op = 0.9) { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = op; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; })); }
function actionButton(label, raised) {
  const a = $('actions'); a.innerHTML = ''; a.className = raised ? 'raised' : '';
  const b = document.createElement('button'); b.className = 'act'; b.textContent = label;
  b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); handlePress('button'); });
  a.appendChild(b);
}
function showAction(label, kind = 'action', raised = false) { actionButton(label, raised); return waitInput(kind).then((v) => { $('actions').innerHTML = ''; return v; }); }
function clearActions() { $('actions').innerHTML = ''; }
function showPanel(html) { const p = $('panel'); p.innerHTML = html; p.classList.remove('hidden'); }
function hidePanel() { $('panel').classList.add('hidden'); }
function toast(msg) { let t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => (t.style.display = 'none'), 1800); }

let mashCount = 0, jumpPressed = false;
function handlePress(src) {
  if (!AC) initAudio();
  if (typing) { typing.finish(); return; }
  if (!pending) return;
  const k = pending.kind;
  if (k === 'advance' || k === 'action' || k === 'stop') resolveInput(src);
  else if (k === 'jump') jumpPressed = true;
  else if (k === 'mash') { mashCount++; onMash(); }
}
renderer.domElement.addEventListener('pointerdown', (e) => { e.preventDefault(); handlePress('tap'); });
$('sub').addEventListener('pointerdown', (e) => { e.preventDefault(); handlePress('tap'); });
window.addEventListener('keydown', (e) => {
  if (G.phase === 'title' || G.phase === 'result') return;
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault();
    if (e.repeat && !(pending && pending.kind === 'mash')) return;
    handlePress('key');
  }
  if (pending && pending.kind === 'pick' && /^(Digit|Numpad)[123]$/.test(e.code)) {
    const btn = $('cards').children[+e.code.slice(-1) - 1]; if (btn) btn.dispatchEvent(new Event('pointerup'));
  }
});
$('autoBtn').addEventListener('click', () => { autoMode = !autoMode; $('autoBtn').textContent = 'オート：' + (autoMode ? 'ON' : 'OFF'); if (autoMode && pending && pending.kind === 'advance') resolveInput('auto'); });
$('muteBtn').addEventListener('click', () => { muted = !muted; $('muteBtn').textContent = '音：' + (muted ? 'OFF' : 'ON'); if (muted) drumrollStop(); });

// ============================================================ GAME STATE
const S = {};
const MODEL_NAMES = ['ナントモGPT-4.5o mini（仮）', 'MIRAI-LLM v0.9β', 'ハルシネ太郎 7B', 'ナントモ・ディフュージョンXL', 'イイカンジ-Instruct-Turbo', 'Mirai-o1-preview-final-final2'];
function resetState() {
  S.model = pick(MODEL_NAMES);
  S.stats = Object.fromEntries(STATS.map((s) => [s.key, 0]));
  S.rounds = randi(3, 5); S.round = 0; S.awakenings = 0; S.awakeBoost = false;
  S.expected = 0; S.wallPrice = 0; S.final = 0; S.height = 0; S.grade = ''; S.wallAwaken = false; S.ending = ''; S.endingType = '';
}
function jumpPower() { return STATS.reduce((a, s) => a + S.stats[s.key] * JUMP_W[s.key], 0); }
function calcExpected() {
  const st = S.stats; const score = STATS.reduce((a, s) => a + st[s.key], 0);
  const balance = Object.values(st).filter((v) => v > 0).length;
  let v = 25000 * Math.pow(score, 2.1) * (1 + balance * 0.08) * (1 + st.buzz * 0.03);
  v = clamp(v, 50000, 900000000);
  const mag = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / mag) * mag;
}
function renderHUD(flashKey) {
  $('hud').classList.remove('hidden'); $('modelName').textContent = 'モデル：' + S.model;
  const max = Math.max(10, ...Object.values(S.stats));
  $('stats').innerHTML = STATS.map((s) => `<div class="srow${s.key === flashKey ? ' flash' : ''}"><span class="sbadge" style="background:${s.color}">${s.icon}</span><span class="sname">${s.name}</span><span class="sbar"><i style="width:${S.stats[s.key] / max * 100}%;background:${s.color}"></i></span><span class="sval">${S.stats[s.key]}</span></div>`).join('');
  $('jp').textContent = 'ジャンプ力：' + jumpPower().toFixed(1);
}

// ============================================================ PHASES
function resetWorld() {
  clearParticles(); for (const s of stars) scene.remove(s); stars.length = 0; dizzyTarget = null;
  host.position.set(-4.3, 0, -3.6); host.rotation.y = 0.35;
  asst.position.set(-3.3, 0, -4.6); asst.rotation.y = 0.5;
  client.position.set(9, 0, -9); client.rotation.y = 0;
  appr.position.set(5.6, 0, -6.8); appr.rotation.set(0, -0.5, 0); appr.visible = true;
  for (const p of people) { p.userData.anim = 'idle'; p.userData.talk = false; p.position.y = 0; }
  setVelcro(false);
  board.digits.fill('0'); board.spin.fill(false); board.label = '鑑定金額'; board.flash = 0; drawBoard(0);
  wallSign.text = '？？？'; drawWallSign();
  wallSpots.forEach((s) => (s.intensity = 0)); wallFill.intensity = 0;
  reels.forEach((r) => { r.spinning = false; r.speed = 0; });
  audMode = 'idle'; auraOn = 0; twinkle.material.opacity = 0;
  bigButton.scale.y = 1;
  ['hud', 'roundInfo', 'panel', 'cards', 'timing', 'mash', 'endTitle', 'result'].forEach((id) => $(id).classList.add('hidden'));
  hideSub(); clearActions();
}

async function intro() {
  setPhase('intro');
  setCam(V(0, 9, 16), V(0, 3, -6));
  await moveCam(SHOTS.wide[0], SHOTS.wide[1], 2.0, ease.out);
  SFX.fanfare(); bigText('前編', true); audMode = 'cheer'; SFX.applause(2.5);
  emit(confetti, V(0, 9, -4), 250, { speed: 6, up: 2, grav: 2.5, life: 4, colors: [0xff2fa0, 0xffd60a, 0x3fe0ff, 0xffffff, 0x7cff6b], spread: 4 });
  await say('host', 'さあ始まりました！『生成？なんともいえんAI鑑定団』！');
  audMode = 'clap';
  shot('audL', 1.4);
  await say('host', '本日もスタジオには、案件関係者の皆さんが大勢お越しです！');
  shot('audR', 1.4);
  await say('crowd', '（ざわざわ…「で、そのAIで何ができるの？」「とりあえずPoCで」「予算はないけど」）');
  audMode = 'idle';
  shot('two', 1.0);
  await say('host', 'それでは本日の依頼者の方、どうぞー！');
  hideSub(); SFX.applause(3); audMode = 'clap';
  shot('wide', 0.8);
  await walkTo(client, 1.8, -3.4, 3.0);
  faceTo(client, 0.5, 4); audMode = 'idle';
  shot('client', 0.9);
  await say('client', 'AIスタートアップでプロジェクトマネージャーをしております、相田ミライです！');
  await say('client', `本日は弊社が社運をかけて開発したAIモデル『${S.model}』を鑑定していただきに来ました！`);
  shot('host', 0.8);
  await say('host', 'ほう！自信のほどは？');
  shot('client', 0.8); client.userData.anim = 'fist';
  await say('client', 'ベンチマークでは…たぶん世界一です！（※自社調べ）');
  client.userData.anim = 'idle';
  shot('host', 0.8); host.userData.anim = 'point';
  await say('host', 'では、モデルの能力をアピールしていただきましょう！アピールスロット、スタート！');
  host.userData.anim = 'idle';
}

const CLIENT_LINES = {
  reason: ['論理的思考、得意です！（たまに三段跳びします）', 'Chain of Thoughtが長すぎて、たまに帰ってきません！'],
  gen: ['画像も文章も一瞬で生成！著作権は…確認中です！', '企画書10本、1秒で書けます！中身はほぼ同じです！'],
  speed: ['レスポンス爆速です！答えが合ってるかは別として！', 'トークン毎秒1万！電気代も毎秒1万！'],
  halluc: ['ハルシネーションはもうしません！…たぶん！', '「わかりません」と言える子に育ちました！'],
  data: ['インターネットの全部を読みました！利用規約以外は！', '学習データ、社内Slackも入ってます！'],
  multi: ['画像も音声も動画もいけます！においは未対応です！', '猫と犬の見分けは完璧！猫とパンの見分けは修行中です！'],
  buzz: ['デモ動画がXで100万インプレッション！', 'LT登壇で会場が沸きました！技術的な質問は無かったです！'],
  awaken: ['き、きました！全身に計算資源がみなぎる…！', 'これが…スケーリング則の向こう側…！'],
};
function rollValue() { const r = Math.random(); let v = r < 0.2 ? 1 : r < 0.5 ? 2 : r < 0.75 ? 3 : r < 0.9 ? 4 : 5; if (S.awakeBoost) v *= 2; return v; }

async function slotPhase() {
  setPhase('slots');
  renderHUD();
  shot('slots', 1.0);
  $('roundInfo').classList.remove('hidden');
  while (S.round < S.rounds) {
    S.round++;
    $('roundInfo').textContent = `アピール ${S.round} / ${S.rounds}${S.awakenings ? '（覚醒延長中）' : ''}`;
    hideSub();
    SFX.jingle();
    reels.forEach((r) => { r.spinning = true; r.stopping = false; r.speed = 14 + Math.random() * 3; r.result = null; });
    const results = [];
    for (let i = 0; i < 3; i++) {
      await showAction(`ストップ！（${i + 1}/3）`, 'stop', false);
      let key;
      const awkChance = FORCE_AWAKEN && S.awakenings === 0 && i === 1 ? 1 : (S.awakenings < 3 ? 0.07 : 0.02);
      if (Math.random() < awkChance) key = 'awaken';
      else key = pick(STATS).key;
      await stopReel(reels[i], key);
      results.push(key);
      if (key === 'awaken') await doAwakening();
    }
    clearActions();
    const choices = results.map((k) => k === 'awaken' ? { key: 'awaken', val: 2 } : { key: k, val: rollValue() });
    setPhase('pick');
    const chosen = await pickCard(choices);
    setPhase('slots');
    if (chosen.key === 'awaken') { STATS.forEach((s) => (S.stats[s.key] += 2)); renderHUD(); }
    else { S.stats[chosen.key] += chosen.val; renderHUD(chosen.key); }
    SFX.up();
    emit(sparks, V(1.8, 1.5, -3.4), 60, { speed: 3, up: 2, colors: [0x7ef9ff, 0xffffff, 0xffd60a] });
    shot('client', 0.6);
    client.userData.anim = 'cheer';
    await say('client', pick(CLIENT_LINES[chosen.key]));
    client.userData.anim = 'idle';
    if (S.round < S.rounds) shot('slots', 0.6);
  }
  $('roundInfo').classList.add('hidden');
}
async function stopReel(r, key) {
  r.spinning = false; r.stopping = true;
  const target0 = r.order.indexOf(key) / NPAN * Math.PI * 2;
  let target = target0; while (target < r.angle + Math.PI * 2) target += Math.PI * 2;
  const a0 = r.angle;
  await tween(0.55, (t) => { r.angle = lerp(a0, target, t); }, ease.back);
  r.angle = target0; r.stopping = false; r.result = key; SFX.reelStop();
  r.g.scale.setScalar(1.12); setTimeout(() => r.g.scale.setScalar(1), 120);
}
async function doAwakening() {
  S.awakenings++;
  setPhase('awaken');
  SFX.awaken(); flash(1); cam.shake = 0.5;
  bigText('覚 醒 !!', true);
  const p = client.position.clone(); p.y = 1.2;
  emit(sparks, p, 400, { speed: 7, up: 3, grav: 3, life: 1.8, colors: [0xffd60a, 0xffffff, 0xff8a00, 0xfff2a0] });
  ringT = 0; auraOn = 3.5;
  client.userData.anim = 'cheer';
  await moveCam(V(2.4, 2.2, -0.4), V(1.8, 1.4, -3.4), 0.5, ease.out);
  S.rounds = Math.min(S.rounds + 2, 10); S.awakeBoost = true;
  $('roundInfo').textContent = `アピール ${S.round} / ${S.rounds}（覚醒延長中）`;
  await say('host', 'な、なんと！モデルが覚醒しました！！アピールタイム2回延長！しかも以降の能力値は2倍！');
  client.userData.anim = 'idle';
  await shot('slots', 0.6);
  hideSub();
  setPhase('slots');
}
function pickCard(choices) {
  const wrap = $('cards'); wrap.innerHTML = ''; wrap.classList.remove('hidden');
  hideSub();
  return new Promise((res) => {
    G.waiting = 'pick'; pending = { kind: 'pick', resolve: () => { } };
    choices.forEach((c, i) => {
      const s = c.key === 'awaken' ? AWK : STATS.find((x) => x.key === c.key);
      const b = document.createElement('button'); b.className = 'card' + (c.key === 'awaken' ? ' awk' : '');
      b.innerHTML = `<div class="cicon" style="background:${s.color}">${s.icon}</div><div class="cname">${c.key === 'awaken' ? '覚醒ボーナス' : s.name}</div><div class="cval">${c.key === 'awaken' ? '全能力+2' : '+' + c.val}</div><div class="ckey">[${i + 1}]</div>`;
      const go = (e) => { if (e && e.stopPropagation) { e.stopPropagation(); } if (G.waiting !== 'pick') return; pending = null; G.waiting = null; SFX.select(); wrap.classList.add('hidden'); res(c); };
      b.addEventListener('pointerup', go); b.addEventListener('pointerdown', (e) => e.stopPropagation());
      wrap.appendChild(b);
    });
  });
}

async function expectedPhase() {
  setPhase('expected');
  S.expected = calcExpected();
  shot('two', 1.0);
  await say('host', 'アピールタイム終了〜！さあ、このモデルの能力から算出した予想鑑定金額は…！');
  hideSub();
  showPanel(`<div class="plabel">予想鑑定金額</div><div class="pval" id="expVal">0円</div><div class="psub">能力合計 ${Object.values(S.stats).reduce((a, b) => a + b, 0)} ／ ジャンプ力 ${jumpPower().toFixed(1)}</div>`);
  drumrollStart();
  await tween(1.6, (t) => { $('expVal').textContent = yen(S.expected * t); }, ease.out);
  drumrollStop(); SFX.cymbal(); SFX.applause(1.5); audMode = 'clap';
  await wait(0.4);
  shot('client', 0.8); client.userData.anim = 'fist';
  await say('client', `${yenKanji(S.expected)}！この性能なら当然です！`);
  client.userData.anim = 'idle'; hidePanel(); audMode = 'idle';
  shot('host', 0.8);
  await say('host', 'さあ、それでは鑑定士の鑑定結果を見てみましょう！ボタ子さん、お願いします！');
}

async function pressButton() {
  const P = asst.userData.parts; asst.userData.anim = 'manual'; resetPose(asst); faceTo(asst, -2.6, -4.4);
  await tween(0.35, (t) => { P.armR.rotation.x = -2.6 * t; P.armR.rotation.z = 0.2; });
  await tween(0.15, (t) => { P.armR.rotation.x = -2.6 + 1.5 * t; bigButton.scale.y = 1 - 0.6 * t; }, ease.in);
  SFX.button(); flash(0.3); cam.shake = 0.15;
  await tween(0.3, (t) => { P.armR.rotation.x = -1.1 * (1 - t); bigButton.scale.y = 0.4 + 0.6 * t; });
  asst.userData.anim = 'idle'; asst.rotation.y = 0.5;
}

async function boardSpinPhase() {
  setPhase('boardspin');
  shot('button', 0.9);
  await say('asst', 'いきます！オープン・ザ・プライス！');
  hideSub();
  await pressButton();
  board.spin.fill(true);
  await shot('board', 0.9);
  drumrollStart();
  await wait(2.2);
  shot('host', 0.5);
  await say('host', '……ちょっと、これじゃつまんないから、あっちで決めましょう！');
  drumrollStop(); SFX.scratch();
  shot('client', 0.4); client.userData.anim = 'shock';
  await say('client', 'え？');
  shot('appr', 0.4); appr.userData.anim = 'shock';
  await say('appr', 'え？（鑑定、もう終わってるんですけど…）');
  appr.userData.anim = 'idle'; client.userData.anim = 'idle';
  hideSub();
  setPhase('whip');
  SFX.whip();
  host.userData.anim = 'point';
  await moveCam(V(0, 4.0, 5), V(0, 3.5, 30), 1.1, ease.inOut, 1);
  host.userData.anim = 'idle';
  host.position.set(-3.4, 0, 22); faceTo(host, 0, 18);
  client.position.set(0, 0, 11); faceTo(client, 0, 30);
  await moveCam(SHOTS.wallWide[0], SHOTS.wallWide[1], 0.8, ease.out);
  for (let i = 0; i < wallSpots.length; i++) { await wait(0.22); wallSpots[i].intensity = 5; SFX.lights(); }
  wallFill.intensity = 1.6;
  await wait(0.3);
  SFX.fanfare(); bigText('後編', true); audMode = 'cheer'; SFX.cheer();
  emit(confetti, V(0, 9, 26), 200, { speed: 5, up: 1, grav: 2.5, life: 4, colors: [0xff2fa0, 0xffd60a, 0x3fe0ff, 0xffffff], spread: 3 });
  await wait(1.2);
}

async function wallIntro() {
  setPhase('wallintro');
  audMode = 'idle';
  await say('na', 'そこは、某フレンドなパークでおなじみの――ウォールクラッシュであった。');
  shot('wallHost', 0.9);
  await say('host', 'こちら、ウォールクラッシュ！高く張り付けば張り付くほど、買取価格も高くなります！');
  await say('host', 'ジャンプ力は、さっきアピールしたAIの能力で決まりますよ〜！');
  await moveCam(V(1.6, 1.8, 8.4), V(0, 1.4, 11), 0.8);
  client.userData.anim = 'shock'; faceTo(client, 1.6, 8.4);
  await say('client', 'えっ、私が跳ぶんですか！？AIの鑑定ですよね！？');
  shot('wallHost', 0.6);
  await say('host', 'そういうルールです。はい、マジックテープスーツ！');
  await moveCam(V(1.6, 1.8, 8.4), V(0, 1.4, 11), 0.5);
  flash(1); SFX.pop(); emit(sparks, V(0, 1.2, 11), 120, { speed: 3, colors: [0xffffff, 0xdddddd] });
  setVelcro(true);
  client.userData.anim = 'shiver';
  await say('client', '（なんでPMがこんな目に……）');
  client.userData.anim = 'idle'; faceTo(client, 0, 30);
  hideSub();
  showPanel(`<div class="plabel">ジャンプ力（AI能力より算出）</div><div class="pval">${jumpPower().toFixed(1)}</div><div class="psub">処理速度×1.2 ＋ 学習データ量×0.6 ＋ 推論力×0.4 ＋ マルチモーダル×0.4 ＋ …</div>`);
  shot('wallWide', 0.8);
  await say('host', '黄色い踏み切り板の上で、タイミングよくジャンプ！スペースキーかタップでどうぞ！');
  hidePanel(); hideSub();
}

async function wallPlay() {
  setPhase('wallready');
  await showAction('スタート！', 'action');
  setPhase('run');
  SFX.applause(4); audMode = 'clap';
  const startZ = 11, bar = $('timing'), marker = bar.querySelector('.marker'), zone = bar.querySelector('.zone');
  const endZ = TRAMP_Z + 2.0, WIN = 1.6;
  zone.style.left = ((TRAMP_Z - WIN - startZ) / (endZ - startZ) * 100) + '%';
  zone.style.width = ((WIN * 2) / (endZ - startZ) * 100) + '%';
  bar.classList.remove('hidden');
  actionButton('ジャンプ！', false);
  client.userData.anim = 'run'; faceTo(client, 0, 30);
  jumpPressed = false; G.waiting = 'jump'; pending = { kind: 'jump', resolve: () => { } };
  let v = 3, z = startZ;
  cam.follow = () => { cam.pos.set(6.5, 2.6, client.position.z - 3.2); const a = lookAngles(cam.pos, V(0, 1.5, client.position.z + 2.5)); cam.yaw = a.yaw; cam.pitch = a.pitch; };
  await new Promise((res) => {
    let last = performance.now();
    const loop = () => {
      const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t;
      v = Math.min(7.5, v + 4 * dt); z += v * dt; client.position.z = z;
      G.jumpReady = Math.abs(z - TRAMP_Z) < 0.3;
      marker.style.left = clamp((z - startZ) / (endZ - startZ) * 100, 0, 100) + '%';
      if (jumpPressed || z >= endZ) { res(); return; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  pending = null; G.waiting = null; G.jumpReady = false; clearActions(); bar.classList.add('hidden');
  const zj = client.position.z, off = Math.abs(zj - TRAMP_Z);
  let acc = jumpPressed ? clamp(1 - off / WIN, 0, 1) : 0;
  if (jumpPressed && zj < TRAMP_Z - WIN) acc = 0.12;
  S.grade = !jumpPressed ? '踏み切り忘れ…' : acc > 0.85 ? 'PERFECT!!' : acc > 0.6 ? 'GREAT!' : acc > 0.3 ? 'GOOD' : 'BAD…';
  const jp = jumpPower();
  let H = 0.9 + 6.6 * (1 - Math.exp(-jp / 10)) * (0.25 + 0.75 * acc) + rand(-0.15, 0.15);
  H = clamp(H, 0.95, 7.7);
  S.height = H;
  bigText(S.grade, acc > 0.85);
  SFX.boing(); trampBoard.rotation.x = -0.05; setTimeout(() => (trampBoard.rotation.x = -0.25), 200);
  setPhase('jump');
  cam.follow = null;
  client.userData.anim = 'air';
  const p0 = client.position.clone(), p2 = V(0, H - 0.9, WALL_Z - 0.28), p1 = V(0, Math.max(H, 1.5) + 1.2, (p0.z + p2.z) / 2);
  moveCam(V(6.2, H * 0.6 + 2, WALL_Z - 6.5), V(0, H * 0.8 + 0.5, WALL_Z - 0.5), 0.8, ease.out);
  SFX.whoosh();
  await tween(0.8, (t) => {
    const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    client.position.set(0, a * p0.y + b * p1.y + c * p2.y, a * p0.z + b * p1.z + c * p2.z);
    client.rotation.y = Math.PI * t;
    const lbl = zoneAt(client.position.y + 0.9).label; if (lbl !== wallSign.text) { wallSign.text = lbl; drawWallSign(); }
  }, ease.lin);
  client.rotation.y = Math.PI; client.userData.anim = 'stuck';
  SFX.splat(); cam.shake = 0.35; audMode = 'cheer'; SFX.cheer();
  emit(sparks, V(0, H, WALL_Z - 0.4), 80, { speed: 3, up: 1, colors: [0xffffff, 0xcccccc] });
  setPhase('stuck');
  wallSign.text = zoneAt(H).label; drawWallSign();
  await wait(1.0);
  const pAwk = FORCE_AWAKEN ? 1 : clamp(0.22 + S.stats.buzz * 0.04 + S.awakenings * 0.05, 0, 0.7);
  if (Math.random() < pAwk && H < 7.6) {
    S.wallAwaken = true; setPhase('climb');
    SFX.awaken(); flash(1); bigText('覚 醒 !!', true); cam.shake = 0.4; auraOn = 5; ringT = 0;
    emit(sparks, V(0, H, WALL_Z - 0.5), 300, { speed: 6, up: 2, grav: 3, colors: [0xffd60a, 0xffffff, 0xff8a00] });
    moveCam(V(4.5, Math.min(H + 1.2, 6.5), WALL_Z - 9.5), V(0, Math.min(H + 0.8, 6.8), WALL_Z), 0.6);
    await wait(0.8);
    const mash = $('mash'), fill = mash.querySelector('.mfill'); mash.classList.remove('hidden');
    mashCount = 0; G.waiting = 'mash'; pending = { kind: 'mash', resolve: () => { } };
    actionButton('よじ登れ！（連打）', false);
    client.userData.anim = 'climb';
    const T = 3.2, t0 = performance.now();
    await new Promise((res) => {
      const loop = () => { const e = (performance.now() - t0) / 1000 / T; fill.style.width = clamp(100 - e * 100, 0, 100) + '%'; if (e >= 1) return res(); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    });
    pending = null; G.waiting = null; mash.classList.add('hidden'); clearActions();
    client.userData.anim = 'stuck';
    bigText(mashCount > 0 ? `+${(S.height - H).toFixed(1)}m よじ登った！` : '登れなかった…', mashCount > 0);
    await wait(0.8);
  }
  S.wallPrice = zoneAt(S.height).price;
  setPhase('wallresult');
  await moveCam(V(0, S.height * 0.7 + 1.2, WALL_Z - 7.5), V(0, S.height * 0.8 + 0.4, WALL_Z), 0.8);
  showPanel(`<div class="plabel">ウォールクラッシュ買取価格</div><div class="pval">${yenKanji(S.wallPrice)}</div><div class="psub">到達：${zoneAt(S.height).label}ゾーン（${S.grade}${S.wallAwaken ? '・覚醒' : ''}）</div>`);
  SFX.fanfare();
}
function onMash() {
  if (S.height >= 7.6) return;
  S.height = Math.min(7.6, S.height + 0.11);
  client.position.y = S.height - 0.9; SFX.climb(mashCount % 12);
  const lbl = zoneAt(S.height).label; if (lbl !== wallSign.text) { wallSign.text = lbl; drawWallSign(); SFX.up(); }
  if (mashCount % 3 === 0) emit(sparks, V(0, S.height, WALL_Z - 0.5), 8, { speed: 2, up: 1, colors: [0xffd60a, 0xffffff] });
}

function roundMag(v) { const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / mag) * mag; }
function rollFinal() {
  const e = S.expected;
  let r = Math.random();
  if (FORCE_END === 'shabby') r = 0; else if (FORCE_END === 'happy') r = 0.9; else if (FORCE_END === 'big') r = 0.995;
  if (r < 0.82) return pick([1, 5, 8, 10, 30, 50, 100, 100, 108, 300, 300, 500, 500, 800, 980, 1000, 1000, 1500, 3000, 5000, 9800, 12000, 30000]);
  if (r < 0.97) return Math.max(200000, roundMag(e * rand(0.4, 1.2)));
  return Math.min(999999999, roundMag(e * rand(2, 6)));
}

async function twist() {
  setPhase('twist');
  audMode = 'cheer';
  await moveCam(V(-1.0, 2.4, WALL_Z - 10), V(-1.4, 2.2, WALL_Z - 2), 0.6);
  host.userData.anim = 'point';
  await say('host', `${zoneAt(S.height).label}ゾーン！買取価格は ${yenKanji(S.wallPrice)} に決定〜〜！！`);
  host.userData.anim = 'idle';
  await say('client', 'やったぁぁ！これで次の資金調達いけます！！');
  hidePanel(); audMode = 'idle';
  shot('wallHost', 0.5);
  bigText('と思いきや！'); SFX.scratch();
  await say('host', '……と、思いきや！');
  host.userData.anim = 'point';
  await say('host', '番組の規定により、やっぱり鑑定士の鑑定金額が有効です！！');
  host.userData.anim = 'idle';
  await moveCam(V(0, S.height * 0.7 + 1.2, WALL_Z - 7.5), V(0, S.height * 0.8 + 0.4, WALL_Z), 0.5);
  client.userData.anim = 'shock';
  await say('client', 'はあああ！？じゃあ今のジャンプは何だったんですか！？');
  hideSub();
  const y0 = client.position.y;
  client.userData.anim = 'flail'; SFX.whoosh();
  await tween(0.25 + y0 * 0.08, (t) => { client.position.y = y0 * (1 - t); client.position.z = WALL_Z - 0.28 - t * 0.6; }, ease.in);
  SFX.thud(); cam.shake = 0.3; client.userData.anim = 'slump';
  await wait(0.5);
  shot('wallHost', 0.5);
  await say('host', 'さあ、スタジオのビジョンに戻りましょう！');
  hideSub();
  setPhase('whipback');
  SFX.whip();
  await moveCam(V(0, 4.0, 4), V(0, 5, -10), 1.1, ease.inOut, 1);
  host.position.set(-4.3, 0, -3.6); host.rotation.y = 0.35;
  client.position.set(1.8, 0, -3.4); faceTo(client, 0.5, 4); client.userData.anim = 'idle';
  setVelcro(false);
  wallSpots.forEach((s) => (s.intensity = 0)); wallFill.intensity = 0; auraOn = 0;
  audMode = 'idle';
  await shot('board', 0.6);
}

async function reveal() {
  setPhase('reveal');
  S.final = rollFinal();
  board.spin.fill(true); drumrollStart();
  await wait(0.8); drumrollStop();
  shot('appr', 0.7);
  await say('host', 'ジピ島先生、改めて鑑定金額をお願いします！');
  await say('appr', 'うむ。では、一桁ずつ参りましょう。');
  hideSub();
  await shot('board', 0.8);
  setPhase('digits');
  const str = String(S.final).padStart(NDIG, ' ');
  let firstBlank = true;
  for (let i = NDIG - 1; i >= 0; i--) {
    const d = str[i];
    const blankRest = str.slice(0, i + 1).trim() === '';
    drumrollStart();
    await wait(blankRest ? (firstBlank ? 1.8 : 0.3) : (i >= NDIG - 3 ? 1.1 : 1.5));
    drumrollStop();
    board.spin[i] = false; board.digits[i] = d; drawBoard(performance.now());
    if (d === ' ') {
      SFX.blank();
      if (firstBlank) { firstBlank = false; cam.shake = 0.15; audMode = 'shock'; if (i >= NDIG - 6) { SFX.shock(); bigText('…え？'); } }
    } else { SFX.cymbal(); cam.shake = 0.08; }
    await wait(d === ' ' ? 0.12 : 0.45);
  }
  board.flash = 3; SFX.cymbal();
  const shabby = S.final < Math.max(100000, S.expected * 0.1);
  S.endingType = shabby ? 'bad' : (S.final >= S.expected * 1.5 ? 'big' : 'good');
  S.ending = shabby ? 'エンジニア引退END' : S.endingType === 'big' ? 'ユニコーン爆誕END' : 'シリーズA調達END';
  await wait(0.6);
}

async function ending() {
  setPhase('ending');
  if (S.endingType === 'bad') {
    SFX.sad(); audMode = 'shock';
    shot('host', 0.6);
    await say('host', `鑑定金額…… ${yenKanji(S.final)}！！`);
    shot('appr', 0.6);
    await say('appr', pick([
      'ベンチマークは立派ですが、中身はどこかで見たようなモデルですなぁ。いい仕事……してませんね。',
      'これは…オープンソースのモデルに、社名のシールを貼っただけですな。',
      'デモ動画だけは一級品。中身は…まぁ、PoC止まりでしょう。',
      '「世界一」と自己申告している時点で、ハルシネーションしておりますな。']));
    shot('client', 0.5); client.userData.anim = 'shiver';
    await say('client', '…………。');
    hideSub(); audMode = 'idle';
    setPhase('punch');
    await shot('punch', 0.7);
    await say('client', '……先生、ちょっと前に出てきてもらえますか。');
    hideSub();
    await walkTo(appr, 3.8, -6.6, 2.4);
    walkTo(appr, 3.6, -4.9, 2.4);
    await walkTo(client, 3.0, -4.2, 3.2, 'run');
    await wait(0.2);
    faceTo(client, appr.position.x, appr.position.z); faceTo(appr, client.position.x, client.position.z);
    appr.userData.anim = 'idle';
    await say('appr', 'はい、何でしょう？');
    appr.userData.anim = 'shock';
    hideSub();
    const P = client.userData.parts; client.userData.anim = 'manual'; resetPose(client);
    await tween(0.35, (t) => { P.armR.rotation.x = 0.9 * t; P.torso.rotation.y = 0.5 * t; });
    await wait(0.15);
    await tween(0.08, (t) => { P.armR.rotation.x = 0.9 - 2.5 * t; P.torso.rotation.y = 0.5 - 0.9 * t; }, ease.lin);
    SFX.punch(); flash(0.8); cam.shake = 0.6; bigText('ドカーン！！');
    const hp = appr.position.clone(); hp.y = 1.6;
    spawnStars(hp, 14); emit(sparks, hp, 150, { speed: 6, up: 2, colors: [0xffd60a, 0xffffff, 0xff8a00] });
    appr.userData.anim = 'flail'; dizzyTarget = appr;
    const a0 = appr.position.clone(); const dir = new THREE.Vector3(appr.position.x - client.position.x, 0, appr.position.z - client.position.z).normalize();
    moveCam(V(2.0, 3.0, 1.5), V(9, 8, -16), 1.6, ease.out);
    SFX.whoosh();
    await tween(1.6, (t) => {
      appr.position.set(a0.x + dir.x * 14 * t + 4 * t, 13 * t, a0.z + dir.z * 14 * t - 8 * t);
      appr.rotation.x = t * 14; appr.rotation.z = t * 9;
    }, ease.out);
    appr.visible = false; dizzyTarget = null;
    twinkle.position.copy(appr.position); SFX.twinkle();
    await tween(0.8, (t) => { twinkle.material.opacity = Math.sin(t * Math.PI); twinkle.scale.setScalar(1 + Math.sin(t * Math.PI) * 2.5); twinkle.material.rotation = t * 4; }, ease.lin);
    client.userData.anim = 'idle';
    shot('host', 0.5); host.userData.anim = 'shock'; audMode = 'shock';
    await say('host', 'せ、先生ーーーっ！！');
    await say('asst', '（キラーン☆）');
    host.userData.anim = 'idle';
    const cpos = V(client.position.x - 0.4, 1.7, client.position.z + 2.5);
    faceTo(client, cpos.x, cpos.z);
    await moveCam(cpos, V(client.position.x, 1.45, client.position.z), 0.8);
    client.userData.anim = 'fist';
    await say('client', 'もうエンジニア辞めます！！明日から実家の田んぼを継ぎます！！');
    hideSub(); client.userData.anim = 'slump'; audMode = 'idle';
    SFX.sad();
    showEnd('bad');
  } else {
    SFX.happy(); audMode = 'cheer'; SFX.cheer();
    emit(confetti, V(0, 9, -4), 400, { speed: 6, up: 2, grav: 2.5, life: 5, colors: [0xff2fa0, 0xffd60a, 0x3fe0ff, 0xffffff, 0x7cff6b], spread: 5 });
    shot('host', 0.6);
    await say('host', `鑑定金額、${yenKanji(S.final)}！！${S.endingType === 'big' ? 'ま、まさかの予想超え！！' : 'これは立派！'}`);
    shot('appr', 0.6); appr.userData.anim = 'clap';
    await say('appr', S.endingType === 'big' ? 'これは…歴史に残るモデルですぞ。いい仕事してますねぇ〜〜！！' : '堅実な良いモデルです。いい仕事してますねぇ〜。');
    appr.userData.anim = 'idle';
    shot('client', 0.6); client.userData.anim = 'cheer';
    emit(sparks, V(1.8, 1.4, -3.4), 200, { speed: 4, up: 3, colors: [0xffd60a, 0xffffff] });
    await say('client', S.endingType === 'big' ? 'やったぁぁ！！上場です！ストックオプションです！！' : 'やったー！エンジニア続けてよかった！次はシリーズAです！');
    hideSub();
    showEnd('good');
  }
  await wait(2.8);
}
function showEnd(type) {
  setPhase('endtitle');
  const e = $('endTitle'); e.className = type; e.innerHTML = `<div class="e1">― END ―</div><div class="e2">${S.ending}</div>`;
  if (type !== 'bad') SFX.fanfare();
}

// ============================================================ RESULT & SHARE
function shareText() {
  const fin = S.endingType === 'bad' ? `まさかの${yen(S.final)}…` : `${yen(S.final)}！`;
  return `「生成？なんともいえんAI鑑定団」でAIモデル『${S.model}』を鑑定！\n予想${yenKanji(S.expected)}→ウォールクラッシュ${yenKanji(S.wallPrice)}→鑑定金額 ${fin}\n【${S.ending}】\n#AI鑑定団`;
}
function shareURL() { return /^https?:/.test(location.href) ? location.href.split(/[?#]/)[0] : ''; }
function showResult() {
  setPhase('result');
  $('endTitle').classList.add('hidden');
  const r = $('result'); r.classList.remove('hidden');
  const statsTxt = STATS.map((s) => `${s.name} ${S.stats[s.key]}`).join(' ／ ');
  r.innerHTML = `<div class="rbox">
    <h2>鑑定結果</h2>
    <div class="rend ${S.endingType === 'bad' ? 'bad' : 'good'}">${S.ending}</div>
    <table class="rtable">
      <tr><td>モデル</td><td>${S.model}</td></tr>
      <tr><td>予想鑑定金額</td><td>${yen(S.expected)}</td></tr>
      <tr><td>ウォールクラッシュ（${S.grade}${S.wallAwaken ? '・覚醒' : ''}）</td><td>${yen(S.wallPrice)}</td></tr>
      <tr class="final"><td>鑑定士の鑑定金額</td><td>${yen(S.final)}</td></tr>
    </table>
    <div class="rstats">${statsTxt}<br>ジャンプ力 ${jumpPower().toFixed(1)} ／ 覚醒 ${S.awakenings + (S.wallAwaken ? 1 : 0)}回</div>
    <div class="share">
      <button class="sx" id="shX">Xでポスト</button>
      <button class="sline" id="shLine">LINEで送る</button>
      <button class="sweb" id="shWeb">その他で共有</button>
      <button class="scopy" id="shCopy">結果をコピー</button>
    </div>
    <button class="bigbtn retry" id="retryBtn">もう一度鑑定する</button>
  </div>`;
  const txt = shareText(), url = shareURL();
  G.shareText = txt;
  G.shareLinks = {
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(txt)}${url ? '&url=' + encodeURIComponent(url) : ''}`,
    line: `https://line.me/R/share?text=${encodeURIComponent(txt + (url ? '\n' + url : ''))}`,
  };
  $('shX').onclick = () => window.open(G.shareLinks.x, '_blank', 'noopener');
  $('shLine').onclick = () => window.open(G.shareLinks.line, '_blank', 'noopener');
  const web = $('shWeb');
  if (navigator.share) web.onclick = () => navigator.share({ title: '生成？なんともいえんAI鑑定団', text: txt, url: url || undefined }).catch(() => { });
  else web.style.display = 'none';
  $('shCopy').onclick = async () => {
    const full = txt + (url ? '\n' + url : '');
    try { await navigator.clipboard.writeText(full); toast('コピーしました！'); }
    catch { const ta = document.createElement('textarea'); ta.value = full; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('コピーしました！'); } catch { toast('コピーできませんでした'); } ta.remove(); }
  };
  $('retryBtn').onclick = () => { r.classList.add('hidden'); runGame(); };
}

async function runGame() {
  try {
    resetState(); resetWorld();
    await intro();
    await slotPhase();
    await expectedPhase();
    await boardSpinPhase();
    await wallIntro();
    await wallPlay();
    await twist();
    await reveal();
    await ending();
    showResult();
  } catch (e) { console.error(e); G.errors.push(String(e && e.stack || e)); }
}

// ============================================================ MAIN LOOP
let last = performance.now();
const tmpV = new THREE.Vector3();
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t; now += dt;
  updTweens(dt);
  for (const r of reels) { if (r.spinning) r.angle += r.speed * dt; r.g.rotation.x = r.angle; }
  for (const p of people) animPerson(p);
  updAudience();
  updParticles(sparks, dt); updParticles(confetti, dt);
  for (let i = stars.length - 1; i >= 0; i--) { const s = stars[i], u = s.userData; u.life -= dt; u.v.y -= 6 * dt; s.position.addScaledVector(u.v, dt); s.material.rotation += dt * 6; s.material.opacity = clamp(u.life, 0, 1); if (u.life <= 0) { scene.remove(s); stars.splice(i, 1); } }
  dizzy.forEach((s, i) => { s.visible = !!dizzyTarget; if (dizzyTarget) { const a = now * 8 + i / dizzy.length * Math.PI * 2; s.position.set(dizzyTarget.position.x + Math.cos(a) * 0.4, dizzyTarget.position.y + 2.0, dizzyTarget.position.z + Math.sin(a) * 0.4); } });
  const spinning = board.spin.some((x) => x);
  if (spinning || board.flash > 0) {
    if (t - board.lastDraw > 60) { drawBoard(t); board.lastDraw = t; }
    if (board.flash > 0) { board.flash -= dt; if (board.flash <= 0) drawBoard(t); }
    if (spinning && rollTimer && Math.random() < 0.3) SFX.tick();
  }
  bulbs.forEach((b, i) => b.material.color.setHSL(0.1 + ((i + Math.floor(now * 8)) % 4) / 4 * 0.05, 1, (i + Math.floor(now * 6)) % 3 ? 0.5 : 0.9));
  slotBulbs.forEach((b, i) => b.material.color.setHSL(((i + Math.floor(now * 10)) % 3) / 3, 1, 0.6));
  cones.forEach((c) => { c.pivot.rotation.z = Math.sin(now * 0.7 + c.ph) * 0.35; c.pivot.rotation.x = Math.cos(now * 0.5 + c.ph) * 0.2; });
  colorSpots.forEach((s, i) => { s.target.position.x = Math.sin(now * 0.6 + i * 2) * 6; });
  if (ringT >= 0) { ringT += dt; const k = ringT / 1.0; ring.position.set(client.position.x, client.position.y + 0.1, client.position.z); ring.scale.setScalar(0.5 + k * 5); ring.material.opacity = Math.max(0, 1 - k); if (k > 1) { ringT = -1; ring.material.opacity = 0; } }
  if (auraOn > 0) {
    auraOn -= dt; aura.position.set(client.position.x, client.position.y + 1.1, client.position.z);
    aura.material.opacity = Math.min(0.35, auraOn * 0.3) * (0.7 + Math.sin(now * 20) * 0.3); aura.rotation.y += dt * 3;
    if (Math.random() < 0.6) emit(sparks, tmpV.set(client.position.x, client.position.y + 0.2, client.position.z), 3, { speed: 0.8, up: 3, grav: -1, life: 0.9, colors: [0xffd60a, 0xfff2a0], spread: 0.4 });
    clientShirtMat.emissive.setHex(0x664400);
  } else { aura.material.opacity = 0; clientShirtMat.emissive.setHex(0x000000); }
  if (cam.follow) cam.follow();
  if (G.phase === 'title') { cam.pos.set(Math.sin(now * 0.15) * 12, 6, Math.cos(now * 0.15) * 12 - 3); const a = lookAngles(cam.pos, V(0, 2.5, -4)); cam.yaw = a.yaw; cam.pitch = a.pitch; }
  cam.shake = Math.max(0, cam.shake - dt * 1.2);
  const sh = cam.shake * cam.shake;
  camera.position.set(cam.pos.x + rand(-sh, sh) + Math.sin(now * 0.5) * 0.03, cam.pos.y + rand(-sh, sh) + Math.sin(now * 0.7) * 0.02, cam.pos.z);
  camera.rotation.y = cam.yaw + Math.sin(now * 0.3) * 0.004; camera.rotation.x = cam.pitch;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
window.addEventListener('error', (e) => G.errors.push(String(e.message)));
drawBoard(0); drawWallSign();
resetState(); resetWorld();
setPhase('title');
$('loading').remove();
requestAnimationFrame(frame);
$('startBtn').addEventListener('click', () => { initAudio(); SFX.jingle(); $('title').classList.add('hidden'); runGame(); });
