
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
