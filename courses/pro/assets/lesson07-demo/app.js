/* 报价小助手 · 分享版 · 第 07 节示范（课程原创；在第 02 节示范上加了首次引导、使用说明、备份恢复、清空数据、版本号；店铺和价目全部虚构） */

// ===== VERSION：每次改完发给别人之前，先改这里 =====
var VERSION = {
  no: "1.1",
  date: "2026-11-26",
  changes: [
    { no: "1.1", date: "2026-11-26", text: "分享版：加了开头 3 步引导、使用说明页、导出备份和恢复、清空我的数据" },
    { no: "1.0", date: "2026-11-26", text: "第 02 节原版：按价目表出区间、表里没有不报数、价目牌" }
  ]
};

// ===== SHOP：店名和回复里的固定说法 =====
var SHOP = {
  name: "小区上门维修铺（示例）",
  note: "不含材料费",
  closing: "最终价格师傅上门看过再确认。"
};

// ===== PRICE：每个项目一行。改价只改这里 =====
var PRICE = [
  { id: "tap",     name: "换水龙头",     unit: "个", low: 80,  high: 150 },  // 普通台盆、厨房龙头
  { id: "drain",   name: "疏通下水",     unit: "处", low: 100, high: 200 },  // 洗手盆、地漏、厨房下水
  { id: "shelf",   name: "装墙上置物架", unit: "个", low: 60,  high: 120 },  // 打孔安装，不含置物架
  { id: "curtain", name: "装窗帘杆",     unit: "条", low: 80,  high: 160 },  // 3 米以内
  { id: "lamp",    name: "换灯具",       unit: "盏", low: 70,  high: 150 },  // 吸顶灯、吊灯另议
  { id: "furn",    name: "组装家具",     unit: "件", low: 120, high: 300 },  // 书柜、床架等，按件
  { id: "hole",    name: "补墙洞",       unit: "处", low: 50,  high: 100 }   // 拳头大小以内
];

// ===== EXTRA：附加情况，整单加一次 =====
var EXTRA = [
  { id: "stairs", name: "没有电梯，要走楼梯（4 楼以上）", low: 30, high: 60 },
  { id: "today",  name: "要当天上门",                     low: 50, high: 100 },
  { id: "night",  name: "晚上 8 点以后",                  low: 50, high: 80 }
];

var OTHER = "__other";               // 下拉框里的「其他（表里没有）」
var KEY = "pro-l7-quote-v1";          // 报价选择
var GUIDE_KEY = "pro-l7-guide-v1";     // 引导看过没有
var state = { lines: [{ id: "tap", qty: 1, text: "" }], extras: {} };

function load() {
  try {
    var d = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (d && Array.isArray(d.lines) && d.lines.length) state = { lines: d.lines, extras: d.extras || {} };
  } catch (e) { /* 存储不可用就用默认 */ }
}
function save() { try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 忽略 */ } }

function find(id) { for (var i = 0; i < PRICE.length; i++) if (PRICE[i].id === id) return PRICE[i]; return null; }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

function calc() {
  var low = 0, high = 0, rows = [], unknown = [];
  state.lines.forEach(function (ln) {
    var p = find(ln.id);
    var q = Math.max(1, Math.min(99, Math.round(Number(ln.qty) || 1)));
    if (!p) { if ((ln.text || "").trim()) unknown.push(ln.text.trim()); else unknown.push("其他项目"); return; }
    low += p.low * q; high += p.high * q;
    rows.push(p.name + " " + q + " " + p.unit + "：" + p.low + "–" + p.high + " 元 × " + q + " = " + (p.low * q) + "–" + (p.high * q) + " 元");
  });
  EXTRA.forEach(function (x) {
    if (state.extras[x.id] && rows.length) { low += x.low; high += x.high; rows.push(x.name + "：+" + x.low + "–" + x.high + " 元"); }
  });
  return { low: low, high: high, rows: rows, unknown: unknown };
}

function replyText(r) {
  var parts = [];
  var known = state.lines.filter(function (ln) { return find(ln.id); }).map(function (ln) {
    var p = find(ln.id); return p.name + " " + Math.max(1, Math.round(Number(ln.qty) || 1)) + " " + p.unit;
  });
  if (known.length) {
    var ex = EXTRA.filter(function (x) { return state.extras[x.id]; }).map(function (x) { return x.name.replace(/（.*）/, ""); });
    parts.push("您好！按您说的" + known.join("、") + (ex.length ? "（" + ex.join("、") + "）" : "") + "，参考价 " + r.low + "–" + r.high + " 元，" + SHOP.note + "。");
  }
  if (r.unknown.length) parts.push((known.length ? "另外，" : "您好！") + "您说的「" + r.unknown.join("、") + "」这项要先问一下师傅，再给您报价。");
  if (known.length) parts.push(SHOP.closing);
  return parts.join("\n");
}

function renderLines() {
  var box = document.getElementById("lines");
  box.innerHTML = "";
  state.lines.forEach(function (ln, i) {
    var row = el("div", "line");
    var sel = document.createElement("select");
    sel.setAttribute("aria-label", "第 " + (i + 1) + " 项服务");
    PRICE.forEach(function (p) { var o = el("option", null, p.name); o.value = p.id; sel.appendChild(o); });
    var o2 = el("option", null, "其他（表里没有）"); o2.value = OTHER; sel.appendChild(o2);
    sel.value = find(ln.id) ? ln.id : OTHER;
    sel.addEventListener("change", function () { ln.id = sel.value; save(); renderLines(); update(); });
    var qty = document.createElement("input");
    qty.type = "number"; qty.min = "1"; qty.max = "99"; qty.value = ln.qty; qty.className = "qty";
    qty.setAttribute("aria-label", "数量");
    qty.addEventListener("input", function () { ln.qty = qty.value; save(); update(); });
    row.appendChild(sel); row.appendChild(qty);
    if (state.lines.length > 1) {
      var del = el("button", "del", "×"); del.type = "button"; del.setAttribute("aria-label", "删掉这一项");
      del.addEventListener("click", function () { state.lines.splice(i, 1); save(); renderLines(); update(); });
      row.appendChild(del);
    }
    box.appendChild(row);
    if (!find(ln.id)) {
      var t = document.createElement("input");
      t.type = "text"; t.maxLength = 20; t.placeholder = "客人说的是什么，比如：装热水器"; t.value = ln.text || ""; t.className = "other";
      t.setAttribute("aria-label", "表里没有的项目");
      t.addEventListener("input", function () { ln.text = t.value; save(); update(); });
      box.appendChild(t);
    }
  });
}

function renderExtras() {
  var box = document.getElementById("extras");
  box.innerHTML = "";
  EXTRA.forEach(function (x) {
    var lab = el("label", "ex");
    var cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!state.extras[x.id];
    cb.addEventListener("change", function () { state.extras[x.id] = cb.checked; save(); update(); });
    lab.appendChild(cb);
    lab.appendChild(el("span", null, x.name));
    lab.appendChild(el("em", null, "+" + x.low + "–" + x.high));
    box.appendChild(lab);
  });
}

function update() {
  var r = calc();
  var range = document.getElementById("range");
  var res = document.getElementById("result");
  if (r.rows.length) { range.textContent = r.low + " – " + r.high + " 元"; res.className = "result"; }
  else { range.textContent = "暂不报数"; res.className = "result none"; }
  var d = document.getElementById("detail");
  d.innerHTML = "";
  r.rows.forEach(function (t) { d.appendChild(el("li", null, t)); });
  r.unknown.forEach(function (t) { d.appendChild(el("li", "unk", "「" + t + "」表里没有，不报数")); });
  document.getElementById("reply").value = replyText(r);
}

function renderBoard() {
  var b = document.getElementById("board");
  b.innerHTML = "";
  b.appendChild(el("div", "b-title", SHOP.name.replace("（示例）", "")));
  b.appendChild(el("div", "b-sub", "上门服务参考价 · " + SHOP.note));
  var ul = el("ul", "b-list");
  PRICE.forEach(function (p) {
    var li = el("li");
    li.appendChild(el("span", "b-name", p.name));
    li.appendChild(el("span", "b-dots"));
    li.appendChild(el("span", "b-price", p.low + "–" + p.high + " 元/" + p.unit));
    ul.appendChild(li);
  });
  b.appendChild(ul);
  var ex = el("div", "b-extra");
  ex.appendChild(el("b", null, "附加"));
  EXTRA.forEach(function (x) { ex.appendChild(el("span", null, x.name + " +" + x.low + "–" + x.high)); });
  b.appendChild(ex);
  b.appendChild(el("div", "b-foot", SHOP.closing.replace(/。$/, "") + " · 示例价目，全部虚构"));
}

// ===== 标签页：报价 / 价目牌 / 说明 =====
var TABS = ["Quote", "Board", "Help"];
function setTab(name) {
  TABS.forEach(function (t) {
    document.getElementById("view" + t).hidden = t !== name;
    var b = document.getElementById("tab" + t);
    b.classList.toggle("on", t === name);
    b.setAttribute("aria-selected", String(t === name));
  });
  document.getElementById("firstLine").hidden = name !== "Quote";
  if (name === "Board") renderBoard();
}

// ===== 首次打开的 3 步引导：看过一次就记住，可随时在「说明」里再看 =====
var GUIDE = [
  { t: "这是什么", p: "店里的报价小助手：勾选客人要做的项目，它按店里的价目表算出参考价区间，再写好一段回复草稿。" },
  { t: "先点哪", p: "在「报价」页选项目、填数量，勾上附加情况；表里没有的选「其他（表里没有）」，这一项不报数。" },
  { t: "数据存在哪", p: "只存在你这台设备的这个浏览器里，不上传。换设备前，到「说明」页的「我的数据」导出备份。发给客人之前，你自己看一眼。" }
];
var gi = 0;
function renderGuide() {
  document.getElementById("gStep").textContent = (gi + 1) + " / " + GUIDE.length;
  document.getElementById("gTitle").textContent = GUIDE[gi].t;
  document.getElementById("gText").textContent = GUIDE[gi].p + (!canSave && gi === GUIDE.length - 1 ? "（这个浏览器不允许保存：引导下次还会出现，选择和备份刷新后也会清空。）" : "");
  var dots = document.getElementById("gDots"); dots.innerHTML = "";
  GUIDE.forEach(function (_, i) { dots.appendChild(el("i", i === gi ? "on" : null)); });
  document.getElementById("gPrev").hidden = gi === 0;
  document.getElementById("gNext").textContent = gi === GUIDE.length - 1 ? "知道了，开始用" : "下一步";
}
function openGuide() { gi = 0; renderGuide(); document.getElementById("guide").hidden = false; }
function closeGuide() {
  document.getElementById("guide").hidden = true;
  try { window.localStorage.setItem(GUIDE_KEY, "seen"); } catch (e) { /* 存不了就下次再弹 */ }
}
var canSave = true;
function guideSeen() { try { return window.localStorage.getItem(GUIDE_KEY) === "seen"; } catch (e) { canSave = false; return false; } }

// ===== 我的数据：导出备份 / 恢复 / 清空 =====
function msg(text, bad) { var m = document.getElementById("dataMsg"); m.textContent = text; m.className = "msg" + (bad ? " bad" : ""); }
function exportData() {
  var data = { app: "报价小助手分享版", v: 1, version: VERSION.no, exported: new Date().toISOString().slice(0, 10), state: state };
  var box = document.getElementById("backup");
  box.value = JSON.stringify(data);
  box.focus(); box.select();
  msg("备份已生成，已帮你全选，复制下来存好。");
}
function importData() {
  var raw = document.getElementById("backup").value.trim();
  if (!raw) { msg("先把备份文字粘贴到上面的框里。", true); return; }
  var d;
  try { d = JSON.parse(raw); } catch (e) { msg("这段文字不是完整的备份，请整段重新复制。", true); return; }
  if (!d || d.app !== "报价小助手分享版" || !d.state || !Array.isArray(d.state.lines) || !d.state.lines.length) {
    msg("这不是报价小助手的备份，没有恢复。", true); return;
  }
  state = { lines: d.state.lines.map(function (ln) { return { id: String(ln.id || ""), qty: ln.qty || 1, text: String(ln.text || "").slice(0, 20) }; }), extras: d.state.extras || {} };
  save(); renderLines(); renderExtras(); update();
  msg("已恢复 " + state.lines.length + " 项选择（备份日期 " + (d.exported || "未知") + "）。");
}
var armed = false, armTimer = null;
function clearData() {
  var btn = document.getElementById("btnClear");
  if (!armed) {
    armed = true; btn.classList.add("armed"); btn.textContent = "再点一次，确认清空";
    document.getElementById("clearHint").textContent = "5 秒内再点一次才会清空；不点就当没发生。";
    armTimer = setTimeout(disarm, 5000);
    return;
  }
  disarm();
  try { window.localStorage.removeItem(KEY); window.localStorage.removeItem(GUIDE_KEY); } catch (e) { /* 忽略 */ }
  state = { lines: [{ id: PRICE[0].id, qty: 1, text: "" }], extras: {} };
  renderLines(); renderExtras(); update();
  document.getElementById("backup").value = "";
  msg("已清空。下次打开会重新显示开头的引导。");
}
function disarm() {
  armed = false; clearTimeout(armTimer);
  var btn = document.getElementById("btnClear");
  btn.classList.remove("armed"); btn.textContent = "清空我的数据";
  document.getElementById("clearHint").textContent = "清空后选择和引导记录都会删掉，不能撤回。";
}

function renderVersion() {
  document.getElementById("verLine").textContent = "版本 " + VERSION.no + " · 更新于 " + VERSION.date;
  var ul = document.getElementById("changes"); ul.innerHTML = "";
  VERSION.changes.forEach(function (c) {
    var li = el("li"); li.appendChild(el("b", null, c.no + "（" + c.date + "）")); li.appendChild(document.createTextNode(" " + c.text)); ul.appendChild(li);
  });
}

document.getElementById("btnAdd").addEventListener("click", function () {
  state.lines.push({ id: PRICE[0].id, qty: 1, text: "" }); save(); renderLines(); update();
});
document.getElementById("btnSelect").addEventListener("click", function () { var t = document.getElementById("reply"); t.focus(); t.select(); });
TABS.forEach(function (t) { document.getElementById("tab" + t).addEventListener("click", function () { setTab(t); }); });
document.getElementById("gNext").addEventListener("click", function () { if (gi < GUIDE.length - 1) { gi++; renderGuide(); } else closeGuide(); });
document.getElementById("gPrev").addEventListener("click", function () { if (gi > 0) { gi--; renderGuide(); } });
document.getElementById("gSkip").addEventListener("click", closeGuide);
document.getElementById("btnGuideAgain").addEventListener("click", openGuide);
document.getElementById("btnExport").addEventListener("click", exportData);
document.getElementById("btnImport").addEventListener("click", importData);
document.getElementById("btnClear").addEventListener("click", clearData);

document.getElementById("shopLine").textContent = SHOP.name;  // 三个标签占了宽度，副标题只留店名，免得断成两行
load();
renderLines(); renderExtras(); update(); renderVersion();
if (!guideSeen()) openGuide();
