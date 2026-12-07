/* 水豚温泉 · 主循环：圆形物理、合成、连击、温泉蛋、失败判定、渲染 */
(function () {
  'use strict';
  var D = window.CAPY, T = D.tiers;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- 世界尺寸（逻辑坐标） ---------- */
  var W = 360, H = 640;
  var TOP = 96;              // 温泉池上沿
  var LEFT = 14, RIGHT = W - 14, FLOOR = H - 16;
  var LINE = TOP + 6;        // 红线
  var SPAWN_Y = 50;
  var G = 1500;

  /* ---------- 图片 ---------- */
  var IMG = {};
  T.concat([D.egg]).forEach(function (t) { var im = new Image(); im.src = './assets/img/' + t.img + '.webp'; IMG[t.img] = im; });
  window.CAPY_IMG = IMG;

  /* ---------- 存档 ---------- */
  var SAVE_KEY = 'capy-onsen-v1';
  var save = { best: 0, maxTier: -1, games: 0, seen: [] };
  try { var s0 = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s0) save = Object.assign(save, s0); } catch (e) { }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }

  /* ---------- 画布 ---------- */
  var cv = $('game'), ctx = cv.getContext('2d'), scale = 1, dpr = 1;
  function resize() {
    var st = $('stage'); var aw = st.clientWidth, ah = st.clientHeight;
    scale = Math.min(aw / W, ah / H);
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.style.width = Math.round(W * scale) + 'px'; cv.style.height = Math.round(H * scale) + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
  }
  window.addEventListener('resize', resize);

  /* ---------- 状态 ---------- */
  var balls, parts, texts, score, cur, next, aimX, cooldown, danger, running, over, idSeq;
  var combo, comboTimer, maxCombo, merges, maxTier, dropsN, newUnlocks, shake, kingCount, eggTimer;

  function pick() {
    dropsN++;
    // 第 12 次之后，每次约 4% 概率掉温泉蛋，且两个蛋之间至少隔 15 次
    if (dropsN > 12 && eggTimer <= 0 && Math.random() < 0.04) { eggTimer = 15; return -1; }
    eggTimer--;
    var cap = Math.min(4, 2 + Math.floor(maxTier / 3)); // 开局只掉小的，越往后可掉的越大
    var wts = [30, 26, 20, 14, 10].slice(0, cap + 1), sum = wts.reduce(function (a, b) { return a + b; }, 0);
    var r = Math.random() * sum;
    for (var i = 0; i < wts.length; i++) { if ((r -= wts[i]) < 0) return i; }
    return 0;
  }
  function tierOf(t) { return t < 0 ? D.egg : T[t]; }

  function reset() {
    balls = []; parts = []; texts = [];
    score = 0; aimX = W / 2; cooldown = 0; danger = 0; over = false; idSeq = 0;
    combo = 0; comboTimer = 0; maxCombo = 0; merges = 0; maxTier = 0; dropsN = 0; newUnlocks = []; shake = 0; kingCount = 0; eggTimer = 0;
    cur = pick(); next = pick();
    unlock(0);
    updateHud();
  }

  function unlock(t) {
    if (t > maxTier) maxTier = t;
    if (save.seen.indexOf(t) < 0) { save.seen.push(t); if (t > 0) newUnlocks.push(t); persist(); renderChain(); if (t > 0) toast('新图鉴解锁：' + T[t].name + '！'); }
    if (t > save.maxTier) { save.maxTier = t; persist(); }
  }

  function addBall(t, x, y, vx, vy, pop) {
    var tr = tierOf(t);
    var b = { id: idSeq++, t: t, r: tr.r, x: x, y: y, vx: vx || 0, vy: vy || 0, age: 0, s: pop ? 0.5 : 1, dead: false };
    balls.push(b); return b;
  }

  /* ---------- 物理 ---------- */
  function step(dt) {
    var i, j, a, b;
    for (i = 0; i < balls.length; i++) {
      a = balls[i];
      a.vy += G * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.age += dt;
      a.vx *= 0.999;
      if (a.s < 1) a.s = Math.min(1, a.s + dt * 5);
      if (a.x - a.r < LEFT) { a.x = LEFT + a.r; a.vx = -a.vx * 0.25; }
      if (a.x + a.r > RIGHT) { a.x = RIGHT - a.r; a.vx = -a.vx * 0.25; }
      if (a.y + a.r > FLOOR) { a.y = FLOOR - a.r; a.vy = -a.vy * 0.12; a.vx *= 0.96; }
    }
    var events = [];
    for (var it = 0; it < 3; it++) {
      for (i = 0; i < balls.length; i++) {
        a = balls[i]; if (a.dead) continue;
        for (j = i + 1; j < balls.length; j++) {
          if (a.dead) break;
          b = balls[j]; if (b.dead) continue;
          var dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
          if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
          var d2 = dx * dx + dy * dy; if (d2 >= min * min) continue;
          var d = Math.sqrt(d2) || 0.01;
          // 合成 / 温泉蛋
          if (it === 0 && a.t === b.t && a.t >= 0) { a.dead = b.dead = true; events.push({ k: 'merge', a: a, b: b }); continue; }
          if (it === 0 && (a.t < 0) !== (b.t < 0)) { var egg = a.t < 0 ? a : b, o = a.t < 0 ? b : a; egg.dead = o.dead = true; events.push({ k: 'egg', egg: egg, o: o }); continue; }
          var nx = dx / d, ny = dy / d, ov = min - d;
          var ma = a.r * a.r, mb = b.r * b.r, tot = ma + mb;
          a.x -= nx * ov * (mb / tot); a.y -= ny * ov * (mb / tot);
          b.x += nx * ov * (ma / tot); b.y += ny * ov * (ma / tot);
          var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) {
            var imp = -(1.1) * rv / (1 / ma + 1 / mb);
            a.vx -= imp * nx / ma; a.vy -= imp * ny / ma;
            b.vx += imp * nx / mb; b.vy += imp * ny / mb;
          }
        }
      }
    }
    if (events.length) {
      balls = balls.filter(function (x) { return !x.dead; });
      events.forEach(handle);
    }
  }

  function handle(e) {
    if (e.k === 'merge') {
      var a = e.a, b = e.b, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      if (a.t >= T.length - 1) { // 两只水豚大王相遇：大团圆
        burst(x, y, '#ffd34d', 40); kingCount++;
        gain(200, x, y, '水豚大团圆 +200'); SFX.king(); shake = 14;
        return;
      }
      var nt = a.t + 1;
      var nb = addBall(nt, x, y, (a.vx + b.vx) / 2, Math.min(a.vy, b.vy) * 0.3 - 80, true);
      nb.x = Math.max(LEFT + nb.r, Math.min(RIGHT - nb.r, nb.x));
      merges++;
      combo = comboTimer > 0 ? combo + 1 : 1; comboTimer = 0.7;
      if (combo > maxCombo) maxCombo = combo;
      var pts = D.points[nt] * Math.min(5, Math.max(1, combo));
      gain(pts, x, y - nb.r, '+' + pts);
      if (combo >= 2) showCombo(combo);
      burst(x, y, T[nt].c, 10 + nt * 2);
      SFX.merge(nt, combo);
      if (nt >= 7) shake = 4 + nt;
      if (nt === T.length - 1) { SFX.king(); toast('👑 水豚大王驾到！'); }
      unlock(nt);
    } else {
      var o = e.o, ex = o.x, ey = o.y;
      SFX.egg(); burst(ex, ey, '#ffe17a', 22);
      if (o.t >= T.length - 1) { gain(100, ex, ey, '温泉蛋 +100'); addBall(o.t, ex, ey, o.vx, o.vy, true); return; }
      var up = addBall(o.t + 1, ex, ey, o.vx, -120, true);
      up.x = Math.max(LEFT + up.r, Math.min(RIGHT - up.r, up.x));
      merges++;
      gain(D.points[o.t + 1], ex, ey - up.r, '温泉蛋！升一级');
      unlock(o.t + 1);
    }
  }

  function gain(p, x, y, label) {
    score += p;
    texts.push({ x: x, y: y, s: label, life: 1 });
    updateHud();
  }
  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 180;
      parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 2 + Math.random() * 5, life: 0.6 + Math.random() * 0.5, c: Math.random() < 0.5 ? color : '#ffffff' });
    }
  }

  /* ---------- 投放 ---------- */
  function clampAim(x) { var r = tierOf(cur).r; return Math.max(LEFT + r, Math.min(RIGHT - r, x)); }
  function drop() {
    if (!running || over || cooldown > 0) return;
    var x = clampAim(aimX);
    addBall(cur, x, SPAWN_Y, 0, 60, false);
    SFX.drop();
    cur = next; next = pick(); cooldown = 0.45;
    updateHud();
  }
  function toWorldX(clientX) { var r = cv.getBoundingClientRect(); return (clientX - r.left) / scale; }
  var dragging = false;
  cv.addEventListener('pointerdown', function (e) { if (!running) return; dragging = true; aimX = toWorldX(e.clientX); try { cv.setPointerCapture(e.pointerId); } catch (er) { } e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { if (!running) return; aimX = toWorldX(e.clientX); });
  cv.addEventListener('pointerup', function (e) { if (!running || !dragging) return; dragging = false; aimX = toWorldX(e.clientX); drop(); });
  cv.addEventListener('pointercancel', function () { dragging = false; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- 渲染 ---------- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function drawBall(c, t, x, y, r, s, alpha) {
    var tr = tierOf(t), im = IMG[tr.img];
    c.save(); c.translate(x, y); c.scale(s, s); if (alpha != null) c.globalAlpha = alpha;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.closePath();
    c.fillStyle = tr.c; c.fill();
    c.save(); c.clip();
    if (im && im.naturalWidth) { c.globalCompositeOperation = 'multiply'; var k = r * 2.16; c.drawImage(im, -k / 2, -k / 2 + r * 0.02, k, k); }
    c.restore();
    c.lineWidth = Math.max(1.5, r * 0.06); c.strokeStyle = 'rgba(80,50,20,.25)';
    c.beginPath(); c.arc(0, 0, r - c.lineWidth / 2, 0, Math.PI * 2); c.stroke();
    if (t < 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,220,120,.25)'; c.beginPath(); c.arc(0, 0, r * 1.25, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  window.CAPY_drawBall = drawBall;

  var tAnim = 0;
  function render() {
    var c = ctx;
    c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    var sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
    c.save(); c.translate(sx, sy);
    // 池子
    rr(c, LEFT - 10, TOP - 8, RIGHT - LEFT + 20, H - TOP + 2, 26); c.fillStyle = '#c98b55'; c.fill();
    rr(c, LEFT - 4, TOP - 2, RIGHT - LEFT + 8, H - TOP - 8, 20);
    var g = c.createLinearGradient(0, TOP, 0, H); g.addColorStop(0, '#cdeeea'); g.addColorStop(1, '#93d4cf'); c.fillStyle = g; c.fill();
    // 木纹
    c.strokeStyle = 'rgba(120,70,30,.25)'; c.lineWidth = 2;
    for (var k = 0; k < 3; k++) { c.beginPath(); c.moveTo(LEFT - 10, TOP + 120 + k * 160); c.lineTo(LEFT - 4, TOP + 120 + k * 160); c.moveTo(RIGHT + 4, TOP + 80 + k * 160); c.lineTo(RIGHT + 10, TOP + 80 + k * 160); c.stroke(); }
    // 水波
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
    for (k = 0; k < 4; k++) { var wy = TOP + 150 + k * 110; c.beginPath(); for (var x = LEFT; x <= RIGHT; x += 8) { var yy = wy + Math.sin(x / 26 + tAnim * 1.4 + k) * 3; if (x === LEFT) c.moveTo(x, yy); else c.lineTo(x, yy); } c.stroke(); }
    // 蒸汽
    c.fillStyle = 'rgba(255,255,255,.18)';
    for (k = 0; k < 5; k++) { var px = LEFT + 30 + k * 70, py = TOP - 10 - ((tAnim * 18 + k * 37) % 60); c.beginPath(); c.arc(px + Math.sin(tAnim + k) * 6, py, 10 + k % 3 * 3, 0, Math.PI * 2); c.fill(); }
    // 红线
    var warn = danger > 0;
    c.setLineDash([8, 7]); c.lineWidth = 2;
    c.strokeStyle = warn ? 'rgba(235,60,60,' + (0.5 + 0.5 * Math.abs(Math.sin(tAnim * 10))) + ')' : 'rgba(235,90,70,.35)';
    c.beginPath(); c.moveTo(LEFT, LINE); c.lineTo(RIGHT, LINE); c.stroke(); c.setLineDash([]);
    // 瞄准
    if (running && !over && cooldown <= 0) {
      var ax = clampAim(aimX), r0 = tierOf(cur).r;
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.setLineDash([4, 8]); c.lineWidth = 2;
      c.beginPath(); c.moveTo(ax, SPAWN_Y + r0); c.lineTo(ax, FLOOR); c.stroke(); c.setLineDash([]);
      drawBall(c, cur, ax, SPAWN_Y, r0, 1);
    }
    // 球
    for (var i = 0; i < balls.length; i++) { var b = balls[i]; drawBall(c, b.t, b.x, b.y, b.r, b.s); }
    // 粒子
    parts.forEach(function (p) { c.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6)); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill(); });
    c.globalAlpha = 1;
    // 飘字
    c.textAlign = 'center'; c.font = '900 18px "PingFang SC","Noto Sans CJK SC",sans-serif';
    texts.forEach(function (t) { c.globalAlpha = Math.min(1, t.life * 1.5); c.lineWidth = 4; c.strokeStyle = 'rgba(70,40,10,.55)'; c.strokeText(t.s, t.x, t.y); c.fillStyle = '#fff6d8'; c.fillText(t.s, t.x, t.y); });
    c.globalAlpha = 1;
    c.restore();
  }

  /* ---------- 主循环 ---------- */
  var last = 0, acc = 0, STEP = 1 / 120;
  function loop(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    tAnim += dt;
    if (running && !over) {
      acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
      if (cooldown > 0) cooldown -= dt;
      if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) { combo = 0; $('combo').hidden = true; } }
      // 失败判定：静下来的球越过红线累计 2.5 秒
      var hit = false;
      for (var i = 0; i < balls.length; i++) { var b = balls[i]; if (b.age > 1.2 && b.y - b.r < LINE) { hit = true; break; } }
      danger = hit ? danger + dt : Math.max(0, danger - dt * 0.6);
      if (danger > 2.5) gameOver();
    }
    parts.forEach(function (p) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    parts = parts.filter(function (p) { return p.life > 0; });
    texts.forEach(function (t) { t.y -= 40 * dt; t.life -= dt; });
    texts = texts.filter(function (t) { return t.life > 0; });
    if (shake) shake = Math.max(0, shake - dt * 30);
    render();
    requestAnimationFrame(loop);
  }

  /* ---------- 界面 ---------- */
  function pic(t, cls) {
    var tr = tierOf(t), s = document.createElement('span'); s.className = cls || 'pic';
    var im = document.createElement('img'); im.alt = tr.name; im.src = './assets/img/' + tr.img + '.webp'; s.style.background = tr.c;
    s.appendChild(im); return s;
  }
  function updateHud() {
    $('score').textContent = score;
    $('best').textContent = Math.max(save.best, score);
    var np = $('nextPic'); np.innerHTML = ''; np.appendChild(pic(next, 'pic'));
  }
  function renderChain() {
    [['chain', 'chip'], ['homeChain', 'chip']].forEach(function (p) {
      var box = $(p[0]); box.innerHTML = '';
      T.forEach(function (t, i) {
        var s = pic(i, p[1] + (save.seen.indexOf(i) >= 0 ? '' : ' locked'));
        s.title = save.seen.indexOf(i) >= 0 ? t.name : '???';
        box.appendChild(s);
      });
    });
  }
  var toastT = 0;
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 1600); }
  function showCombo(n) { var c = $('combo'); c.hidden = false; c.textContent = '连击 ×' + n; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }

  function homeStat() {
    $('homeStat').textContent = save.games ? '最高分 ' + save.best + ' · 图鉴 ' + save.seen.length + ' / ' + T.length + ' · 已泡 ' + save.games + ' 局' : '图鉴 0 / ' + T.length + ' · 集齐 11 只有惊喜';
  }

  function start() {
    reset(); running = true;
    $('vHome').hidden = true; $('vOver').hidden = true;
  }
  function gameOver() {
    over = true; running = false; SFX.over();
    save.games++;
    var isBest = score > save.best; if (isBest) save.best = score;
    persist();
    var res = { score: score, best: save.best, isBest: isBest, maxTier: maxTier, maxCombo: maxCombo, merges: merges, newUnlocks: newUnlocks.slice(), seen: save.seen.slice(), kings: kingCount };
    window.__capyLast = res;
    setTimeout(function () {
      window.drawCapyCard($('card'), res, IMG);
      $('vOver').hidden = false;
    }, 700);
  }

  $('btnStart').addEventListener('click', start);
  $('btnAgain').addEventListener('click', start);
  $('btnFull').addEventListener('click', function () { window.drawCapyCard($('viewerCanvas'), window.__capyLast, IMG); $('viewer').hidden = false; });
  $('viewer').addEventListener('click', function () { $('viewer').hidden = true; });
  $('btnSound').textContent = SFX.isOn() ? '🔊' : '🔇';
  $('btnSound').addEventListener('click', function () { $('btnSound').textContent = SFX.toggle() ? '🔊' : '🔇'; });

  // 测试 / 截图用钩子（不影响正常游戏）
  window.__capy = {
    state: function () { return { balls: balls.length, score: score, maxTier: maxTier, over: over, danger: danger, combo: combo }; },
    aim: function (x) { aimX = x; }, drop: function () { cooldown = 0; drop(); },
    spawn: function (t, x, y) { addBall(t, x, y, 0, 0, false); },
    end: function () { gameOver(); }
  };

  reset(); running = false;
  resize(); renderChain(); homeStat(); updateHud();
  requestAnimationFrame(loop);
})();
