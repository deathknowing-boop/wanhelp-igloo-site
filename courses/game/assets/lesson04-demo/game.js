// 《接星星》第四版：在第三版上加「本地存档（带版本号）+ 图鉴 + 成就 + 下一目标」
(function () {
  'use strict';

  // ===== 手感数值（第 02 节）=====
  var TUNE = {
    basketWidth: 84, keySpeed: 360, popupTime: 0.6, particles: 8,
    shakeTime: 0.25, shakePx: 6, comboStep: 5, comboMax: 3
  };

  // ===== 难度曲线（第 03 节）=====
  var ROUND_SECONDS = 180, BREATHER = 4, BREATHER_GAP = 1.8;
  var CURVE = [
    { name: '暖场', until: 60,  fall: [140, 190], gap: [1.00, 0.85], double: 0,    rock: 0,    bonus: 1 },
    { name: '升温', until: 120, fall: [190, 230], gap: [0.85, 0.70], double: 0.15, rock: 0.06, bonus: 1 },
    { name: '冲刺', until: 180, fall: [235, 275], gap: [0.68, 0.56], double: 0.25, rock: 0.10, bonus: 2 }
  ];

  // ===== 收集（第 04 节）：图鉴 5 种 + 成就 6 个 =====
  var GOLD_RATE = 0.03;     // 金流星：开局 30 秒后，每次出星有 3% 换成金流星
  var GOLD_AFTER = 30;
  var GOLD_SCORE = 10;
  var DEX = [
    { id: 'star',  name: '小星星', color: '#ffd45c', note: '最常见，接住 +1' },
    { id: 'mint',  name: '薄荷星', color: '#7fe3c2', note: '第 2 段起出现' },
    { id: 'dusk',  name: '晚霞星', color: '#ff9f8a', note: '第 3 段才有' },
    { id: 'gold',  name: '金流星', color: '#ffcf3a', note: '稀有 · 接住 +10', rare: true },
    { id: 'rock',  name: '灰碎石', color: '#8a8fa8', note: '别接！让它落地就收录' }
  ];
  var ACH = [
    { id: 'first',  name: '第一局',     desc: '玩完 1 局',            prog: function (s) { return [Math.min(1, s.rounds), 1]; } },
    { id: 'streak', name: '连续 20 颗', desc: '一局里连续接住 20 颗',  prog: function (s) { return [Math.min(20, s.bestStreak), 20]; } },
    { id: 'seg3',   name: '撑进冲刺',   desc: '活到第 3 段', unit: ' 秒',          prog: function (s) { return [Math.min(120, s.bestTime), 120]; } },
    { id: 'score',  name: '一局 300 分', desc: '单局得分到 300',       prog: function (s) { return [Math.min(300, s.best), 300]; } },
    { id: 'full',   name: '撑满 3 分钟', desc: '3 段全部通过', unit: ' 秒',         prog: function (s) { return [Math.min(180, s.bestTime), 180]; } },
    { id: 'gold',   name: '摘到流星',   desc: '接住 1 颗金流星',      prog: function (s) { return [Math.min(1, s.dex.gold || 0), 1]; } }
  ];

  // ===== 本地存档：一个键、带版本号、读写都包 try/catch =====
  var SAVE_KEY = 'catch-stars-save';
  var SAVE_VERSION = 1;
  var OLD_BEST_KEY = 'catch-stars-v3-best';   // 第三版只存了一个最高分，这里搬过来
  var storageOk = true;
  function blankSave() { return { v: SAVE_VERSION, best: 0, rounds: 0, bestStreak: 0, bestTime: 0, totalCaught: 0, dex: { star: 0 }, ach: {} }; }
  function loadSave() {
    var s = blankSave(), raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { storageOk = false; return s; }
    if (raw) {
      try {
        var d = JSON.parse(raw);
        if (d && d.v === SAVE_VERSION) {
          s.best = +d.best || 0; s.rounds = +d.rounds || 0; s.bestStreak = +d.bestStreak || 0;
          s.bestTime = +d.bestTime || 0; s.totalCaught = +d.totalCaught || 0;
          if (d.dex && typeof d.dex === 'object') for (var k in d.dex) s.dex[k] = +d.dex[k] || 0;
          if (d.ach && typeof d.ach === 'object') for (var a in d.ach) s.ach[a] = !!d.ach[a];
        }
        // 版本号对不上（以后升级存档结构时）：在这里写迁移，不认识就从头开始，不报错
      } catch (e) { /* 存档坏了：当成新玩家 */ }
    } else {
      try { s.best = parseInt(localStorage.getItem(OLD_BEST_KEY) || '0', 10) || 0; } catch (e) { }
    }
    return s;
  }
  function persist() {
    if (!storageOk) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { storageOk = false; }
  }
  var save = loadSave();
  if (!save.dex.star) save.dex.star = 0;   // 小星星默认收录（0 颗也算见过），首屏就是 1/5

  function load(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }

  var W = 360, H = 640;
  var cv = document.getElementById('cv');
  var ctx = cv.getContext('2d');
  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', fit); fit();

  // ===== 音效：默认关 =====
  var soundOn = load('catch-stars-sound', '0') === '1';
  var actx = null;
  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.08, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { }
  }
  var soundBtn = document.getElementById('soundBtn');
  function renderSound() { soundBtn.textContent = '音效：' + (soundOn ? '开' : '关'); }
  soundBtn.addEventListener('click', function () { soundOn = !soundOn; store('catch-stars-sound', soundOn ? 1 : 0); renderSound(); beep(660, 0.08); });
  renderSound();

  var $ = function (id) { return document.getElementById(id); };
  var state = 'start';
  var score = 0, lives = 3;
  var stars = [], pops = [], sparks = [], flashes = [], toasts = [];
  var spawnTimer = 0, elapsed = 0, streak = 0, maxStreak = 0, shake = 0, squash = 0;
  var seg = 0, banner = 0, lastLoss = '', caught = 0, goldCaught = 0, newThisRound = [];
  var basket = { x: W / 2, y: H - 70, w: TUNE.basketWidth, h: 22 };
  var keys = { left: false, right: false };

  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }
  function segIndex(t) { for (var i = 0; i < CURVE.length; i++) if (t < CURVE[i].until) return i; return CURVE.length - 1; }
  function segFrom(i) { return i === 0 ? 0 : CURVE[i - 1].until; }
  function mult() { return Math.min(TUNE.comboMax, 1 + Math.floor(streak / TUNE.comboStep)); }
  function fmt(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }
  function knobs(t) {
    var i = segIndex(t), c = CURVE[i], from = segFrom(i), p = (t - from) / (c.until - from);
    var gap = lerp(c.gap[0], c.gap[1], p);
    if (i > 0 && t - from < BREATHER) gap *= BREATHER_GAP;
    return { i: i, fall: lerp(c.fall[0], c.fall[1], p), gap: gap, double: c.double, rock: c.rock, bonus: c.bonus };
  }
  function dexCount() { var n = 0; for (var i = 0; i < DEX.length; i++) if (save.dex[DEX[i].id] !== undefined) n++; return n; }
  function achCount() { var n = 0; for (var i = 0; i < ACH.length; i++) if (save.ach[ACH[i].id]) n++; return n; }
  function nextGoal() {
    for (var i = 0; i < ACH.length; i++) {
      var a = ACH[i];
      if (!save.ach[a.id]) { var p = a.prog(save); return '下一个成就「' + a.name + '」：' + a.desc + (p[1] > 1 ? '（你的最好 ' + p[0] + ' / ' + p[1] + (a.unit || '') + '）' : ''); }
    }
    var miss = DEX.filter(function (d) { return save.dex[d.id] === undefined; });
    if (miss.length) return '成就全齐！图鉴还差「' + miss[0].name + '」';
    return '全部收集完成！试试刷新最高分 ' + save.best;
  }

  // ===== 解锁：图鉴 / 成就，都会在画面上被看见 =====
  function seeDex(id) {
    var isNew = save.dex[id] === undefined;
    save.dex[id] = (save.dex[id] || 0) + (id === 'rock' ? 0 : 1);
    if (isNew) {
      var d = DEX.filter(function (x) { return x.id === id; })[0];
      toasts.push({ text: '图鉴 +1：' + d.name + '（' + dexCount() + '/' + DEX.length + '）', t: 1.8, color: d.color });
      newThisRound.push('图鉴「' + d.name + '」');
      beep(880, 0.12, 'triangle', 0.08); persist();
    }
  }
  function checkAch() {
    var snap = { rounds: save.rounds, best: Math.max(save.best, score), bestStreak: Math.max(save.bestStreak, maxStreak), bestTime: Math.max(save.bestTime, elapsed), dex: save.dex };
    for (var i = 0; i < ACH.length; i++) {
      var a = ACH[i];
      if (save.ach[a.id]) continue;
      var p = a.prog(snap);
      if (p[0] >= p[1]) {
        save.ach[a.id] = true;
        toasts.push({ text: '成就达成：' + a.name, t: 1.8, color: '#ffd45c' });
        newThisRound.push('成就「' + a.name + '」');
        beep(988, 0.16, 'triangle', 0.09); persist();
      }
    }
  }

  function reset() {
    score = 0; lives = 3; stars = []; pops = []; sparks = []; flashes = []; toasts = [];
    spawnTimer = 0.6; elapsed = 0; streak = 0; maxStreak = 0; shake = 0; squash = 0;
    seg = 0; banner = 1.6; lastLoss = ''; caught = 0; goldCaught = 0; newThisRound = [];
    basket.x = W / 2;
  }
  function renderStart() {
    $('startBest').textContent = '最高分 ' + save.best + ' · 图鉴 ' + dexCount() + '/' + DEX.length + ' · 成就 ' + achCount() + '/' + ACH.length;
    $('startGoal').textContent = nextGoal();
    $('saveNote').hidden = storageOk;
  }
  function startGame() {
    reset(); state = 'playing';
    $('startPanel').hidden = true; $('overPanel').hidden = true; $('bookPanel').hidden = true;
  }
  function endGame(finished) {
    state = 'over';
    save.rounds += 1;
    var isBest = score > save.best;
    var oldBest = save.best;
    save.best = Math.max(save.best, score);
    save.bestStreak = Math.max(save.bestStreak, maxStreak);
    save.bestTime = Math.max(save.bestTime, Math.floor(elapsed));
    save.totalCaught += caught;
    checkAch();
    persist();
    $('finalScore').textContent = score;
    $('bestText').textContent = isBest ? '新纪录！最高分 ' + save.best : '最高分 ' + oldBest + '，还差 ' + (oldBest - score + 1) + ' 分破纪录';
    $('stageText').textContent = finished ? '撑满 3 分钟！3 段全部通过' : '撑到第 ' + (seg + 1) + ' 段「' + CURVE[seg].name + '」· ' + fmt(elapsed) + ' / 3:00';
    $('reasonText').textContent = (finished ? '本局接住 ' + caught + ' 颗' : lastLoss) + ' · 最长连续 ' + maxStreak + ' 颗';
    $('newText').textContent = newThisRound.length ? '本局解锁：' + newThisRound.join('、') : '本局没有新解锁';
    $('goalText').textContent = nextGoal();
    $('overPanel').hidden = false;
    beep(finished ? 784 : 196, 0.4, 'triangle', 0.1);
  }
  function renderBook() {
    var dexHtml = DEX.map(function (d) {
      var seen = save.dex[d.id] !== undefined;
      var shape = d.id === 'rock' ? '<circle cx="20" cy="20" r="13" fill="' + (seen ? d.color : '#3a3d63') + '"/>'
        : '<path d="M20 4 L24.5 15 L36 15.5 L27 23 L30 34.5 L20 28 L10 34.5 L13 23 L4 15.5 L15.5 15 Z" fill="' + (seen ? d.color : '#3a3d63') + '"/>';
      return '<div class="dex' + (seen ? '' : ' locked') + (d.rare ? ' rare' : '') + '"><svg viewBox="0 0 40 40" width="40" height="40">' + shape + '</svg><b>' + (seen ? d.name : '？？？') + '</b><span>' + (seen ? (d.id === 'rock' ? '已收录' : '接住 ' + (save.dex[d.id] || 0) + ' 颗') : d.note) + '</span></div>';
    }).join('');
    var achHtml = ACH.map(function (a) {
      var ok = !!save.ach[a.id], p = a.prog(save);
      return '<li class="' + (ok ? 'ok' : '') + '"><b>' + (ok ? '✓ ' : '') + a.name + '</b><span>' + a.desc + (ok ? '' : ' · ' + p[0] + '/' + p[1]) + '</span></li>';
    }).join('');
    $('dexGrid').innerHTML = dexHtml;
    $('achList').innerHTML = achHtml;
    $('bookTitle').textContent = '图鉴 ' + dexCount() + '/' + DEX.length + ' · 成就 ' + achCount() + '/' + ACH.length;
  }
  function openBook(from) { renderBook(); $('bookPanel').hidden = false; $('bookPanel').setAttribute('data-from', from); }
  $('startBtn').addEventListener('click', startGame);
  $('againBtn').addEventListener('click', startGame);
  $('bookBtn').addEventListener('click', function () { openBook('start'); });
  $('bookBtn2').addEventListener('click', function () { openBook('over'); });
  $('bookClose').addEventListener('click', function () { $('bookPanel').hidden = true; renderStart(); });

  function toWorldX(clientX) { var r = cv.getBoundingClientRect(); return (clientX - r.left) / r.width * W; }
  cv.addEventListener('pointerdown', function (e) { basket.x = toWorldX(e.clientX); });
  cv.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'mouse') basket.x = toWorldX(e.clientX); });
  window.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') keys.left = true; if (e.key === 'ArrowRight') keys.right = true; });
  window.addEventListener('keyup', function (e) { if (e.key === 'ArrowLeft') keys.left = false; if (e.key === 'ArrowRight') keys.right = false; });

  function side(x) { return x < W / 3 ? '左边' : (x > W * 2 / 3 ? '右边' : '中间'); }
  function onCatch(s) {
    if (s.kind === 'rock') {
      streak = 0; lives -= 1; shake = TUNE.shakeTime; lastLoss = '最后一次是接到了灰碎石';
      flashes.push({ x: s.x, t: 0.5 });
      pops.push({ x: s.x, y: basket.y - 14, t: TUNE.popupTime, text: '碎石 -1 机会', bad: true });
      beep(120, 0.2, 'square', 0.06);
      return;
    }
    streak += 1; caught += 1; if (streak > maxStreak) maxStreak = streak;
    var m = mult(), gain = s.kind === 'gold' ? GOLD_SCORE * CURVE[seg].bonus : m * CURVE[seg].bonus;
    score += gain;
    pops.push({ x: s.x, y: basket.y - 14, t: s.kind === 'gold' ? 1.2 : TUNE.popupTime, text: s.kind === 'gold' ? '+' + gain + ' 金流星！' : '+' + gain + (m > 1 ? ' ×' + m : ''), gold: s.kind === 'gold' });
    var n = s.kind === 'gold' ? 24 : TUNE.particles;
    for (var i = 0; i < n; i++) {
      var a = Math.PI + Math.random() * Math.PI;
      sparks.push({ x: s.x, y: basket.y, vx: Math.cos(a) * (s.kind === 'gold' ? 220 : 140), vy: Math.sin(a) * 160, t: s.kind === 'gold' ? 0.8 : 0.4, gold: s.kind === 'gold' });
    }
    squash = 0.15;
    if (s.kind === 'gold') { goldCaught += 1; shake = 0.2; beep(1175, 0.25, 'triangle', 0.1); } else beep(520 + m * 120, 0.09, 'sine', 0.07);
    seeDex(s.kind);
    if (maxStreak >= 20 || score >= 300 || s.kind === 'gold') checkAch();
  }
  function onMiss(s) {
    if (s.kind === 'rock') { seeDex('rock'); return; }
    if (s.kind === 'gold') { pops.push({ x: s.x, y: H - 60, t: 1.0, text: '金流星溜走了', bad: true }); return; } // 稀有星漏了不扣机会
    streak = 0; lives -= 1; lastLoss = '最后一颗从' + side(s.x) + '漏掉了';
    shake = TUNE.shakeTime;
    flashes.push({ x: s.x, t: 0.5 });
    beep(150, 0.18, 'square', 0.05);
  }
  function starKind(i) {
    if (elapsed > GOLD_AFTER && Math.random() < GOLD_RATE) return 'gold';
    if (i === 2 && Math.random() < 0.3) return 'dusk';
    if (i >= 1 && Math.random() < 0.25) return 'mint';
    return 'star';
  }
  function spawn(k) {
    var count = Math.random() < k.double ? 2 : 1;
    var x0 = 24 + Math.random() * (W - 48);
    for (var i = 0; i < count; i++) {
      var x = i === 0 ? x0 : Math.max(24, Math.min(W - 24, x0 + (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 60)));
      var kind = starKind(k.i);
      stars.push({ x: x, y: -20 - i * 40, r: kind === 'gold' ? 15 : 13, kind: kind, sp: kind === 'gold' ? 1.25 : 1 });
      if (kind === 'gold') toasts.push({ text: '稀有！金流星来了', t: 1.4, color: '#ffcf3a' });
    }
    if (Math.random() < k.rock) stars.push({ x: 24 + Math.random() * (W - 48), y: -30, r: 12, kind: 'rock', sp: 0.85 });
  }

  function update(dt) {
    var i;
    for (i = 0; i < pops.length; i++) { pops[i].t -= dt; pops[i].y -= 40 * dt; }
    pops = pops.filter(function (p) { return p.t > 0; });
    for (i = 0; i < sparks.length; i++) { var k = sparks[i]; k.t -= dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 500 * dt; }
    sparks = sparks.filter(function (k) { return k.t > 0; });
    for (i = 0; i < flashes.length; i++) flashes[i].t -= dt;
    flashes = flashes.filter(function (f) { return f.t > 0; });
    if (toasts.length) { toasts[0].t -= dt; if (toasts[0].t <= 0) toasts.shift(); }
    if (shake > 0) shake -= dt;
    if (squash > 0) squash -= dt;
    if (banner > 0) banner -= dt;
    if (state !== 'playing') return;
    elapsed += dt;
    if (elapsed >= ROUND_SECONDS) { elapsed = ROUND_SECONDS; endGame(true); return; }
    var kn = knobs(elapsed);
    if (kn.i !== seg) { seg = kn.i; banner = 1.6; beep(660, 0.12, 'triangle', 0.08); if (seg === 2) checkAch(); }
    if (keys.left) basket.x -= TUNE.keySpeed * dt;
    if (keys.right) basket.x += TUNE.keySpeed * dt;
    basket.x = Math.max(basket.w / 2, Math.min(W - basket.w / 2, basket.x));
    spawnTimer -= dt;
    if (spawnTimer <= 0) { spawn(kn); spawnTimer = kn.gap; }
    for (i = 0; i < stars.length; i++) stars[i].y += kn.fall * dt * stars[i].sp;
    for (i = 0; i < stars.length; i++) {
      var s = stars[i];
      var hitY = s.y + s.r >= basket.y && s.y - s.r <= basket.y + basket.h;
      var hitX = Math.abs(s.x - basket.x) <= basket.w / 2 + s.r * 0.4;
      if (!s.done && hitY && hitX) { s.done = true; onCatch(s); }
      else if (!s.done && s.y - s.r > H - 40) { s.done = true; onMiss(s); }
    }
    stars = stars.filter(function (s) { return !s.done; });
    if (lives <= 0) endGame(false);
  }

  function drawStar(x, y, r, color) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.45;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = color || '#ffd45c'; ctx.fill();
  }
  function drawRock(x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#8a8fa8'; ctx.fill();
    ctx.fillStyle = '#5d6178'; ctx.beginPath(); ctx.arc(x - 4, y - 2, 3, 0, Math.PI * 2); ctx.arc(x + 4, y + 4, 2, 0, Math.PI * 2); ctx.fill();
  }
  var COLORS = { star: '#ffd45c', mint: '#7fe3c2', dusk: '#ff9f8a', gold: '#ffcf3a' };
  var SEG_COLORS = ['#5ad2aa', '#ffb13d', '#ff6f61'];
  function draw() {
    var i;
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 2 * TUNE.shakePx, (Math.random() - 0.5) * 2 * TUNE.shakePx);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    var tops = ['#1f2460', '#2a1f5e', '#3a1a4e'];
    g.addColorStop(0, tops[seg]); g.addColorStop(0.7, '#3a2f78'); g.addColorStop(1, '#5b3f86');
    ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (i = 0; i < 30; i++) ctx.fillRect((i * 97) % W, (i * 53) % (H - 120), 2, 2);
    ctx.fillStyle = '#2b2160'; ctx.fillRect(0, H - 40, W, 40);
    for (i = 0; i < flashes.length; i++) { var f = flashes[i]; ctx.fillStyle = 'rgba(255, 90, 70,' + (f.t / 0.5) * 0.8 + ')'; ctx.fillRect(f.x - 30, H - 40, 60, 40); }
    for (i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (s.kind === 'rock') { drawRock(s.x, s.y, s.r); continue; }
      if (s.kind === 'gold') {
        ctx.strokeStyle = 'rgba(255, 210, 80, 0.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s.x, s.y - 50); ctx.lineTo(s.x, s.y - 8); ctx.stroke();
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255, 220, 90, 0.25)'; ctx.fill();
      }
      drawStar(s.x, s.y, s.r, COLORS[s.kind]);
    }
    for (i = 0; i < sparks.length; i++) drawStar(sparks[i].x, sparks[i].y, sparks[i].gold ? 5 : 4, (sparks[i].gold ? 'rgba(255, 207, 58,' : 'rgba(255, 228, 140,') + Math.min(1, sparks[i].t / 0.4) + ')');
    var sq = squash > 0 ? squash / 0.15 : 0;
    var bw = basket.w * (1 + 0.18 * sq), bh = basket.h * (1 - 0.3 * sq);
    ctx.fillStyle = mult() > 1 ? '#ffb13d' : '#ff8a3d';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(basket.x - bw / 2, basket.y + (basket.h - bh), bw, bh, 8); else ctx.rect(basket.x - bw / 2, basket.y + (basket.h - bh), bw, bh);
    ctx.fill();
    ctx.textAlign = 'center'; ctx.font = 'bold 22px sans-serif';
    for (i = 0; i < pops.length; i++) { var p = pops[i]; ctx.fillStyle = (p.bad ? 'rgba(255, 150, 130,' : p.gold ? 'rgba(255, 214, 80,' : 'rgba(255, 240, 180,') + Math.min(1, p.t / 0.3) + ')'; ctx.fillText(p.text, p.x, p.y); }
    ctx.restore();

    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('分数 ' + score, 16, 34);
    ctx.textAlign = 'right';
    ctx.fillStyle = lives === 1 && state === 'playing' ? '#ff8a73' : '#fff';
    ctx.fillText('机会 ' + '●'.repeat(Math.max(0, lives)) + '○'.repeat(3 - Math.max(0, lives)), W - 16, 34);
    var bx = 16, by = 46, bwid = W - 32;
    for (i = 0; i < CURVE.length; i++) {
      var x0 = bx + bwid * segFrom(i) / ROUND_SECONDS, x1 = bx + bwid * CURVE[i].until / ROUND_SECONDS;
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x0 + 1, by, x1 - x0 - 2, 6);
      var fill = Math.max(0, Math.min(x1, bx + bwid * elapsed / ROUND_SECONDS) - x0);
      ctx.fillStyle = SEG_COLORS[i]; ctx.fillRect(x0 + 1, by, Math.max(0, fill - 2), 6);
    }
    if (state === 'playing') {
      ctx.textAlign = 'left'; ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = SEG_COLORS[seg];
      ctx.fillText('第 ' + (seg + 1) + ' 段 · ' + CURVE[seg].name + (CURVE[seg].bonus > 1 ? ' · 分数 ×2' : ''), 16, 70);
      ctx.textAlign = 'right'; ctx.fillStyle = '#d9dbff'; ctx.fillText('剩 ' + fmt(ROUND_SECONDS - elapsed), W - 16, 70);
      ctx.textAlign = 'left'; ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = '#ffd45c';
      if (streak >= 2) ctx.fillText('连续 ' + streak + ' 颗 · 倍数 ×' + mult(), 16, 92);
      if (lives === 1) { ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a73'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('最后 1 次机会！', W / 2, 122); }
      if (toasts.length) {
        var tt = toasts[0], al2 = Math.min(1, tt.t / 0.3);
        ctx.font = 'bold 16px sans-serif'; var tw = ctx.measureText(tt.text).width + 32;
        ctx.fillStyle = 'rgba(15,17,45,' + 0.8 * al2 + ')';
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 140, tw, 34, 17); ctx.fill(); } else ctx.fillRect(W / 2 - tw / 2, 140, tw, 34);
        ctx.textAlign = 'center'; ctx.globalAlpha = al2; ctx.fillStyle = tt.color; ctx.fillText(tt.text, W / 2, 163); ctx.globalAlpha = 1;
      }
      if (banner > 0) {
        var al = Math.min(1, banner / 0.4);
        ctx.fillStyle = 'rgba(15,17,45,' + 0.55 * al + ')'; ctx.fillRect(0, H / 2 - 50, W, 84);
        ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,' + al + ')'; ctx.font = 'bold 30px sans-serif';
        ctx.fillText('第 ' + (seg + 1) + ' 段 · ' + CURVE[seg].name, W / 2, H / 2 - 6);
        ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = 'rgba(255,220,160,' + al + ')';
        var tips = ['先熟悉手感', '会一次掉两颗，灰碎石别接', '星星变快，分数 ×2'];
        ctx.fillText(tips[seg], W / 2, H / 2 + 22);
      }
    }
  }
  var last = performance.now();
  function loop(now) { var dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); draw(); requestAnimationFrame(loop); }
  renderStart();
  requestAnimationFrame(loop);

  window.__cs = {
    state: function () { return { state: state, score: score, lives: lives, elapsed: elapsed, seg: seg, streak: streak, maxStreak: maxStreak, caught: caught, gold: goldCaught, basketX: basket.x, basketY: basket.y, basketW: basket.w, storageOk: storageOk, save: JSON.parse(JSON.stringify(save)), stars: stars.map(function (s) { return { x: s.x, y: s.y, rock: s.kind === 'rock', kind: s.kind }; }) }; },
    setX: function (x) { basket.x = x; },
    curve: CURVE
  };
})();
