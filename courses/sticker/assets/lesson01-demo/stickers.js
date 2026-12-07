// 芋圆的 16 张表情：图是 AI 出的透明底 PNG（stickers.img.js），字是网页叠的；改字只改这里或页面输入框，不重新出图
var STICKERS = [
  { id: "s01", label: "开心", text: "好耶" },
  { id: "s02", label: "收到", text: "收到！" },
  { id: "s03", label: "没问题", text: "没问题" },
  { id: "s04", label: "谢谢", text: "谢谢你" },
  { id: "s05", label: "哭", text: "呜呜呜" },
  { id: "s06", label: "生气", text: "哼！" },
  { id: "s07", label: "震惊", text: "啊？" },
  { id: "s08", label: "困", text: "困了" },
  { id: "s09", label: "晚安", text: "晚安" },
  { id: "s10", label: "加油", text: "加油" },
  { id: "s11", label: "害羞", text: "嘿嘿" },
  { id: "s12", label: "思考", text: "让我想想" },
  { id: "s13", label: "吃饭", text: "吃饭啦" },
  { id: "s14", label: "抱抱", text: "抱抱" },
  { id: "s15", label: "无语", text: "……" },
  { id: "s16", label: "拜拜", text: "拜拜" }
];
var CHAR_NAME = "芋圆";

// 把一张表情画进 240×240 的 canvas：上面是角色，下面叠一句字（白色描边 + 葡萄紫字）
var StickerDraw = (function () {
  var FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  var S = 240;
  function fitText(ctx, text, maxW) {
    for (var size = 40; size >= 20; size -= 2) {
      ctx.font = "900 " + size + "px " + FONT;
      if (ctx.measureText(text).width <= maxW) return size;
    }
    return 20;
  }
  function draw(ctx, img, text, opts) {
    opts = opts || {};
    var dx = opts.dx || 0, dy = opts.dy || 0, sc = opts.scale || 1, rot = opts.rot || 0, sy = opts.sy || 1;
    ctx.clearRect(0, 0, S, S);
    var has = text && text.trim().length > 0;
    var boxH = has ? 194 : 228, boxW = 220;
    var k = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
    var w = img.naturalWidth * k, h = img.naturalHeight * k;
    var cx = S / 2, cy = 6 + boxH / 2;
    ctx.save();
    ctx.translate(cx + dx, cy + h / 2 + dy);          // 以脚底为基点缩放、压扁
    ctx.rotate(rot * Math.PI / 180);
    ctx.scale(sc, sc * sy);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
    if (has) {
      var t = text.trim();
      var size = fitText(ctx, t, 224);
      ctx.font = "900 " + size + "px " + FONT;
      ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.lineJoin = "round"; ctx.miterLimit = 2;
      var y = 232 - (40 - size) / 3;
      ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = Math.max(6, size / 5); ctx.strokeText(t, S / 2, y);
      ctx.fillStyle = "#5A3E8E"; ctx.fillText(t, S / 2, y);
    }
  }
  function loadImg(src) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error("图片没加载上")); };
      im.src = src;
    });
  }
  return { draw: draw, loadImg: loadImg, size: S };
})();
