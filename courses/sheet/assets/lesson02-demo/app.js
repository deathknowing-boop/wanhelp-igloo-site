// 周报预览（第 02 节示范）：汇总和一句话结论的算法和 ai-run/weekly.py 一样
(function () {
  "use strict";
  var RULES = {
    week1: Date.UTC(2026, 9, 26),               // 第 1 周从 10 月 26 日（周一）开始，周一到周日算一周
    cats: ["面包", "蛋糕", "饮品", "西点"],
    colors: ["#9A4A2B", "#2F80C0", "#3A8E5C", "#C9A227"]
  };
  var KEY = "sheet-l2-week-v1";
  var $ = function (id) { return document.getElementById(id); };
  var rows = window.SHEET_ROWS || [];
  var DAY = 86400000;

  // ---- 汇总：按周 × 品类 ----
  var M = {}, TOT = {}, weeks = [];
  rows.forEach(function (r) {
    var p = r[0].split("-");
    var w = Math.floor((Date.UTC(+p[0], +p[1] - 1, +p[2]) - RULES.week1) / DAY / 7) + 1;
    if (!M[w]) { M[w] = {}; RULES.cats.forEach(function (c) { M[w][c] = 0; }); TOT[w] = 0; weeks.push(w); }
    M[w][r[1]] += r[4]; TOT[w] += r[4];
  });
  weeks.sort(function (a, b) { return a - b; });

  function span(w) {
    var a = new Date(RULES.week1 + (w - 1) * 7 * DAY), b = new Date(a.getTime() + 6 * DAY);
    return (a.getUTCMonth() + 1) + "/" + a.getUTCDate() + "–" + (b.getUTCMonth() + 1) + "/" + b.getUTCDate();
  }
  function yuan(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function pctTxt(x) { return (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + "%"; }

  function conclusion(w) {
    if (w === weeks[0]) return "第 " + w + " 周（" + span(w) + "）卖了 " + yuan(TOT[w]) + " 元。这是第一周，没有上周可比。";
    var p = w - 1, diff = TOT[w] - TOT[p];
    var s = "第 " + w + " 周（" + span(w) + "）卖了 " + yuan(TOT[w]) + " 元，比第 " + p + " 周" + (diff >= 0 ? "多" : "少") + " " + yuan(Math.abs(diff)) + " 元（" + pctTxt(diff / TOT[p]) + "）";
    var ch = {}; RULES.cats.forEach(function (c) { ch[c] = M[w][c] - M[p][c]; });
    var up = RULES.cats[0], dn = RULES.cats[0];
    RULES.cats.forEach(function (c) { if (ch[c] > ch[up]) up = c; if (ch[c] < ch[dn]) dn = c; });
    s += ch[up] > 0 ? "；涨得最多的是" + up + "（+" + yuan(ch[up]) + " 元）" : "；没有品类上涨";
    s += ch[dn] < 0 ? "，跌得最多的是" + dn + "（−" + yuan(-ch[dn]) + " 元）。" : "，没有品类下跌。";
    return s;
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var SVGNS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs, text) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }

  function drawChart(sel) {
    var box = $("chart"); box.innerHTML = "";
    var W = 360, H = 230, L = 44, R = 8, T = 12, B = 34;
    var max = 0; weeks.forEach(function (w) { RULES.cats.forEach(function (c) { max = Math.max(max, M[w][c]); }); });
    var top = Math.ceil(max / 500) * 500;
    var svg = sv("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "每周各品类销售额柱状图" });
    for (var g = 0; g <= top; g += 500) {
      var y = T + (H - T - B) * (1 - g / top);
      svg.appendChild(sv("line", { x1: L, x2: W - R, y1: y, y2: y, stroke: "#EADBD1", "stroke-width": 1 }));
      svg.appendChild(sv("text", { x: L - 6, y: y + 4, "text-anchor": "end", "font-size": 10, fill: "#94827A" }, yuan(g)));
    }
    var gw = (W - L - R) / weeks.length, bw = (gw - 14) / RULES.cats.length;
    weeks.forEach(function (w, i) {
      var x0 = L + i * gw + 7;
      if (w === sel) svg.appendChild(sv("rect", { x: L + i * gw + 2, y: T - 4, width: gw - 4, height: H - T - B + 8, rx: 8, fill: "#E3EFF9" }));
      RULES.cats.forEach(function (c, j) {
        var h = (H - T - B) * M[w][c] / top;
        var r = sv("rect", { x: x0 + j * bw + 1, y: T + (H - T - B) - h, width: bw - 2, height: h, rx: 2, fill: RULES.colors[j], opacity: w === sel ? 1 : 0.38 });
        r.appendChild(sv("title", {}, "第 " + w + " 周 " + c + "：" + yuan(M[w][c]) + " 元"));
        svg.appendChild(r);
      });
      svg.appendChild(sv("text", { x: L + i * gw + gw / 2, y: H - 14, "text-anchor": "middle", "font-size": 11.5, "font-weight": w === sel ? 800 : 600, fill: w === sel ? "#1D5F97" : "#5E4C43" }, "第 " + w + " 周"));
      svg.appendChild(sv("text", { x: L + i * gw + gw / 2, y: H - 2, "text-anchor": "middle", "font-size": 9.5, fill: "#94827A" }, yuan(TOT[w])));
    });
    box.appendChild(svg);
    $("chartNote").textContent = "高亮：第 " + sel + " 周";
  }

  function render(sel) {
    Array.prototype.forEach.call($("weeks").children, function (b) { b.classList.toggle("on", +b.getAttribute("data-w") === sel); b.setAttribute("aria-pressed", +b.getAttribute("data-w") === sel); });
    $("oneLine").textContent = conclusion(sel);
    var hasPrev = sel !== weeks[0], p = sel - 1;
    var k = $("kpis"); k.innerHTML = "";
    var diff = hasPrev ? TOT[sel] - TOT[p] : null;
    [["第 " + sel + " 周合计", yuan(TOT[sel])], [hasPrev ? "第 " + p + " 周" : "上周", hasPrev ? yuan(TOT[p]) : "—"],
     ["增减（元）", hasPrev ? (diff >= 0 ? "+" : "−") + yuan(Math.abs(diff)) : "—"], ["环比", hasPrev ? pctTxt(diff / TOT[p]) : "—"]].forEach(function (x, i) {
      var c = el("div", "kpi" + (i === 0 ? " main" : "") + (i >= 2 && hasPrev ? (diff >= 0 ? " up" : " down") : ""));
      c.appendChild(el("b", null, x[1])); c.appendChild(el("span", null, x[0])); k.appendChild(c);
    });
    $("tblTitle").textContent = "第 " + sel + " 周 · 按品类";
    var t = $("tbl"); t.innerHTML = "";
    var hr = el("tr"); ["品类", "本周", "上周", "增减", "环比"].forEach(function (h) { hr.appendChild(el("th", null, h)); }); t.appendChild(hr);
    RULES.cats.concat(["合计"]).forEach(function (c) {
      var a = c === "合计" ? TOT[sel] : M[sel][c];
      var b = hasPrev ? (c === "合计" ? TOT[p] : M[p][c]) : null;
      var tr = el("tr", c === "合计" ? "sum" : "");
      tr.appendChild(el("td", null, c)); tr.appendChild(el("td", "num", yuan(a)));
      tr.appendChild(el("td", "num", hasPrev ? yuan(b) : "—"));
      var d = hasPrev ? a - b : null;
      tr.appendChild(el("td", "num " + (d === null ? "" : d >= 0 ? "up" : "down"), d === null ? "—" : (d >= 0 ? "+" : "−") + yuan(Math.abs(d))));
      tr.appendChild(el("td", "num " + (d === null ? "" : d >= 0 ? "up" : "down"), d === null ? "—" : pctTxt(d / b)));
      t.appendChild(tr);
    });
    drawChart(sel);
  }

  // 图例
  RULES.cats.forEach(function (c, j) {
    var s = el("span", "lg"); var dot = el("i"); dot.style.background = RULES.colors[j]; s.appendChild(dot); s.appendChild(document.createTextNode(c)); $("legend").appendChild(s);
  });

  // 读回校验
  var rb = window.SHEET_READBACK;
  if (rb) {
    var ul = $("rb");
    rb.sheets.forEach(function (s) {
      var li = el("li"); li.appendChild(el("b", null, "「" + s + "」第 2 行")); li.appendChild(el("span", null, rb.line2[s])); ul.appendChild(li);
    });
    var li2 = el("li", "chk");
    li2.appendChild(el("b", null, "合计核对"));
    li2.appendChild(el("span", null, "明细 " + rb.detail_rows + " 行合计 " + yuan(rb.detail_total) + " 元 ＝ 按周×品类合计 " + yuan(rb.matrix_total) + " 元；周报第 4 周 " + yuan(rb.report_latest_total) + " 元 ＝ 按周×品类第 4 周 " + yuan(rb.matrix_latest_total) + " 元；图表 " + rb.charts + " 张"));
    ul.appendChild(li2);
    $("rbBadge").textContent = rb.ok ? "全部对得上" : "有对不上的";
    $("rbBadge").classList.toggle("bad", !rb.ok);
  }

  // 记住选的周
  var sel = weeks[weeks.length - 1];
  try { var saved = parseInt(window.localStorage.getItem(KEY), 10); if (weeks.indexOf(saved) >= 0) sel = saved; }
  catch (e) { $("saveNote").textContent = "这个浏览器不允许保存，刷新后回到最新一周。"; }
  weeks.forEach(function (w) {
    var b = el("button", null, "第 " + w + " 周"); b.type = "button"; b.setAttribute("data-w", w);
    b.addEventListener("click", function () {
      sel = w; render(sel);
      try { window.localStorage.setItem(KEY, String(w)); } catch (e) { $("saveNote").textContent = "这个浏览器不允许保存，刷新后回到最新一周。"; }
    });
    $("weeks").appendChild(b);
  });
  render(sel);
})();
