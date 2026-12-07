/* 报价小助手 · 第 02 节示范（课程原创；店铺和价目全部虚构） */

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
var KEY = "pro-l2-quote-v1";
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

function setTab(board) {
  document.getElementById("viewQuote").hidden = board;
  document.getElementById("viewBoard").hidden = !board;
  document.getElementById("tabQuote").classList.toggle("on", !board);
  document.getElementById("tabBoard").classList.toggle("on", board);
  document.getElementById("tabQuote").setAttribute("aria-selected", String(!board));
  document.getElementById("tabBoard").setAttribute("aria-selected", String(board));
  if (board) renderBoard();
}

document.getElementById("btnAdd").addEventListener("click", function () {
  state.lines.push({ id: PRICE[0].id, qty: 1, text: "" }); save(); renderLines(); update();
});
document.getElementById("btnSelect").addEventListener("click", function () { var t = document.getElementById("reply"); t.focus(); t.select(); });
document.getElementById("tabQuote").addEventListener("click", function () { setTab(false); });
document.getElementById("tabBoard").addEventListener("click", function () { setTab(true); });

document.getElementById("shopLine").textContent = SHOP.name + " · 按价目表出区间";
load();
renderLines(); renderExtras(); update();
