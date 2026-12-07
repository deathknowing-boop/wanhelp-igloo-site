// 9 格旅行手账：每格一张小图＋一句话；「导出」用 canvas 合成 1080 宽长图（图片来自 journal.img.js 里的 data，避免本地图片不能导出）
var JOURNAL = {
  title: "盐灯镇 · 一日慢走",           // 标题
  sub: "某个晴天的周六 · 9 个小片段",    // 副标题
  foot: "地名虚构 · 图为 AI 生成的示范图 · 字由网页排版",
  // 每格：time 时间（可写「第二天」），text 一句话（16 字以内），img 图片编号（对应 img/c01.jpg 和 journal.img.js）
  cells: [
    { time: "07:30", text: "草坡上等太阳出海面", img: "c01" },
    { time: "08:40", text: "虾饼还烫，边走边吃", img: "c02" },
    { time: "10:00", text: "一面墙的贝壳，数不过来", img: "c03" },
    { time: "12:00", text: "鱼丸汤，窗外是海声", img: "c04" },
    { time: "14:00", text: "挑了五颗白石子", img: "c05" },
    { time: "16:00", text: "寄给一个月后的自己", img: "c06" },
    { time: "18:10", text: "太阳落进海里才回头", img: "c07" },
    { time: "19:20", text: "回程车窗外一串灯", img: "c08" },
    { time: "第二天", text: "石子摆在书桌上", img: "c09" }
  ]
};

(function () {
  var IMG = window.JOURNAL_IMG || {};
  var C = { sand: "#F7EFE2", card: "#FFFDF8", main: "#2C6E8F", coral: "#E46F5A", coralInk: "#C24F3B", ink: "#1B2A33", muted: "#4A5A64", line: "rgba(44,110,143,0.22)" };
  var FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  var status = document.getElementById("status");

  // ---- 页面 ----
  document.getElementById("title").textContent = JOURNAL.title;
  document.getElementById("sub").textContent = JOURNAL.sub;
  document.getElementById("foot").textContent = JOURNAL.foot;
  var grid = document.getElementById("grid");
  JOURNAL.cells.forEach(function (c, i) {
    var fig = document.createElement("figure");
    fig.className = "cell";
    var img = document.createElement("img");
    img.src = IMG[c.img] || ("img/" + c.img + ".jpg");
    img.alt = c.text;
    var n = document.createElement("span");
    n.className = "n"; n.textContent = i + 1;
    var cap = document.createElement("figcaption");
    var t = document.createElement("b"); t.textContent = c.time;
    cap.appendChild(t); cap.appendChild(document.createTextNode(c.text));
    fig.appendChild(img); fig.appendChild(n); fig.appendChild(cap);
    grid.appendChild(fig);
  });

  // ---- 导出 ----
  var W = 1080, M = 48, GAP = 24, CW = (W - M * 2 - GAP * 2) / 3, PADC = 10, IMGW = CW - PADC * 2;
  var CAP_FONT = 26, CAP_LH = 36, HEAD = 220;

  function loadAll() {
    return Promise.all(JOURNAL.cells.map(function (c) {
      return new Promise(function (res, rej) {
        var im = new Image();
        im.onload = function () { res(im); };
        im.onerror = function () { rej(new Error("图片没加载上：" + c.img)); };
        im.src = IMG[c.img] || ("img/" + c.img + ".jpg");
      });
    }));
  }
  // 中文按字换行
  function wrap(ctx, text, maxW) {
    var lines = [], cur = "";
    for (var i = 0; i < text.length; i++) {
      var t = cur + text[i];
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = text[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function compose(imgs) {
    var probe = document.createElement("canvas").getContext("2d");
    probe.font = "500 " + CAP_FONT + "px " + FONT;
    var capLines = JOURNAL.cells.map(function (c) { return wrap(probe, c.time + "  " + c.text, IMGW); });
    var maxLines = Math.max.apply(null, capLines.map(function (l) { return l.length; }));
    var cardH = PADC + IMGW + 14 + maxLines * CAP_LH + 12;
    var H = HEAD + cardH * 3 + GAP * 2 + 110;
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    ctx.fillStyle = C.sand; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; rr(ctx, 18, 18, W - 36, H - 36, 26); ctx.stroke();
    ctx.fillStyle = C.main; ctx.font = "900 64px " + FONT; ctx.textBaseline = "alphabetic";
    ctx.fillText(JOURNAL.title, M, 118);
    ctx.fillStyle = C.muted; ctx.font = "600 28px " + FONT;
    ctx.fillText(JOURNAL.sub, M + 2, 166);
    ctx.fillStyle = C.coral; ctx.fillRect(M, 190, 120, 6);
    JOURNAL.cells.forEach(function (c, i) {
      var col = i % 3, row = Math.floor(i / 3);
      var x = M + col * (CW + GAP), y = HEAD + row * (cardH + GAP);
      ctx.save(); ctx.shadowColor = "rgba(44,110,143,0.14)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
      ctx.fillStyle = C.card; rr(ctx, x, y, CW, cardH, 18); ctx.fill(); ctx.restore();
      var im = imgs[i], s = Math.min(im.naturalWidth, im.naturalHeight);
      ctx.save(); rr(ctx, x + PADC, y + PADC, IMGW, IMGW, 12); ctx.clip();
      ctx.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, x + PADC, y + PADC, IMGW, IMGW);
      ctx.restore();
      ctx.fillStyle = C.main; ctx.beginPath(); ctx.arc(x + PADC + 24, y + PADC + 24, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "900 20px " + FONT; ctx.textAlign = "center"; ctx.fillText(String(i + 1), x + PADC + 24, y + PADC + 31); ctx.textAlign = "left";
      ctx.font = "500 " + CAP_FONT + "px " + FONT;
      capLines[i].forEach(function (ln, k) {
        var ty = y + PADC + IMGW + 14 + CAP_LH * (k + 1) - 9;
        if (k === 0 && ln.indexOf(c.time) === 0) {
          ctx.fillStyle = C.coralInk; ctx.font = "800 " + CAP_FONT + "px " + FONT; ctx.fillText(c.time, x + PADC, ty);
          var tw = ctx.measureText(c.time).width;
          ctx.fillStyle = C.ink; ctx.font = "500 " + CAP_FONT + "px " + FONT; ctx.fillText(ln.slice(c.time.length), x + PADC + tw, ty);
        } else { ctx.fillStyle = C.ink; ctx.fillText(ln, x + PADC, ty); }
      });
    });
    ctx.fillStyle = C.muted; ctx.font = "500 22px " + FONT; ctx.textAlign = "center";
    ctx.fillText(JOURNAL.foot, W / 2, H - 60); ctx.textAlign = "left";
    return cv;
  }

  var btn = document.getElementById("btnExport");
  btn.addEventListener("click", function () {
    btn.disabled = true; status.textContent = "正在合成……";
    loadAll().then(function (imgs) {
      var cv = compose(imgs);
      cv.toBlob(function (blob) {
        if (!blob) { status.textContent = "合成失败：浏览器没给出图片。"; btn.disabled = false; return; }
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "盐灯镇手账-1080.png";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        status.textContent = "已导出：" + cv.width + " × " + cv.height + " 像素，" + Math.round(blob.size / 1024) + " KB。";
        status.setAttribute("data-w", cv.width); status.setAttribute("data-h", cv.height);
        btn.disabled = false;
      }, "image/png");
    }).catch(function (e) {
      status.textContent = "导出失败：" + e.message; btn.disabled = false;
    });
  });
})();
