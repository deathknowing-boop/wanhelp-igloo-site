// 手绘地图海报：底图只是一张画，编号、路线、站名、时间、感受、标题全部由这里按 TRIP 叠上去
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var KEY = "trip-l1-checks-v1";
  var CHECKS = [
    { id: "order", t: "时间从早到晚，序号 1–7 连续" },
    { id: "names", t: "地图上的站名和行程表逐字一致" },
    { id: "pos", t: "每站标在对应的地标上（灯塔、渔港、栈桥……）" },
    { id: "route", t: "路线按序号走，不跳站" },
    { id: "nodraw", t: "底图里没有 AI 画的字、店招、标志" },
    { id: "note", t: "角落写了「示意图，不能当导航用」" }
  ];

  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  // 文字底下垫一块圆角纸片，宽度按实际文字量出来
  function pad(g, textEl, px, py, fill, stroke) {
    var b = textEl.getBBox();
    var r = el("rect", { x: b.x - px, y: b.y - py, width: b.width + px * 2, height: b.height + py * 2, rx: 12, fill: fill, stroke: stroke || "none", "stroke-width": 2 });
    g.insertBefore(r, g.firstChild);
    return r;
  }

  var stops = TRIP.stops;

  // 路线：按序号把站点连起来，用平滑曲线
  (function () {
    var g = document.getElementById("route");
    var d = "M" + stops[0].x + "," + stops[0].y;
    for (var i = 1; i < stops.length; i++) {
      var a = stops[i - 1], b = stops[i];
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var bend = b.bend || 0; // 需要绕开地标时在 TRIP 里给 bend
      var cx = mx - (b.y - a.y) * 0.18 + bend, cy = my + (b.x - a.x) * 0.18;
      d += " Q" + cx.toFixed(0) + "," + cy.toFixed(0) + " " + b.x + "," + b.y;
    }
    el("path", { d: d, fill: "none", stroke: "#FFFDF8", "stroke-width": 13, "stroke-linecap": "round", opacity: 0.85 }, g);
    el("path", { d: d, fill: "none", stroke: "#E46F5A", "stroke-width": 6, "stroke-linecap": "round", "stroke-dasharray": "2 14" }, g);
  })();

  // 站点：编号圆 + 时间站名标签
  (function () {
    var g = document.getElementById("pins");
    stops.forEach(function (s) {
      var pg = el("g", { "class": "pin", "data-n": s.n }, g);
      el("circle", { cx: s.x, cy: s.y, r: 25, fill: "#2C6E8F", stroke: "#FFFDF8", "stroke-width": 5 }, pg);
      el("text", { x: s.x, y: s.y + 10, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "#FFFFFF" }, pg, s.n);
      var lg = el("g", {}, pg);
      var anchor = s.lx < 0 ? "end" : "start";
      var tx = s.x + s.lx, ty = s.y + s.ly;
      var t = el("text", { x: tx, y: ty, "text-anchor": anchor, "font-size": 30, "font-weight": 900, fill: "#1B2A33", "class": "stop-name" }, lg);
      el("tspan", { fill: "#C24F3B", "font-size": 24, "font-weight": 800 }, t, s.time + " ");
      el("tspan", {}, t, s.name);
      pad(lg, t, 12, 6, "rgba(255,253,248,0.92)", "rgba(44,110,143,0.35)");
    });
  })();

  // 标题
  (function () {
    var g = document.getElementById("head");
    var t1 = el("text", { x: 60, y: 104, "font-size": 64, "font-weight": 900, fill: "#2C6E8F", "letter-spacing": 2 }, g, TRIP.title);
    el("text", { x: 62, y: 152, "font-size": 26, "font-weight": 700, fill: "#4A5A64" }, g, TRIP.date + " · " + TRIP.summary);
    void t1;
  })();

  // 底部：一句感受时间线（放在空着的海面上，两列）
  (function () {
    var g = document.getElementById("side");
    var x0 = 40, y0 = 1178, w = 920, lh = 32, half = Math.ceil(stops.length / 2);
    el("rect", { x: x0, y: y0, width: w, height: 186, rx: 20, fill: "rgba(255,253,248,0.9)", stroke: "rgba(44,110,143,0.3)", "stroke-width": 2 }, g);
    el("text", { x: x0 + 26, y: y0 + 38, "font-size": 24, "font-weight": 900, fill: "#2C6E8F" }, g, "这一天");
    stops.forEach(function (s, i) {
      var col = i < half ? 0 : 1, row = i < half ? i : i - half;
      var x = x0 + 26 + col * 450, y = y0 + 70 + row * lh;
      el("circle", { cx: x + 12, cy: y - 7, r: 13, fill: "#2C6E8F" }, g);
      el("text", { x: x + 12, y: y, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "#fff" }, g, s.n);
      el("text", { x: x + 36, y: y, "font-size": 19, fill: "#1B2A33" }, g, s.time + "  " + s.feel);
    });
  })();

  // 页脚说明
  (function () {
    var g = document.getElementById("foot");
    var t = el("text", { x: 500, y: 1396, "text-anchor": "middle", "font-size": 18, "font-weight": 700, fill: "#4A5A64" }, g, TRIP.footnote);
    pad(g, t, 14, 5, "rgba(255,253,248,0.88)");
    // 指北：只画箭头和字母 N，示意
    var c = el("g", { transform: "translate(930,72)" }, g);
    el("circle", { r: 40, fill: "rgba(255,253,248,0.9)", stroke: "#2C6E8F", "stroke-width": 3 }, c);
    el("path", { d: "M0,-30 L12,8 L0,2 L-12,8 Z", fill: "#E46F5A" }, c);
    el("text", { y: 30, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#2C6E8F" }, c, "北");
  })();

  // 行程表
  (function () {
    var tb = document.querySelector("#tbl tbody");
    stops.forEach(function (s) {
      var tr = document.createElement("tr");
      [s.n, s.time, s.name, s.feel, s.pos].forEach(function (v, i) {
        var td = document.createElement("td");
        td.textContent = v;
        if (i === 2) td.className = "b";
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
  })();

  // 核对清单（存储读写都包 try/catch，不能存也照常能勾）
  (function () {
    var canSave = true, state = {};
    var note = document.getElementById("saveNote");
    try { state = JSON.parse(window.localStorage.getItem(KEY) || "{}") || {}; } catch (e) { canSave = false; state = {}; }
    if (!canSave) note.textContent = "这个浏览器不允许保存，刷新后勾选会清空。";
    var ul = document.getElementById("checks"), score = document.getElementById("score");
    function render() {
      var n = 0; CHECKS.forEach(function (c) { if (state[c.id]) n++; });
      score.textContent = "已核对 " + n + " / " + CHECKS.length + (n === CHECKS.length ? " · 可以打印了" : "");
    }
    CHECKS.forEach(function (c) {
      var li = document.createElement("li");
      var lab = document.createElement("label");
      var box = document.createElement("input");
      box.type = "checkbox"; box.checked = !!state[c.id]; box.setAttribute("data-id", c.id);
      box.addEventListener("change", function () {
        state[c.id] = box.checked;
        if (canSave) { try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { canSave = false; note.textContent = "这个浏览器不允许保存，刷新后勾选会清空。"; } }
        render();
      });
      lab.appendChild(box);
      lab.appendChild(document.createTextNode(c.t));
      li.appendChild(lab); ul.appendChild(li);
    });
    render();
  })();

  document.getElementById("btnPrint").addEventListener("click", function () { window.print(); });
})();
