// 年度数据卡 1080 × 1440 的计算和 canvas 排版。图表全部手写，不加载任何图表库。
// yearStats(d) 只算数；drawDataCard(canvas, d) 画卡，并返回每根柱子、每个点的位置，验收脚本拿它对数据
(function () {
  var W = 1080, H = 1440, PAD = 64;
  var FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  var C = { paper: "#FAF7F0", card: "#FFFFFF", navy: "#1F2A44", navySoft: "#C9D0DE", muted: "#5B6172", light: "#9A9DA8", gold: "#C9A227", goldInk: "#9C7A12", goldSoft: "#F5ECCB", rose: "#E8A9A0", roseInk: "#B5655A", roseSoft: "#F8E3DF", line: "#ECE5D6", grid: "#E6E1D6" };

  function font(s, w) { return (w || 400) + " " + s + "px " + FONT; }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function num(v) { var n = Number(v); return isFinite(n) && n >= 0 ? n : 0; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function fmt(v) { var s = String(r1(v)); return s; }
  function niceCeil(m) {
    if (!(m > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(m)));
    var steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    for (var i = 0; i < steps.length; i++) if (steps[i] * p >= m - 1e-9) return steps[i] * p;
    return 10 * p;
  }
  function splitCities(s) { return String(s || "").split(/[、,，;；\/\s]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function daysIn(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365; }

  window.yearStats = function (d) {
    var books = d.books.map(num), steps = d.steps.map(num), mood = d.mood.map(function (v) { var n = Math.round(num(v)); return Math.max(1, Math.min(5, n || 1)); });
    var sum = function (a) { return a.reduce(function (s, v) { return s + v; }, 0); };
    var maxOf = function (a) { var m = Math.max.apply(null, a); return { v: m, months: a.map(function (v, i) { return v === m ? i + 1 : 0; }).filter(Boolean) }; };
    var seen = {}, order = [];
    var cityByMonth = d.cities.map(function (s) { var a = splitCities(s); a.forEach(function (c) { if (!seen[c]) { seen[c] = 1; order.push(c); } }); return a; });
    var st = r1(sum(steps));
    return {
      books: books, steps: steps, mood: mood, cityByMonth: cityByMonth,
      booksTotal: sum(books), booksMax: maxOf(books),
      stepsTotal: st, stepsMax: maxOf(steps), dailyAvg: Math.round(st * 10000 / daysIn(d.year || 2026)),
      cities: order, cityCount: order.length, moodMax: maxOf(mood)
    };
  };

  function monthsText(ms) { return ms.map(function (m) { return m + " 月"; }).join("、"); }

  window.DATACARD_SIZE = { w: W, h: H };
  window.drawDataCard = function (canvas, d) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d"), S = window.yearStats(d), G = {};
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";

    // ---- 标题 ----
    ctx.fillStyle = C.navy; ctx.font = font(56, 900);
    var title = d.title || "";
    var ts = 56; while (ctx.measureText(title).width > W - PAD * 2 - 170 && ts > 34) { ts -= 2; ctx.font = font(ts, 900); }
    ctx.fillText(title, PAD, 118);
    ctx.font = font(22, 800); var tag = "示范数据", tw = ctx.measureText(tag).width + 32;
    ctx.fillStyle = C.roseSoft; rr(ctx, W - PAD - tw, 80, tw, 46, 23); ctx.fill();
    ctx.fillStyle = C.roseInk; ctx.fillText(tag, W - PAD - tw + 16, 111);
    ctx.fillStyle = C.muted; ctx.font = font(23, 500);
    ctx.fillText("每个数字都是自己记的，图表由网页按这些数字画出", PAD, 166);

    // ---- 4 个大数字 ----
    var kpis = [
      { big: String(S.booksTotal), unit: "本", lab: "全年读书" },
      { big: fmt(S.stepsTotal), unit: "万步", lab: "全年步数" },
      { big: String(S.cityCount), unit: "座", lab: "去过的城市" },
      { big: S.booksMax.v > 0 ? monthsText(S.booksMax.months.slice(0, 2)) : "—", unit: "", lab: S.booksMax.v > 0 ? "读得最多（" + S.booksMax.v + " 本）" : "这一年没记读书" }
    ];
    var kw = (W - PAD * 2 - 3 * 20) / 4, ky = 200, kh = 156;
    G.kpi = [];
    kpis.forEach(function (k, i) {
      var x = PAD + i * (kw + 20);
      ctx.fillStyle = C.card; rr(ctx, x, ky, kw, kh, 22); ctx.fill();
      ctx.fillStyle = i === 3 ? C.gold : C.navy; ctx.fillRect(x + 22, ky + 22, 36, 5);
      var bs = 54; ctx.font = font(bs, 900);
      ctx.font = font(22, 700); var uw = k.unit ? ctx.measureText(k.unit).width + 6 : 0;
      ctx.font = font(bs, 900);
      while (ctx.measureText(k.big).width + uw > kw - 40 && bs > 26) { bs -= 2; ctx.font = font(bs, 900); }
      var bw = ctx.measureText(k.big).width;
      ctx.fillStyle = i === 3 ? C.goldInk : C.navy; ctx.fillText(k.big, x + 22, ky + 94);
      if (k.unit) { ctx.fillStyle = C.muted; ctx.font = font(22, 700); ctx.fillText(k.unit, x + 22 + bw + 6, ky + 94); }
      ctx.fillStyle = C.muted; ctx.font = font(21, 500); ctx.fillText(k.lab, x + 22, ky + 134);
      G.kpi.push(k.big + (k.unit ? " " + k.unit : ""));
    });

    // ---- 柱状：每月读书 ----
    var px0 = PAD + 46, px1 = W - PAD - 10, slot = (px1 - px0) / 12;
    function panel(y, h) { ctx.fillStyle = C.card; rr(ctx, PAD, y, W - PAD * 2, h, 24); ctx.fill(); }
    function axis(top, base, max, unitTxt) {
      ctx.font = font(17, 500); ctx.textAlign = "right";
      [0, 0.5, 1].forEach(function (f) {
        var y = base - (base - top) * f;
        ctx.fillStyle = C.grid; ctx.fillRect(px0, Math.round(y), px1 - px0, 1.5);
        ctx.fillStyle = C.light; ctx.fillText(fmt(max * f), px0 - 10, y + 6);
      });
      ctx.textAlign = "left";
    }
    function monthLabels(y) {
      ctx.fillStyle = C.muted; ctx.font = font(18, 600); ctx.textAlign = "center";
      for (var i = 0; i < 12; i++) ctx.fillText((i + 1) + "月", px0 + slot * (i + 0.5), y);
      ctx.textAlign = "left";
    }
    var b0 = 390; panel(b0, 340);
    ctx.fillStyle = C.navy; ctx.font = font(27, 800); ctx.fillText("每月读书（本）", PAD + 28, b0 + 48);
    ctx.fillStyle = C.light; ctx.font = font(19, 500); ctx.textAlign = "right";
    ctx.fillText("金色 = 读得最多的月份", W - PAD - 28, b0 + 46); ctx.textAlign = "left";
    var btop = b0 + 92, bbase = b0 + 290, bmax = niceCeil(S.booksMax.v);
    axis(btop, bbase, bmax);
    G.books = { top: btop, base: bbase, axisMax: bmax, bars: [] };
    S.books.forEach(function (v, i) {
      var h = (bbase - btop) * v / bmax, bw = 44, x = px0 + slot * (i + 0.5) - bw / 2, y = bbase - h;
      var isMax = v > 0 && v === S.booksMax.v;
      ctx.fillStyle = isMax ? C.gold : C.navy;
      if (h > 0) { rr(ctx, x, y, bw, h, Math.min(8, h / 2)); ctx.fill(); ctx.fillRect(x, y + Math.min(8, h / 2), bw, h - Math.min(8, h / 2)); }
      ctx.fillStyle = isMax ? C.goldInk : C.navy; ctx.font = font(20, 800); ctx.textAlign = "center";
      ctx.fillText(fmt(v), x + bw / 2, y - 10); ctx.textAlign = "left";
      G.books.bars.push({ m: i + 1, v: v, x: x, y: y, w: bw, h: h, color: isMax ? "gold" : "navy" });
    });
    monthLabels(bbase + 32);

    // ---- 折线：每月步数 ----
    var l0 = 752; panel(l0, 320);
    ctx.fillStyle = C.navy; ctx.font = font(27, 800); ctx.fillText("每月步数（万步）", PAD + 28, l0 + 48);
    ctx.fillStyle = C.light; ctx.font = font(19, 500); ctx.textAlign = "right";
    ctx.fillText("平均每天约 " + S.dailyAvg.toLocaleString("en-US") + " 步", W - PAD - 28, l0 + 46); ctx.textAlign = "left";
    var ltop = l0 + 100, lbase = l0 + 270, lmax = niceCeil(S.stepsMax.v);
    axis(ltop, lbase, lmax);
    G.steps = { top: ltop, base: lbase, axisMax: lmax, pts: [] };
    var pts = S.steps.map(function (v, i) { return { m: i + 1, v: v, x: px0 + slot * (i + 0.5), y: lbase - (lbase - ltop) * v / lmax }; });
    ctx.strokeStyle = C.navy; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke();
    pts.forEach(function (p) {
      var isMax = p.v > 0 && p.v === S.stepsMax.v;
      ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(p.x, p.y, isMax ? 12 : 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isMax ? C.gold : C.rose; ctx.beginPath(); ctx.arc(p.x, p.y, isMax ? 9 : 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isMax ? C.goldInk : C.muted; ctx.font = font(isMax ? 19 : 16, isMax ? 800 : 600); ctx.textAlign = "center";
      ctx.fillText(fmt(p.v), p.x, p.y - 18); ctx.textAlign = "left";
      G.steps.pts.push({ m: p.m, v: p.v, x: p.x, y: p.y, max: isMax });
    });
    monthLabels(lbase + 32);

    // ---- 城市月历格 ----
    var c0 = 1094, ch = 290; panel(c0, ch);
    var half = (W - PAD * 2) / 2;
    ctx.fillStyle = C.navy; ctx.font = font(26, 800); ctx.fillText("去过的城市（" + S.cityCount + " 座）", PAD + 28, c0 + 46);
    var gx = PAD + 28, gy = c0 + 70, cw = (half - 28 - 20 - 3 * 8) / 4, chh = 58;
    G.cities = [];
    S.cityByMonth.forEach(function (names, i) {
      var x = gx + (i % 4) * (cw + 8), y = gy + Math.floor(i / 4) * (chh + 8);
      ctx.fillStyle = names.length ? C.roseSoft : "#F4F1EA"; rr(ctx, x, y, cw, chh, 12); ctx.fill();
      ctx.fillStyle = names.length ? C.roseInk : C.light; ctx.font = font(15, 700); ctx.fillText((i + 1) + "月", x + 10, y + 21);
      if (names.length) {
        var t = names.join("、"), fs = 21; ctx.font = font(fs, 800);
        while (ctx.measureText(t).width > cw - 16 && fs > 12) { fs--; ctx.font = font(fs, 800); }
        ctx.fillStyle = C.navy; ctx.fillText(t, x + 10, y + 48);
      }
      G.cities.push({ m: i + 1, names: names });
    });

    // ---- 心情点阵 ----
    var mx0 = PAD + half + 10;
    ctx.fillStyle = C.navy; ctx.font = font(26, 800); ctx.fillText("每月心情（1–5 分）", mx0, c0 + 46);
    var dx = (half - 10 - 28) / 12, dy = 28, dTop = c0 + 82;
    G.mood = [];
    S.mood.forEach(function (v, i) {
      var x = mx0 + dx * (i + 0.5), isMax = v === S.moodMax.v;
      for (var k = 0; k < 5; k++) {
        var y = dTop + (4 - k) * dy + 10;
        ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2);
        if (k < v) { ctx.fillStyle = isMax ? C.gold : C.rose; ctx.fill(); }
        else { ctx.strokeStyle = C.navySoft; ctx.lineWidth = 2; ctx.stroke(); }
      }
      ctx.fillStyle = C.muted; ctx.font = font(15, 600); ctx.textAlign = "center"; ctx.fillText(String(i + 1), x, dTop + 5 * dy + 22); ctx.textAlign = "left";
      G.mood.push({ m: i + 1, v: v, filled: v });
    });
    ctx.fillStyle = C.goldInk; ctx.font = font(18, 700);
    ctx.fillText("最好的月份：" + monthsText(S.moodMax.months), mx0, c0 + ch - 20);

    // ---- 页脚 ----
    ctx.fillStyle = C.light; ctx.font = font(19, 500); ctx.textAlign = "center";
    ctx.fillText("示范数据 · 虚构人物阿禾 · 只有自己的数字，没有和别人比", W / 2, H - 26);
    ctx.textAlign = "left";
    G.stats = S;
    return G;
  };
})();
