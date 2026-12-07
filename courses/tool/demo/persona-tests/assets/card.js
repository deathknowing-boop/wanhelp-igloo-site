/* 结果卡渲染 v2（Canvas 2D，1080×1440，截图分享用）
 * 新增：稀有度印章（SSR/SR/R/N）、和谁最配 / 天敌头像、结果小标签、双人配对指数 */
(function () {
  'use strict';
  var SANS = '"PingFang SC","Noto Sans CJK SC","Source Han Sans SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  var EMOJI = '"Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif';
  var W = 1080, H = 1440;

  var TIERS = [
    { max: 5, tier: 'SSR', word: '稀有到离谱', c1: '#ffcf3f', c2: '#f08a00', ink: '#5a3300' },
    { max: 8, tier: 'SR', word: '很少见', c1: '#c79bff', c2: '#7b48e0', ink: '#ffffff' },
    { max: 12, tier: 'R', word: '有点稀有', c1: '#8cc4ff', c2: '#2f7be6', ink: '#ffffff' },
    { max: 101, tier: 'N', word: '大众款，不孤单', c1: '#c9d8cf', c2: '#7f9a8c', ink: '#ffffff' }
  ];
  function tierOf(p) { for (var i = 0; i < TIERS.length; i++) if (p <= TIERS[i].max) return TIERS[i]; return TIERS[3]; }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrap(ctx, text, maxW) {
    var lines = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var t = cur + text[i];
      if (ctx.measureText(t).width > maxW && cur && '，。！？、；：」）'.indexOf(text[i]) < 0) { lines.push(cur); cur = text[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function fit(ctx, text, weight, size, maxW, min) {
    ctx.font = weight + ' ' + size + 'px ' + SANS;
    while (ctx.measureText(text).width > maxW && size > (min || 20)) { size -= 2; ctx.font = weight + ' ' + size + 'px ' + SANS; }
    return size;
  }
  function warn(msg) { (window.__cardWarn = window.__cardWarn || []).push(msg); }

  // 画插画：真实表情包（photo）裁成方形；贴纸插画用 multiply 叠在浅色底上，去掉白底的方框感
  function drawPic(ctx, im, photo, cx, cy, size, radius, soft, emoji) {
    ctx.save();
    rr(ctx, cx - size / 2, cy - size / 2, size, size, radius); ctx.clip();
    ctx.fillStyle = soft; ctx.fillRect(cx - size / 2, cy - size / 2, size, size);
    if (im && im.naturalWidth) {
      var sw = im.naturalWidth, sh = im.naturalHeight, side = Math.min(sw, sh);
      if (!photo) ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(im, (sw - side) / 2, (sh - side) / 2, side, side, cx - size / 2, cy - size / 2, size, size);
    } else {
      ctx.font = Math.round(size * 0.55) + 'px ' + EMOJI; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(emoji, cx, cy + size * 0.04);
    }
    ctx.restore();
  }

  function draw(canvas, test, key, extra, images) {
    var r = test.results[key];
    var C = test.color, S = test.soft;
    var ctx = canvas.getContext('2d');
    var sc = canvas.width / W;
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';

    // 背景
    ctx.fillStyle = S; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = '#fff';
    for (var i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc((i * 173) % W, (i * 251) % H, 5 + (i % 5) * 3, 0, 6.3); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.12)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
    rr(ctx, 60, 60, W - 120, H - 120, 48); ctx.fillStyle = '#fffdf9'; ctx.fill(); ctx.restore();

    // 顶部
    ctx.textAlign = 'center';
    ctx.font = '700 30px ' + SANS; ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillText(test.cardHead, W / 2, 132);
    ctx.font = '600 26px ' + SANS; ctx.fillStyle = C;
    ctx.fillText('— ' + test.resultWord + ' —', W / 2, 174);

    // 插画
    var box = 330, iy = 196;
    var im = images[r.img];
    if (test.photo) {
      ctx.save(); ctx.translate(W / 2, iy + box / 2); ctx.rotate(-0.03);
      ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
      rr(ctx, -box / 2 - 14, -box / 2 - 14, box + 28, box + 28, 22); ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent';
      drawPic(ctx, im, true, 0, 0, box, 14, S, r.emoji);
      ctx.restore();
    } else {
      drawPic(ctx, im, false, W / 2, iy + box / 2, box, 56, S, r.emoji);
    }

    // 稀有度印章（右上角，压在插画边上）
    var T = tierOf(r.rare);
    var sx = 838, sy = 286, sr = 92;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.16);
    ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    var g = ctx.createLinearGradient(-sr, -sr, sr, sr); g.addColorStop(0, T.c1); g.addColorStop(1, T.c2);
    ctx.beginPath(); ctx.arc(0, 0, sr, 0, 6.3); ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.setLineDash([6, 7]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath(); ctx.arc(0, 0, sr - 10, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
    ctx.textAlign = 'center'; ctx.fillStyle = T.ink;
    ctx.font = '900 ' + (T.tier.length > 2 ? 54 : 62) + 'px ' + SANS; ctx.fillText(T.tier, 0, 8);
    ctx.font = '800 27px ' + SANS; ctx.fillText('仅 ' + r.rare + '%', 0, 46);
    ctx.restore();

    // 名称（高亮条先画，文字压在上面）
    var nameY = iy + box + 92;
    var ns = fit(ctx, r.name, '900', 88, W - 220, 56);
    var nw = ctx.measureText(r.name).width;
    ctx.save(); ctx.globalAlpha = .28; ctx.fillStyle = C; rr(ctx, W / 2 - nw / 2 - 12, nameY - 26, nw + 24, 30, 12); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#1b1b1b'; ctx.font = '900 ' + ns + 'px ' + SANS; ctx.fillText(r.name, W / 2, nameY);

    fit(ctx, '「' + r.tagline + '」', '700', 38, W - 220, 26); ctx.fillStyle = C;
    ctx.fillText('「' + r.tagline + '」', W / 2, nameY + 58);

    var y = nameY + 88;
    // 小标签
    var chips = r.chips || [];
    if (chips.length) {
      ctx.font = '700 25px ' + SANS;
      var pads = chips.map(function (c) { return ctx.measureText(c).width + 36; });
      var total = pads.reduce(function (a, b) { return a + b; }, 0) + (chips.length - 1) * 14;
      if (total > W - 220) { // 太长就只留第一个
        chips = chips.slice(0, 1); pads = pads.slice(0, 1); total = pads[0];
        if (total > W - 220) warn('小标签过长：' + chips[0]);
      }
      var cx = W / 2 - total / 2;
      chips.forEach(function (c, k) {
        rr(ctx, cx, y, pads[k], 46, 23); ctx.fillStyle = S; ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.textAlign = 'left'; ctx.fillText(c, cx + 18, y + 32);
        cx += pads[k] + 14;
      });
      ctx.textAlign = 'center';
      y += 66;
    } else y += 8;

    // 描述（最多 3 行）
    ctx.font = '500 31px ' + SANS; ctx.fillStyle = 'rgba(0,0,0,.66)';
    var lines = wrap(ctx, r.desc, W - 260);
    if (lines.length > 3) warn('描述超过 3 行被截断（' + lines.length + ' 行）');
    lines.slice(0, 3).forEach(function (l, k) { ctx.fillText(l, W / 2, y + 30 + k * 45); });
    y += Math.min(3, lines.length) * 45 + 18;

    // 指标条
    var bx = 160, bw = W - 320 - 300;
    test.barNames.forEach(function (n, k) {
      var by = y + k * 50;
      var val = Math.max(3, Math.min(99, r.bars[k] + (extra.jitter[k] || 0)));
      ctx.textAlign = 'left'; fit(ctx, n, '700', 29, 160, 22); ctx.fillStyle = '#333';
      ctx.fillText(n, bx, by + 23);
      var x0 = bx + 176;
      rr(ctx, x0, by, bw, 28, 14); ctx.fillStyle = 'rgba(0,0,0,.07)'; ctx.fill();
      rr(ctx, x0, by, Math.max(28, bw * val / 100), 28, 14); ctx.fillStyle = C; ctx.fill();
      ctx.textAlign = 'right'; ctx.font = '800 28px ' + SANS; ctx.fillStyle = C;
      ctx.fillText(val + '%', W - 160, by + 24);
    });
    y += 3 * 50 + 10;

    // 三格：稀有度 / 最配 / 天敌
    var gap = 18, cw = (W - 240 - gap * 2) / 3, ch = 184, by3 = y;
    function cell(k, label) {
      var x = 120 + k * (cw + gap);
      rr(ctx, x, by3, cw, ch, 26); ctx.fillStyle = S; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '600 25px ' + SANS; ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.fillText(label, x + cw / 2, by3 + 40);
      return x;
    }
    var x1 = cell(0, '稀有度');
    ctx.font = '900 60px ' + SANS; ctx.fillStyle = T.c2; ctx.fillText(T.tier, x1 + cw / 2, by3 + 110);
    fit(ctx, T.word, '700', 24, cw - 24, 18); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(T.word, x1 + cw / 2, by3 + 160);
    [[1, test.matchLabel || '最配', r.match], [2, test.foeLabel || '天敌', r.foe]].forEach(function (it) {
      var x = cell(it[0], it[1]);
      var o = test.results[it[2]];
      ctx.save(); ctx.beginPath(); ctx.arc(x + cw / 2, by3 + 94, 44, 0, 6.3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
      drawPic(ctx, images[o.img], test.photo, x + cw / 2, by3 + 94, 84, 42, '#fff', o.emoji);
      fit(ctx, o.name, '800', 27, cw - 20, 18); ctx.fillStyle = '#222'; ctx.textAlign = 'center';
      ctx.fillText(o.name, x + cw / 2, by3 + 168);
    });
    if (by3 + ch > H - 146) warn('三格区域压到页脚 y=' + (by3 + ch));

    // 页脚：配对结果 或 互动引导
    ctx.textAlign = 'center';
    if (extra.pair) {
      var p = extra.pair;
      fit(ctx, '和「' + p.name + '」配对指数 ' + p.score + '% · ' + p.word, '800', 32, W - 220, 22); ctx.fillStyle = C;
      ctx.fillText('和「' + p.name + '」配对指数 ' + p.score + '% · ' + p.word, W / 2, H - 110);
    } else {
      ctx.font = '700 30px ' + SANS; ctx.fillStyle = C;
      ctx.fillText('截图发给你的搭子，看看你们配不配 👀', W / 2, H - 110);
    }
    ctx.font = '600 22px ' + SANS; ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.fillText('仅供娱乐 · ' + test.title, W / 2, H - 76);
  }

  window.drawResultCard = draw;
  window.rareTier = tierOf;
})();
