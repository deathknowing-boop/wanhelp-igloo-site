/* 需求单和改稿记录 · 第 03 节示范（课程原创；工作室、客户、项目全部虚构） */

// ===== STUDIO：工作室名和需求单里的固定说法 =====
var STUDIO = {
  name: "示范工作室（虚构）",                        // 你的工作室或个人名号
  intro: "开工前请把下面几项填好，带 * 的必须填。",    // 表单最上面那句话
  closing: "以上需求确认无误后开始动手。"             // 需求单最后一句
};

// ===== REQUIRED：需求表单的字段。must: true 是必填 =====
var REQUIRED = [
  { id: "use",     label: "做来干什么用",   must: true,  ph: "比如：店门口的开业海报" },          // 用途
  { id: "size",    label: "尺寸或规格",     must: true,  ph: "比如：A2 竖版，另要一张 3:4 手机图" }, // 尺寸/规格
  { id: "format",  label: "交付什么格式",   must: true,  ph: "比如：印刷用 PDF＋手机用 PNG" },     // 交付格式
  { id: "due",     label: "哪天要用",       must: true,  ph: "比如：12 月 5 日前" },               // 截止日期
  { id: "style",   label: "参考风格",       must: true,  ph: "比如：手写感、暖色、留白多" },       // 参考风格
  { id: "avoid",   label: "不要什么",       must: true,  ph: "比如：不要卡通人物、不要荧光色" },   // 不要什么（最容易漏）
  { id: "contact", label: "怎么称呼您",     must: true,  ph: "比如：王店长（只写称呼）" },         // 对接人称呼，不收电话
  { id: "extra",   label: "还有什么想说的", must: false, ph: "可以不填" }                          // 选填
];

// ===== ROUNDS：改稿轮数的规矩 =====
var ROUNDS = {
  included: 3,                                         // 约定里含几轮修改
  overText: "超出约定轮数",                             // 第 included+1 轮起显示
  scopeText: "超出原需求",                              // 勾了「超出原需求」时显示
  gateText: "先和客户确认再改"                          // 人工闸门：标红的一轮先停下
};

// ===== SAMPLE：示范数据，全部虚构 =====
var SAMPLE = {
  brief: { use: "街角面包店（虚构）开业海报", size: "A2 竖版＋一张 3:4 手机图", format: "印刷用 PDF＋手机用 PNG", due: "12 月 5 日前", style: "手写感、暖色、留白多", avoid: "", contact: "店长（虚构）", extra: "店名字要大" },
  rounds: [
    { date: "11-20", who: "客户", what: "店名再大一点，换成暖黄色底", over: false },
    { date: "11-22", who: "客户", what: "加上开业三天的日期", over: false },
    { date: "11-24", who: "客户", what: "面包图换成实拍风格", over: false },
    { date: "11-26", who: "客户", what: "另外做一版门口易拉宝", over: true }
  ]
};

var KEY = "pro-l3-brief-v1";
var canSave = true;
var state = { brief: {}, rounds: [] };

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function load() {
  try {
    var d = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (d && d.brief && Array.isArray(d.rounds)) { state = d; return; }
  } catch (e) { canSave = false; }
  state = clone(SAMPLE);
}
function save() {
  if (!canSave) { note(); return; }
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { canSave = false; note(); }
}
function note() { document.getElementById("saveNote").textContent = "这个浏览器不允许保存，刷新后内容会清空。"; }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

// ---------- 需求表单 ----------
function missing() { return REQUIRED.filter(function (f) { return f.must && !(state.brief[f.id] || "").trim(); }); }

function renderForm() {
  var box = document.getElementById("fields");
  box.innerHTML = "";
  REQUIRED.forEach(function (f) {
    var wrap = el("label", "field");
    var lab = el("span", "f-lab", f.label + (f.must ? " *" : ""));
    var inp = document.createElement(f.id === "extra" ? "textarea" : "input");
    if (inp.tagName === "INPUT") inp.type = "text";
    inp.placeholder = f.ph; inp.value = state.brief[f.id] || ""; inp.maxLength = 80;
    inp.setAttribute("data-id", f.id);
    inp.addEventListener("input", function () { state.brief[f.id] = inp.value; save(); updateForm(); });
    wrap.appendChild(lab); wrap.appendChild(inp);
    box.appendChild(wrap);
  });
  updateForm();
}

function briefText() {
  var lines = ["【需求单】" + STUDIO.name];
  REQUIRED.forEach(function (f) {
    var v = (state.brief[f.id] || "").trim();
    if (v || f.must) lines.push(f.label + "：" + (v || "（还没填）"));
  });
  lines.push("改稿：约定含 " + ROUNDS.included + " 轮，超出的先确认再改。");
  lines.push(STUDIO.closing);
  return lines.join("\n");
}

function updateForm() {
  var miss = missing();
  Array.prototype.forEach.call(document.querySelectorAll("#fields .field"), function (w) {
    var id = w.querySelector("[data-id]").getAttribute("data-id");
    w.classList.toggle("miss", miss.some(function (f) { return f.id === id; }));
  });
  var st = document.getElementById("formState");
  if (miss.length) {
    st.className = "state berry";
    st.textContent = "还差 " + miss.length + " 项必填：" + miss.map(function (f) { return f.label; }).join("、");
  } else {
    st.className = "state ok";
    st.textContent = "必填项都齐了，可以复制需求单";
  }
  document.getElementById("briefOut").value = briefText();
}

// ---------- 改稿记录 ----------
function flagOf(i, r) {
  var f = [];
  if (i + 1 > ROUNDS.included) f.push(ROUNDS.overText);   // 轮数超了
  if (r.over) f.push(ROUNDS.scopeText);                    // 内容超了：两条都要显示
  return f.length ? f.join("、") + "：" + ROUNDS.gateText : "";
}

function renderRounds() {
  var box = document.getElementById("rounds");
  box.innerHTML = "";
  if (!state.rounds.length) box.appendChild(el("p", "hint", "还没有改稿记录。每收到一轮修改，就加一行。"));
  state.rounds.forEach(function (r, i) {
    var flag = flagOf(i, r);
    var row = el("div", "round" + (flag ? " flag" : ""));
    var top = el("div", "r-top");
    top.appendChild(el("b", "r-n", "第 " + (i + 1) + " 轮"));
    top.appendChild(el("span", "r-meta", r.date + " · " + r.who + "提"));
    var del = el("button", "del", "×"); del.type = "button"; del.setAttribute("aria-label", "删掉第 " + (i + 1) + " 轮");
    del.addEventListener("click", function () { state.rounds.splice(i, 1); save(); renderRounds(); });
    top.appendChild(del);
    row.appendChild(top);
    row.appendChild(el("p", "r-what", r.what));
    if (flag) row.appendChild(el("p", "r-flag", flag));
    box.appendChild(row);
  });
  var n = state.rounds.length;
  var left = ROUNDS.included - n;
  document.getElementById("roundState").textContent = left >= 0
    ? "约定含 " + ROUNDS.included + " 轮，已用 " + n + " 轮，还剩 " + left + " 轮"
    : "约定含 " + ROUNDS.included + " 轮，已用 " + n + " 轮，超出 " + (-left) + " 轮";
  document.getElementById("roundState").className = "state " + (left >= 0 ? "ok" : "berry");
}

function roundsText() {
  var lines = ["【改稿记录】" + (state.brief.use || "未命名项目") + "（约定含 " + ROUNDS.included + " 轮）"];
  state.rounds.forEach(function (r, i) {
    var flag = flagOf(i, r);
    lines.push("第 " + (i + 1) + " 轮 · " + r.date + " · " + r.who + "提：" + r.what + (flag ? "  ← " + flag : ""));
  });
  return lines.join("\n");
}

document.getElementById("addRound").addEventListener("submit", function (e) {
  e.preventDefault();
  var what = document.getElementById("inWhat").value.trim();
  if (!what) { document.getElementById("inWhat").focus(); return; }
  state.rounds.push({
    date: document.getElementById("inDate").value.trim() || "未写日期",
    who: document.getElementById("inWho").value,
    what: what,
    over: document.getElementById("inOver").checked
  });
  document.getElementById("inWhat").value = ""; document.getElementById("inOver").checked = false;
  save(); renderRounds();
});
document.getElementById("btnRoundsText").addEventListener("click", function () {
  var t = document.getElementById("roundsOut"); t.hidden = false; t.value = roundsText(); t.focus(); t.select();
});
document.getElementById("btnCopyBrief").addEventListener("click", function () { var t = document.getElementById("briefOut"); t.focus(); t.select(); });
document.getElementById("btnSample").addEventListener("click", function () { state = clone(SAMPLE); save(); renderForm(); renderRounds(); });
document.getElementById("btnClear").addEventListener("click", function () { state = { brief: {}, rounds: [] }; save(); renderForm(); renderRounds(); });

function setTab(log) {
  document.getElementById("viewForm").hidden = log;
  document.getElementById("viewLog").hidden = !log;
  document.getElementById("tabForm").classList.toggle("on", !log);
  document.getElementById("tabLog").classList.toggle("on", log);
  document.getElementById("tabForm").setAttribute("aria-selected", String(!log));
  document.getElementById("tabLog").setAttribute("aria-selected", String(log));
}
document.getElementById("tabForm").addEventListener("click", function () { setTab(false); });
document.getElementById("tabLog").addEventListener("click", function () { setTab(true); });

document.getElementById("studioLine").textContent = STUDIO.name + " · " + STUDIO.intro;
load();
if (!canSave) note();
renderForm(); renderRounds();
