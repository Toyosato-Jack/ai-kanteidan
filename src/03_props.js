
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
