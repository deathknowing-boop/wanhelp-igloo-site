// 《接星星》第三版：在第二版手感上加「3 段难度曲线 + 一局 3 分钟」
(function () {
  'use strict';

  // ===== 手感数值（第 02 节，原样保留）=====
  var TUNE = {
    basketWidth: 84,   // 篮子宽度
    keySpeed: 360,     // 键盘移动速度（每秒像素）
    popupTime: 0.6,    // 「+1」飘字停留（秒）
    particles: 8,      // 接到时迸出的小星点数量
    shakeTime: 0.25,   // 漏掉时屏幕抖动时长（秒）
    shakePx: 6,        // 抖动幅度（像素）
    comboStep: 5,      // 连续接住几颗升一档倍数
    comboMax: 3        // 倍数上限
  };

  // ===== 难度曲线（第 03 节）：一局 3 分钟，分 3 段，只在这里改 =====
  // fall：下落速度（每秒像素，段内从前一个数慢慢涨到后一个数）
  // gap：出星间隔（秒，段内从前一个数慢慢缩到后一个数）
  // double：一次掉两颗的概率；rock：掉灰碎石的概率；bonus：这一段每颗星的分数倍率
  var ROUND_SECONDS = 180;
  var BREATHER = 4;          // 每段开头的喘息秒数：出星间隔临时放宽
  var BREATHER_GAP = 1.8;    // 喘息时出星间隔乘几
  var CURVE = [
    { name: '暖场', until: 60,  fall: [140, 190], gap: [1.00, 0.85], double: 0,    rock: 0,    bonus: 1 },
    { name: '升温', until: 120, fall: [190, 230], gap: [0.85, 0.70], double: 0.15, rock: 0.06, bonus: 1 },
    { name: '冲刺', until: 180, fall: [235, 275], gap: [0.68, 0.56], double: 0.25, rock: 0.10, bonus: 2 }
  ];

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

  function load(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }

  // ===== 音效：默认关，现场合成 =====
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
  soundBtn.addEventListener('click', function () { soundOn = !soundOn; save('catch-stars-sound', soundOn ? 1 : 0); renderSound(); beep(660, 0.08); });
  renderSound();

  var BEST_KEY = 'catch-stars-v3-best';
  var state = 'start';
  var score = 0, lives = 3, best = parseInt(load(BEST_KEY, '0'), 10) || 0;
  var stars = [], pops = [], sparks = [], flashes = [];
  var spawnTimer = 0, elapsed = 0, streak = 0, maxStreak = 0, shake = 0, squash = 0;
  var seg = 0, segStart = 0, banner = 0, lastMissX = 0, lastLoss = '', caught = 0;
  var basket = { x: W / 2, y: H - 70, w: TUNE.basketWidth, h: 22 };
  var keys = { left: false, right: false };

  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }
  function segIndex(t) { for (var i = 0; i < CURVE.length; i++) if (t < CURVE[i].until) return i; return CURVE.length - 1; }
  function segFrom(i) { return i === 0 ? 0 : CURVE[i - 1].until; }
  function mult() { return Math.min(TUNE.comboMax, 1 + Math.floor(streak / TUNE.comboStep)); }
  function fmt(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }

  // 当前这一刻的难度：段内线性爬坡，段首喘息
  function knobs(t) {
    var i = segIndex(t), c = CURVE[i], from = segFrom(i);
    var p = (t - from) / (c.until - from);
    var gap = lerp(c.gap[0], c.gap[1], p);
    if (i > 0 && t - from < BREATHER) gap *= BREATHER_GAP;
    return { i: i, fall: lerp(c.fall[0], c.fall[1], p), gap: gap, double: c.double, rock: c.rock, bonus: c.bonus };
  }

  function reset() {
    score = 0; lives = 3; stars = []; pops = []; sparks = []; flashes = [];
    spawnTimer = 0.6; elapsed = 0; streak = 0; maxStreak = 0; shake = 0; squash = 0;
    seg = 0; segStart = 0; banner = 1.6; lastMissX = W / 2; lastLoss = ''; caught = 0;
    basket.x = W / 2;
  }
  function startGame() {
    reset(); state = 'playing';
    document.getElementById('startPanel').hidden = true;
    document.getElementById('overPanel').hidden = true;
  }
  function endGame(finished) {
    state = 'over';
    var isBest = score > best;
    if (isBest) { best = score; save(BEST_KEY, best); }
    document.getElementById('finalScore').textContent = score;
    document.getElementById('bestText').textContent = isBest ? '新纪录！最高分 ' + best : '最高分 ' + best + '，还差 ' + (best - score + 1) + ' 分破纪录';
    document.getElementById('stageText').textContent = finished
      ? '撑满 3 分钟！3 段全部通过'
      : '撑到第 ' + (seg + 1) + ' 段「' + CURVE[seg].name + '」· ' + fmt(elapsed) + ' / 3:00';
    document.getElementById('reasonText').textContent = finished
      ? '本局接住 ' + caught + ' 颗 · 最长连续 ' + maxStreak + ' 颗'
      : lastLoss + ' · 最长连续 ' + maxStreak + ' 颗';
    document.getElementById('overPanel').hidden = false;
    beep(finished ? 784 : 196, 0.4, 'triangle', 0.1);
  }
  document.getElementById('startBtn').addEventListener('click', startGame);
  document.getElementById('againBtn').addEventListener('click', startGame);

  function toWorldX(clientX) { var r = cv.getBoundingClientRect(); return (clientX - r.left) / r.width * W; }
  cv.addEventListener('pointerdown', function (e) { basket.x = toWorldX(e.clientX); });
  cv.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'mouse') basket.x = toWorldX(e.clientX); });
  window.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') keys.left = true; if (e.key === 'ArrowRight') keys.right = true; });
  window.addEventListener('keyup', function (e) { if (e.key === 'ArrowLeft') keys.left = false; if (e.key === 'ArrowRight') keys.right = false; });

  function side(x) { return x < W / 3 ? '左边' : (x > W * 2 / 3 ? '右边' : '中间'); }
  function onCatch(s) {
    if (s.rock) {
      streak = 0; lives -= 1; shake = TUNE.shakeTime; lastLoss = '最后一次是接到了灰碎石';
      flashes.push({ x: s.x, t: 0.5 });
      pops.push({ x: s.x, y: basket.y - 14, t: TUNE.popupTime, text: '碎石 -1 机会', bad: true });
      beep(120, 0.2, 'square', 0.06);
      return;
    }
    streak += 1; caught += 1; if (streak > maxStreak) maxStreak = streak;
    var m = mult(), gain = m * CURVE[seg].bonus;
    score += gain;
    pops.push({ x: s.x, y: basket.y - 14, t: TUNE.popupTime, text: '+' + gain + (m > 1 ? ' ×' + m : '') });
    for (var i = 0; i < TUNE.particles; i++) {
      var a = Math.PI + Math.random() * Math.PI;
      sparks.push({ x: s.x, y: basket.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 160, t: 0.4 });
    }
    squash = 0.15;
    beep(520 + m * 120, 0.09, 'sine', 0.07);
  }
  function onMiss(s) {
    if (s.rock) return; // 碎石掉地上不算漏
    streak = 0; lives -= 1; lastMissX = s.x; lastLoss = '最后一颗从' + side(s.x) + '漏掉了';
    shake = TUNE.shakeTime;
    flashes.push({ x: s.x, t: 0.5 });
    beep(150, 0.18, 'square', 0.05);
  }
  function spawn(k) {
    var count = Math.random() < k.double ? 2 : 1;
    var x0 = 24 + Math.random() * (W - 48);
    for (var i = 0; i < count; i++) {
      var x = i === 0 ? x0 : Math.max(24, Math.min(W - 24, x0 + (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 60)));
      stars.push({ x: x, y: -20 - i * 40, r: 13, rock: false });
    }
    if (Math.random() < k.rock) stars.push({ x: 24 + Math.random() * (W - 48), y: -30, r: 12, rock: true });
  }

  function update(dt) {
    var i;
    for (i = 0; i < pops.length; i++) { pops[i].t -= dt; pops[i].y -= 40 * dt; }
    pops = pops.filter(function (p) { return p.t > 0; });
    for (i = 0; i < sparks.length; i++) { var k = sparks[i]; k.t -= dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 500 * dt; }
    sparks = sparks.filter(function (k) { return k.t > 0; });
    for (i = 0; i < flashes.length; i++) flashes[i].t -= dt;
    flashes = flashes.filter(function (f) { return f.t > 0; });
    if (shake > 0) shake -= dt;
    if (squash > 0) squash -= dt;
    if (banner > 0) banner -= dt;
    if (state !== 'playing') return;
    elapsed += dt;
    if (elapsed >= ROUND_SECONDS) { elapsed = ROUND_SECONDS; endGame(true); return; }
    var kn = knobs(elapsed);
    if (kn.i !== seg) { seg = kn.i; segStart = elapsed; banner = 1.6; beep(660, 0.12, 'triangle', 0.08); }
    if (keys.left) basket.x -= TUNE.keySpeed * dt;
    if (keys.right) basket.x += TUNE.keySpeed * dt;
    basket.x = Math.max(basket.w / 2, Math.min(W - basket.w / 2, basket.x));
    spawnTimer -= dt;
    if (spawnTimer <= 0) { spawn(kn); spawnTimer = kn.gap; }
    for (i = 0; i < stars.length; i++) stars[i].y += kn.fall * dt * (stars[i].rock ? 0.85 : 1);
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
    for (i = 0; i < stars.length; i++) { var s = stars[i]; if (s.rock) drawRock(s.x, s.y, s.r); else drawStar(s.x, s.y, s.r, seg === 2 ? '#ffe27a' : null); }
    for (i = 0; i < sparks.length; i++) drawStar(sparks[i].x, sparks[i].y, 4, 'rgba(255, 228, 140,' + (sparks[i].t / 0.4) + ')');
    var sq = squash > 0 ? squash / 0.15 : 0;
    var bw = basket.w * (1 + 0.18 * sq), bh = basket.h * (1 - 0.3 * sq);
    ctx.fillStyle = mult() > 1 ? '#ffb13d' : '#ff8a3d';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(basket.x - bw / 2, basket.y + (basket.h - bh), bw, bh, 8); else ctx.rect(basket.x - bw / 2, basket.y + (basket.h - bh), bw, bh);
    ctx.fill();
    ctx.textAlign = 'center'; ctx.font = 'bold 22px sans-serif';
    for (i = 0; i < pops.length; i++) { var p = pops[i]; ctx.fillStyle = (p.bad ? 'rgba(255, 150, 130,' : 'rgba(255, 240, 180,') + Math.min(1, p.t / 0.3) + ')'; ctx.fillText(p.text, p.x, p.y); }
    ctx.restore();

    // 顶部信息（不跟着抖）
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('分数 ' + score, 16, 34);
    ctx.textAlign = 'right';
    ctx.fillStyle = lives === 1 && state === 'playing' ? '#ff8a73' : '#fff';
    ctx.fillText('机会 ' + '●'.repeat(Math.max(0, lives)) + '○'.repeat(3 - Math.max(0, lives)), W - 16, 34);
    // 3 段进度条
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
  requestAnimationFrame(loop);

  // 给自动试玩脚本用的只读接口（不影响玩家）
  window.__cs = {
    state: function () { return { state: state, score: score, lives: lives, elapsed: elapsed, seg: seg, streak: streak, maxStreak: maxStreak, caught: caught, best: best, basketX: basket.x, basketY: basket.y, basketW: basket.w, stars: stars.map(function (s) { return { x: s.x, y: s.y, rock: s.rock }; }) }; },
    setX: function (x) { basket.x = x; },
    curve: CURVE
  };
})();
