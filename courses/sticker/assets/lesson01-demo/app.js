// 第 01 节示范：16 张表情改字、逐张下载、打包下载、导出 4×4 预览图
// 图片来自 stickers.img.js（data URI），本地图片直接画进 canvas 会被浏览器禁止导出
(function () {
  var IMG = window.STICKER_IMG || {};
  var KEY = "sticker-l1-captions-v1";
  var grid = document.getElementById("grid");
  var status = document.getElementById("status");
  var saveNote = document.getElementById("saveNote");
  var imgs = {}, canvases = {}, inputs = {};
  var texts = {};
  STICKERS.forEach(function (s) { texts[s.id] = s.text; });

  // ---- 存储：读写都包 try/catch，被禁也能用 ----
  var canSave = true;
  try {
    var raw = window.localStorage.getItem(KEY);
    if (raw) { var saved = JSON.parse(raw); Object.keys(saved).forEach(function (k) { if (k in texts && typeof saved[k] === "string") texts[k] = saved[k]; }); }
  } catch (e) { canSave = false; }
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(texts)); saveNote.textContent = "改的字已存在这台设备的浏览器里，刷新后还在。"; }
    catch (e) { canSave = false; saveNote.textContent = "浏览器禁止了本地存储：改的字这次能用、能导出，刷新后会恢复默认。"; }
  }
  if (!canSave) saveNote.textContent = "浏览器禁止了本地存储：改的字这次能用、能导出，刷新后会恢复默认。";

  function name(s, i) { return CHAR_NAME + "-" + (i < 9 ? "0" : "") + (i + 1) + "-" + (texts[s.id].trim() || s.label).replace(/[\\/:*?"<>|]/g, "") + ".png"; }
  function redraw(id) { StickerDraw.draw(canvases[id].getContext("2d"), imgs[id], texts[id]); }

  STICKERS.forEach(function (s, i) {
    var card = document.createElement("figure"); card.className = "st";
    var cv = document.createElement("canvas"); cv.width = cv.height = StickerDraw.size; cv.setAttribute("aria-label", s.label);
    var n = document.createElement("span"); n.className = "n"; n.textContent = (i + 1) + " · " + s.label;
    var row = document.createElement("div"); row.className = "row";
    var inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 8; inp.value = texts[s.id]; inp.setAttribute("aria-label", "第 " + (i + 1) + " 张的字");
    var dl = document.createElement("button"); dl.type = "button"; dl.className = "mini"; dl.textContent = "下载";
    row.appendChild(inp); row.appendChild(dl);
    card.appendChild(n); card.appendChild(cv); card.appendChild(row);
    grid.appendChild(card);
    canvases[s.id] = cv; inputs[s.id] = inp;
    inp.addEventListener("input", function () { texts[s.id] = inp.value; if (imgs[s.id]) redraw(s.id); save(); });
    dl.addEventListener("click", function () {
      cv.toBlob(function (b) { download(b, name(s, i)); status.textContent = "已下载第 " + (i + 1) + " 张：240 × 240 透明 PNG，" + Math.round(b.size / 1024 * 10) / 10 + " KB。"; }, "image/png");
    });
  });

  Promise.all(STICKERS.map(function (s) {
    return StickerDraw.loadImg(IMG[s.id] || ("img/" + s.id + ".png")).then(function (im) { imgs[s.id] = im; redraw(s.id); });
  })).then(function () { status.textContent = "16 张已就绪。改下面任意一句字，图会马上跟着变。"; document.body.setAttribute("data-ready", "1"); })
    .catch(function (e) { status.textContent = "有图片没加载上：" + e.message; });

  function download(blob, fname) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = fname;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function blobOf(cv) { return new Promise(function (r) { cv.toBlob(r, "image/png"); }); }

  // ---- 打包下载 16 张 ----
  document.getElementById("btnZip").addEventListener("click", function () {
    status.textContent = "正在打包……";
    Promise.all(STICKERS.map(function (s, i) {
      return blobOf(canvases[s.id]).then(function (b) { return b.arrayBuffer(); }).then(function (buf) { return { name: name(s, i), bytes: new Uint8Array(buf) }; });
    })).then(function (files) {
      var zip = MiniZip.make(files);
      download(zip, CHAR_NAME + "表情-16张-240.zip");
      var total = files.reduce(function (t, f) { return t + f.bytes.length; }, 0);
      status.textContent = "已打包 16 张 240 × 240 透明 PNG，合计 " + Math.round(total / 1024) + " KB（最大一张 " +
        Math.round(Math.max.apply(null, files.map(function (f) { return f.bytes.length; })) / 1024 * 10) / 10 + " KB）。";
      status.setAttribute("data-count", files.length);
    });
  });

  // ---- 4×4 预览拼图 ----
  document.getElementById("btnSheet").addEventListener("click", function () {
    var G = 20, T = 96, W = 240 * 4 + G * 5, H = T + 240 * 4 + G * 4 + 56;
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    ctx.fillStyle = "#FFF4D6"; ctx.fillRect(0, 0, W, H);
    var FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#6B4FA0"; ctx.font = "900 40px " + FONT; ctx.fillText(CHAR_NAME + " · 16 张表情", G + 4, 62);
    ctx.fillStyle = "#3FB59A"; ctx.fillRect(G + 4, 76, 90, 6);
    STICKERS.forEach(function (s, i) {
      var x = G + (i % 4) * (240 + G), y = T + Math.floor(i / 4) * (240 + G);
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, 240, 240, 18) : ctx.rect(x, y, 240, 240); ctx.fill();
      ctx.drawImage(canvases[s.id], x, y);
    });
    ctx.fillStyle = "#5A5068"; ctx.font = "500 20px " + FONT; ctx.textAlign = "center";
    ctx.fillText("原创虚构角色 · 图为 AI 生成的示范图 · 字由网页叠加", W / 2, H - 22);
    cv.toBlob(function (b) {
      download(b, CHAR_NAME + "表情-4x4预览.png");
      status.textContent = "已导出 4×4 预览图：" + W + " × " + H + " 像素，" + Math.round(b.size / 1024) + " KB。";
      status.setAttribute("data-sheet", W + "x" + H);
    }, "image/png");
  });

  // ---- 恢复默认字 ----
  document.getElementById("btnReset").addEventListener("click", function () {
    STICKERS.forEach(function (s) { texts[s.id] = s.text; inputs[s.id].value = s.text; if (imgs[s.id]) redraw(s.id); });
    save(); status.textContent = "已恢复 16 句默认的字。";
  });

  // ---- 背景：棋盘格 / 白 / 深色（看白边） ----
  Array.prototype.forEach.call(document.querySelectorAll("input[name=bg]"), function (r) {
    r.addEventListener("change", function () { grid.setAttribute("data-bg", r.value); });
  });
})();
