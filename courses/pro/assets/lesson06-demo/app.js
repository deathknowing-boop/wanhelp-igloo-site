/* 每日备料单 · 第 06 节示范（课程原创；店名和数量全部虚构）
   做法：浏览器打开即跑。今天还没跑过，就按规则表生成今天的备料单草稿；
   你点「确认」才算完成；能一键暂停；健康检查告诉你它有没有停。 */

// ===== SHOP：店名 =====
var SHOP = { name: "街角饮品店（示范）" };

// ===== RUN：什么时候算「停了」 =====
var RUN = {
  staleHours: 26      // 上次成功超过 26 小时，就算停了（每天跑一次，留 2 小时余量）
};

// ===== BASE：输入。每天要备的东西，平日一个数、周末一个数 =====
var BASE = [
  { name: "柠檬", unit: "个", weekday: 20,  weekend: 32 },
  { name: "茶叶", unit: "包", weekday: 3,   weekend: 4 },
  { name: "鲜奶", unit: "盒", weekday: 6,   weekend: 9 },
  { name: "杯子", unit: "个", weekday: 120, weekend: 180 },
  { name: "吸管", unit: "包", weekday: 1,   weekend: 2 },
  { name: "冰块", unit: "袋", weekday: 4,   weekend: 6 }
];
var WEEKEND = ["周六", "周日"];   // 这几天用 weekend 那一列

// ===== EXTRA：某一天要多备的，写清为什么 =====
var EXTRA = [
  { day: "周三", item: "杯子", add: 6, why: "隔壁花店每周三订 6 杯" }
];

var DAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
var KEY = "pro-l6-daily-v1";
var HOUR = 3600 * 1000;
var canSave = true;
var state = { paused: false, gap: 0, runs: [] };   // runs：每次运行一条 { date, t, status: ok/fail/skip, confirmed, items, reason }

function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function pad(n) { return n < 10 ? "0" + n : String(n); }
function dateOf(t) { var d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function hm(t) { var d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function md(t) { var d = new Date(t); return (d.getMonth() + 1) + "月" + d.getDate() + "日"; }
function load() {
  try {
    var d = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (d && Array.isArray(d.runs)) state = { paused: !!d.paused, gap: Number(d.gap) || 0, runs: d.runs };
  } catch (e) { canSave = false; }
}
function save() {
  if (!canSave) return;
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { canSave = false; }
  if (!canSave) blocked();
}
function blocked() { document.getElementById("foot").textContent = "示范数据，虚构 · 这个浏览器不允许保存，每次打开都会重跑"; }

function todayRuns() { var d = dateOf(Date.now()); return state.runs.filter(function (r) { return r.date === d; }); }
function lastOk() { for (var i = state.runs.length - 1; i >= 0; i--) if (state.runs[i].status === "ok") return state.runs[i]; return null; }
function latest() { for (var i = state.runs.length - 1; i >= 0; i--) if (state.runs[i].status !== "skip") return state.runs[i]; return null; }

// 生成今天的备料单：只按 BASE 和 EXTRA 算，不估数
function makeList(t) {
  var day = DAYS[new Date(t).getDay()];
  var weekend = WEEKEND.indexOf(day) >= 0;
  var items = BASE.map(function (b) { return { name: b.name, unit: b.unit, qty: weekend ? b.weekend : b.weekday, why: "" }; });
  EXTRA.forEach(function (x) {
    if (x.day !== day) return;
    items.forEach(function (it) { if (it.name === x.item) { it.qty += x.add; it.why = x.why; } });
  });
  return { day: day, items: items };
}
function runNow() {
  var t = Date.now();
  var lo = lastOk();
  state.gap = lo ? Math.floor((t - lo.t) / HOUR) : 0;
  var out = makeList(t);
  state.runs.push({ date: dateOf(t), t: t, status: "ok", confirmed: false, day: out.day, items: out.items });
  state.runs = state.runs.slice(-30);
  save();
}
function addRun(status, reason) {
  var t = Date.now();
  state.runs.push({ date: dateOf(t), t: t, status: status, reason: reason || "" });
  state.runs = state.runs.slice(-30); save();
}

function health() {
  var now = Date.now(), lo = lastOk(), la = latest(), today = todayRuns();
  var todayOk = today.filter(function (r) { return r.status === "ok"; }).pop();
  if (state.paused) return { cls: "off", title: "已暂停：它现在不会跑", desc: "你按了暂停。取消暂停后，下次打开会补跑今天。" };
  if (la && la.status === "fail") return { cls: "bad", title: "最近一次失败了", desc: md(la.t) + " " + hm(la.t) + "：" + la.reason + "。先查原因，再点「重跑今天」。" };
  if (!lo) return { cls: "bad", title: "还没有成功跑过", desc: "点「重跑今天」试一次。" };
  var h = Math.floor((now - lo.t) / HOUR);
  if (h > RUN.staleHours) return { cls: "bad", title: "已经 " + h + " 小时没跑成功", desc: "上次成功：" + md(lo.t) + " " + hm(lo.t) + "。超过 " + RUN.staleHours + " 小时就算停了。" };
  if (todayOk && !todayOk.confirmed) {
    var g = state.gap > RUN.staleHours ? "补跑了：上次成功是 " + state.gap + " 小时前，中间停过。" : "今天 " + hm(todayOk.t) + " 跑完。";
    return { cls: "warn", title: "今天的单子等你确认", desc: g + "你看过、点确认，今天才算完成。" };
  }
  return { cls: "", title: "正常：今天已完成", desc: "今天 " + hm(lo.t) + " 跑完，你已确认。" };
}

function render() {
  var hl = health();
  var hb = document.getElementById("health");
  hb.className = "health" + (hl.cls ? " " + hl.cls : "");
  document.getElementById("hTitle").textContent = hl.title;
  document.getElementById("hDesc").textContent = hl.desc;

  var sw = document.getElementById("pauseBox");
  sw.checked = state.paused;
  sw.parentNode.classList.toggle("on", state.paused);
  document.getElementById("pauseText").textContent = state.paused ? "已暂停" : "暂停";

  var today = todayRuns().filter(function (r) { return r.status === "ok"; }).pop();
  var list = document.getElementById("todayList"), badge = document.getElementById("todayBadge");
  var out = document.getElementById("outText"), btnC = document.getElementById("btnConfirm");
  list.innerHTML = "";
  if (today) {
    document.getElementById("todayTitle").textContent = md(today.t) + " " + today.day + " 备料单";
    today.items.forEach(function (it) {
      var li = el("li"); li.appendChild(el("span", null, it.name)); li.appendChild(el("b", null, it.qty + " " + it.unit)); list.appendChild(li);
    });
    today.items.forEach(function (it) { if (it.why) list.appendChild(el("li", "note", it.name + "多备：" + it.why)); });
    out.value = "【" + SHOP.name.replace("（示范）", "") + " · " + md(today.t) + " " + today.day + " 备料单】\n" +
      today.items.map(function (it) { return it.name + " " + it.qty + " " + it.unit + (it.why ? "（" + it.why + "）" : ""); }).join("\n");
    badge.textContent = today.confirmed ? "已确认" : "草稿 · 待确认"; badge.className = "badge " + (today.confirmed ? "done" : "wait");
    btnC.disabled = today.confirmed;
    btnC.textContent = today.confirmed ? "已确认" : "我看过了，确认";
  } else {
    document.getElementById("todayTitle").textContent = "今天的备料单";
    list.appendChild(el("li", "note", state.paused ? "暂停中，今天没有跑。" : "今天还没有成功的单子。"));
    out.value = "";
    var la = latest();
    badge.textContent = la && la.status === "fail" && la.date === dateOf(Date.now()) ? "失败" : "没有";
    badge.className = "badge" + (badge.textContent === "失败" ? " fail" : "");
    btnC.disabled = true; btnC.textContent = "我看过了，确认";
  }

  var log = document.getElementById("runLog"); log.innerHTML = "";
  var recent = state.runs.slice(-7).reverse();
  if (!recent.length) log.appendChild(el("li", "skip", "还没有记录"));
  recent.forEach(function (r) {
    var li = el("li", r.status === "fail" ? "fail" : (r.status === "skip" ? "skip" : ""));
    li.appendChild(el("span", null, md(r.t) + " " + hm(r.t)));
    li.appendChild(el("em", null, r.status === "ok" ? "成功" : (r.status === "fail" ? "失败" : "跳过")));
    li.appendChild(el("span", null, r.status === "ok" ? (r.confirmed ? "已确认" : "待确认") : r.reason));
    log.appendChild(li);
  });
}

function renderRules() {
  var ul = document.getElementById("rulesList"); ul.innerHTML = "";
  ul.appendChild(el("li", null, "触发：每天第一次打开这个页面时跑一次"));
  ul.appendChild(el("li", null, "输入：" + BASE.map(function (b) { return b.name + " " + b.weekday + "/" + b.weekend; }).join("、") + "（平日/周末）"));
  EXTRA.forEach(function (x) { ul.appendChild(el("li", null, "每" + x.day + x.item + "多备 " + x.add + "：" + x.why)); });
  ul.appendChild(el("li", null, "输出：今天的备料单草稿，你确认后才算完成"));
  ul.appendChild(el("li", null, "停了：上次成功超过 " + RUN.staleHours + " 小时，或最近一次失败，就标红"));
}

document.getElementById("btnConfirm").addEventListener("click", function () {
  var today = todayRuns().filter(function (r) { return r.status === "ok"; }).pop();
  if (today) { today.confirmed = true; state.gap = 0; save(); render(); }
});
document.getElementById("btnRerun").addEventListener("click", function () {
  if (state.paused) return;
  state.runs = state.runs.filter(function (r) { return !(r.date === dateOf(Date.now()) && r.status === "ok"); });
  runNow(); render();
});
document.getElementById("pauseBox").addEventListener("change", function (e) {
  state.paused = e.target.checked;
  if (state.paused) addRun("skip", "你按了暂停"); else save();
  render();
});
document.getElementById("btnFail").addEventListener("click", function () {
  state.runs = state.runs.filter(function (r) { return r.date !== dateOf(Date.now()); });
  addRun("fail", "找不到规则表（模拟：文件被挪走了）"); render();
});
document.getElementById("btnStale").addEventListener("click", function () {
  // 把所有记录往前挪 50 小时，相当于最近两天都没跑
  state.runs.forEach(function (r) { r.t -= 50 * HOUR; r.date = dateOf(r.t); });
  save(); render();
});
document.getElementById("btnReset").addEventListener("click", function () {
  state = { paused: false, gap: 0, runs: [] }; runNow(); render();
});

// ===== 打开即跑：没暂停、今天也还没跑过，就跑一次 =====
document.getElementById("shopLine").textContent = SHOP.name + " · 打开即跑，每天一次";
load();
if (!canSave) blocked();
if (!state.paused && todayRuns().filter(function (r) { return r.status !== "skip"; }).length === 0) runNow();
renderRules(); render();
