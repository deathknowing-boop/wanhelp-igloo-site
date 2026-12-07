// 角色卡（第 2 节的 CHAR 抽成单独文件）：每一条片都 <script src="char.js"> 引它，
// 颜色、大小、口头禅只在这里写一次。第 7 节「同一张卡批量出片」就靠这个文件。
window.CHAR = {
  name: '饭团',
  body: '#FFFDF6', line: '#2B2233', nori: '#1F3B2D', blush: '#FF9A8B',
  size: 1.3,                              // 整体缩放
  signature: '跳起来摘星星',               // 招牌动作
  catchphrase: '明天见',                   // 每条片结尾同一句
};

// 画饭团：g 是 canvas 画笔，(x, y) 是脚底中点。
// o = { sq 压扁 0–0.3, blink 眨眼, arm 右手抬起 0–1, wave 左手挥动 0–1, smile 0–1, look 抬头看 0–1 }
window.drawRiceBall = function (g, x, y, o) {
  const c = window.CHAR, lerp = (a, b, k) => a + (b - a) * k;
  for (const v of [x, y, o.sq, o.arm]) if (!Number.isFinite(v)) throw new Error('饭团坐标不是数字');
  g.save(); g.translate(x, y); g.scale(c.size * (1 + o.sq), c.size * (1 - o.sq));
  g.strokeStyle = c.line; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
  const wv = Math.sin((o.wave || 0) * Math.PI * 6) * (o.wave > 0 && o.wave < 1 ? 1 : 0);
  g.beginPath(); g.moveTo(-150, -70); g.lineTo(lerp(-215, -150 + 60 * wv, o.waveUp || 0), lerp(-20, -380, o.waveUp || 0)); g.stroke();
  g.beginPath(); g.moveTo(150, -70); g.lineTo(lerp(215, 120, o.arm), lerp(-20, -400, o.arm)); g.stroke();
  g.fillStyle = c.body;
  g.beginPath();
  g.moveTo(0, -330); g.quadraticCurveTo(40, -330, 180, -60);
  g.quadraticCurveTo(210, 0, 150, 0); g.lineTo(-150, 0);
  g.quadraticCurveTo(-210, 0, -180, -60); g.quadraticCurveTo(-40, -330, 0, -330);
  g.fill(); g.stroke();
  g.fillStyle = c.nori; g.fillRect(-80, -120, 160, 120);
  g.fillStyle = c.line;
  const eh = o.blink ? 4 : 30, ly = -12 * (o.look || 0);
  g.beginPath(); g.ellipse(-55, -190 + ly, 15, eh / 2 + 2, 0, 0, 6.283); g.fill();
  g.beginPath(); g.ellipse(55, -190 + ly, 15, eh / 2 + 2, 0, 0, 6.283); g.fill();
  g.beginPath(); g.lineWidth = 7; g.arc(0, -160, 18, 0.15 * Math.PI, (0.15 + 0.7 * (o.smile || 0)) * Math.PI); g.stroke();
  g.fillStyle = c.blush;
  g.beginPath(); g.ellipse(-100, -150, 24, 14, 0, 0, 6.283); g.fill();
  g.beginPath(); g.ellipse(100, -150, 24, 14, 0, 0, 6.283); g.fill();
  g.restore();
};
