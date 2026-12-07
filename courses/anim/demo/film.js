// 30 秒片的画面代码（第 4 节）：读 char.js 的角色卡 + beats.js 的拍点表，画面只由时间 t 决定。
// 网址参数：?render=1 导出模式（不显示控件）  ?ss=2 画两倍大（4K 母版）  ?bad=1 故意埋 5 个错，演示体检能不能抓到
(function () {
  const CHAR = window.CHAR, B = window.BEATS, rb = window.drawRiceBall;
  if (!CHAR || !B || !rb) throw new Error('先引入 char.js 和 beats.js，再引入 film.js');
  const q = new URLSearchParams(location.search);
  const SS = Math.max(1, Math.min(2, Number(q.get('ss')) || 1));
  const BAD = q.get('bad') === '1';
  const W = 1080, H = 1920, FPS = B.fps, GROUND = 1460;
  const SAFE_TOP = 180, SAFE_BOTTOM = H - 320;                   // 竖屏平台 UI 会盖住的上下两条
  const BAN_WORDS = ['测试违禁词'];                               // 换成你的：品牌名、别人角色的名字……
  const BAN_RE = /[¥￥$]\s*\d|\d+\s*(元|块|万)/;                  // 画面里不许出现金额
  window.META = { fps: FPS, duration: B.duration, width: W * SS, height: H * SS, bpm: B.bpm, ss: SS };

  const cv = document.getElementById('c');
  cv.width = W * SS; cv.height = H * SS;
  const g = cv.getContext('2d');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const seg = (t, a, b) => ease((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // ---------- 从拍点表拼出时间线 ----------
  const E = B.events, find = ev => E.find(e => e.ev === ev);
  const jumps = [];
  E.forEach((e, i) => {
    if (e.ev !== 'jump') return;
    const land = E.slice(i + 1).find(x => x.ev === 'land');
    const crouch = E.slice(0, i).reverse().find(x => x.ev === 'crouch');
    jumps.push({ t0: e.t, t1: land.t, h: e.h || 500, crouch: crouch ? crouch.t : e.t - 0.3 });
  });
  const grab = find('grab'), glow = find('glow'), bye = find('bye'), look = find('look'), twinkle = find('twinkle');
  const bigJump = jumps.find(j => grab && grab.t >= j.t0 && grab.t <= j.t1) || jumps[jumps.length - 1];
  const subs = [];
  E.forEach((e, i) => {
    if (!e.line || e.line === '-') return;
    const nxt = E.slice(i + 1).find(x => x.line);
    subs.push({ t: e.t, stop: nxt ? nxt.t : B.duration + 1, text: e.line });
  });
  if (BAD) { subs[1].y = 1700; subs.push({ t: 25, stop: 27, text: '测试违禁词' }); }  // 坏例子 ②③：字幕出安全区、违禁词

  // 音效点：画面里发生了什么，就在那一帧登记一个 cue（导出给 sfx.mjs）
  window.CUES = E.filter(e => e.sfx).map(e => ({ t: e.t, frame: e.frame, type: e.sfx }));
  if (BAD) window.CUES.push({ t: 5.01, frame: 150.3, type: 'pop' });              // 坏例子 ④：不在整帧上

  const STARS = (() => { const r = rng(7); return Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * 1000, s: 2 + r() * 4, p: r() * 6.28 })); })();
  const HILLS = (() => { const r = rng(11); return Array.from({ length: 6 }, (_, i) => ({ x: i * 220 - 60 + r() * 60, r: 160 + r() * 140 })); })();

  function heroY(t) {
    for (const j of jumps) if (t >= j.t0 && t < j.t1) { const p = (t - j.t0) / (j.t1 - j.t0); return GROUND - j.h * 4 * p * (1 - p); }
    return GROUND;
  }

  // 所有画到画面上的字都走这里：顺便记下位置和内容，给体检用
  let drawn = [];
  function text(str, x, y, size, alpha, k) {
    if (alpha <= 0) return;
    g.save(); g.globalAlpha = alpha;
    g.font = `900 ${size}px "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`;
    g.textAlign = 'center'; g.lineJoin = 'round';
    g.translate(x, y); g.scale(k, k);
    g.lineWidth = 16; g.strokeStyle = CHAR.line; g.strokeText(str, 0, 0);
    g.fillStyle = '#FFFFFF'; g.fillText(str, 0, 0);
    const m = g.measureText(str);
    g.restore();
    drawn.push({ str, top: y - m.actualBoundingBoxAscent, bottom: y + m.actualBoundingBoxDescent });
  }

  function sky(t) {
    const k = seg(t, 0, B.duration);
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, `hsl(${232 + 12 * k}, 55%, ${25 - 10 * k}%)`);
    grd.addColorStop(1, `hsl(${282 + 18 * k}, 45%, ${46 - 14 * k}%)`);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    for (const s of STARS) { g.fillStyle = `rgba(255,255,240,${0.35 + 0.35 * Math.sin(t * 2 + s.p)})`; g.fillRect(s.x, s.y, s.s, s.s); }
    g.fillStyle = '#3A2D55';
    for (const h of HILLS) { g.beginPath(); g.arc(h.x, GROUND + 40, h.r, Math.PI, 0); g.fill(); }
    g.fillStyle = '#2A2140'; g.fillRect(0, GROUND, W, H - GROUND);
    // 地上一排小灯，每一拍亮一个：拍子看得见
    const beat = Math.floor(t / B.beat + 1e-6);
    for (let i = 0; i < 8; i++) {
      const on = beat % 8 === i ? 1 - ((t / B.beat) % 1) : 0;
      g.fillStyle = `rgba(255,214,110,${0.18 + 0.8 * on})`;
      g.beginPath(); g.arc(150 + i * 111, GROUND + 150, 14 + 8 * on, 0, 6.283); g.fill();
    }
  }

  function bigStar(x, y, r, a, flash) {
    g.save(); g.globalAlpha = a; g.translate(x, y);
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, r * (3 + 2 * flash));
    halo.addColorStop(0, 'rgba(255,230,120,0.6)'); halo.addColorStop(1, 'rgba(255,230,120,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(0, 0, r * (3 + 2 * flash), 0, 6.283); g.fill();
    g.fillStyle = '#FFE27A'; g.strokeStyle = CHAR.line; g.lineWidth = 6; g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, an = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(rr * Math.cos(an), rr * Math.sin(an)); }
    g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  let probe = {};
  window.renderFrame = function (t) {
    drawn = [];
    g.setTransform(SS, 0, 0, SS, 0, 0);                          // 4K：坐标不变，整体画两倍大
    g.globalAlpha = 1;
    sky(t);
    const y = heroY(t);
    let sq = 0;
    for (const j of jumps) {
      if (t >= j.crouch && t < j.t0) sq += 0.2 * seg(t, j.crouch, j.t0 - 0.1);   // 起跳前下蹲
      sq += 0.22 * Math.max(0, 1 - Math.abs(t - j.t1) / 0.15);                    // 落地压扁
    }
    const hasStar = grab && t >= grab.t;
    // 每次跳都伸手去够；大跳那次摘到后手一直举着，直到星星变成小灯
    let arm = seg(t, bigJump.t0, grab ? grab.t : bigJump.t1) * (glow ? 1 - seg(t, glow.t, glow.t + 0.6) : 1);
    for (const j of jumps) if (j !== bigJump && t >= j.t0 && t < j.t1) { const p = (t - j.t0) / (j.t1 - j.t0); arm = Math.max(arm, Math.sin(p * Math.PI)); }
    const lk = look ? 1 - seg(t, jumps[0] ? jumps[0].crouch - 0.3 : 3, jumps[0] ? jumps[0].crouch : 3.3) : 0;
    const blink = [2.6, 7.2, 11.0, 19.4, 24.8, 28.4].some(b => t > b && t < b + 0.1);
    const smile = grab ? seg(t, grab.t, grab.t + 0.3) : 0;
    const waveUp = bye ? seg(t, bye.t, bye.t + 0.4) : 0, wave = bye ? clamp((t - bye.t - 0.4) / 2.4, 0, 1) : 0;

    // 星星：挂在大跳最高点手能够到的地方；摘到后跟着手走；glow 之后变成头顶的小灯
    const s = CHAR.size;
    let sx = W / 2 + 120 * s, sy = GROUND - bigJump.h - 400 * s, sr = 50;
    if (hasStar) { sy = y - 400 * s; }
    if (glow && t >= glow.t) { const k = seg(t, glow.t, glow.t + 0.8); sx = lerp(sx, W / 2, k); sy = lerp(sy, y - 330 * s - 130, k); sr = lerp(50, 38, k); }
    if (BAD && t > 7.3 && t < 7.5) sx = NaN;                     // 坏例子 ①：星星坐标变 NaN，canvas 不报错、星星直接消失
    const flash = twinkle ? Math.max(0, 1 - Math.abs(t - twinkle.t) / 0.3) : 0;

    const shadowK = (GROUND - y) / 1000;
    g.fillStyle = `rgba(0,0,0,${0.28 * (1 - 0.6 * shadowK)})`;
    g.beginPath(); g.ellipse(W / 2, GROUND + 12, 220 * (1 - 0.4 * shadowK), 32, 0, 0, 6.283); g.fill();
    rb(g, W / 2, y, { sq, blink, arm, smile, look: lk, waveUp, wave });
    bigStar(sx, sy + (hasStar ? 0 : 6 * Math.sin(t * 3)), sr, 1, flash);
    if (BAD && t > 20 && t < 21) { g.fillStyle = '#fff'; g.fillRect(Math.random() * W, 300, 6, 6); }  // 坏例子 ⑤：用了 Math.random，两次画面不一样

    for (const sub of subs) {
      const a = seg(t, sub.t, sub.t + 0.25) * (1 - seg(t, sub.stop - 0.3, sub.stop));
      const k = 0.8 + 0.2 * seg(t, sub.t, sub.t + 0.2) + 0.06 * Math.sin(clamp((t - sub.t) / 0.35, 0, 1) * Math.PI);
      text(sub.text, W / 2, sub.y || 480, 84, a, k);
    }
    probe = { heroY: y, starX: sx, starY: sy };
  };

  // ---------- 渲染前体检：每一帧都跑一遍，不截图 ----------
  function hashFrame() {
    const d = g.getImageData(0, 0, cv.width, cv.height).data;
    let h = 2166136261;
    for (let i = 0; i < d.length; i += 97) h = Math.imul(h ^ d[i], 16777619);
    return h >>> 0;
  }
  function fontOK() {
    // 中文字每个字都一样宽，比不出来；拿英文和数字比：装了的字体和兜底等宽字体宽度不同
    const probeText = 'mmwwii0123 Hello', mono = '84px monospace';
    g.font = mono; const base = g.measureText(probeText).width;
    return ['PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC'].some(f => { g.font = `84px "${f}", monospace`; return g.measureText(probeText).width !== base; });
  }
  // 体检只在有人要结果时才跑（导出脚本的第一个 Chrome、或者预览页面）；分段渲染的 worker 不跑
  let readyP = null;
  Object.defineProperty(window, 'ready', { get: () => readyP || (readyP = check()) });
  async function check() {
    await document.fonts.ready;
    // 系统字体是第一次用到时才加载的：先把每句字幕画一遍，等一下，再开始体检。
    // 不等的话，第一次画出来是兜底字体，第二次才是正式字体（我们自己测的时候就撞上了）
    let last = -1;
    for (let i = 0; i < 30; i++) {                               // 最多等 3 秒：连续两次画出来一样，才算字体到位
      for (const sub of subs) window.renderFrame(sub.t + 0.3);
      const h = hashFrame();
      if (h === last) break;
      last = h; await new Promise(r => setTimeout(r, 100));
    }
    const t0 = performance.now();
    const redline = [], warn = [], hits = new Map();
    const hit = (key, t, msg) => { const h = hits.get(key); if (h) h.b = t; else hits.set(key, { a: t, b: t, msg }); };
    if (!fontOK()) warn.push('字体：系统里没有找到 PingFang SC / Microsoft YaHei / Noto Sans CJK SC，中文会用兜底字体');
    const N = Math.round(B.duration * FPS);
    for (let f = 0; f < N; f++) {
      const t = f / FPS;
      try { window.renderFrame(t); } catch (e) { hit('报错' + e.message, t, '报错：' + e.message); continue; }
      for (const [k, v] of Object.entries(probe)) if (!Number.isFinite(v)) hit('NaN' + k, t, `NaN 坐标：${k} 不是数字（画面上不报错，东西直接消失）`);
      for (const d of drawn) {
        if (d.top < SAFE_TOP || d.bottom > SAFE_BOTTOM) hit('安全区' + d.str, t, `安全区：「${d.str}」压到了上 ${SAFE_TOP} / 下 320 像素`);
        if (BAN_RE.test(d.str) || BAN_WORDS.some(w => d.str.includes(w))) hit('违禁' + d.str, t, `红线词：画面上出现「${d.str}」`);
      }
    }
    for (const h of hits.values()) redline.push(`第 ${h.a.toFixed(2)}${h.b > h.a ? '–' + h.b.toFixed(2) : ''} 秒 ${h.msg}`);
    // 第 0 帧不能是黑屏：抽 100 个点算平均亮度
    window.renderFrame(0);
    const img = g.getImageData(0, 0, cv.width, cv.height).data;
    let lum = 0;
    for (let i = 0; i < 100; i++) { const p = (Math.floor(i / 10) * (cv.height / 10) * cv.width + (i % 10) * (cv.width / 10)) * 4; lum += (img[p] + img[p + 1] + img[p + 2]) / 3; }
    if (lum / 100 < 12) redline.push('第 0 帧几乎是黑的：平台取封面、观众第一眼都会是黑屏');
    // 同一秒画两次必须一模一样（抓 Math.random / Date）
    for (const t of [3, 20.5, B.duration - 1]) {
      window.renderFrame(t); const a = hashFrame(); window.renderFrame(t / 3); window.renderFrame(t); const b = hashFrame();
      if (a !== b) redline.push(`不可复现：第 ${t} 秒画两次结果不一样，代码里搜 Math.random 和 Date`);
    }
    // 音效点都在整帧上
    for (const c of window.CUES) if (Math.abs(c.t * FPS - Math.round(c.t * FPS)) > 0.02) redline.push(`音效点「${c.type}」在 ${c.t} 秒，不在整帧上（会和画面差半帧）`);
    // 高潮后 2 拍内不上新字幕
    const peak = E.find(e => e.mark === '高潮');
    if (peak) { const nx = subs.find(s => s.t > peak.t); if (nx && nx.t - peak.t < 2 * B.beat - 1e-6) redline.push(`高潮后只隔 ${((nx.t - peak.t) / B.beat).toFixed(1)} 拍就上字幕「${nx.text}」，至少留 2 拍`); }
    else warn.push('拍点表里没有标「高潮」');
    if (subs[0] && subs[0].t > 3) warn.push('前 3 秒没有字幕钩子');
    window.renderFrame(0);
    return { ok: redline.length === 0, frames: N, ms: Math.round(performance.now() - t0), redline, warn, cues: window.CUES.length };
  }

  // ---------- 预览控件；导出时（?render=1）不运行 ----------
  if (q.get('render') === '1') { document.body.className = 'render'; return; }
  document.body.className = 'preview';
  const slider = document.getElementById('time'), label = document.getElementById('label'), report = document.getElementById('report');
  slider.max = String(B.duration);
  let playing = false, start = 0;
  const show = t => { window.renderFrame(t); slider.value = String(t); label.textContent = t.toFixed(2) + ' s · 第 ' + Math.floor(t / B.beat + 1e-6) + ' 拍'; };
  slider.addEventListener('input', () => { playing = false; show(+slider.value); });
  document.getElementById('play').addEventListener('click', () => {
    playing = !playing;
    start = performance.now() - (+slider.value) * 1000;
    const tick = now => { if (!playing) return; show(((now - start) / 1000) % B.duration); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  window.ready.then(r => {
    report.textContent = (r.ok ? '体检通过' : '体检没通过') + `：${r.frames} 帧，用时 ${r.ms} ms，红线 ${r.redline.length} 条，提醒 ${r.warn.length} 条`
      + (r.redline.length || r.warn.length ? '\n' + r.redline.map(x => '红线 · ' + x).concat(r.warn.map(x => '提醒 · ' + x)).join('\n') : '');
    show(0);
  });
})();
