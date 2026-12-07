/* 重复事清单 · 第 01 节示范（课程原创，示例全部虚构） */

// ===== RULES：结论怎么判，全在这里改 =====
var RULES = {
  keepIfRule: ["vague"],          // 规则「说不清」的，一律先留着自己做
  keepIfRisk: ["high"],           // 做错了「很麻烦」的，一律先留着自己做
  draftIfRule: ["half"],          // 规则只说得清「一半」的，AI 起草、我来确认
  draftIfRisk: ["mid"],           // 做错了「有点麻烦」的，AI 起草、我来确认
  minWeeklyMinutes: 15            // 每周加起来不到 15 分钟的，不急着交（结论后面会提示）
};

var LABEL = {
  rule: { clear: "说得清", half: "一半", vague: "说不清" },
  risk: { low: "不麻烦", mid: "有点", high: "很麻烦" },
  verdict: { give: "可以交给小助手", draft: "AI 起草，我来确认", keep: "先留着自己做" }
};

// 5 条虚构示例：一家小区上门维修小铺
var SAMPLE = [
  { name: "回复「多少钱」的询问", freq: 25, min: 4, rule: "clear", risk: "mid" },
  { name: "排下周师傅的班", freq: 1, min: 40, rule: "half", risk: "mid" },
  { name: "把客人需求抄进表格", freq: 15, min: 5, rule: "clear", risk: "low" },
  { name: "做今日上门照片卡片", freq: 5, min: 15, rule: "clear", risk: "low" },
  { name: "处理客人投诉", freq: 2, min: 30, rule: "vague", risk: "high" }
];

var KEY = "pro-l1-repeat-list-v1";
var items = [];
var canSave = true;

function verdictOf(it) {
  if (RULES.keepIfRule.indexOf(it.rule) >= 0 || RULES.keepIfRisk.indexOf(it.risk) >= 0) return "keep";
  if (RULES.draftIfRule.indexOf(it.rule) >= 0 || RULES.draftIfRisk.indexOf(it.risk) >= 0) return "draft";
  return "give";
}
function weekly(it) { return Math.max(0, Number(it.freq) || 0) * Math.max(0, Number(it.min) || 0); }

function load() {
  try {
    var raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    var d = JSON.parse(raw);
    return Array.isArray(d) ? d : null;
  } catch (e) { canSave = false; return null; }
}
function save() {
  if (!canSave) return;
  try { window.localStorage.setItem(KEY, JSON.stringify(items)); }
  catch (e) { canSave = false; note("这个浏览器不允许保存，刷新后清单会回到示例。"); }
}
function note(t) { document.getElementById("saveNote").textContent = t; }

function sorted() {
  return items.map(function (it, i) { return { it: it, i: i, w: weekly(it), v: verdictOf(it) }; })
    .sort(function (a, b) { return b.w - a.w; });
}

function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function renderPick(rows) {
  var box = document.getElementById("pick");
  box.innerHTML = "";
  var first = null;
  rows.forEach(function (r) { if (!first && r.v === "give" && r.w > 0) first = r; });
  var lab = "第一件该交出去的事";
  if (!first) { rows.forEach(function (r) { if (!first && r.v === "draft" && r.w > 0) first = r; }); lab = "可以先让 AI 起草的事"; }
  box.appendChild(el("span", "pick-lab", first ? lab : "还没有适合交出去的事"));
  if (first) {
    box.appendChild(el("div", "pick-name", first.it.name));
    box.appendChild(el("div", "pick-meta", "每周约 " + first.w + " 分钟 · 规则" + LABEL.rule[first.it.rule] + " · 做错了" + LABEL.risk[first.it.risk]));
    box.className = "pick " + first.v;
  } else {
    box.appendChild(el("div", "pick-meta", "加几件你每周都做的事，或者点右上角「用示例」。"));
    box.className = "pick none";
  }
}

function numInput(val, max, onChange, label) {
  var inp = document.createElement("input");
  inp.type = "number"; inp.min = "0"; inp.max = String(max); inp.step = "1"; inp.value = val;
  inp.setAttribute("aria-label", label);
  inp.addEventListener("change", function () { onChange(Math.min(max, Math.max(0, Math.round(Number(inp.value) || 0)))); });
  return inp;
}

function render() {
  var rows = sorted();
  renderPick(rows);
  var list = document.getElementById("list");
  list.innerHTML = "";
  var total = 0;
  rows.forEach(function (r, rank) {
    total += r.w;
    var li = el("li", "row " + r.v);
    var head = el("div", "row-head");
    head.appendChild(el("span", "rank", String(rank + 1)));
    head.appendChild(el("b", "name", r.it.name));
    var del = el("button", "del", "删除");
    del.type = "button";
    del.setAttribute("aria-label", "删除「" + r.it.name + "」");
    del.addEventListener("click", function () { items.splice(r.i, 1); save(); render(); });
    head.appendChild(del);
    li.appendChild(head);

    var nums = el("div", "nums");
    var f = el("label", "num"); f.appendChild(el("span", null, "每周")); f.appendChild(numInput(r.it.freq, 200, function (v) { r.it.freq = v; save(); render(); }, "每周几次")); f.appendChild(el("span", null, "次"));
    var m = el("label", "num"); m.appendChild(el("span", null, "每次")); m.appendChild(numInput(r.it.min, 600, function (v) { r.it.min = v; save(); render(); }, "每次几分钟")); m.appendChild(el("span", null, "分钟"));
    nums.appendChild(f); nums.appendChild(m);
    nums.appendChild(el("span", "wk", "= 每周 " + r.w + " 分钟"));
    li.appendChild(nums);

    var tags = el("div", "tags");
    tags.appendChild(el("span", "tag", "规则" + LABEL.rule[r.it.rule]));
    tags.appendChild(el("span", "tag", "做错了" + LABEL.risk[r.it.risk]));
    tags.appendChild(el("span", "verdict " + r.v, LABEL.verdict[r.v]));
    if (r.v !== "keep" && r.w < RULES.minWeeklyMinutes) tags.appendChild(el("span", "tag soft", "每周不到 " + RULES.minWeeklyMinutes + " 分钟，不急"));
    li.appendChild(tags);
    list.appendChild(li);
  });
  document.getElementById("count").textContent = items.length + " 件";
  document.getElementById("total").textContent = "合计每周约 " + total + " 分钟";
}

function buildText() {
  var rows = sorted();
  var lines = ["【值得交给 AI 的事】清单（按每周分钟排序）"];
  rows.forEach(function (r, k) {
    lines.push((k + 1) + ". " + r.it.name + "｜每周 " + r.it.freq + " 次 × " + r.it.min + " 分钟 = " + r.w + " 分钟｜规则" + LABEL.rule[r.it.rule] + "｜做错了" + LABEL.risk[r.it.risk] + "｜" + LABEL.verdict[r.v]);
  });
  var first = rows.filter(function (r) { return r.v === "give" && r.w > 0; })[0];
  lines.push(first ? "第一件交出去：" + first.it.name : "第一件交出去：暂时没有，先从「AI 起草，我来确认」的事开始");
  return lines.join("\n");
}

document.getElementById("addForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var name = document.getElementById("inName").value.trim();
  if (!name) return;
  items.push({
    name: name,
    freq: Math.min(200, Math.max(0, Math.round(Number(document.getElementById("inFreq").value) || 0))),
    min: Math.min(600, Math.max(0, Math.round(Number(document.getElementById("inMin").value) || 0))),
    rule: document.getElementById("inRule").value,
    risk: document.getElementById("inRisk").value
  });
  document.getElementById("inName").value = "";
  save(); render();
});
document.getElementById("btnSample").addEventListener("click", function () {
  items = SAMPLE.map(function (s) { return { name: s.name, freq: s.freq, min: s.min, rule: s.rule, risk: s.risk }; });
  save(); render();
});
document.getElementById("btnText").addEventListener("click", function () {
  var t = document.getElementById("outText");
  t.value = buildText();
  t.focus(); t.select();
});

var saved = load();
if (!canSave) note("这个浏览器不允许保存，刷新后清单会回到示例。");
items = saved || SAMPLE.map(function (s) { return { name: s.name, freq: s.freq, min: s.min, rule: s.rule, risk: s.risk }; });
render();
