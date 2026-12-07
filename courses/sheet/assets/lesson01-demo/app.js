// 表格体检（第 01 节示范）：规则和 ai-run/clean.py 一条一条对应，结果应当一样
(function () {
  "use strict";

  // ===== 规则表：改规则只改这里 =====
  var RULES = {
    cols: ["日期", "品类", "品名", "数量", "金额"], // 示范页只认这几列表头
    cats: ["面包", "蛋糕", "饮品", "西点"],          // 品类统一成这四个
    catFix: { "麵包": "面包", "西點": "西点", "饮料": "饮品" }, // 繁体和别名
    defaultYear: "2026",                             // 没写年份的按 2026 年
    numJunk: /[元个件份盒杯,，\s]/g                   // 数字里要去掉的字
  };
  var KEY = "sheet-l1-checkup-v1";
  var ISSUE_INFO = [
    ["标题行", "表头上面多出来的一行标题，汇总时会被当成数据。", "删掉，只留表头和数据。"],
    ["重复行", "统一写法以后，和前面某一行一模一样。", "只留第一次出现的那行。"],
    ["首尾空格", "「 牛角包」和「牛角包」看着一样，汇总时算成两样。", "去掉每一格前后的空格（含全角空格）。"],
    ["日期写法不一", "同一列里有 2026-11-02、2026/11/2、11月2日 三种写法，按周汇总会漏。", "统一成 2026-11-02；没写年份的按 2026 年。"],
    ["数字存成文字", "「168元」「１６８」「7个」不是数字，求和时会被跳过。", "只留数字。"],
    ["品类写法不一", "「面包类」「麵包」「饮料」各算一类，汇总会多出几列。", "统一成 面包／蛋糕／饮品／西点。"],
    ["品类空着", "多半是原表合并单元格，拆开后只有第一格有字。", "按同一品名在别的行里的品类补上。"],
    ["要你核", "同一天同一品名出现两次，但数字不一样。可能是真卖了两次，也可能是录错。", "不删，列出来，你自己核。"]
  ];

  var $ = function (id) { return document.getElementById(id); };
  var FW = "０１２３４５６７８９．", HW = "0123456789.";
  var last = null;

  // ---- csv 解析（支持引号） ----
  function parseCSV(text) {
    text = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
    var rows = [], row = [], cell = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function toCSV(rows) {
    return rows.map(function (r) {
      return r.map(function (c) { return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(",");
    }).join("\n") + "\n";
  }

  // ---- 单格的规则 ----
  function fw(s) { return s.replace(/[０-９．]/g, function (c) { return HW[FW.indexOf(c)]; }); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function normDate(s) {
    s = s.trim();
    var m = s.match(/^([0-9]{4})[-/.]([0-9]{1,2})[-/.]([0-9]{1,2})$/), y, mo, d;
    if (m) { y = m[1]; mo = m[2]; d = m[3]; }
    else {
      m = s.match(/^(?:([0-9]{4})年)?([0-9]{1,2})月([0-9]{1,2})日?$/);
      if (!m) return s;
      y = m[1] || RULES.defaultYear; mo = m[2]; d = m[3];
    }
    return y + "-" + pad2(+mo) + "-" + pad2(+d);
  }
  function dateStyle(s) {
    s = s.trim();
    if (/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s)) return "iso";
    if (/^[0-9]{4}\/[0-9]{1,2}\/[0-9]{1,2}$/.test(s)) return "2026/11/2 这种";
    if (s.indexOf("月") >= 0) return "11月2日 这种";
    return "其他";
  }
  function normNum(s) {
    var t = fw(s.trim()).replace(RULES.numJunk, "");
    if (!/^-?[0-9]+(\.[0-9]+)?$/.test(t) && !/^-?[0-9]*\.[0-9]+$/.test(t)) return s.trim();
    var v = parseFloat(t);
    return v === Math.floor(v) ? String(v) : v.toFixed(2);
  }
  function normCat(s) {
    var t = s.trim();
    t = RULES.catFix[t] || t;
    if (t.slice(-1) === "类") t = t.slice(0, -1);
    return RULES.catFix[t] || t;
  }
  function isNum(s) { return /^[0-9]+(\.[0-9]+)?$/.test(s.trim()); }

  // ---- 体检 + 清洗 ----
  function run(text) {
    var lines = parseCSV(text);
    var hdr = -1;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].filter(function (c) { return c.trim(); }).length >= 3) { hdr = i; break; }
    }
    if (hdr < 0) return { error: "没找到表头。至少要有一行写着 3 个以上的列名。" };
    var header = lines[hdr].map(function (c) { return c.trim(); });
    var C = {}, missing = [];
    RULES.cols.forEach(function (k) { C[k] = header.indexOf(k); if (C[k] < 0) missing.push(k); });
    if (missing.length) return { error: "表头里缺：" + missing.join("、") + "。示范页只认这几列；你自己的表请用讲义第 06 页的提示词交给 AI。" };

    var data = [];
    for (i = hdr + 1; i < lines.length; i++) {
      var r = lines[i];
      while (r.length < header.length) r.push("");
      data.push({ ln: i + 1, raw: r });
    }
    var iss = {}; ISSUE_INFO.forEach(function (x) { iss[x[0]] = []; });
    for (i = 0; i < hdr; i++) iss["标题行"].push(i + 1);
    var spaceCells = 0, numCells = 0, styles = {}, catVar = {};

    data.forEach(function (d) {
      var r = d.raw;
      var sp = r.filter(function (c) { return c !== c.trim(); }).length;
      if (sp) { iss["首尾空格"].push(d.ln); spaceCells += sp; }
      var st = dateStyle(r[C["日期"]]);
      if (st !== "iso") { iss["日期写法不一"].push(d.ln); styles[st] = (styles[st] || 0) + 1; }
      var bad = [r[C["数量"]], r[C["金额"]]].filter(function (c) { return !isNum(c); }).length;
      if (bad) { iss["数字存成文字"].push(d.ln); numCells += bad; }
      var c = r[C["品类"]].trim();
      if (c === "") iss["品类空着"].push(d.ln);
      else if (RULES.cats.indexOf(c) < 0) { iss["品类写法不一"].push(d.ln); catVar[c] = (catVar[c] || 0) + 1; }
    });

    // 统一写法
    data.forEach(function (d) {
      var n = d.raw.map(function (c) { return c.trim(); });
      n[C["日期"]] = normDate(d.raw[C["日期"]]);
      n[C["数量"]] = normNum(d.raw[C["数量"]]);
      n[C["金额"]] = normNum(d.raw[C["金额"]]);
      n[C["品类"]] = normCat(d.raw[C["品类"]]);
      d.n = n;
    });
    // 品类空着：按同一品名在别的行里的品类补（取出现最多的那个）
    var name2cat = {};
    data.forEach(function (d) {
      var c = d.n[C["品类"]];
      if (!c) return;
      var m = name2cat[d.n[C["品名"]]] || (name2cat[d.n[C["品名"]]] = {});
      m[c] = (m[c] || 0) + 1;
    });
    var unfilled = [];
    data.forEach(function (d) {
      if (d.n[C["品类"]]) return;
      var m = name2cat[d.n[C["品名"]]];
      if (!m) { unfilled.push(d.ln); return; }
      var best = null;
      Object.keys(m).forEach(function (k) { if (best === null || m[k] > m[best]) best = k; });
      d.n[C["品类"]] = best;
    });
    // 先统一写法再找重复
    var seen = {}, kept = [];
    data.forEach(function (d) {
      var key = JSON.stringify(d.n);
      if (seen[key]) iss["重复行"].push(d.ln);
      else { seen[key] = 1; kept.push(d); }
    });
    // 同一天同一品名但数字不一样
    var grp = {}, order = [];
    kept.forEach(function (d) {
      var k = d.n[C["日期"]] + "|" + d.n[C["品名"]];
      if (!grp[k]) { grp[k] = []; order.push(k); }
      grp[k].push(d.ln);
    });
    order.forEach(function (k) { if (grp[k].length > 1) iss["要你核"] = iss["要你核"].concat(grp[k]); });
    unfilled.forEach(function (ln) { if (iss["要你核"].indexOf(ln) < 0) iss["要你核"].push(ln); });

    var changed = 0, total = 0, naive = 0;
    kept.forEach(function (d) {
      d.n.forEach(function (v, j) { if (v !== d.raw[j]) changed++; });
      total += parseFloat(d.n[C["金额"]]) || 0;
    });
    data.forEach(function (d) { if (/^-?[0-9]+(\.[0-9]+)?$/.test(d.raw[C["金额"]])) naive += parseFloat(d.raw[C["金额"]]); });

    return {
      lines: lines.length, title: hdr, data: data.length, header: header, C: C, kept: kept, iss: iss,
      spaceCells: spaceCells, numCells: numCells, styles: styles, catVar: catVar,
      changed: changed, total: total, naive: naive, check: iss["要你核"],
      csv: toCSV([header].concat(kept.map(function (d) { return d.n; })))
    };
  }

  // ---- 画面 ----
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fmt(n) { return Math.round(n).toLocaleString("zh-CN"); }

  function extraOf(name, R) {
    if (name === "首尾空格") return R.spaceCells + " 格";
    if (name === "数字存成文字") return R.numCells + " 格";
    if (name === "日期写法不一") return Object.keys(R.styles).map(function (k) { return k + " " + R.styles[k] + " 行"; }).join("，");
    if (name === "品类写法不一") return Object.keys(R.catVar).map(function (k) { return "「" + k + "」" + R.catVar[k]; }).join(" ");
    return "";
  }

  function showSummary(R) {
    var box = $("summary"); box.innerHTML = "";
    if (R.error) { box.appendChild(el("div", "err", R.error)); return; }
    var kinds = ISSUE_INFO.filter(function (x) { return x[0] !== "要你核" && R.iss[x[0]].length; }).length;
    [["原来数据", R.data + " 行"], ["查出毛病", kinds + " 类"], ["清洗后", R.kept.length + " 行"], ["要你核", R.check.length + " 行"]].forEach(function (p, i) {
      var c = el("div", "stat" + (i === 3 ? " chk" : ""));
      c.appendChild(el("b", null, p[1])); c.appendChild(el("span", null, p[0]));
      box.appendChild(c);
    });
  }

  function showIssues(R) {
    var ol = $("issues"); ol.innerHTML = "";
    var kinds = 0;
    ISSUE_INFO.forEach(function (x) {
      var rows = R.iss[x[0]];
      var li = el("li", "issue" + (rows.length ? "" : " none") + (x[0] === "要你核" ? " chk" : ""));
      var h = el("div", "i-head");
      h.appendChild(el("b", null, x[0]));
      h.appendChild(el("span", "cnt", rows.length ? rows.length + " 行" : "没有"));
      li.appendChild(h);
      if (rows.length) {
        if (x[0] !== "要你核") kinds++;
        var ex = extraOf(x[0], R);
        if (ex) li.appendChild(el("p", "ex", ex));
        var chips = el("div", "chips");
        rows.slice(0, 14).forEach(function (n) { chips.appendChild(el("span", "chip", n)); });
        if (rows.length > 14) chips.appendChild(el("span", "chip more", "等 " + rows.length + " 行"));
        li.appendChild(chips);
        li.appendChild(el("p", "why", x[1]));
        li.appendChild(el("p", "fix", "修法：" + x[2]));
      }
      ol.appendChild(li);
    });
    $("issueCount").textContent = kinds + " 类毛病";
    $("issuePanel").hidden = false;
    $("cleanPanel").hidden = false;
  }

  function showClean(R) {
    var t = $("totals"); t.innerHTML = "";
    [["清洗后金额合计", fmt(R.total)], ["只加纯数字格子", fmt(R.naive)], ["改了", R.changed + " 格"], ["删了重复", R.iss["重复行"].length + " 行"]].forEach(function (p, i) {
      var c = el("div", "tot" + (i === 1 ? " dim" : ""));
      c.appendChild(el("b", null, p[1])); c.appendChild(el("span", null, p[0]));
      t.appendChild(c);
    });
    var tb = $("preview"); tb.innerHTML = "";
    var tr = el("tr"); tr.appendChild(el("th", null, "行"));
    R.header.forEach(function (h) { tr.appendChild(el("th", null, h)); });
    tb.appendChild(tr);
    var head = R.kept.slice(0, 10);
    var extra = R.kept.slice(10).filter(function (d) { return R.check.indexOf(d.ln) >= 0; });
    head.concat(extra.length ? [null] : [], extra).forEach(function (d) {
      if (!d) { var gap = el("tr", "gap"); var td = el("td", null, "……"); td.colSpan = R.header.length + 1; gap.appendChild(td); tb.appendChild(gap); return; }
      var row = el("tr", R.check.indexOf(d.ln) >= 0 ? "chk" : "");
      row.appendChild(el("td", "ln", d.ln));
      d.n.forEach(function (v, j) { row.appendChild(el("td", v !== d.raw[j] ? "chg" : "", v)); });
      tb.appendChild(row);
    });
    $("outText").value = R.csv;
    $("cleanOut").hidden = false;
  }

  // ---- 记住上次结果 ----
  var canSave = true;
  function save(text, R) {
    if (!canSave) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ text: text, at: new Date().toISOString(), data: R.data, kept: R.kept.length, check: R.check.length, cleaned: !$("cleanOut").hidden }));
    } catch (e) { canSave = false; $("saveNote").textContent = "这个浏览器不允许保存，刷新后要重新体检。"; }
  }
  function load() {
    try { var raw = window.localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; }
    catch (e) { canSave = false; return null; }
  }

  function check(fromLoad) {
    var text = $("inText").value;
    if (!text.trim()) { showSummary({ error: "还没有表。点「载入示例乱表」，或者粘贴你的 csv。" }); return; }
    last = run(text);
    showSummary(last);
    if (last.error) { $("issuePanel").hidden = true; $("cleanPanel").hidden = true; return; }
    showIssues(last);
    if (!fromLoad) { $("cleanOut").hidden = true; save(text, last); }
  }

  $("btnSample").addEventListener("click", function () {
    $("inText").value = window.SHEET_SAMPLE || "";
    $("inInfo").textContent = "示例：青石巷面包房 4 周流水";
    check(false);
  });
  $("inFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { $("inText").value = String(rd.result); $("inInfo").textContent = f.name; check(false); };
    rd.readAsText(f, "utf-8");
  });
  $("btnCheck").addEventListener("click", function () { check(false); });
  $("btnClean").addEventListener("click", function () {
    if (!last || last.error) return;
    showClean(last);
    save($("inText").value, last);
  });
  $("btnCopy").addEventListener("click", function () {
    var ta = $("outText");
    var done = function () { $("copyNote").textContent = "已复制。粘进记事本，另存为「原文件名-clean.csv」，原表不要覆盖。"; };
    try {
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); document.execCommand("copy"); done(); }); }
      else { ta.select(); document.execCommand("copy"); done(); }
    } catch (e) { ta.select(); $("copyNote").textContent = "已选中全部文字，按 Ctrl+C（苹果按 ⌘C）复制。"; }
  });

  var prev = load();
  if (!canSave) $("saveNote").textContent = "这个浏览器不允许保存，刷新后要重新体检。";
  if (prev && prev.text) {
    $("inText").value = prev.text;
    var t = new Date(prev.at);
    $("lastNote").textContent = "上次体检：" + (t.getMonth() + 1) + "月" + t.getDate() + "日 " + pad2(t.getHours()) + ":" + pad2(t.getMinutes()) + "，" + prev.data + " 行数据 → 清洗后 " + prev.kept + " 行，要你核 " + prev.check + " 行。";
    check(true);
    if (prev.cleaned) showClean(last);
  }
})();
