/* 人格测试合集 v2 · 交互
 * 首页：今日最多人测（预设热度 + 按日期小幅浮动）；结果：稀有度、最配 / 天敌、双人配对；图鉴 */
(function () {
  'use strict';
  var TESTS = window.TESTS;
  var STORE = 'persona-tests-v1';
  var $ = function (id) { return document.getElementById(id); };
  var byId = {}; TESTS.forEach(function (t) { byId[t.id] = t; });

  /* 图片预加载（卡片绘制用） */
  var images = {};
  function loadImg(name) {
    if (images[name]) return images[name];
    var im = new Image(); im.src = './assets/img/' + name + '.webp'; images[name] = im; return im;
  }
  TESTS.forEach(function (t) { loadImg(t.cover); Object.keys(t.results).forEach(function (k) { loadImg(t.results[k].img); }); });

  // 插画缺失时退回 emoji
  function pic(name, emoji, cls) {
    var im = document.createElement('img'); im.alt = ''; im.className = cls || '';
    im.addEventListener('error', function () {
      var s = document.createElement('span'); s.className = (cls || '') + ' emo'; s.textContent = emoji;
      if (im.parentNode) im.parentNode.replaceChild(s, im);
    });
    im.src = './assets/img/' + name + '.webp';
    return im;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var got = {};
  try { got = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { got = {}; }
  function saveGot() { try { localStorage.setItem(STORE, JSON.stringify(got)); } catch (e) { } }

  /* 今日最多人测：离线没有真实统计，用预设热度 + 按日期的小浮动，让榜单每天略有变化 */
  var d = new Date();
  var daySeed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
  function heatToday(t, i) { return Math.min(99, t.heat + ((daySeed * 7 + i * 31) % 7) - 3); }
  var ranked = TESTS.map(function (t, i) { return { t: t, h: heatToday(t, i) }; })
    .sort(function (a, b) { return b.h - a.h; });

  /* 测试卡片 */
  function testCard(t, opt) {
    opt = opt || {};
    var b = el('button', 'test-card'); b.type = 'button';
    if (opt.rank) { var rk = el('span', 'rank r' + opt.rank, String(opt.rank)); b.appendChild(rk); }
    var first = t.results[Object.keys(t.results)[0]];
    b.appendChild(pic(t.cover, first.emoji, 'cv'));
    var tx = el('div', 'tx');
    var nm = el('b', null, t.title);
    if (t.isNew && opt.heat == null) nm.appendChild(el('i', 'new', 'NEW'));
    tx.appendChild(nm);
    tx.appendChild(el('small', null, t.sub));
    if (opt.heat != null) {
      var hb = el('div', 'heat');
      var bar = el('span', 'hbar'); var fill = el('i'); fill.style.width = opt.heat + '%'; fill.style.background = t.color; bar.appendChild(fill);
      hb.appendChild(bar); hb.appendChild(el('em', null, '🔥 ' + opt.heat));
      if (t.isNew) hb.appendChild(el('i', 'new', 'NEW'));
      tx.appendChild(hb);
    } else {
      var em = el('em', 'hot', t.hot); em.style.background = t.soft; em.style.color = t.color; tx.appendChild(em);
    }
    b.appendChild(tx);
    var done = (got[t.id] || []).length;
    b.appendChild(el('span', 'go', done ? '已测' : '›'));
    b.addEventListener('click', function () { pairPrev = null; start(t); });
    return b;
  }
  ranked.forEach(function (it, i) { $('tests').appendChild(testCard(it.t, { rank: i + 1, heat: it.h })); });

  /* 图鉴 */
  function renderGallery() {
    var total = 0, have = 0;
    var g = $('gallery'); g.innerHTML = '';
    TESTS.forEach(function (t) {
      Object.keys(t.results).forEach(function (k) {
        total++;
        var r = t.results[k], has = (got[t.id] || []).indexOf(k) >= 0;
        if (!has) return;
        have++;
        var it = el('div', 'g-item');
        it.appendChild(pic(r.img, r.emoji));
        var tx = el('div');
        var b = el('b', null, r.name);
        var tier = window.rareTier(r.rare);
        var tg = el('i', 'tier', tier.tier); tg.style.background = tier.c2; b.appendChild(tg);
        tx.appendChild(b); tx.appendChild(el('small', null, t.title)); it.appendChild(tx); g.appendChild(it);
      });
    });
    $('galleryHead').textContent = have ? '我的人格图鉴 · ' + have + ' / ' + total : '';
    $('tested').textContent = have ? '' : '测完会解锁你的人格图鉴，集齐 SSR 有惊喜 ✨';
  }
  renderGallery();

  /* 答题流程 */
  var cur = null, idx = 0, answers = [], last = null, pairPrev = null;
  function show(view) {
    ['vHome', 'vQuiz', 'vResult'].forEach(function (v) { $(v).hidden = v !== view; });
    window.scrollTo(0, 0);
  }
  function start(t) {
    cur = t; idx = 0; answers = [];
    document.documentElement.style.setProperty('--accent', t.color);
    document.documentElement.style.setProperty('--accent-soft', t.soft);
    $('pairHint').hidden = !pairPrev;
    if (pairPrev) $('pairHint').textContent = '配对模式：上一位是「' + t.results[pairPrev.key].name + '」，现在轮到你';
    show('vQuiz'); renderQ();
  }
  function renderQ() {
    var item = cur.questions[idx];
    $('qTitle').textContent = cur.title;
    $('qno').textContent = 'Q' + (idx + 1) + ' / ' + cur.questions.length;
    $('qText').textContent = item.q;
    $('bar').style.width = (idx / cur.questions.length * 100) + '%';
    var box = $('opts'); box.innerHTML = '';
    item.o.forEach(function (op, k) {
      var b = el('button', 'opt' + (answers[idx] === k ? ' pick' : '')); b.type = 'button';
      b.appendChild(el('i', null, 'ABCD'[k]));
      b.appendChild(document.createTextNode(op[0]));
      b.addEventListener('click', function () { answers[idx] = k; b.classList.add('pick'); setTimeout(next, 220); });
      box.appendChild(b);
    });
    $('btnBack').style.visibility = idx ? 'visible' : 'hidden';
  }
  function next() {
    if (idx < cur.questions.length - 1) { idx++; renderQ(); return; }
    $('bar').style.width = '100%';
    finish();
  }
  $('btnBack').addEventListener('click', function () { if (idx > 0) { idx--; renderQ(); } });

  function score() {
    var keys = Object.keys(cur.results);
    var pts = {}; keys.forEach(function (k) { pts[k] = 0; });
    answers.forEach(function (a, qi) {
      var m = cur.questions[qi].o[a][1];
      Object.keys(m).forEach(function (k) { pts[k] += m[k]; });
    });
    // 同分时由答案组合决定：同样的选择总是同样的结果
    var seed = answers.reduce(function (s, a, i) { return (s * 7 + a * 13 + i) % 9973; }, 17);
    var best = null, bestV = -1;
    keys.forEach(function (k, i) { var v = pts[k] * 100 + ((seed + i * 37) % 97); if (v > bestV) { bestV = v; best = k; } });
    return { key: best, seed: seed, jitter: [0, 1, 2].map(function (i) { return ((seed * (i + 3)) % 11) - 5; }) };
  }

  // 双人配对指数
  function pairOf(t, a, b) {
    var ra = t.results[a], rb = t.results[b];
    if (ra.match === b || rb.match === a) return { score: 99, word: '天作之合' };
    if (a === b) return { score: 88, word: '灵魂双胞胎' };
    if (ra.foe === b || rb.foe === a) return { score: 23, word: '欢喜冤家' };
    var h = 0; (a + b).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; });
    var s = 52 + h % 31;
    return { score: s, word: s >= 70 ? '越处越香' : '还得磨合' };
  }

  function finish() {
    last = score();
    if (pairPrev && pairPrev.test === cur.id) {
      var p = pairOf(cur, pairPrev.key, last.key);
      last.pair = { name: cur.results[pairPrev.key].name, score: p.score, word: p.word };
    }
    pairPrev = null;
    show('vResult');
    $('anaText').textContent = cur.ana || '正在分析…';
    $('analyzing').hidden = false; $('result').hidden = true;
    setTimeout(function () {
      window.drawResultCard($('card'), cur, last.key, last, images);
      $('analyzing').hidden = true; $('result').hidden = false;
      var pb = $('pairBanner');
      if (last.pair) {
        pb.hidden = false;
        pb.textContent = '你们的配对指数：' + last.pair.score + '% · ' + last.pair.word;
      } else pb.hidden = true;
      got[cur.id] = got[cur.id] || [];
      if (got[cur.id].indexOf(last.key) < 0) { got[cur.id].push(last.key); saveGot(); }
      renderGallery();
      var more = $('moreTests'); more.innerHTML = '';
      ranked.forEach(function (it) { if (it.t !== cur) more.appendChild(testCard(it.t)); });
    }, 1300);
  }

  $('btnAgain').addEventListener('click', function () { show('vHome'); });
  $('btnPair').addEventListener('click', function () { pairPrev = { test: cur.id, key: last.key }; start(cur); });
  $('btnFull').addEventListener('click', function () {
    window.drawResultCard($('viewerCanvas'), cur, last.key, last, images);
    $('viewer').hidden = false;
  });
  $('viewer').addEventListener('click', function () { $('viewer').hidden = true; });

  // 调试 / 截图用：不影响正常使用
  window.__persona = { start: function (id) { start(byId[id]); } };
})();
