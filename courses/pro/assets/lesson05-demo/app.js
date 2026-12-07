/* 排班和会员登记 · 第 05 节示范（课程原创；店名、店员、会员全部虚构） */

// ===== SHOP：店名 =====
var SHOP = { name: "街角饮品店（示范）" };

// ===== RULES：排班规则。改规则只改这里 =====
var DAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];   // 一周 7 天
var SHIFTS = [
  { id: "am", name: "早班 9–15", need: 2 },    // 每个早班要 2 个人
  { id: "pm", name: "晚班 15–21", need: 2 }    // 每个晚班要 2 个人
];
var RULES = {
  maxPerWeek: 5,       // 每人每周最多几班
  onePerDay: true      // 一个人一天最多上 1 个班
};
var STAFF = [
  { id: "qing", name: "阿青", off: ["周三"] },          // off：这几天不能排
  { id: "he",   name: "小禾", off: ["周六"] },
  { id: "jie",  name: "阿杰", off: [] },
  { id: "man",  name: "小满", off: ["周一", "周二"] },
  { id: "ning", name: "阿宁", off: ["周日"] },
  { id: "you",  name: "小柚", off: ["周四"] }
];
// 轮流公平：每次都先排「这周班数最少」的人；一样少的，按名单顺序往后轮

// ===== MEMBER：会员只记这 4 样，不收电话，不收住址 =====
var SAMPLE_MEMBERS = [
  { id: "M001", call: "常点柠檬茶的阿姨", points: 7, note: "少冰" },
  { id: "M002", call: "周末带娃的爸爸",   points: 3, note: "孩子那杯不加糖" },
  { id: "M003", call: "隔壁花店",         points: 12, note: "每周三订 6 杯" },
  { id: "M004", call: "早班学生",         points: 1, note: "" }
];

var KEY_SHIFT = "pro-l5-shift-v1";
var KEY_MEMBER = "pro-l5-member-v1";
var canSave = true;
var shift = null;                         // shift[天][班] = [店员 id, ...]
var mem = { nextId: 5, list: SAMPLE_MEMBERS.slice() };
var editing = null, armedDel = null, query = "";

function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function staff(id) { for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return STAFF[i]; return null; }
function read(key) { try { return JSON.parse(window.localStorage.getItem(key) || "null"); } catch (e) { canSave = false; return null; } }
function write(key, v) {
  if (!canSave) return;
  try { window.localStorage.setItem(key, JSON.stringify(v)); } catch (e) { canSave = false; }
  if (!canSave) noteBlocked();
}
function noteBlocked() { document.getElementById("foot").textContent = "示范数据，虚构 · 这个浏览器不允许保存，刷新后会回到示例"; }

// ---------- 排班 ----------
function emptyWeek() { return DAYS.map(function () { return SHIFTS.map(function (s) { var a = []; for (var i = 0; i < s.need; i++) a.push(""); return a; }); }); }
function autoArrange() {
  var w = emptyWeek(), count = {}, turn = 0;
  STAFF.forEach(function (p) { count[p.id] = 0; });
  DAYS.forEach(function (day, d) {
    SHIFTS.forEach(function (s, k) {
      for (var slot = 0; slot < s.need; slot++) {
        var best = null;
        for (var j = 0; j < STAFF.length; j++) {
          var p = STAFF[(turn + j) % STAFF.length];
          if (p.off.indexOf(day) >= 0) continue;
          if (count[p.id] >= RULES.maxPerWeek) continue;
          if (RULES.onePerDay && w[d].some(function (arr) { return arr.indexOf(p.id) >= 0; })) continue;
          if (!best || count[p.id] < count[best.id]) best = p;
        }
        if (best) { w[d][k][slot] = best.id; count[best.id]++; }
        turn++;
      }
    });
  });
  return w;
}
function counts() {
  var c = {}; STAFF.forEach(function (p) { c[p.id] = 0; });
  shift.forEach(function (day) { day.forEach(function (arr) { arr.forEach(function (id) { if (c[id] != null) c[id]++; }); }); });
  return c;
}
// 返回 { "天-班-位": "原因" } 和文字清单
function check() {
  var bad = {}, list = [], c = counts();
  shift.forEach(function (day, d) {
    var seen = {};
    day.forEach(function (arr, k) {
      arr.forEach(function (id, i) {
        var key = d + "-" + k + "-" + i, p = staff(id);
        if (!p) { bad[key] = 1; list.push(DAYS[d] + SHIFTS[k].name.slice(0, 2) + "缺 1 个人"); return; }
        if (p.off.indexOf(DAYS[d]) >= 0) { bad[key] = 1; list.push(p.name + DAYS[d] + "说过不能上"); }
        if (RULES.onePerDay && seen[id]) { bad[key] = 1; list.push(p.name + DAYS[d] + "排了两个班"); }
        seen[id] = 1;
      });
    });
  });
  STAFF.forEach(function (p) { if (c[p.id] > RULES.maxPerWeek) list.push(p.name + "这周 " + c[p.id] + " 班，超过 " + RULES.maxPerWeek + " 班"); });
  return { bad: bad, list: list.filter(function (t, i, a) { return a.indexOf(t) === i; }), c: c };
}
function renderWeek() {
  var box = document.getElementById("week"), r = check();
  box.innerHTML = "";
  box.appendChild(el("div", "h", ""));
  SHIFTS.forEach(function (s) { box.appendChild(el("div", "h", s.name)); });
  DAYS.forEach(function (day, d) {
    box.appendChild(el("div", "d", day));
    SHIFTS.forEach(function (s, k) {
      var cell = el("div", "cell");
      shift[d][k].forEach(function (id, i) {
        var sel = document.createElement("select");
        sel.setAttribute("aria-label", day + s.name + "第 " + (i + 1) + " 人");
        var o0 = el("option", null, "空"); o0.value = ""; sel.appendChild(o0);
        STAFF.forEach(function (p) { var o = el("option", null, p.name); o.value = p.id; sel.appendChild(o); });
        sel.value = id;
        if (r.bad[d + "-" + k + "-" + i]) sel.className = "bad";
        sel.addEventListener("change", function () { shift[d][k][i] = sel.value; write(KEY_SHIFT, shift); renderWeek(); });
        cell.appendChild(sel);
      });
      box.appendChild(cell);
    });
  });
  var ul = document.getElementById("counts"); ul.innerHTML = "";
  STAFF.forEach(function (p) {
    var li = el("li", r.c[p.id] > RULES.maxPerWeek ? "over" : "");
    li.appendChild(el("span", null, p.name)); li.appendChild(el("b", null, r.c[p.id] + " 班"));
    ul.appendChild(li);
  });
  var wb = document.getElementById("warnBox"), wl = document.getElementById("warnList");
  wl.innerHTML = "";
  if (r.list.length) {
    wb.className = "warn-box bad";
    document.getElementById("warnTitle").textContent = "有 " + r.list.length + " 处不合规则，你来决定怎么改";
    r.list.forEach(function (t) { wl.appendChild(el("li", null, "· " + t)); });
  } else {
    wb.className = "warn-box";
    document.getElementById("warnTitle").textContent = "全部符合规则";
    wl.appendChild(el("li", null, "发到群里之前，你再看一眼有没有要私下照顾的情况"));
  }
}
function renderRules() {
  var ul = document.getElementById("rulesList"); ul.innerHTML = "";
  ul.appendChild(el("li", null, "每班人数：" + SHIFTS.map(function (s) { return s.name + " " + s.need + " 人"; }).join("，")));
  ul.appendChild(el("li", null, "每人每周最多 " + RULES.maxPerWeek + " 班；一天最多 1 个班"));
  ul.appendChild(el("li", null, "不能上的日子：" + STAFF.filter(function (p) { return p.off.length; }).map(function (p) { return p.name + p.off.join("、"); }).join("；")));
  ul.appendChild(el("li", null, "轮流：班少的先排，一样少的按名单往后轮"));
}

// ---------- 会员 ----------
function saveMem() { write(KEY_MEMBER, mem); }
function renderMembers() {
  var box = document.getElementById("members"); box.innerHTML = "";
  var q = query.trim();
  var shown = mem.list.filter(function (m) { return !q || (m.call + " " + m.note + " " + m.id).indexOf(q) >= 0; });
  document.getElementById("memCount").textContent = "（" + (q ? shown.length + " / " : "") + mem.list.length + " 位）";
  if (!shown.length) box.appendChild(el("div", "empty", q ? "没有搜到" : "还没有会员"));
  shown.forEach(function (m) {
    var row = el("div", "mem");
    row.appendChild(el("span", "id", m.id));
    var mid = el("div");
    if (editing === m.id) {
      var a = document.createElement("input"); a.value = m.call; a.maxLength = 16; a.setAttribute("aria-label", "改称呼");
      var b = document.createElement("input"); b.value = m.note; b.maxLength = 30; b.setAttribute("aria-label", "改备注");
      mid.appendChild(a); mid.appendChild(b);
      var ok = el("button", "sm", "保存"); ok.type = "button";
      ok.addEventListener("click", function () { if (a.value.trim()) m.call = a.value.trim(); m.note = b.value.trim(); editing = null; saveMem(); renderMembers(); });
      mid.appendChild(ok);
    } else {
      mid.appendChild(el("div", "nm", m.call));
      mid.appendChild(el("div", "nt", m.note || "（没有备注）"));
    }
    row.appendChild(mid);
    var right = el("div");
    var pts = el("div", "pts");
    var minus = el("button", "sm", "−"); minus.type = "button"; minus.setAttribute("aria-label", "积点减 1");
    var plus = el("button", "sm", "＋"); plus.type = "button"; plus.setAttribute("aria-label", "积点加 1");
    minus.addEventListener("click", function () { m.points = Math.max(0, m.points - 1); saveMem(); renderMembers(); });
    plus.addEventListener("click", function () { m.points += 1; saveMem(); renderMembers(); });
    pts.appendChild(minus); pts.appendChild(el("b", null, String(m.points))); pts.appendChild(plus);
    right.appendChild(pts);
    var ops = el("div", "pts");
    var ed = el("button", "sm", "改"); ed.type = "button";
    ed.addEventListener("click", function () { editing = m.id; armedDel = null; renderMembers(); });
    var del = el("button", "sm del", armedDel === m.id ? "确认删" : "删"); del.type = "button";
    del.addEventListener("click", function () {
      if (armedDel !== m.id) { armedDel = m.id; renderMembers(); return; }
      mem.list = mem.list.filter(function (x) { return x.id !== m.id; }); armedDel = null; saveMem(); renderMembers();
    });
    ops.appendChild(ed); ops.appendChild(del);
    right.appendChild(ops);
    row.appendChild(right);
    box.appendChild(row);
  });
}
function pad3(n) { return ("00" + n).slice(-3); }
document.getElementById("addForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var call = document.getElementById("inCall").value.trim();
  if (!call) return;
  mem.list.unshift({ id: "M" + pad3(mem.nextId), call: call, points: 0, note: document.getElementById("inNote").value.trim() });
  mem.nextId++;
  document.getElementById("inCall").value = ""; document.getElementById("inNote").value = "";
  saveMem(); renderMembers();
});
document.getElementById("inSearch").addEventListener("input", function (e) { query = e.target.value; renderMembers(); });
document.getElementById("btnExport").addEventListener("click", function () {
  var t = document.getElementById("backup");
  t.value = JSON.stringify({ app: "pro-l5-member", v: 1, shop: SHOP.name, date: new Date().toISOString().slice(0, 10), nextId: mem.nextId, members: mem.list }, null, 1);
  t.focus(); t.select();
  document.getElementById("backupNote").textContent = "导出了 " + mem.list.length + " 位。已全选，复制后存到你自己的地方。";
});
document.getElementById("btnImport").addEventListener("click", function () {
  var note = document.getElementById("backupNote"), d = null;
  try { d = JSON.parse(document.getElementById("backup").value); } catch (e) { d = null; }
  var ok = d && d.app === "pro-l5-member" && Array.isArray(d.members) && d.members.every(function (m) { return m && typeof m.id === "string" && typeof m.call === "string"; });
  if (!ok) { note.textContent = "这段文字不像本工具导出的备份，没有改动任何资料。"; return; }
  mem = { nextId: Number(d.nextId) || d.members.length + 1, list: d.members.map(function (m) { return { id: m.id, call: m.call, points: Math.max(0, Number(m.points) || 0), note: String(m.note || "") }; }) };
  saveMem(); renderMembers();
  note.textContent = "恢复了 " + mem.list.length + " 位。";
});

// ---------- 标签页和启动 ----------
function setTab(member) {
  document.getElementById("viewShift").hidden = member;
  document.getElementById("viewMember").hidden = !member;
  document.getElementById("tabShift").classList.toggle("on", !member);
  document.getElementById("tabMember").classList.toggle("on", member);
  document.getElementById("tabShift").setAttribute("aria-selected", String(!member));
  document.getElementById("tabMember").setAttribute("aria-selected", String(member));
}
document.getElementById("tabShift").addEventListener("click", function () { setTab(false); });
document.getElementById("tabMember").addEventListener("click", function () { setTab(true); });
document.getElementById("btnAuto").addEventListener("click", function () { shift = autoArrange(); write(KEY_SHIFT, shift); renderWeek(); });

document.getElementById("shopLine").textContent = SHOP.name + " · 规则写成表";
var s0 = read(KEY_SHIFT);
shift = (Array.isArray(s0) && s0.length === DAYS.length) ? s0 : autoArrange();
var m0 = read(KEY_MEMBER);
if (m0 && Array.isArray(m0.list)) mem = m0;
if (!canSave) noteBlocked();
renderRules(); renderWeek(); renderMembers();
