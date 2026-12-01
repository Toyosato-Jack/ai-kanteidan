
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
