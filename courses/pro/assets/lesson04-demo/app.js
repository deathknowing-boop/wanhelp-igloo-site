/* 卡片批量出图 · 第 04 节示范（课程原创；示例文字虚构） */

// ===== CARD：卡片尺寸和排版。改这里，所有卡片一起变 =====
var CARD = {
  w: 1080, h: 1440,          // 3:4 竖图，导出就是这个像素
  pad: 96,                   // 四周留白
  titleSize: 80,             // 每张小标题字号
  bodySize: 56,              // 正文字号
  lineGap: 1.6,              // 行距（字号的倍数）
  paraGap: 30,               // 段落之间多空多少
  footH: 90                  // 底部页码、署名那一条的高度
};

// ===== STYLE：样式表。一套样式一行，定一次反复用 =====
var STYLE = [
  { id: "paper", name: "纸白", bg: "#FBF8F1", ink: "#23302F", title: "#0F4C5C", mark: "#E3A21A", sub: "#84949A" },  // 白底深青字，最通用
  { id: "teal",  name: "深青", bg: "#0F4C5C", ink: "#EAF2F0", title: "#FFFFFF", mark: "#F2C35B", sub: "#9DBFC4" },  // 深底浅字，适合封面
  { id: "sun",   name: "芥黄", bg: "#FBF0D6", ink: "#3D2E10", title: "#8A5A00", mark: "#B23A63", sub: "#A08654" }   // 暖色，适合清单
];

// ===== SAMPLE：示例文字（虚构）。--- 单独一行是手动分页 =====
var SAMPLE = [
  "# 整理桌面的 4 个小习惯",
  "每天花两分钟，桌面就不会越堆越乱。下面 4 个习惯，挑一个先做一周。",
  "---",
  "# 1 每样东西有个家",
  "笔、充电线、便签，各自固定放一个地方。用完放回原处，下次就不用找。",
  "- 抽屉里用小盒子分格",
  "- 常用的放右手边",
  "---",
  "# 2 桌上只留今天要用的",
  "明天才用的资料先收进文件夹。桌面空出来，心里也没那么乱。",
  "---",
  "# 3 下班前收一次",
  "关电脑之前，把杯子拿去洗、纸张归位、垃圾扔掉。第二天坐下来就能开始。",
  "---",
  "# 4 每周清一次抽屉",
  "周五下午抽 10 分钟，把一周攒下的票据、便签过一遍：要留的归档，不要的扔掉。坚持几周以后，你会发现抽屉里真正常用的东西其实没几样，剩下的大多是「以后可能用得上」。把这些挑出来放进一个收纳箱，箱子上写上日期，过两个月还没打开过，就可以放心处理掉。",
  "- 留下：每天都用的",
  "- 归档：票据、说明书",
  "- 处理：两个月没碰过的"
].join("\n");

var KEY = "pro-l4-cards-v1";
var canSave = true;
var state = { text: SAMPLE, style: "paper", author: "@你的账号", auto: true };
var FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';

function load() {
  try {
    var d = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (d && typeof d.text === "string") state = { text: d.text, style: d.style || "paper", author: d.author || "", auto: d.auto !== false };
  } catch (e) { canSave = false; }
}
function save() {
  if (!canSave) { note(); return; }
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { canSave = false; note(); }
}
function note() { document.getElementById("saveNote").textContent = "这个浏览器不允许保存，刷新后文字会回到示例。"; }
function styleOf(id) { for (var i = 0; i < STYLE.length; i++) if (STYLE[i].id === id) return STYLE[i]; return STYLE[0]; }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

// 把一段文字拆成「块」：小标题、正文、列表
function parseBlocks(chunk) {
  var out = [];
  chunk.split("\n").forEach(function (raw) {
    var s = raw.trim();
    if (!s) return;
    if (s.indexOf("# ") === 0) out.push({ t: "h", s: s.slice(2).trim() });
    else if (s.indexOf("- ") === 0) out.push({ t: "li", s: s.slice(2).trim() });
    else out.push({ t: "p", s: s });
  });
  return out;
}

// 中文按字折行：一行放不下就换行
function wrap(ctx, text, maxW) {
  var lines = [], cur = "";
  var NO_HEAD = "，。、；：！？）」』》%,.;:!?)";       // 这些标点不放在行首
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    var next = cur + ch;
    if (ctx.measureText(next).width > maxW && cur && NO_HEAD.indexOf(ch) < 0) {
      lines.push(cur);
      cur = ch === " " ? "" : ch;                       // 新行不以空格开头
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

var measureCtx = document.createElement("canvas").getContext("2d");

// 排版：每个块变成若干行，带上高度
function layoutBlocks(blocks) {
  var rows = [], maxW = CARD.w - CARD.pad * 2;
  blocks.forEach(function (b, bi) {
    var size = b.t === "h" ? CARD.titleSize : CARD.bodySize;
    measureCtx.font = (b.t === "h" ? "800 " : "400 ") + size + "px " + FONT;
    var indent = b.t === "li" ? 52 : 0;
    var lines = wrap(measureCtx, b.s, maxW - indent);
    lines.forEach(function (ln, li) {
      rows.push({ t: b.t, s: ln, size: size, h: Math.round(size * CARD.lineGap), indent: indent, first: li === 0, gapAfter: li === lines.length - 1 ? CARD.paraGap + (b.t === "h" ? 10 : 0) : 0, block: bi });
    });
  });
  return rows;
}

// 分页：先按 --- 手动分，再把放不下的自动拆到下一张
function paginate(text, auto) {
  var chunks = [[]];
  text.split("\n").forEach(function (ln) { if (ln.trim() === "---") chunks.push([]); else chunks[chunks.length - 1].push(ln); });
  chunks = chunks.map(function (a) { return a.join("\n"); });
  var pages = [], usable = CARD.h - CARD.pad * 2 - CARD.footH;
  chunks.forEach(function (c) {
    var rows = layoutBlocks(parseBlocks(c));
    if (!rows.length) return;
    if (!auto) { pages.push({ rows: rows, over: height(rows) > usable, cont: false }); return; }
    var cur = [], h = 0, cont = false;
    rows.forEach(function (r) {
      var rh = r.h + r.gapAfter;
      if (h + r.h > usable && cur.length) { pages.push({ rows: cur, over: false, cont: cont }); cur = []; h = 0; cont = true; }
      cur.push(r); h += rh;
    });
    if (cur.length) pages.push({ rows: cur, over: false, cont: cont });
  });
  return pages;
}
function height(rows) { var h = 0; rows.forEach(function (r) { h += r.h + r.gapAfter; }); return h; }

// 画一张卡
function draw(canvas, page, idx, total, st) {
  canvas.width = CARD.w; canvas.height = CARD.h;
  var ctx = canvas.getContext("2d");
  ctx.fillStyle = st.bg; ctx.fillRect(0, 0, CARD.w, CARD.h);
  ctx.fillStyle = st.mark; ctx.fillRect(CARD.pad, CARD.pad - 36, 120, 12);
  var y = CARD.pad + 20;
  ctx.textBaseline = "top";
  page.rows.forEach(function (r) {
    ctx.font = (r.t === "h" ? "800 " : "400 ") + r.size + "px " + FONT;
    ctx.fillStyle = r.t === "h" ? st.title : st.ink;
    if (r.t === "li" && r.first) { ctx.fillStyle = st.mark; ctx.beginPath(); ctx.arc(CARD.pad + 16, y + r.size * 0.55, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = st.ink; }
    ctx.fillText(r.s, CARD.pad + r.indent, y);
    y += r.h + r.gapAfter;
  });
  ctx.font = "400 32px " + FONT; ctx.fillStyle = st.sub;
  ctx.fillText(state.author || "", CARD.pad, CARD.h - CARD.pad - 10);
  var pn = (idx + 1) + " / " + total;
  ctx.fillText(pn, CARD.w - CARD.pad - ctx.measureText(pn).width, CARD.h - CARD.pad - 10);
  if (page.cont) { ctx.font = "700 28px " + FONT; ctx.fillStyle = st.sub; ctx.fillText("接上一张", CARD.w - CARD.pad - ctx.measureText("接上一张").width, CARD.pad - 48); }
}

function render() {
  var st = styleOf(state.style);
  var pages = paginate(state.text, state.auto);
  var box = document.getElementById("preview");
  box.innerHTML = "";
  var overs = 0, thins = 0;
  pages.forEach(function (p, i) {
    var wrapEl = el("div", "thumb" + (p.over ? " over" : ""));
    var c = document.createElement("canvas");
    draw(c, p, i, pages.length, st);
    wrapEl.appendChild(c);
    var thin = p.cont && p.rows.length <= 2;              // 自动拆出来只剩一两行：提醒你手动调
    if (thin) wrapEl.className += " thin";
    wrapEl.appendChild(el("span", "t-cap", "第 " + (i + 1) + " 张" + (p.over ? " · 字太多，会被裁掉" : thin ? " · 只剩 " + p.rows.length + " 行，建议手动分页" : p.cont ? " · 自动拆出" : "")));
    if (p.over) overs++;
    if (thin) thins++;
    box.appendChild(wrapEl);
  });
  var info = document.getElementById("info");
  info.textContent = "共 " + pages.length + " 张 · 样式「" + st.name + "」" + (overs ? " · " + overs + " 张字太多" : "") + (thins ? " · " + thins + " 张建议手动分页" : "");
  info.className = "state " + (overs ? "berry" : thins ? "warn" : "ok");
  document.getElementById("gallery").innerHTML = "";
  document.getElementById("galleryNote").hidden = true;
  return pages;
}

function exportAll() {
  var st = styleOf(state.style);
  var pages = paginate(state.text, state.auto);
  var g = document.getElementById("gallery");
  g.innerHTML = "";
  pages.forEach(function (p, i) {
    var c = document.createElement("canvas");
    draw(c, p, i, pages.length, st);
    var img = new Image();
    img.alt = "第 " + (i + 1) + " 张卡片，1080×1440";
    img.src = c.toDataURL("image/png");
    g.appendChild(img);
  });
  var n = document.getElementById("galleryNote");
  n.hidden = false;
  n.textContent = "出了 " + pages.length + " 张 1080×1440 的图。手机长按、电脑右键就能保存；发之前你自己翻一遍。";
}

function renderStyles() {
  var box = document.getElementById("styles");
  box.innerHTML = "";
  STYLE.forEach(function (s) {
    var b = el("button", "sw" + (s.id === state.style ? " on" : ""), s.name);
    b.type = "button";
    b.style.background = s.bg; b.style.color = s.title;
    b.setAttribute("aria-pressed", String(s.id === state.style));
    b.addEventListener("click", function () { state.style = s.id; save(); renderStyles(); render(); });
    box.appendChild(b);
  });
}

var ta = document.getElementById("text");
var au = document.getElementById("author");
var ck = document.getElementById("auto");
var timer = null;
ta.addEventListener("input", function () { state.text = ta.value; save(); clearTimeout(timer); timer = setTimeout(render, 200); });
au.addEventListener("input", function () { state.author = au.value; save(); render(); });
ck.addEventListener("change", function () { state.auto = ck.checked; save(); render(); });
document.getElementById("btnExport").addEventListener("click", exportAll);
document.getElementById("btnSample").addEventListener("click", function () { state.text = SAMPLE; ta.value = SAMPLE; save(); render(); });

load();
if (!canSave) note();
ta.value = state.text; au.value = state.author; ck.checked = state.auto;
renderStyles(); render();
