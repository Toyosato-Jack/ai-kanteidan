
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
