// 《接星星》上线版（第 07 节）：第六版 + 页面标题和简介 + 开始页写明碎石也扣机会（第二轮试玩第 1 条）。
// 第六版说明：按第 06 节的试玩记录修了 6 条（见每处「试玩修复」注释）；画风、音效、存档沿用第五版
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

  // ===== 收集（第 04 节）：图鉴 5 种 + 成就 9 个 =====
  var GOLD_RATE = 0.03;     // 金流星：开局 30 秒后，每次出星有 3% 换成金流星
  var GOLD_AFTER = 30;
  var GOLD_SCORE = 10;
  var DEX = [
    { id: 'star',  name: '小星星', color: '#ffd45c', note: '最常见，接住 +1' },
    { id: 'mint',  name: '薄荷星', color: '#7fe3c2', note: '第 2 段起出现' },
    { id: 'dusk',  name: '晚霞星', color: '#ff9f8a', note: '第 3 段才有' },
    { id: 'gold',  name: '金流星', color: '#ffcf3a', note: '稀有 · 第 2 局起出现', rare: true },
    { id: 'rock',  name: '灰碎石', color: '#8a8fa8', note: '别接！让它落地就收录' }
  ];
  var ACH = [
    { id: 'first',  name: '第一局',     desc: '玩完 1 局',            prog: function (s) { return [Math.min(1, s.rounds), 1]; } },
    { id: 'streak', name: '连续 20 颗', desc: '一局里连续接住 20 颗',  prog: function (s) { return [Math.min(20, s.bestStreak), 20]; } },
    { id: 'seg3',   name: '撑进冲刺',   desc: '活到第 3 段', unit: ' 秒',          prog: function (s) { return [Math.min(120, s.bestTime), 120]; } },
    { id: 'score',  name: '一局 300 分', desc: '单局得分到 300',       prog: function (s) { return [Math.min(300, s.best), 300]; } },
    { id: 'full',   name: '撑满 3 分钟', desc: '3 段全部通过', unit: ' 秒',         prog: function (s) { return [Math.min(180, s.bestTime), 180]; } },
    { id: 'gold',   name: '摘到流星',   desc: '接住 1 颗金流星',      prog: function (s) { return [Math.min(1, s.dex.gold || 0), 1]; } },
    // 试玩修复 1：第一局几乎全收完 → 加 3 个要多玩几局才拿得到的成就，金流星第 2 局起才出现
    { id: 'score2', name: '一局 1000 分', desc: '单局得分到 1000',     prog: function (s) { return [Math.min(1000, s.best), 1000]; } },
    { id: 'total',  name: '攒满 500 颗', desc: '所有局加起来接住 500 颗', prog: function (s) { return [Math.min(500, s.totalCaught), 500]; } },
    { id: 'rounds', name: '老朋友',     desc: '玩满 5 局',            prog: function (s) { return [Math.min(5, s.rounds), 5]; } }
  ];
  var GOLD_FROM_ROUND = 2;  // 试玩修复 1：金流星从第 2 局开始掉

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


  // ===== 画风规则（第 05 节）：所有角色都从这一套规则画出来，等于图片生成里的「固定前缀」=====
  // 圆滚滚的身体 + 同一种深紫描边 + 同一双豆豆眼 + 同一种腮红；颜色只从 PALETTE 里挑
  var STYLE = { line: '#2a2350', lineW: 6, eye: '#2a2350', blush: '#ff8fa3', blushOp: 0.55, highlight: '#ffffff' };
  var PALETTE = { star: '#ffd45c', mint: '#7fe3c2', dusk: '#ff9f8a', gold: '#ffc83a', rock: '#9aa0b8', hero: '#ff9d5c', heroDark: '#e0743a', pouch: '#7a3f2a' };
  function face(cx, cy, mood, scale) {
    var k = scale || 1, e = STYLE.eye, out = '';
    var ex = 9 * k, ey = cy - 2 * k;
    if (mood === 'happy') {
      out += '<path d="M' + (cx - ex - 5 * k) + ' ' + ey + ' q' + 5 * k + ' ' + (-7 * k) + ' ' + 10 * k + ' 0 M' + (cx + ex - 5 * k) + ' ' + ey + ' q' + 5 * k + ' ' + (-7 * k) + ' ' + 10 * k + ' 0" stroke="' + e + '" stroke-width="' + 3.5 * k + '" fill="none" stroke-linecap="round"/>';
      out += '<path d="M' + (cx - 6 * k) + ' ' + (cy + 6 * k) + ' q' + 6 * k + ' ' + 8 * k + ' ' + 12 * k + ' 0 z" fill="' + e + '"/>';
    } else if (mood === 'oops') {
      out += '<path d="M' + (cx - ex - 4 * k) + ' ' + (ey - 4 * k) + ' l' + 7 * k + ' ' + 4 * k + ' l' + (-7 * k) + ' ' + 4 * k + ' M' + (cx + ex + 4 * k) + ' ' + (ey - 4 * k) + ' l' + (-7 * k) + ' ' + 4 * k + ' l' + 7 * k + ' ' + 4 * k + '" stroke="' + e + '" stroke-width="' + 3.2 * k + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      out += '<path d="M' + (cx - 7 * k) + ' ' + (cy + 9 * k) + ' q' + 3.5 * k + ' ' + (-4 * k) + ' ' + 7 * k + ' 0 q' + 3.5 * k + ' ' + 4 * k + ' ' + 7 * k + ' 0" stroke="' + e + '" stroke-width="' + 3 * k + '" fill="none" stroke-linecap="round"/>';
    } else if (mood === 'grumpy') {
      out += '<path d="M' + (cx - ex - 4 * k) + ' ' + ey + ' h' + 8 * k + ' M' + (cx + ex - 4 * k) + ' ' + ey + ' h' + 8 * k + '" stroke="' + e + '" stroke-width="' + 3.5 * k + '" stroke-linecap="round"/>';
      out += '<path d="M' + (cx - 5 * k) + ' ' + (cy + 9 * k) + ' q' + 5 * k + ' ' + (-5 * k) + ' ' + 10 * k + ' 0" stroke="' + e + '" stroke-width="' + 3 * k + '" fill="none" stroke-linecap="round"/>';
    } else {
      out += '<ellipse cx="' + (cx - ex) + '" cy="' + ey + '" rx="' + 3.6 * k + '" ry="' + 4.6 * k + '" fill="' + e + '"/><ellipse cx="' + (cx + ex) + '" cy="' + ey + '" rx="' + 3.6 * k + '" ry="' + 4.6 * k + '" fill="' + e + '"/>';
      out += '<circle cx="' + (cx - ex + 1.2 * k) + '" cy="' + (ey - 1.6 * k) + '" r="' + 1.3 * k + '" fill="#fff"/><circle cx="' + (cx + ex + 1.2 * k) + '" cy="' + (ey - 1.6 * k) + '" r="' + 1.3 * k + '" fill="#fff"/>';
      out += '<path d="M' + (cx - 4.5 * k) + ' ' + (cy + 6 * k) + ' q' + 4.5 * k + ' ' + 5 * k + ' ' + 9 * k + ' 0" stroke="' + e + '" stroke-width="' + 3 * k + '" fill="none" stroke-linecap="round"/>';
    }
    if (mood !== 'grumpy') out += '<ellipse cx="' + (cx - ex - 7 * k) + '" cy="' + (cy + 5 * k) + '" rx="' + 4.5 * k + '" ry="' + 3 * k + '" fill="' + STYLE.blush + '" opacity="' + STYLE.blushOp + '"/><ellipse cx="' + (cx + ex + 7 * k) + '" cy="' + (cy + 5 * k) + '" rx="' + 4.5 * k + '" ry="' + 3 * k + '" fill="' + STYLE.blush + '" opacity="' + STYLE.blushOp + '"/>';
    return out;
  }
  function svgWrap(vw, vh, body) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vw + ' ' + vh + '" width="' + vw * 2 + '" height="' + vh * 2 + '">' + body + '</svg>'; }
  var STAR_PATH = 'M50 6 C53 6 55 9 57 14 L64 31 L82 33 C90 34 92 40 86 45 L72 57 L77 76 C79 84 73 88 66 84 L50 74 L34 84 C27 88 21 84 23 76 L28 57 L14 45 C8 40 10 34 18 33 L36 31 L43 14 C45 9 47 6 50 6 Z';
  function starSvg(color, mood, shine) {
    var b = '';
    if (shine) b += '<g stroke="' + PALETTE.gold + '" stroke-width="5" stroke-linecap="round"><path d="M50 -4 v-0"/><path d="M8 12 l8 8 M92 12 l-8 8 M4 70 l10 -4 M96 70 l-10 -4"/></g>';
    b += '<path d="' + STAR_PATH + '" fill="' + color + '" stroke="' + STYLE.line + '" stroke-width="' + STYLE.lineW + '" stroke-linejoin="round"/>';
    b += '<path d="M40 22 q4 -8 9 -9" stroke="' + STYLE.highlight + '" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.8"/>';
    b += face(50, 50, mood, 0.9);
    return svgWrap(100, 100, b);
  }
  function rockSvg() {
    var b = '<path d="M20 38 C18 22 34 12 50 14 C70 12 86 24 84 44 C88 62 76 82 54 84 C32 88 14 74 16 56 C15 49 17 43 20 38 Z" fill="' + PALETTE.rock + '" stroke="' + STYLE.line + '" stroke-width="' + STYLE.lineW + '" stroke-linejoin="round"/>';
    b += '<circle cx="30" cy="66" r="4" fill="#7c8199"/><circle cx="70" cy="30" r="3" fill="#7c8199"/>';
    b += face(50, 50, 'grumpy', 0.9);
    return svgWrap(100, 100, b);
  }
  // 主角「兜兜」：原创的圆滚滚小兜子，头顶敞口，星星就落进这个口里
  function heroSvg(mood) {
    var b = '';
    b += '<ellipse cx="46" cy="93" rx="12" ry="6" fill="' + PALETTE.heroDark + '" stroke="' + STYLE.line + '" stroke-width="5"/><ellipse cx="94" cy="93" rx="12" ry="6" fill="' + PALETTE.heroDark + '" stroke="' + STYLE.line + '" stroke-width="5"/>';
    b += '<path d="M12 30 C12 72 36 92 70 92 C104 92 128 72 128 30 Z" fill="' + PALETTE.hero + '" stroke="' + STYLE.line + '" stroke-width="' + STYLE.lineW + '" stroke-linejoin="round"/>';
    b += '<ellipse cx="70" cy="30" rx="58" ry="13" fill="' + PALETTE.pouch + '" stroke="' + STYLE.line + '" stroke-width="' + STYLE.lineW + '"/>';
    b += '<path d="M60 31 l6 -9 l6 9 z" fill="' + PALETTE.star + '" stroke="' + STYLE.line + '" stroke-width="2.5" stroke-linejoin="round"/>';
    b += '<path d="M24 46 q2 18 14 30" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.6"/>';
    b += face(70, 60, mood, 1.15);
    return svgWrap(140, 100, b);
  }
  function bgSvg() {
    var b = '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2460"/><stop offset="0.75" stop-color="#3a2f78"/><stop offset="1" stop-color="#5b3f86"/></linearGradient></defs>';
    b += '<rect width="360" height="640" fill="url(#sky)"/>';
    b += '<circle cx="292" cy="118" r="30" fill="#fff4c7" stroke="' + STYLE.line + '" stroke-width="4"/><circle cx="304" cy="110" r="26" fill="#2a2f6c"/>';
    for (var i = 0; i < 26; i++) b += '<circle cx="' + ((i * 97) % 360) + '" cy="' + (90 + (i * 53) % 420) + '" r="' + (i % 3 === 0 ? 2 : 1.3) + '" fill="#fff" opacity="0.45"/>';
    b += '<path d="M0 560 C60 520 120 530 180 552 C240 572 300 520 360 540 L360 640 L0 640 Z" fill="#3b2b74" stroke="' + STYLE.line + '" stroke-width="4"/>';
    b += '<path d="M0 600 C80 580 160 590 240 606 C290 614 330 600 360 596 L360 640 L0 640 Z" fill="#2b2160" stroke="' + STYLE.line + '" stroke-width="4"/>';
    return svgWrap(360, 640, b);
  }
  function toUrl(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
  var ART = {};
  var artSrc = {
    star: starSvg(PALETTE.star, 'idle'), mint: starSvg(PALETTE.mint, 'idle'), dusk: starSvg(PALETTE.dusk, 'idle'),
    gold: starSvg(PALETTE.gold, 'happy', true), rock: rockSvg(),
    heroIdle: heroSvg('idle'), heroHappy: heroSvg('happy'), heroOops: heroSvg('oops'), bg: bgSvg()
  };
  var artLoaded = 0, artTotal = 0;
  for (var key in artSrc) {
    artTotal++;
    ART[key] = new Image();
    ART[key].onload = function () { artLoaded++; };
    ART[key].src = toUrl(artSrc[key]);
  }
  function artReady(k) { return ART[k] && ART[k].complete && ART[k].naturalWidth > 0; }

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

  // ===== 音效（第 05 节）：Web Audio 现场合成，不用任何音频文件；默认静音，开关记住 =====
  // 声音也要「统一画风」：全部用五声音阶里的音，同一种短促的包络
  var soundOn = load('catch-stars-sound', '0') === '1';
  var actx = null, master = null;
  var NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]; // 五声音阶：do re mi sol la 往上
  function ac() {
    if (!soundOn) return null;
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        actx = new AC();
        master = actx.createGain(); master.gain.value = 0.5; master.connect(actx.destination);
      }
      if (actx.state === 'suspended' && actx.resume) actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  function tone(freq, dur, type, vol, delay, slide) {
    var c = ac(); if (!c) return;
    try {
      var t = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { }
  }
  var sfx = {
    catchStar: function (streakN) { tone(NOTES[Math.min(NOTES.length - 1, Math.floor(streakN / 3) % NOTES.length)], 0.1, 'sine', 0.14); },
    gold: function () { tone(NOTES[3], 0.09, 'triangle', 0.14); tone(NOTES[5], 0.09, 'triangle', 0.14, 0.07); tone(NOTES[7], 0.18, 'triangle', 0.14, 0.14); },
    miss: function () { tone(196, 0.18, 'sine', 0.16, 0, 0.6); },
    rock: function () { tone(140, 0.16, 'square', 0.07, 0, 0.7); },
    stage: function () { tone(NOTES[2], 0.12, 'triangle', 0.12); tone(NOTES[4], 0.18, 'triangle', 0.12, 0.1); },
    unlock: function () { tone(NOTES[4], 0.1, 'triangle', 0.12); tone(NOTES[6], 0.16, 'triangle', 0.12, 0.08); },
    over: function (good) { if (good) { tone(NOTES[0], 0.12, 'triangle', 0.13); tone(NOTES[2], 0.12, 'triangle', 0.13, 0.1); tone(NOTES[5], 0.28, 'triangle', 0.13, 0.2); } else { tone(NOTES[3], 0.14, 'sine', 0.12); tone(NOTES[1], 0.14, 'sine', 0.12, 0.12); tone(330, 0.3, 'sine', 0.12, 0.24, 0.8); } },
    toggle: function () { tone(NOTES[4], 0.08, 'sine', 0.12); }
  };
  var soundBtn = document.getElementById('soundBtn');
  function renderSound() { soundBtn.textContent = soundOn ? '音效：开' : '音效：关'; soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); }
  // 浏览器规定：要先有一次点击才能出声，所以 AudioContext 只在玩家点开音效时才创建
  soundBtn.addEventListener('click', function () { soundOn = !soundOn; store('catch-stars-sound', soundOn ? 1 : 0); renderSound(); sfx.toggle(); });
  renderSound();

  var $ = function (id) { return document.getElementById(id); };
  var state = 'start';
  var score = 0, lives = 3;
  var stars = [], pops = [], sparks = [], flashes = [], toasts = [];
  var spawnTimer = 0, elapsed = 0, streak = 0, maxStreak = 0, shake = 0, squash = 0;
  var seg = 0, banner = 0, lastLoss = '', caught = 0, goldCaught = 0, newThisRound = [], lifeFlash = 0;
  var basket = { x: W / 2, y: H - 70, w: TUNE.basketWidth, h: 22 };
  var HERO_HALF = TUNE.basketWidth * 1.25 / 2 + 4;  // 兜兜画出来比判定宽，按画出来的宽度限位
  var HUD_H = 100;  // 顶部信息栏高度：星星在这以上不画
  var heroMood = 'idle', heroMoodT = 0, spin = 0;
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
      sfx.unlock(); persist();
    }
  }
  function checkAch() {
    var snap = { rounds: save.rounds, best: Math.max(save.best, score), bestStreak: Math.max(save.bestStreak, maxStreak), bestTime: Math.max(save.bestTime, elapsed), totalCaught: save.totalCaught + (state === 'over' ? 0 : caught), dex: save.dex };
    for (var i = 0; i < ACH.length; i++) {
      var a = ACH[i];
      if (save.ach[a.id]) continue;
      var p = a.prog(snap);
      if (p[0] >= p[1]) {
        save.ach[a.id] = true;
        toasts.push({ text: '成就达成：' + a.name, t: 1.8, color: '#ffd45c' });
        newThisRound.push('成就「' + a.name + '」');
        sfx.unlock(); persist();
      }
    }
  }

  function reset() {
    score = 0; lives = 3; stars = []; pops = []; sparks = []; flashes = []; toasts = [];
    spawnTimer = 0.6; elapsed = 0; streak = 0; maxStreak = 0; shake = 0; squash = 0;
    seg = 0; banner = 1.6; lastLoss = ''; caught = 0; goldCaught = 0; newThisRound = []; lifeFlash = 0;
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
    var firstIdx = newThisRound.indexOf('成就「第一局」'); if (firstIdx > 0) { newThisRound.splice(firstIdx, 1); newThisRound.unshift('成就「第一局」'); }
    persist();
    $('finalScore').textContent = score;
    $('bestText').textContent = isBest ? '新纪录！最高分 ' + save.best : '最高分 ' + oldBest + '，还差 ' + (oldBest - score + 1) + ' 分破纪录';
    $('stageText').textContent = finished ? '撑满 3 分钟！3 段全部通过' : '撑到第 ' + (seg + 1) + ' 段「' + CURVE[seg].name + '」· ' + fmt(elapsed) + ' / 3:00';
    $('reasonText').textContent = (finished ? '本局接住 ' + caught + ' 颗' : lastLoss) + ' · 最长连续 ' + maxStreak + ' 颗';
    // 试玩修复 5：本局解锁做成带 NEW 的小卡片，按解锁先后排；超过 4 个收成「另外 N 个」
    var chips = newThisRound.slice(0, 4).map(function (t) { return '<span class="chip"><i>NEW</i>' + t.replace(/^(图鉴|成就)「(.*)」$/, '$1 · $2') + '</span>'; }).join('');
    if (newThisRound.length > 4) chips += '<span class="chip more">另外 ' + (newThisRound.length - 4) + ' 个，在图鉴里</span>';
    $('newText').innerHTML = newThisRound.length ? chips : '本局没有新解锁';
    $('goalText').textContent = nextGoal();
    $('overPanel').hidden = false;
    sfx.over(finished || isBest);
  }
  function renderBook() {
    var dexHtml = DEX.map(function (d) {
      var seen = save.dex[d.id] !== undefined;
      return '<div class="dex' + (seen ? '' : ' locked') + (d.rare ? ' rare' : '') + '"><img alt="" width="42" height="42" src="' + ART[d.id].src + '"><b>' + (seen ? d.name : '？？？') + '</b><span>' + (seen ? (d.id === 'rock' ? '障碍 · 已收录' : (d.rare ? '稀有 · ' : '') + '接住 ' + (save.dex[d.id] || 0) + ' 颗') : d.note) + '</span></div>';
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
  $('bookPlay').addEventListener('click', startGame); // 试玩修复 6：图鉴页直接开下一局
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
      pops.push({ x: s.x, y: basket.y - 14, t: 1.0, text: '碎石 -1 机会', bad: true }); lifeFlash = 0.8;
      sfx.rock(); heroMood = 'oops'; heroMoodT = 0.5;
      return;
    }
    streak += 1; caught += 1; if (streak > maxStreak) maxStreak = streak;
    var m = mult(), gain = s.kind === 'gold' ? GOLD_SCORE * CURVE[seg].bonus : m * CURVE[seg].bonus;
    score += gain;
    pops.push({ x: s.x, y: basket.y - 14, t: s.kind === 'gold' ? 1.2 : TUNE.popupTime, text: s.kind === 'gold' ? '+' + gain + ' 金流星！' : '+' + gain, // 试玩修复 4：飘字直接写这颗实得几分，不再写「×3」让人心算
       gold: s.kind === 'gold' });
    var n = s.kind === 'gold' ? 24 : TUNE.particles;
    for (var i = 0; i < n; i++) {
      var a = Math.PI + Math.random() * Math.PI;
      sparks.push({ x: s.x, y: basket.y, vx: Math.cos(a) * (s.kind === 'gold' ? 220 : 140), vy: Math.sin(a) * 160, t: s.kind === 'gold' ? 0.8 : 0.4, gold: s.kind === 'gold' });
    }
    squash = 0.15;
    if (s.kind === 'gold') { goldCaught += 1; shake = 0.2; sfx.gold(); } else sfx.catchStar(streak);
    heroMood = 'happy'; heroMoodT = 0.35;
    seeDex(s.kind);
    if (maxStreak >= 20 || score >= 300 || s.kind === 'gold') checkAch();
  }
  function onMiss(s) {
    if (s.kind === 'rock') { seeDex('rock'); return; }
    if (s.kind === 'gold') { pops.push({ x: s.x, y: H - 60, t: 1.0, text: '金流星溜走了', bad: true }); return; } // 稀有星漏了不扣机会
    streak = 0; lives -= 1; lastLoss = '最后一颗从' + side(s.x) + '漏掉了';
    // 试玩修复 2：漏接扣机会要被看见：落点飘字 + 顶部那颗机会圆点闪红
    pops.push({ x: s.x, y: H - 64, t: 1.0, text: '漏了 -1 机会', bad: true }); lifeFlash = 0.8;
    shake = TUNE.shakeTime;
    flashes.push({ x: s.x, t: 0.5 });
    sfx.miss(); heroMood = 'oops'; heroMoodT = 0.5;
  }
  function starKind(i) {
    if (save.rounds + 1 >= GOLD_FROM_ROUND && elapsed > GOLD_AFTER && Math.random() < GOLD_RATE) return 'gold';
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
    if (toasts.length && banner <= 0) { toasts[0].t -= dt; if (toasts[0].t <= 0) toasts.shift(); } // 试玩修复 3：段落横幅显示时，提示先排队
    if (shake > 0) shake -= dt;
    if (lifeFlash > 0) lifeFlash -= dt;
    if (squash > 0) squash -= dt;
    if (heroMoodT > 0) { heroMoodT -= dt; if (heroMoodT <= 0) heroMood = 'idle'; }
    spin += dt;
    if (banner > 0) banner -= dt;
    if (state !== 'playing') return;
    elapsed += dt;
    if (elapsed >= ROUND_SECONDS) { elapsed = ROUND_SECONDS; endGame(true); return; }
    var kn = knobs(elapsed);
    if (kn.i !== seg) { seg = kn.i; banner = 1.6; sfx.stage(); if (seg === 2) checkAch(); }
    if (keys.left) basket.x -= TUNE.keySpeed * dt;
    if (keys.right) basket.x += TUNE.keySpeed * dt;
    basket.x = Math.max(HERO_HALF, Math.min(W - HERO_HALF, basket.x)); // 试玩修复 3：整只兜兜都留在屏幕里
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
  var COLORS = { star: PALETTE.star, mint: PALETTE.mint, dusk: PALETTE.dusk, gold: PALETTE.gold };
  var SEG_COLORS = ['#5ad2aa', '#ffb13d', '#ff6f61'];
  function draw() {
    var i;
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 2 * TUNE.shakePx, (Math.random() - 0.5) * 2 * TUNE.shakePx);
    if (artReady('bg')) ctx.drawImage(ART.bg, -10, -10, W + 20, H + 20); else { ctx.fillStyle = '#1f2460'; ctx.fillRect(-10, -10, W + 20, H + 20); }
    if (seg > 0) { ctx.fillStyle = seg === 1 ? 'rgba(255, 140, 60, 0.08)' : 'rgba(255, 80, 90, 0.12)'; ctx.fillRect(-10, -10, W + 20, H + 20); }
    for (i = 0; i < flashes.length; i++) { var f = flashes[i]; ctx.fillStyle = 'rgba(255, 90, 70,' + (f.t / 0.5) * 0.8 + ')'; ctx.fillRect(f.x - 30, H - 40, 60, 40); }
    for (i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (s.kind === 'gold') {
        ctx.strokeStyle = 'rgba(255, 210, 80, 0.5)'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.x, s.y - 60); ctx.lineTo(s.x, s.y - 14); ctx.stroke();
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 10, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255, 220, 90, 0.25)'; ctx.fill();
      }
      if (artReady(s.kind)) {
        var sz = s.r * 2.6;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.kind === 'rock' ? spin * 1.5 : Math.sin(spin * 3 + s.x) * 0.18);
        ctx.drawImage(ART[s.kind], -sz / 2, -sz / 2, sz, sz); ctx.restore();
      } else if (s.kind === 'rock') drawRock(s.x, s.y, s.r); else drawStar(s.x, s.y, s.r, COLORS[s.kind]);
    }
    for (i = 0; i < sparks.length; i++) drawStar(sparks[i].x, sparks[i].y, sparks[i].gold ? 5 : 4, (sparks[i].gold ? 'rgba(255, 207, 58,' : 'rgba(255, 228, 140,') + Math.min(1, sparks[i].t / 0.4) + ')');
    var sq = squash > 0 ? squash / 0.15 : 0;
    var bw = basket.w * (1 + 0.18 * sq), bh = basket.h * (1 - 0.3 * sq);
    var hk = heroMood === 'happy' ? 'heroHappy' : heroMood === 'oops' ? 'heroOops' : 'heroIdle';
    if (artReady(hk)) {
      // 兜兜头顶的口和原来篮子的上沿在同一高度，碰撞判定不变
      var hw = bw * 1.25, hh = hw * 100 / 140 * (1 - 0.22 * sq);
      ctx.drawImage(ART[hk], basket.x - hw / 2, basket.y + 2 - hh * 0.3, hw, hh);
    } else {
      ctx.fillStyle = mult() > 1 ? '#ffb13d' : '#ff8a3d';
      ctx.fillRect(basket.x - bw / 2, basket.y + (basket.h - bh), bw, bh);
    }
    ctx.textAlign = 'center'; ctx.font = 'bold 22px sans-serif';
    for (i = 0; i < pops.length; i++) { var p = pops[i]; var px = Math.max(70, Math.min(W - 70, p.x)); ctx.fillStyle = (p.bad ? 'rgba(255, 150, 130,' : p.gold ? 'rgba(255, 214, 80,' : 'rgba(255, 240, 180,') + Math.min(1, p.t / 0.3) + ')'; ctx.fillText(p.text, px, p.y); }
    ctx.restore();

    // 试玩修复 3：顶部信息栏垫一层底，星星从它下面出来，不再压住「机会」和倍数
    var hg = ctx.createLinearGradient(0, 0, 0, HUD_H);
    hg.addColorStop(0, 'rgba(18,20,52,0.96)'); hg.addColorStop(0.8, 'rgba(18,20,52,0.85)'); hg.addColorStop(1, 'rgba(18,20,52,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('分数 ' + score, 16, 34);
    ctx.textAlign = 'right';
    ctx.fillStyle = lives === 1 && state === 'playing' ? '#ff8a73' : '#fff';
    if (lifeFlash > 0 && Math.floor(lifeFlash * 8) % 2 === 0) ctx.fillStyle = '#ff5a46';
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
      if (streak >= 2) ctx.fillText('连续 ' + streak + ' 颗 · 每颗 ×' + (mult() * CURVE[seg].bonus), 16, 92); // 试玩修复 4：连击和冲刺倍数合成一个数
      if (lives === 1) { ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a73'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('最后 1 次机会！', W / 2, 122); }
      if (toasts.length && banner <= 0) {
        var tt = toasts[0], al2 = Math.min(1, tt.t / 0.3);
        ctx.font = 'bold 16px sans-serif'; var tw = ctx.measureText(tt.text).width + 32;
        ctx.fillStyle = 'rgba(15,17,45,' + 0.8 * al2 + ')';
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 140, tw, 34, 17); ctx.fill(); } else ctx.fillRect(W / 2 - tw / 2, 140, tw, 34);
        ctx.textAlign = 'center'; ctx.globalAlpha = al2; ctx.fillStyle = tt.color; ctx.fillText(tt.text, W / 2, 163); ctx.globalAlpha = 1;
      }
      if (banner > 0) {
        var al = Math.min(1, banner / 0.4);
        ctx.fillStyle = 'rgba(15,17,45,' + 0.88 * al + ')'; ctx.fillRect(0, H / 2 - 50, W, 84);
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
  $('heroImg').src = ART.heroHappy.src;
  renderStart();
  requestAnimationFrame(loop);

  window.__cs = {
    state: function () { return { state: state, score: score, lives: lives, elapsed: elapsed, seg: seg, streak: streak, maxStreak: maxStreak, caught: caught, gold: goldCaught, basketX: basket.x, basketY: basket.y, basketW: basket.w, storageOk: storageOk, audioCreated: !!actx, soundOn: soundOn, artLoaded: artLoaded, artTotal: artTotal, save: JSON.parse(JSON.stringify(save)), stars: stars.map(function (s) { return { x: s.x, y: s.y, rock: s.kind === 'rock', kind: s.kind }; }) }; },
    setX: function (x) { basket.x = x; },
    curve: CURVE
  };
})();
