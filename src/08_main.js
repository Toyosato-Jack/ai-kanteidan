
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
