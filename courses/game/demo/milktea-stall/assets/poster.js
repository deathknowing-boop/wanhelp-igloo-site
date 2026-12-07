/* Canvas 2D 高清战绩卡海报生成器（750x1180 PNG DataURL，纯离线合规） */
(function (global) {
  'use strict';

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawCupGraphic(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);

    /* 吸管 */
    ctx.save();
    ctx.rotate(0.14);
    roundRectPath(ctx, -4, -92, 12, 46, 5);
    ctx.fillStyle = '#EA5B38';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#173B2B';
    ctx.stroke();
    ctx.restore();

    /* 杯身 */
    ctx.beginPath();
    ctx.moveTo(-48, -50);
    ctx.lineTo(48, -50);
    ctx.lineTo(36, 56);
    ctx.quadraticCurveTo(34, 66, 22, 66);
    ctx.lineTo(-22, 66);
    ctx.quadraticCurveTo(-34, 66, -36, 56);
    ctx.closePath();
    ctx.fillStyle = '#FFFBF4';
    ctx.fill();

    /* 茶底 */
    ctx.beginPath();
    ctx.moveTo(-43, -30);
    ctx.lineTo(43, -30);
    ctx.lineTo(34, 52);
    ctx.quadraticCurveTo(32, 61, 22, 61);
    ctx.lineTo(-22, 61);
    ctx.quadraticCurveTo(-32, 61, -34, 52);
    ctx.closePath();
    ctx.fillStyle = '#D5985E';
    ctx.fill();

    /* 奶盖 */
    ctx.beginPath();
    ctx.moveTo(-45, -34);
    ctx.quadraticCurveTo(-22, -46, 0, -36);
    ctx.quadraticCurveTo(22, -46, 45, -34);
    ctx.lineTo(43, -22);
    ctx.quadraticCurveTo(20, -14, 0, -22);
    ctx.quadraticCurveTo(-20, -14, -43, -22);
    ctx.closePath();
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();

    /* 芋泥波波 */
    var dots = [[-20, 48], [-8, 52], [6, 51], [19, 48], [-12, 39], [3, 40], [16, 38]];
    ctx.fillStyle = '#4E2D1E';
    for (var i = 0; i < dots.length; i++) {
      ctx.beginPath();
      ctx.arc(dots[i][0], dots[i][1], 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 外框与盖子 */
    ctx.beginPath();
    ctx.moveTo(-48, -50);
    ctx.lineTo(48, -50);
    ctx.lineTo(36, 56);
    ctx.quadraticCurveTo(34, 66, 22, 66);
    ctx.lineTo(-22, 66);
    ctx.quadraticCurveTo(-34, 66, -36, 56);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#173B2B';
    ctx.stroke();

    roundRectPath(ctx, -54, -58, 108, 14, 7);
    ctx.fillStyle = '#173B2B';
    ctx.fill();
    ctx.restore();
  }

  function generatePoster(data) {
    var canvas = document.createElement('canvas');
    canvas.width = 750;
    canvas.height = 1180;
    var ctx = canvas.getContext('2d');
    var fontStack = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

    /* 暖白底色 */
    ctx.fillStyle = '#FAF6EF';
    ctx.fillRect(0, 0, 750, 1180);

    /* 顶部深墨绿夜市棚 */
    var grad = ctx.createLinearGradient(0, 0, 0, 190);
    grad.addColorStop(0, '#133224');
    grad.addColorStop(1, '#214E3A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 750, 186);

    /* 灯串曲线与暖黄灯泡 */
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.quadraticCurveTo(188, 106, 375, 66);
    ctx.quadraticCurveTo(562, 106, 750, 56);
    ctx.strokeStyle = '#0B1E15';
    ctx.lineWidth = 4;
    ctx.stroke();

    var bulbXs = [72, 178, 286, 394, 502, 610, 696];
    for (var i = 0; i < bulbXs.length; i++) {
      var bx = bulbXs[i];
      var by = i % 2 === 0 ? 74 : 84;
      ctx.beginPath();
      ctx.arc(bx, by, 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(249, 211, 107, 0.26)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#F9D36B' : '#FFAE6D';
      ctx.fill();
    }

    /* 珊瑚橙白条纹雨棚 */
    for (var sx = 0; sx < 750; sx += 50) {
      ctx.fillStyle = (sx / 50) % 2 === 0 ? '#EA5B38' : '#FFFBF4';
      ctx.fillRect(sx, 162, 50, 24);
    }

    /* 主战绩卡片 */
    roundRectPath(ctx, 42, 224, 666, 846, 34);
    ctx.fillStyle = '#FFFBF4';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#E7DEC9';
    ctx.stroke();

    /* 顶标签 */
    roundRectPath(ctx, 232, 260, 286, 44, 22);
    ctx.fillStyle = '#E2EFE7';
    ctx.fill();
    ctx.fillStyle = '#1E4C37';
    ctx.font = '700 22px ' + fontStack;
    ctx.textAlign = 'center';
    ctx.fillText('今日夜市奶茶摊主战绩卡', 375, 290);

    /* 称号 */
    ctx.fillStyle = '#173B2B';
    ctx.font = '900 46px ' + fontStack;
    ctx.fillText(data.title, 375, 366);

    ctx.fillStyle = '#586B61';
    ctx.font = '500 23px ' + fontStack;
    ctx.fillText(data.quote, 375, 410);

    /* 奶茶杯主视觉 + 印章 */
    drawCupGraphic(ctx, 375, 534);

    ctx.save();
    ctx.translate(544, 494);
    ctx.rotate(0.24);
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(252, 229, 220, 0.85)';
    ctx.fill();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#EA5B38';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#EA5B38';
    ctx.font = '900 28px ' + fontStack;
    ctx.textAlign = 'center';
    ctx.fillText(data.stamp, 0, 10);
    ctx.restore();

    /* 4 格数据 */
    var metrics = [
      { label: '本局出杯', val: data.cups + ' 杯', hi: false },
      { label: '顾客好评率', val: data.rating + '%', hi: false },
      { label: '最高连击', val: 'x' + data.maxCombo, hi: false },
      { label: '今日营收', val: '¥' + data.income, hi: true }
    ];
    for (var m = 0; m < metrics.length; m++) {
      var col = m % 2;
      var row = Math.floor(m / 2);
      var mx = 78 + col * 304;
      var my = 636 + row * 124;
      roundRectPath(ctx, mx, my, 286, 106, 22);
      ctx.fillStyle = metrics[m].hi ? '#FCE5DC' : '#F6F0E4';
      ctx.fill();
      ctx.fillStyle = '#586B61';
      ctx.font = '600 22px ' + fontStack;
      ctx.textAlign = 'center';
      ctx.fillText(metrics[m].label, mx + 143, my + 38);
      ctx.fillStyle = metrics[m].hi ? '#D04827' : '#173B2B';
      ctx.font = '900 38px ' + fontStack;
      ctx.fillText(metrics[m].val, mx + 143, my + 86);
    }

    /* 掉落徽章栏 */
    roundRectPath(ctx, 78, 898, 594, 134, 22);
    ctx.fillStyle = '#F6F0E4';
    ctx.fill();
    ctx.fillStyle = '#173B2B';
    ctx.font = '800 23px ' + fontStack;
    ctx.textAlign = 'left';
    ctx.fillText('本局徽章掉落（已收集 ' + data.totalUnlocked + '/6）', 104, 938);

    if (data.drops && data.drops.length > 0) {
      var dropText = data.drops.map(function (d) {
        return (d.ssr ? '★ ' : '● ') + d.name;
      }).join('   ');
      ctx.fillStyle = data.hasSSR ? '#9A6400' : '#23533D';
      ctx.font = '800 24px ' + fontStack;
      ctx.fillText(dropText, 104, 992, 542);
    } else {
      ctx.fillStyle = '#6C7D74';
      ctx.font = '600 22px ' + fontStack;
      ctx.fillText('本局暂无新掉落，再来一局冲刺隐藏款夜市限定杯！', 104, 992, 542);
    }

    /* 底部落款 */
    ctx.textAlign = 'center';
    ctx.fillStyle = '#173B2B';
    ctx.font = '900 26px ' + fontStack;
    ctx.fillText('《奶茶摆摊模拟器》· 60秒夜市手摇挑战', 375, 1122);
    ctx.fillStyle = '#6E7F76';
    ctx.font = '500 20px ' + fontStack;
    ctx.fillText('来评论区晒出你的出杯数，看看谁能掉出隐藏款！', 375, 1154);

    return canvas.toDataURL('image/png');
  }

  global.MilkTeaPoster = {
    generatePoster: generatePoster
  };
})(window);
