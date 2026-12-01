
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
