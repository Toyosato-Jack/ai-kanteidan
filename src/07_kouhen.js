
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
