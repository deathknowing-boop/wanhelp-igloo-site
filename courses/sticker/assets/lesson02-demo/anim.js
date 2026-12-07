// 第 02 节示范：4 张小动图。每张 2–4 帧：要么同一张图用代码挪一挪（位移、缩放、抖动），要么换成同角色的变体图
// 帧里的图来自 anim.img.js（data URI）；字是网页叠的，改字不重出图；导出用 gifenc.js（本课自己写的 GIF 编码器）
var ANIMS = [
  { id: "a1", text: "好耶", how: "代码：上下弹跳",
    frames: [{ img: "s01", scale: 0.9 }, { img: "s01", dy: -10, sy: 1.03, scale: 0.9 }, { img: "s01", dy: -16, scale: 0.9 }, { img: "s01", dy: -4, sy: 0.96, scale: 0.9 }],  // 缩到 0.9，跳起来头顶不出框
    delays: [10, 8, 8, 10] },
  { id: "a2", text: "哼！", how: "代码：左右抖动",
    frames: [{ img: "s06", dx: -5, rot: -3 }, { img: "s06", dx: 5, rot: 3 }, { img: "s06", dx: -3, rot: -2 }, { img: "s06", dx: 3, rot: 2 }],
    delays: [6, 6, 6, 6] },
  { id: "a3", text: "拜拜", how: "变体：挥手",
    frames: [{ img: "s16", rot: -2 }, { img: "v16", rot: 3 }],  // 两张手的角度只差一点，再让身子跟着左右歪 2–3 度
    delays: [30, 30] },
  { id: "a4", text: "困了", how: "变体＋代码：打盹",
    frames: [{ img: "s08" }, { img: "v08" }, { img: "v08", dy: 4, sy: 0.97 }],
    delays: [60, 40, 70] }
];
var GIF_LIMIT_KB = 500; // 我们自己定的上限；各平台的动图规格不一样，以平台官方页为准

(function () {
  var IMG = window.ANIM_IMG || {};
  var KEY = "sticker-l2-captions-v1";
  var list = document.getElementById("list");
  var status = document.getElementById("status");
  var saveNote = document.getElementById("saveNote");
  var imgs = {}, cards = {};
  var texts = {};
  ANIMS.forEach(function (a) { texts[a.id] = a.text; });
  try {
    var raw = window.localStorage.getItem(KEY);
    if (raw) { var s = JSON.parse(raw); Object.keys(s).forEach(function (k) { if (k in texts && typeof s[k] === "string") texts[k] = s[k]; }); }
  } catch (e) { saveNote.textContent = "浏览器禁止了本地存储：改的字这次能用、能导出，刷新后会恢复默认。"; }
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(texts)); saveNote.textContent = "改的字已存在这台设备的浏览器里，刷新后还在。"; }
    catch (e) { saveNote.textContent = "浏览器禁止了本地存储：改的字这次能用、能导出，刷新后会恢复默认。"; }
  }
  function matte() { var r = document.querySelector("input[name=bg]:checked"); return r && r.value === "white" ? [255, 255, 255] : null; }

  function drawFrame(ctx, a, f) {
    var fr = a.frames[f];
    StickerDraw.draw(ctx, imgs[fr.img], texts[a.id], fr);
  }

  ANIMS.forEach(function (a, i) {
    var card = document.createElement("figure"); card.className = "st";
    var head = document.createElement("span"); head.className = "n";
    var sum = a.delays.reduce(function (t, d) { return t + d; }, 0);
    head.textContent = (i + 1) + " · " + a.how + " · " + a.frames.length + " 帧 · 一圈 " + (sum / 100).toFixed(1) + " 秒";
    var cv = document.createElement("canvas"); cv.width = cv.height = 240;
    var row = document.createElement("div"); row.className = "row";
    var inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 8; inp.value = texts[a.id]; inp.setAttribute("aria-label", "第 " + (i + 1) + " 张动图的字");
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "mini"; btn.textContent = "导出 GIF";
    var out = document.createElement("span"); out.className = "kb";
    row.appendChild(inp); row.appendChild(btn);
    card.appendChild(head); card.appendChild(cv); card.appendChild(row); card.appendChild(out);
    list.appendChild(card);
    cards[a.id] = { cv: cv, out: out, f: 0, t: 0 };
    inp.addEventListener("input", function () { texts[a.id] = inp.value; save(); });
    btn.addEventListener("click", function () { exportOne(a, i, true); });
  });

  function encode(a) {
    var cv = document.createElement("canvas"); cv.width = cv.height = 240;
    var ctx = cv.getContext("2d", { willReadFrequently: true });
    var frames = a.frames.map(function (_, f) { drawFrame(ctx, a, f); return ctx.getImageData(0, 0, 240, 240).data.slice(); });
    var m = matte();
    return GifEnc.encode(frames, 240, 240, { delays: a.delays, loop: 0, matte: m, edge: [255, 255, 255] });
  }
  function fname(a, i) { return "芋圆动图-" + (i + 1) + "-" + (texts[a.id].trim() || a.id).replace(/[\\/:*?"<>|]/g, "") + ".gif"; }
  function exportOne(a, i, dl) {
    var bytes = encode(a);
    var kb = Math.round(bytes.length / 1024 * 10) / 10;
    var ok = kb <= GIF_LIMIT_KB;
    cards[a.id].out.textContent = "240 × 240 · " + a.frames.length + " 帧 · " + kb + " KB" + (ok ? "（在 " + GIF_LIMIT_KB + " KB 内）" : "（超过 " + GIF_LIMIT_KB + " KB，减帧或换白底）");
    cards[a.id].out.className = "kb " + (ok ? "ok" : "over");
    cards[a.id].out.setAttribute("data-bytes", bytes.length);
    if (dl) download(new Blob([bytes], { type: "image/gif" }), fname(a, i));
    status.textContent = "已导出第 " + (i + 1) + " 张：" + kb + " KB。";
    return { name: fname(a, i), bytes: bytes };
  }
  function download(blob, n) {
    var el = document.createElement("a"); el.href = URL.createObjectURL(blob); el.download = n;
    document.body.appendChild(el); el.click(); el.remove();
    setTimeout(function () { URL.revokeObjectURL(el.href); }, 4000);
  }
  document.getElementById("btnAll").addEventListener("click", function () {
    var files = ANIMS.map(function (a, i) { return exportOne(a, i, false); });
    download(MiniZip.make(files), "芋圆动图-4张.zip");
    var total = files.reduce(function (t, f) { return t + f.bytes.length; }, 0);
    status.textContent = "已打包 4 张 GIF，合计 " + Math.round(total / 1024) + " KB。";
    status.setAttribute("data-count", files.length);
  });

  // ---- 预览播放：按每帧的停留时间轮播 ----
  var ids = {};
  ANIMS.forEach(function (a) { a.frames.forEach(function (f) { ids[f.img] = 1; }); });
  Promise.all(Object.keys(ids).map(function (k) {
    return StickerDraw.loadImg(IMG[k] || ("img/" + k + ".png")).then(function (im) { imgs[k] = im; });
  })).then(function () {
    var last = performance.now();
    function tick(now) {
      var dt = now - last; last = now;
      ANIMS.forEach(function (a) {
        var c = cards[a.id]; c.t += dt;
        while (c.t >= a.delays[c.f] * 10) { c.t -= a.delays[c.f] * 10; c.f = (c.f + 1) % a.frames.length; }
        drawFrame(c.cv.getContext("2d"), a, c.f);
      });
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    status.textContent = "4 张动图在播放。改字后点「导出 GIF」。";
    document.body.setAttribute("data-ready", "1");
  }).catch(function (e) { status.textContent = "有图片没加载上：" + e.message; });

  Array.prototype.forEach.call(document.querySelectorAll("input[name=bg]"), function (r) {
    r.addEventListener("change", function () { list.setAttribute("data-bg", r.value === "white" ? "white" : "check"); status.textContent = r.value === "white" ? "导出改成白底：不留透明，边缘最干净。" : "导出改成透明底：边缘会有一圈锯齿，深色聊天背景下更明显。"; });
  });
})();
