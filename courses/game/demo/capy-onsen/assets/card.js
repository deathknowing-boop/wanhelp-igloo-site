/* 战绩卡（Canvas 2D，1080×1440，截图分享用） */
(function () {
  'use strict';
  var SANS = '"PingFang SC","Noto Sans CJK SC","Source Han Sans SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  var W = 1080, H = 1440;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fit(c, text, weight, size, maxW) { c.font = weight + ' ' + size + 'px ' + SANS; while (c.measureText(text).width > maxW && size > 18) { size -= 2; c.font = weight + ' ' + size + 'px ' + SANS; } return size; }

  function draw(canvas, res, IMG) {
    var D = window.CAPY, T = D.tiers, ball = window.CAPY_drawBall;
    var c = canvas.getContext('2d'), sc = canvas.width / W;
    c.setTransform(sc, 0, 0, sc, 0, 0); c.clearRect(0, 0, W, H);
    // 背景
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#cdeeea'); g.addColorStop(1, '#8fd0cb'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.22)';
    for (var i = 0; i < 18; i++) { c.beginPath(); c.arc((i * 211) % W, (i * 317) % H, 14 + (i % 4) * 8, 0, 6.3); c.fill(); }
    c.save(); c.shadowColor = 'rgba(0,60,60,.18)'; c.shadowBlur = 40; c.shadowOffsetY = 16;
    rr(c, 60, 60, W - 120, H - 120, 48); c.fillStyle = '#fffaf2'; c.fill(); c.restore();

    c.textAlign = 'center';
    c.font = '700 30px ' + SANS; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText('水豚温泉 · 今日战绩', W / 2, 136);

    // 本局最高合成
    var mt = Math.max(0, res.maxTier);
    ball(c, mt, W / 2, 340, 160, 1);
    if (res.isBest) {
      c.save(); c.translate(820, 210); c.rotate(0.18);
      c.beginPath(); c.arc(0, 0, 78, 0, 6.3); var gg = c.createLinearGradient(-78, -78, 78, 78); gg.addColorStop(0, '#ffd34d'); gg.addColorStop(1, '#f08a00'); c.fillStyle = gg; c.fill();
      c.fillStyle = '#5a3300'; c.font = '900 34px ' + SANS; c.fillText('新纪录', 0, -2); c.font = '800 22px ' + SANS; c.fillText('NEW BEST', 0, 30);
      c.restore();
    }

    // 称号
    var title = D.titles[mt];
    var fs = fit(c, title, '900', 84, W - 240);
    var tw = c.measureText(title).width;
    c.save(); c.globalAlpha = .3; c.fillStyle = '#f08a5d'; rr(c, W / 2 - tw / 2 - 12, 572, tw + 24, 30, 12); c.fill(); c.restore();
    c.fillStyle = '#1d1d1d'; c.font = '900 ' + fs + 'px ' + SANS; c.fillText(title, W / 2, 596);
    fit(c, '「' + D.quips[mt] + '」', '700', 34, W - 220); c.fillStyle = '#d0643b';
    c.fillText('「' + D.quips[mt] + '」', W / 2, 656);

    // 分数
    c.font = '600 28px ' + SANS; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText('本局得分', W / 2, 726);
    c.font = '900 120px ' + SANS; c.fillStyle = '#1f6f68'; c.fillText(String(res.score), W / 2, 840);

    // 三格数据
    var cells = [['最高合成', T[mt].name], ['最大连击', '×' + Math.max(1, res.maxCombo)], ['合成次数', res.merges + ' 次']];
    var cw = (W - 240 - 36) / 3;
    cells.forEach(function (it, k) {
      var x = 120 + k * (cw + 18), y = 884;
      rr(c, x, y, cw, 132, 26); c.fillStyle = '#e6f5f2'; c.fill();
      c.font = '600 25px ' + SANS; c.fillStyle = 'rgba(0,0,0,.5)'; c.fillText(it[0], x + cw / 2, y + 44);
      fit(c, it[1], '900', 40, cw - 24); c.fillStyle = '#1d1d1d'; c.fillText(it[1], x + cw / 2, y + 102);
    });

    // 图鉴
    c.font = '800 28px ' + SANS; c.fillStyle = '#1d1d1d';
    var seen = res.seen || [];
    c.fillText('温泉图鉴 ' + seen.length + ' / ' + T.length + (res.newUnlocks.length ? ' · 本局解锁 ' + res.newUnlocks.length + ' 只' : ''), W / 2, 1078);
    var n = T.length, gap = 8, rad = (W - 240 - gap * (n - 1)) / n / 2;
    for (var t = 0; t < n; t++) {
      var cx = 120 + rad + t * (rad * 2 + gap), cy = 1150;
      if (seen.indexOf(t) >= 0) ball(c, t, cx, cy, rad, 1);
      else { c.beginPath(); c.arc(cx, cy, rad, 0, 6.3); c.fillStyle = '#e4e4e0'; c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.font = '900 ' + Math.round(rad) + 'px ' + SANS; c.fillText('?', cx, cy + rad * 0.36); }
      if (res.newUnlocks.indexOf(t) >= 0) { c.lineWidth = 4; c.strokeStyle = '#f08a00'; c.beginPath(); c.arc(cx, cy, rad + 4, 0, 6.3); c.stroke(); }
    }

    // 页脚
    c.font = '800 32px ' + SANS; c.fillStyle = '#d0643b';
    c.fillText(mt >= 10 ? '我泡出了水豚大王，你呢？👑' : '你能泡出水豚大王吗？晒出你的分数 👀', W / 2, H - 170);
    c.font = '600 22px ' + SANS; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillText('仅供娱乐 · 水豚温泉', W / 2, H - 116);
  }
  window.drawCapyCard = draw;
})();
