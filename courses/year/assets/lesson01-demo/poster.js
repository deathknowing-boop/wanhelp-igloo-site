// 1080 宽年度回顾长图的 canvas 排版：标题、12 格（插画＋月份＋一件事＋一句感受＋一个数字）、结尾一句
// 字和数字全部由这里画；插画里没有字。drawPoster(canvas, data, imgs) → { height, overflow: [月份…], cells: [...] }
(function () {
  var W = 1080, PAD = 64, GAP = 32, COLW = (W - PAD * 2 - GAP) / 2; // 460
  var IMG_H = 400, TXT_H = 236, CELL_H = IMG_H + TXT_H;
  var HEAD_H = 392, FOOT_H = 300;
  var FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  var C = { paper: "#FAF7F0", card: "#FFFFFF", navy: "#1F2A44", muted: "#5B6172", light: "#9A9DA8", gold: "#C9A227", goldInk: "#9C7A12", rose: "#E8A9A0", roseInk: "#B5655A", line: "#ECE5D6" };
  var ROWS = 6;
  var H = HEAD_H + ROWS * CELL_H + (ROWS - 1) * GAP + FOOT_H;

  function font(size, weight) { return (weight || 400) + " " + size + "px " + FONT; }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // 中文按字断行，英文数字整词；行首不放标点
  function wrap(ctx, text, maxW) {
    var tokens = String(text).match(/[A-Za-z0-9.,]+|\s+|./g) || [];
    var lines = [], cur = "";
    tokens.forEach(function (t) {
      var next = cur + t;
      if (ctx.measureText(next).width > maxW && cur.trim()) {
        if (/^[，。、；：！？）」]/.test(t)) { lines.push(next); cur = ""; return; }
        lines.push(cur); cur = t.replace(/^\s+/, "");
      } else cur = next;
    });
    if (cur.trim()) lines.push(cur);
    return lines;
  }
  // 在 maxLines 行内放下，字号从 big 往 small 缩；放不下返回 fit=false
  function fit(ctx, text, maxW, big, small, weight, maxLines) {
    for (var s = big; s >= small; s--) {
      ctx.font = font(s, weight);
      var L = wrap(ctx, text, maxW);
      if (L.length <= maxLines) return { size: s, lines: L, fit: true };
    }
    ctx.font = font(small, weight);
    return { size: small, lines: wrap(ctx, text, maxW).slice(0, maxLines), fit: false };
  }
  function cover(ctx, img, x, y, w, h) {
    var iw = img.naturalWidth, ih = img.naturalHeight, r = Math.max(w / iw, h / ih);
    var sw = w / r, sh = h / r;
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  }

  window.POSTER_SIZE = { w: W, h: H };
  window.drawPoster = function (canvas, d, imgs) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    var over = [], cells = [];

    // ---- 标题区 ----
    ctx.fillStyle = C.goldInk; ctx.font = font(26, 800);
    ctx.fillText(String(d.year || "") + " · 年度回顾", PAD, 104);
    var t = fit(ctx, d.title || "", W - PAD * 2, 96, 56, 900, 1);
    ctx.fillStyle = C.navy; ctx.font = font(t.size, 900); ctx.fillText(t.lines[0] || "", PAD, 214);
    if (!t.fit) over.push("标题");
    var s = fit(ctx, d.subtitle || "", W - PAD * 2 - 120, 38, 26, 600, 1);
    ctx.fillStyle = C.roseInk; ctx.font = font(s.size, 600); ctx.fillText(s.lines[0] || "", PAD, 280);
    if (!s.fit) over.push("副标题");
    // 12 个小圆点 = 12 个月
    for (var k = 0; k < 12; k++) { ctx.fillStyle = k % 2 ? C.rose : C.gold; ctx.beginPath(); ctx.arc(PAD + 9 + k * 30, 330, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = C.line; ctx.fillRect(PAD + 380, 329, W - PAD * 2 - 380, 3);

    // ---- 12 格 ----
    d.months.forEach(function (mo, i) {
      var col = i % 2, row = Math.floor(i / 2);
      var x = PAD + col * (COLW + GAP), y = HEAD_H + row * (CELL_H + GAP);
      ctx.save();
      ctx.shadowColor = "rgba(31,42,68,0.08)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
      ctx.fillStyle = C.card; rr(ctx, x, y, COLW, CELL_H, 26); ctx.fill();
      ctx.restore();
      ctx.save(); rr(ctx, x, y, COLW, CELL_H, 26); ctx.clip();
      var im = imgs[mo.img];
      if (im && im.complete && im.naturalWidth) cover(ctx, im, x, y, COLW, IMG_H);
      else { ctx.fillStyle = "#EEE8DA"; ctx.fillRect(x, y, COLW, IMG_H); }
      ctx.restore();
      // 月份角标
      ctx.fillStyle = C.navy; rr(ctx, x + 18, y + 18, 92, 46, 23); ctx.fill();
      ctx.fillStyle = "#FFFFFF"; ctx.font = font(24, 800); ctx.textAlign = "center";
      ctx.fillText(String(mo.m).padStart(2, "0") + " 月", x + 64, y + 50);
      ctx.textAlign = "left";
      // 数字 + 单位（右上）
      var tx = x + 26, tw = COLW - 52, ty = y + IMG_H;
      var num = String(mo.num == null ? "" : mo.num), unit = String(mo.unit || "");
      var ns = 58, us = 24;
      ctx.font = font(ns, 900); var nw = ctx.measureText(num).width;
      ctx.font = font(us, 700); var uw = ctx.measureText(unit).width;
      while (nw + uw + 8 > tw && ns > 30) { ns -= 2; us = Math.max(18, us - 1); ctx.font = font(ns, 900); nw = ctx.measureText(num).width; ctx.font = font(us, 700); uw = ctx.measureText(unit).width; }
      if (nw + uw + 8 > tw) over.push(mo.m + " 月数字");
      ctx.fillStyle = C.roseInk; ctx.font = font(ns, 900); ctx.fillText(num, tx, ty + 74);
      ctx.fillStyle = C.muted; ctx.font = font(us, 700); ctx.fillText(unit, tx + nw + 8, ty + 74);
      // 一件事（最多 2 行）
      var e = fit(ctx, mo.event || "", tw, 32, 22, 800, 1);
      if (!e.fit) e = fit(ctx, mo.event || "", tw, 28, 20, 800, 2);
      ctx.fillStyle = C.navy; ctx.font = font(e.size, 800);
      var ey = ty + 74 + 50;
      e.lines.forEach(function (ln, j) { ctx.fillText(ln, tx, ey + j * Math.round(e.size * 1.3)); });
      var used = ey + (e.lines.length - 1) * Math.round(e.size * 1.3);
      // 一句感受（最多 2 行，引号包住）
      var room = (y + CELL_H - 22) - (used + 14);
      var fl = room >= 60 ? 2 : 1;
      var f = fit(ctx, "「" + (mo.feel || "") + "」", tw, 25, 18, 400, fl);
      ctx.fillStyle = C.muted; ctx.font = font(f.size, 400);
      var fy = used + 14 + Math.round(f.size * 1.2);
      f.lines.forEach(function (ln, j) { ctx.fillText(ln, tx - 6, fy + j * Math.round(f.size * 1.4)); });
      var bottom = fy + (f.lines.length - 1) * Math.round(f.size * 1.4);
      if (!e.fit || !f.fit || bottom > y + CELL_H - 14) over.push(mo.m + " 月");
      cells.push({ m: mo.m, x: x, y: y, w: COLW, h: CELL_H, imgH: IMG_H, eventSize: e.size, feelSize: f.size });
    });

    // ---- 结尾一句 ----
    var fy0 = HEAD_H + ROWS * CELL_H + (ROWS - 1) * GAP;
    ctx.fillStyle = C.gold; ctx.fillRect(W / 2 - 40, fy0 + 78, 80, 4);
    var en = fit(ctx, d.ending || "", W - PAD * 2, 42, 26, 800, 2);
    ctx.fillStyle = C.navy; ctx.font = font(en.size, 800); ctx.textAlign = "center";
    en.lines.forEach(function (ln, j) { ctx.fillText(ln, W / 2, fy0 + 150 + j * Math.round(en.size * 1.4)); });
    if (!en.fit) over.push("结尾");
    ctx.fillStyle = C.light; ctx.font = font(20, 500);
    ctx.fillText("插画为 AI 生成 · 字和数字是自己记的", W / 2, H - 52);
    ctx.textAlign = "left";
    return { height: H, overflow: over, cells: cells };
  };
})();
