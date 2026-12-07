/* 小店价目牌 · 模板渲染（纯 Canvas 2D，离线可用） */
(function () {
  'use strict';

  var SANS = '"PingFang SC","Noto Sans CJK SC","Source Han Sans SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  var SERIF = '"Songti SC","Noto Serif CJK SC","Source Han Serif SC","STSong","SimSun",serif';
  var MONO = '"SF Mono","Menlo","Noto Sans Mono CJK SC","Courier New",monospace';
  var W = 1080, H = 1440;

  /* ---------- 价目解析 ----------
     每行「名称 价格」，# 开头是分类，* 开头是招牌；价格可写 12 或 12/15 */
  function parse(text) {
    var rows = [];
    String(text || '').split('\n').forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      if (line[0] === '#' || line[0] === '＃') { rows.push({ h: true, t: line.replace(/^[#＃]+\s*/, '') }); return; }
      var star = false;
      if (line[0] === '*' || line[0] === '＊') { star = true; line = line.slice(1).trim(); }
      var m = line.match(/^(.*?)[\s　:：]+([¥￥]?\s*[\d.]+(?:\s*[\/~\-]\s*[\d.]+)*\s*(?:元|起|\/[^\s]+)?)$/);
      if (m) rows.push({ name: m[1].trim(), price: m[2].replace(/[¥￥\s]/g, ''), star: star });
      else rows.push({ name: line, price: '', star: star });
    });
    return rows;
  }

  /* ---------- 小工具 ---------- */
  function cover(ctx, img, w, h) {
    var r = Math.max(w / img.width, h / img.height);
    ctx.drawImage(img, (w - img.width * r) / 2, (h - img.height * r) / 2, img.width * r, img.height * r);
  }
  function bg(ctx, img, fb) {
    if (img && img.naturalWidth) { cover(ctx, img, W, H); return; }
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, fb[0]); g.addColorStop(1, fb[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fitText(ctx, text, maxW, size, min, weight, family) {
    var s = size;
    while (s > min) { ctx.font = weight + ' ' + s + 'px ' + family; if (ctx.measureText(text).width <= maxW) break; s -= 2; }
    ctx.font = weight + ' ' + s + 'px ' + family;
    return s;
  }
  function text(ctx, t, x, y, o) {
    if (!t) return 0;
    ctx.save();
    var s = fitText(ctx, t, o.maxW || 9999, o.size, o.min || Math.round(o.size * 0.55), o.weight || 700, o.family || SANS);
    ctx.fillStyle = o.color; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
    if (o.letter) { try { ctx.letterSpacing = o.letter + 'px'; } catch (e) { } }
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur || 24; }
    if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; }
    ctx.fillText(t, x, y);
    if (o.glow) { ctx.shadowBlur = (o.glowBlur || 24) / 3; ctx.fillText(t, x, y); }
    ctx.restore();
    return s;
  }
  function emoji(ctx, e, x, y, size, rot) {
    if (!e) return;
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    ctx.font = size + 'px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, 0, 0); ctx.restore();
  }
  function watermark(ctx, dark) {
    ctx.save(); ctx.font = '600 22px ' + SANS; ctx.textAlign = 'right';
    ctx.fillStyle = dark ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.3)';
    ctx.fillText('小店价目牌', W - 30, H - 24); ctx.restore();
  }

  /* ---------- 价目列表排版 ----------
     area {x,y,w,h}; st 样式：
       font, nameColor, priceColor, headColor, headFont, leader(点线颜色或 null),
       starBg, starColor, starText, cur(价格前缀), headStyle('line'|'pill'|'plain'|'center'), priceWeight */
  // 分栏位置：优先在分类标题处断开，避免一个分类被拆到两栏
  function splitIndex(rows) {
    function units(a, b) { var u = 0; for (var i = a; i < b; i++) u += rows[i].h ? 2.0 : 1.62; return u; }
    var best = Math.ceil(rows.length / 2), bestU = 1e9;
    for (var i = 1; i < rows.length; i++) {
      if (!rows[i].h && i !== Math.ceil(rows.length / 2)) continue;
      var u = Math.max(units(0, i), units(i, rows.length));
      if (!rows[i].h) u += 4; // 尽量在分类标题处断开
      if (u < bestU) { bestU = u; best = i; }
    }
    return best;
  }

  function colHeight(cr, s, st) {
    var hh = 0; cr.forEach(function (r) { hh += r.h ? s * (st.headGap || 2.0) : s * (st.rowGap || 1.62); });
    return hh;
  }

  // 一项在字号 s 下需要的最小宽度（名称 + 招牌角标 + 价格 + 间距）
  function rowWidth(ctx, r, s, st) {
    if (r.h) return 0;
    ctx.font = (st.nameWeight || 600) + ' ' + s + 'px ' + (st.font || SANS);
    var w = Math.min(ctx.measureText(r.name).width, s * 4.2); // 长名称允许单独缩小
    ctx.font = (st.priceWeight || 800) + ' ' + Math.round(s * (st.priceScale || 1.04)) + 'px ' + (st.priceFont || st.font || SANS);
    w += ctx.measureText((st.cur == null ? '¥' : st.cur) + r.price).width + 40;
    if (r.star) w += s * 2.6;
    return w;
  }

  function layout(ctx, rows, area, st) {
    var max = st.max || 54;
    function fits(s, cols) {
      var cw = cols === 2 ? (area.w - 48) / 2 : area.w;
      var parts = cols === 2 ? [rows.slice(0, splitIndex(rows)), rows.slice(splitIndex(rows))] : [rows];
      for (var p = 0; p < parts.length; p++) { if (colHeight(parts[p], s, st) > area.h) return false; }
      for (var i = 0; i < rows.length; i++) { if (rowWidth(ctx, rows[i], s, st) > cw * 1.15) return false; }
      return true;
    }
    var s1 = max; while (s1 > 22 && !fits(s1, 1)) s1 -= 2;
    if (s1 >= 34 || rows.length <= 8) return { s: s1, cols: 1 };
    var s2 = max; while (s2 > 22 && !fits(s2, 2)) s2 -= 2;
    return s2 > s1 + 2 ? { s: s2, cols: 2 } : { s: s1, cols: 1 };
  }

  function drawList(ctx, rows, area, st) {
    if (!rows.length) return;
    var L = layout(ctx, rows, area, st);
    var s = L.s, cols = L.cols;
    var gap = 48;
    var cw = cols === 2 ? (area.w - gap) / 2 : area.w;
    var cut = cols === 2 ? splitIndex(rows) : rows.length;
    var colRows = [rows.slice(0, cut), rows.slice(cut)];
    var maxHeight = Math.max(colHeight(colRows[0], s, st), colHeight(colRows[1], s, st));
    var top = area.y + Math.max(0, (area.h - maxHeight) * (st.vAlign == null ? 0.35 : st.vAlign));
    for (var c = 0; c < cols; c++) {
      var x0 = area.x + c * (cw + gap);
      var y = top;
      colRows[c].forEach(function (r, idx) {
        if (r.h) {
          var hs = Math.round(s * (st.headScale || 1.05));
          var hy = y + s * (st.headGap || 2.0) * 0.72;
          ctx.save();
          if (st.headStyle === 'pill') {
            ctx.font = '800 ' + hs + 'px ' + (st.headFont || SANS);
            var tw = ctx.measureText(r.t).width;
            rr(ctx, x0, hy - hs * 1.05, tw + hs * 1.2, hs * 1.45, hs * 0.72);
            ctx.fillStyle = st.headBg; ctx.fill();
            ctx.fillStyle = st.headColor; ctx.fillText(r.t, x0 + hs * 0.6, hy - hs * 0.08);
          } else if (st.headStyle === 'center') {
            ctx.font = '800 ' + hs + 'px ' + (st.headFont || SANS);
            ctx.fillStyle = st.headColor; ctx.textAlign = 'center';
            var tw2 = ctx.measureText(r.t).width;
            ctx.fillText(r.t, x0 + cw / 2, hy);
            ctx.strokeStyle = st.headLine || st.headColor; ctx.lineWidth = 2; ctx.globalAlpha = .6;
            ctx.beginPath(); ctx.moveTo(x0, hy - hs * 0.35); ctx.lineTo(x0 + cw / 2 - tw2 / 2 - 20, hy - hs * 0.35);
            ctx.moveTo(x0 + cw / 2 + tw2 / 2 + 20, hy - hs * 0.35); ctx.lineTo(x0 + cw, hy - hs * 0.35); ctx.stroke();
          } else {
            ctx.font = '800 ' + hs + 'px ' + (st.headFont || SANS);
            ctx.fillStyle = st.headColor; ctx.fillText(r.t, x0, hy);
            if (st.headStyle === 'line') {
              var tw3 = ctx.measureText(r.t).width;
              ctx.strokeStyle = st.headLine || st.headColor; ctx.lineWidth = 3; ctx.globalAlpha = .45;
              ctx.beginPath(); ctx.moveTo(x0 + tw3 + 20, hy - hs * 0.35); ctx.lineTo(x0 + cw, hy - hs * 0.35); ctx.stroke();
            }
          }
          ctx.restore();
          y += s * (st.headGap || 2.0);
          return;
        }
        var by = y + s * (st.rowGap || 1.62) * 0.66;
        ctx.save();
        // 价格
        var priceTxt = r.price ? (st.cur == null ? '¥' : st.cur) + r.price : '';
        ctx.font = (st.priceWeight || 800) + ' ' + Math.round(s * (st.priceScale || 1.04)) + 'px ' + (st.priceFont || st.font || SANS);
        var pw = ctx.measureText(priceTxt).width;
        ctx.fillStyle = st.priceColor; ctx.textAlign = 'right';
        if (st.glow) { ctx.shadowColor = st.glow; ctx.shadowBlur = 16; }
        ctx.fillText(priceTxt, x0 + cw, by);
        ctx.shadowBlur = 0;
        // 名称
        ctx.textAlign = 'left';
        var nameMax = cw - pw - 40 - (r.star ? s * 2.6 : 0);
        var ns = s;
        ctx.font = (st.nameWeight || 600) + ' ' + ns + 'px ' + (st.font || SANS);
        while (ctx.measureText(r.name).width > nameMax && ns > 16) { ns -= 2; ctx.font = (st.nameWeight || 600) + ' ' + ns + 'px ' + (st.font || SANS); }
        ctx.fillStyle = st.nameColor;
        if (st.glow) { ctx.shadowColor = st.glow; ctx.shadowBlur = 12; }
        ctx.fillText(r.name, x0, by);
        ctx.shadowBlur = 0;
        var nw = ctx.measureText(r.name).width;
        var nx = x0 + nw + 14;
        if (r.star) {
          var ts = Math.round(s * 0.5);
          ctx.font = '800 ' + ts + 'px ' + SANS;
          var lbl = st.starText || '招牌';
          var lw = ctx.measureText(lbl).width + ts;
          rr(ctx, nx, by - ts * 1.35, lw, ts * 1.6, ts * 0.4);
          ctx.fillStyle = st.starBg; ctx.fill();
          ctx.fillStyle = st.starColor; ctx.fillText(lbl, nx + ts / 2, by - ts * 0.18);
          nx += lw + 12;
        }
        // 引导点线
        if (st.leader && r.price) {
          ctx.fillStyle = st.leader;
          var from = nx + 6, to = x0 + cw - pw - 16;
          for (var px = from; px < to; px += Math.max(10, s * 0.32)) { ctx.beginPath(); ctx.arc(px, by - s * 0.28, Math.max(1.6, s * 0.045), 0, 6.3); ctx.fill(); }
        }
        ctx.restore();
        y += s * (st.rowGap || 1.62);
      });
    }
    if (cols === 2 && st.colLine) {
      ctx.save(); ctx.strokeStyle = st.colLine; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(area.x + cw + gap / 2, top + 10); ctx.lineTo(area.x + cw + gap / 2, top + maxHeight - 10); ctx.stroke(); ctx.restore();
    }
  }

  /* ---------- 模板 ---------- */
  var T = [];

  // 1 黑板手写
  T.push({
    id: 'chalk', name: '黑板菜单',
    variants: [{ name: '粉笔黄', a: '#ffe58a' }, { name: '粉笔粉', a: '#ffb3c7' }, { name: '粉笔蓝', a: '#a8e1ff' }],
    draw: function (ctx, d, v, im) {
      bg(ctx, im.bg_chalk, ['#2c4a3b', '#1d3328']);
      text(ctx, d.shop, W / 2, 210, { size: 104, weight: 900, color: '#f6f3ea', align: 'center', maxW: W - 220 });
      text(ctx, d.slogan, W / 2, 285, { size: 38, weight: 500, color: v.a, align: 'center', maxW: W - 240 });
      emoji(ctx, d.emoji, W - 160, 150, 90, 0.12);
      drawList(ctx, d.rows, { x: 120, y: 330, w: W - 240, h: H - 330 - 200 }, {
        nameColor: '#f6f3ea', priceColor: v.a, headColor: v.a, headStyle: 'line', headLine: '#f6f3ea',
        leader: 'rgba(246,243,234,.35)', starBg: v.a, starColor: '#1d3328'
      });
      text(ctx, d.note, W / 2, H - 120, { size: 32, weight: 500, color: 'rgba(246,243,234,.75)', align: 'center', maxW: W - 240 });
      watermark(ctx, true);
    }
  });

  // 2 奶油菜单
  T.push({
    id: 'cream', name: '奶油手账',
    variants: [{ name: '森绿', c: '#1f3d2b', a: '#ff6b4a' }, { name: '可可', c: '#4a2c17', a: '#d9822b' }, { name: '藏青', c: '#1d2b4f', a: '#e85d75' }],
    draw: function (ctx, d, v, im) {
      bg(ctx, im.bg_cream, ['#fbf3e6', '#f3e4cc']);
      text(ctx, d.shop, 120, 250, { size: 100, weight: 900, color: v.c, maxW: W - 340 });
      text(ctx, d.slogan, 124, 320, { size: 38, weight: 600, color: v.a, maxW: W - 300 });
      ctx.fillStyle = v.c; ctx.globalAlpha = .7; ctx.fillRect(124, 350, 90, 7); ctx.globalAlpha = 1;
      emoji(ctx, d.emoji, W - 200, 230, 130, -0.1);
      drawList(ctx, d.rows, { x: 120, y: 390, w: W - 240, h: H - 390 - 200 }, {
        nameColor: v.c, priceColor: v.a, headColor: '#fff', headBg: v.c, headStyle: 'pill',
        leader: 'rgba(0,0,0,.18)', starBg: v.a, starColor: '#fff'
      });
      text(ctx, d.note, 124, H - 125, { size: 32, weight: 500, color: 'rgba(0,0,0,.55)', maxW: W - 260 });
      watermark(ctx, false);
    }
  });

  // 3 手撕纸片
  T.push({
    id: 'kraft', name: '手撕纸片',
    variants: [{ name: '墨黑', c: '#1d1a17', a: '#e8402a' }, { name: '咖啡', c: '#4a2c17', a: '#2f7d5b' }],
    draw: function (ctx, d, v, im) {
      bg(ctx, im.bg_kraft, ['#c99d6a', '#a77b4c']);
      if (!(im.bg_kraft && im.bg_kraft.naturalWidth)) { ctx.fillStyle = '#fbfaf6'; ctx.fillRect(90, 80, W - 180, H - 300); }
      text(ctx, d.shop, W / 2, 230, { size: 96, weight: 900, color: v.c, align: 'center', maxW: W - 300, family: SERIF });
      text(ctx, d.slogan, W / 2, 300, { size: 36, weight: 600, color: v.a, align: 'center', maxW: W - 320 });
      drawList(ctx, d.rows, { x: 150, y: 340, w: W - 300, h: H - 340 - 290 }, {
        nameColor: v.c, priceColor: v.a, headColor: v.c, headStyle: 'center', font: SERIF, headFont: SERIF,
        leader: 'rgba(0,0,0,.25)', starBg: v.a, starColor: '#fff', max: 50
      });
      text(ctx, d.note, W / 2, H - 230, { size: 30, weight: 500, color: '#6b5d50', align: 'center', maxW: W - 340 });
      emoji(ctx, d.emoji, 190, 180, 80, -0.2);
      watermark(ctx, true);
    }
  });

  // 4 霓虹夜市
  T.push({
    id: 'neon', name: '霓虹夜市',
    variants: [{ name: '粉紫', a: '#ff4fd8', b: '#7df9ff' }, { name: '橙黄', a: '#ffb02e', b: '#ff5a5a' }, { name: '青绿', a: '#3dffb0', b: '#ffe14d' }],
    draw: function (ctx, d, v, im) {
      bg(ctx, im.bg_neon, ['#1a1426', '#07060b']);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H);
      text(ctx, d.shop, W / 2, 270, { size: 110, weight: 900, color: '#fff', align: 'center', maxW: W - 200, glow: v.a, glowBlur: 40 });
      text(ctx, d.slogan, W / 2, 345, { size: 38, weight: 600, color: v.b, align: 'center', maxW: W - 240, glow: v.b, glowBlur: 18 });
      ctx.save(); ctx.strokeStyle = v.a; ctx.lineWidth = 4; ctx.shadowColor = v.a; ctx.shadowBlur = 20;
      rr(ctx, 70, 400, W - 140, H - 400 - 150, 36); ctx.stroke(); ctx.restore();
      drawList(ctx, d.rows, { x: 130, y: 430, w: W - 260, h: H - 430 - 220 }, {
        nameColor: '#ffffff', priceColor: v.b, headColor: v.a, headStyle: 'center', headLine: v.a, glow: 'rgba(255,255,255,.25)',
        leader: 'rgba(255,255,255,.2)', starBg: v.a, starColor: '#14101f', starText: 'HOT', cur: '¥'
      });
      text(ctx, d.note, W / 2, H - 80, { size: 30, weight: 500, color: 'rgba(255,255,255,.7)', align: 'center', maxW: W - 200 });
      emoji(ctx, d.emoji, 150, 170, 80, -0.15);
      watermark(ctx, true);
    }
  });

  // 5 复古小票
  T.push({
    id: 'receipt', name: '复古小票',
    variants: [{ name: '黑白', c: '#1b1b1b', a: '#1b1b1b', bg: '#ebe6dc' }, { name: '红印', c: '#1b1b1b', a: '#c8321f', bg: '#f1d9c8' }, { name: '蓝印', c: '#1b1b1b', a: '#2448b8', bg: '#d9e2ef' }],
    draw: function (ctx, d, v) {
      ctx.fillStyle = v.bg; ctx.fillRect(0, 0, W, H);
      var px = 130, pw = W - 260, top = 90, bottom = H - 90;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath(); ctx.moveTo(px, top);
      for (var i = 0; i <= 20; i++) ctx.lineTo(px + pw * i / 20, top + (i % 2 ? 14 : 0));
      ctx.lineTo(px + pw, bottom);
      for (var j = 20; j >= 0; j--) ctx.lineTo(px + pw * j / 20, bottom - (j % 2 ? 14 : 0));
      ctx.closePath(); ctx.fill(); ctx.restore();
      text(ctx, d.shop, W / 2, top + 130, { size: 76, weight: 900, color: v.c, align: 'center', maxW: pw - 80 });
      text(ctx, d.slogan, W / 2, top + 190, { size: 30, weight: 500, color: v.a, align: 'center', maxW: pw - 80, family: MONO });
      function dash(y) { ctx.save(); ctx.strokeStyle = v.c; ctx.setLineDash([10, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 40, y); ctx.lineTo(px + pw - 40, y); ctx.stroke(); ctx.restore(); }
      dash(top + 230);
      var now = new Date();
      text(ctx, 'NO.' + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0') + '  ITEM / PRICE', px + 40, top + 280, { size: 24, weight: 600, color: '#777', family: MONO });
      drawList(ctx, d.rows, { x: px + 40, y: top + 300, w: pw - 80, h: bottom - top - 300 - 200 }, {
        nameColor: v.c, priceColor: v.a, headColor: v.a, headStyle: 'plain', font: MONO, priceFont: MONO, nameWeight: 600,
        leader: 'rgba(0,0,0,.35)', starBg: v.a, starColor: '#fff', starText: '推荐', max: 44, vAlign: 0
      });
      dash(bottom - 180);
      text(ctx, d.note || '谢谢惠顾', W / 2, bottom - 120, { size: 28, weight: 600, color: v.c, align: 'center', maxW: pw - 80, family: MONO });
      // 条形码
      ctx.fillStyle = v.c;
      for (var b = 0, bx = W / 2 - 150; bx < W / 2 + 150; b++) { var bw = [2, 4, 3, 6, 2][b % 5]; ctx.fillRect(bx, bottom - 90, bw, 46); bx += bw + 4; }
      emoji(ctx, d.emoji, px + pw - 60, top + 70, 56, 0.2);
      watermark(ctx, false);
    }
  });

  // 6 美甲粉
  T.push({
    id: 'marble', name: '粉色大理石',
    variants: [{ name: '玫瑰金', c: '#5a2e36', a: '#c98a5e' }, { name: '莓果', c: '#4a1f3a', a: '#d24c87' }],
    draw: function (ctx, d, v, im) {
      bg(ctx, im.bg_marble, ['#f8e1e4', '#f1cdd3']);
      ctx.save(); ctx.shadowColor = 'rgba(120,60,70,.18)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
      rr(ctx, 100, 150, W - 200, H - 340, 56); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fill(); ctx.restore();
      text(ctx, d.shop, W / 2, 290, { size: 88, weight: 800, color: v.c, align: 'center', maxW: W - 320, family: SERIF });
      text(ctx, d.slogan, W / 2, 352, { size: 32, weight: 500, color: v.a, align: 'center', maxW: W - 320, letter: 4 });
      drawList(ctx, d.rows, { x: 170, y: 390, w: W - 340, h: H - 390 - 290 }, {
        nameColor: v.c, priceColor: v.a, headColor: v.a, headStyle: 'center', font: SANS, headFont: SERIF,
        leader: 'rgba(90,46,54,.2)', starBg: v.a, starColor: '#fff', starText: '人气'
      });
      text(ctx, d.note, W / 2, H - 230, { size: 28, weight: 500, color: 'rgba(90,46,54,.65)', align: 'center', maxW: W - 340 });
      emoji(ctx, d.emoji, W / 2, 205, 70);
      watermark(ctx, false);
    }
  });

  // 7 原木咖啡
  T.push({
    id: 'wood', name: '原木小店',
    variants: [{ name: '深棕', c: '#3b2416', a: '#1f5f43' }, { name: '墨蓝', c: '#1c2742', a: '#b2532a' }],
    draw: function (ctx, d, v, im) {
      bg(ctx, im.bg_wood, ['#e2c9a3', '#c9a77a']);
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
      rr(ctx, 110, 120, W - 220, H - 360, 24); ctx.fillStyle = 'rgba(255,252,245,.92)'; ctx.fill(); ctx.restore();
      ctx.strokeStyle = v.c; ctx.lineWidth = 2; rr(ctx, 130, 140, W - 260, H - 400, 16); ctx.stroke();
      text(ctx, 'MENU', W / 2, 225, { size: 30, weight: 700, color: v.a, align: 'center', letter: 12 });
      text(ctx, d.shop, W / 2, 320, { size: 90, weight: 900, color: v.c, align: 'center', maxW: W - 360 });
      text(ctx, d.slogan, W / 2, 380, { size: 32, weight: 500, color: 'rgba(0,0,0,.55)', align: 'center', maxW: W - 360 });
      drawList(ctx, d.rows, { x: 180, y: 410, w: W - 360, h: H - 410 - 330 }, {
        nameColor: v.c, priceColor: v.c, headColor: v.a, headStyle: 'line', headLine: v.a,
        leader: 'rgba(0,0,0,.22)', starBg: v.a, starColor: '#fff', cur: '', priceWeight: 700
      });
      text(ctx, d.note, W / 2, H - 285, { size: 28, weight: 500, color: 'rgba(0,0,0,.55)', align: 'center', maxW: W - 380 });
      emoji(ctx, d.emoji, W - 190, 200, 70, 0.15);
      watermark(ctx, true);
    }
  });

  // 8 大字价签
  T.push({
    id: 'big', name: '大字价签',
    variants: [{ name: '明黄', bg: '#ffd93b', c: '#141414', a: '#e5341f' }, { name: '珊瑚', bg: '#ff5a3c', c: '#fff8ef', a: '#1f1a17' }, { name: '森林', bg: '#1f3d2b', c: '#f5efe2', a: '#ffb35c' }],
    draw: function (ctx, d, v) {
      ctx.fillStyle = v.bg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalAlpha = .08; ctx.fillStyle = v.c;
      for (var i = -H; i < W; i += 70) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 30, 0); ctx.lineTo(i + 30 + H, H); ctx.lineTo(i + H, H); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      text(ctx, d.shop, 90, 210, { size: 130, weight: 900, color: v.c, maxW: W - 300 });
      text(ctx, d.slogan, 94, 285, { size: 40, weight: 700, color: v.a, maxW: W - 200 });
      emoji(ctx, d.emoji, W - 170, 160, 120, 0.1);
      drawList(ctx, d.rows, { x: 90, y: 330, w: W - 180, h: H - 330 - 170 }, {
        nameColor: v.c, priceColor: v.a, headColor: v.bg, headBg: v.c, headStyle: 'pill', nameWeight: 800,
        leader: null, starBg: v.a, starColor: v.bg, max: 62, priceScale: 1.25, priceWeight: 900, colLine: 'rgba(0,0,0,.15)'
      });
      text(ctx, d.note, 94, H - 90, { size: 32, weight: 700, color: v.c, maxW: W - 260 });
      watermark(ctx, v.bg !== '#ffd93b');
    }
  });

  function render(canvas, ti, vi, data, images) {
    var ctx = canvas.getContext('2d');
    var sc = canvas.width / W;
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'left';
    var t = T[ti];
    var v = t.variants[vi % t.variants.length];
    var d = { shop: data.shop, slogan: data.slogan, note: data.note, emoji: data.emoji, rows: parse(data.items) };
    t.draw(ctx, d, v, images || {});
  }

  window.MenuTemplates = { list: T, render: render, parse: parse };
})();
