// 一张 3:4 菜谱卡的 canvas 排版：上半张插画，下半张菜名、食材、步骤。字全部由这里画，插画里没有字。
// drawCard(canvas, recipe, image, steps) —— canvas 固定 900 × 1200
(function () {
  var W = 900, H = 1200;
  var FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  var C = { paper: "#FBF6EE", ink: "#2E2622", muted: "#6A5F56", red: "#D9503F", olive: "#6E8B3D", line: "#E8DCCB" };

  function font(size, weight) { return (weight || 400) + " " + size + "px " + FONT; }

  // 中文按字断行，英文数字尽量整词不拆
  function wrap(ctx, text, maxW) {
    var tokens = text.match(/[A-Za-z0-9.]+|\s+|./g) || [];
    var lines = [], cur = "";
    tokens.forEach(function (t) {
      var next = cur + t;
      if (ctx.measureText(next).width > maxW && cur.trim()) {
        // 行首不放标点
        if (/^[，。、；：！？）」]/.test(t)) { next = cur + t; lines.push(next); cur = ""; return; }
        lines.push(cur); cur = t.replace(/^\s+/, "");
      } else cur = next;
    });
    if (cur.trim()) lines.push(cur);
    return lines;
  }

  function fmtQty(q) { return (Math.round(q * 100) / 100).toString(); }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function layoutSteps(ctx, steps, size, maxW) {
    ctx.font = font(size, 400);
    var blocks = steps.map(function (s) { return wrap(ctx, s, maxW); });
    var lh = Math.round(size * 1.45), gap = Math.round(size * 0.5);
    var h = 0;
    blocks.forEach(function (b) { h += b.length * lh + gap; });
    return { blocks: blocks, lh: lh, gap: gap, h: h - gap };
  }

  window.drawCard = function (canvas, r, img, steps, index) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    // 插画：3:2，铺满上方
    if (img && img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, W, 600);
    // 编号
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(64, 62, 32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = font(28, 800); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1).padStart(2, "0"), 64, 63);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    // 菜名 + 份数时间
    ctx.fillStyle = C.ink; ctx.font = font(58, 900); ctx.fillText(r.name, 48, 676);
    var meta = r.serves + " 人份 · " + r.minutes + " 分钟";
    ctx.font = font(26, 600);
    var mw = ctx.measureText(meta).width;
    ctx.fillStyle = "#F6E3DF"; roundRect(ctx, W - 48 - mw - 32, 632, mw + 32, 50, 25); ctx.fill();
    ctx.fillStyle = C.red; ctx.fillText(meta, W - 48 - mw - 16, 666);
    ctx.fillStyle = C.line; ctx.fillRect(48, 704, W - 96, 3);

    // 左栏：食材
    var top = 750, bottom = 1128, lx = 48, lw = 270, rx = 352, rw = W - 48 - rx;
    ctx.fillStyle = C.olive; ctx.font = font(26, 800); ctx.fillText("食材", lx, top);
    ctx.fillText("步骤", rx, top);
    var n = r.ingredients.length;
    var isz = n > 8 ? 22 : 25, ilh = Math.min(42, Math.floor((bottom - top - 24) / n));
    r.ingredients.forEach(function (it, i) {
      var y = top + 44 + i * ilh;
      ctx.font = font(isz, 500); ctx.fillStyle = C.ink; ctx.fillText(it.name, lx, y);
      var q = fmtQty(it.qty) + " " + it.unit;
      ctx.font = font(isz, 700); ctx.fillStyle = C.muted;
      ctx.fillText(q, lx + lw - ctx.measureText(q).width, y);
      ctx.fillStyle = C.line; ctx.fillRect(lx, y + 12, lw, 1);
    });
    ctx.fillStyle = C.line; ctx.fillRect(rx - 18, top - 26, 2, bottom - top + 20);

    // 右栏：步骤，放不下就缩字
    var avail = bottom - (top + 22), size = 29, L;
    for (; size >= 16; size--) { L = layoutSteps(ctx, steps, size, rw - 44); if (L.h <= avail) break; }
    var y = top + 22 + L.lh * 0.78;
    L.blocks.forEach(function (lines, i) {
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(rx + 14, y - size * 0.34, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = font(17, 800); ctx.textAlign = "center"; ctx.fillText(String(i + 1), rx + 14, y - size * 0.34 + 6);
      ctx.textAlign = "left"; ctx.fillStyle = C.ink; ctx.font = font(size, 400);
      lines.forEach(function (ln) { ctx.fillText(ln, rx + 40, y); y += L.lh; });
      y += L.gap;
    });
    // 页脚
    ctx.fillStyle = C.line; ctx.fillRect(48, 1146, W - 96, 2);
    ctx.font = font(18, 500); ctx.fillStyle = "#9A8F85";
    ctx.fillText("我家的家常菜 · 插画为 AI 生成，用量按我家口味", 48, 1178);
    return { stepFont: size, overflow: L.h > avail };
  };
})();
