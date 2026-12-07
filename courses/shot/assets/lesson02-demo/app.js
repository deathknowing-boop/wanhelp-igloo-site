// 分镜板（第 02 节示范）：6 格分镜，景别 / 运动 / 时长 / 字幕；时长自动合计；点开看大图和这一镜的生图提示词
// ===== 改这里就行：前缀、锁定句、6 个镜头 =====
var TARGET = 15;        // 目标总时长（秒）
var SUB_MAX = 12;       // 字幕每行最多几个字
var PREFIX = "Vertical 9:16 product photo, no text, no watermark, no logo, no people, no faces, no hands. Light: soft morning daylight from a window on the left, gentle shadows falling to the right. Color: warm natural palette of strawberry red, kraft brown, honey-colored wood and off-white linen, not oversaturated. Distance: medium close-up at table height, 50mm look, shallow depth of field. Texture: matte worn wood grain, crinkled kraft paper, glossy jam, coarse linen weave, fine film grain. Avoid: cluttered kitchen background, plastic look, neon colors.";
var LOCK = "Keep the product exactly the same as in the reference image: a round clear glass jar filled with chunky red strawberry jam, no label, the lid covered by crinkled kraft paper tied with white cotton twine in a bow.";
var LOCK_OPEN = "The same jam as in the reference image: chunky red strawberry jam in a round clear glass jar, its kraft paper cover and white twine set aside on the table.";
var MOVES = ["推近", "拉远", "左移", "右移", "不动"];
var SHOTS = [
  { n: 1, img: "shots/s1.jpg", scale: "全景", move: "推近", sec: 3.0, sub: "每周四，熬一小锅", role: "交代环境",
    what: "窗边旧木桌，罐子小小地放在中间",
    shot: "Shot 1, wide establishing shot: the whole old wooden table by the window in soft morning light, the jam jar small in the middle of the frame, the linen cloth and a small basket of fresh strawberries near the edge, calm empty space around." },
  { n: 2, img: "shots/s2.jpg", scale: "特写", move: "拉远", sec: 2.5, sub: "只用当季草莓", role: "主角特写",
    what: "罐子占满画面，隔着玻璃看见果肉和籽",
    shot: "Shot 2, close-up at eye level: the jar fills most of the frame, chunky strawberry pieces and seeds visible through the glass, the kraft paper cover and twine bow in sharp focus, background softly blurred." },
  { n: 3, img: "shots/s3.jpg", scale: "微距", move: "左移", sec: 2.5, sub: "果肉看得见", role: "细节质感", open: true,
    what: "盖子揭开放在一边，木勺舀起一勺果酱",
    shot: "Shot 3, macro close-up: a small wooden spoon rests in the open jar, holding a glossy heap of chunky strawberry jam above the rim, the jar rim in soft focus." },
  { n: 4, img: "shots/s4.jpg", scale: "中景", move: "右移", sec: 2.5, sub: "抹在早餐的吐司上", role: "使用场景",
    what: "吐司抹好果酱，罐子在后面虚化",
    shot: "Shot 4, medium shot: a slice of toasted bread on a small plain ceramic plate spread with the strawberry jam in the foreground, the jar behind it slightly out of focus, a plain cup of tea at the edge of the frame, quiet breakfast mood." },
  { n: 5, img: "shots/s5.jpg", scale: "俯拍", move: "推近", sec: 2.0, sub: "原料就这几样", role: "原料",
    what: "草莓、柠檬、白糖围着罐子摆开",
    shot: "Shot 5, top-down flat lay: the jar in the center of the wooden table, around it a small bowl of fresh strawberries, half a lemon, a small bowl of sugar and the folded linen cloth, neatly arranged with space between items." },
  { n: 6, img: "shots/s6.jpg", scale: "中近景", move: "不动", sec: 2.5, sub: "半山果酱铺，每周四见", role: "收尾留白",
    what: "罐子正面，上方墙面留白放店名（直接用第 01 节的试样图）",
    shot: "Shot: the jar standing on the table, with three fresh strawberries and a small wooden spoon beside it." }
];
var KEY = "shot-l2-storyboard-v1";
// ===== 以下是页面逻辑 =====

(function () {
  var edits = {};      // { "1": { sec: 3, sub: "...", move: "推近" } }
  var canSave = true;

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var d = raw ? JSON.parse(raw) : null;
      if (d && typeof d === "object") edits = d;
    } catch (e) { canSave = false; }
  }
  function save() {
    if (!canSave) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(edits)); }
    catch (e) { canSave = false; note(); }
  }
  function note() {
    var n = document.getElementById("saveNote");
    n.textContent = canSave ? "改动会保存在这台设备的浏览器里，刷新还在。" : "这个浏览器不允许保存：照样能改，刷新后回到示范值。";
    n.className = "save-note" + (canSave ? "" : " warn");
  }
  function val(s, k) { var e = edits[s.n]; return e && e[k] !== undefined ? e[k] : s[k]; }
  function set(s, k, v) { if (!edits[s.n]) edits[s.n] = {}; edits[s.n][k] = v; save(); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function fullPrompt(s) { return PREFIX + " " + (s.open ? LOCK_OPEN : LOCK) + " " + s.shot; }
  function len(t) { return Array.from(t).length; }

  function total() {
    var t = 0; SHOTS.forEach(function (s) { t += Number(val(s, "sec")) || 0; });
    return Math.round(t * 10) / 10;
  }

  function renderTotal() {
    var t = total(); var box = document.getElementById("total");
    var diff = Math.round((t - TARGET) * 10) / 10;
    box.className = "total" + (diff === 0 ? " ok" : " bad");
    document.getElementById("totalNum").textContent = t.toFixed(1) + " 秒";
    document.getElementById("totalHint").textContent = diff === 0 ? "正好 " + TARGET + " 秒" : (diff > 0 ? "多了 " + diff.toFixed(1) + " 秒，减一减" : "还差 " + (-diff).toFixed(1) + " 秒");
    var bar = document.getElementById("timeline"); bar.innerHTML = "";
    SHOTS.forEach(function (s) {
      var seg = el("span", "seg", String(s.n)); seg.style.flexGrow = String(Number(val(s, "sec")) || 0.01);
      seg.title = "镜 " + s.n + " · " + Number(val(s, "sec")).toFixed(1) + " 秒"; bar.appendChild(seg);
    });
  }

  function renderGrid() {
    var grid = document.getElementById("grid"); grid.innerHTML = "";
    SHOTS.forEach(function (s) {
      var c = el("article", "cell"); c.setAttribute("data-n", s.n);
      var imgBtn = el("button", "thumb"); imgBtn.type = "button"; imgBtn.setAttribute("aria-label", "看镜 " + s.n + " 大图和提示词");
      var img = el("img"); img.src = s.img; img.alt = "镜 " + s.n + "：" + s.what; imgBtn.appendChild(img);
      imgBtn.appendChild(el("span", "num", "镜 " + s.n));
      imgBtn.addEventListener("click", function () { openBig(s); });
      c.appendChild(imgBtn);
      var body = el("div", "cell-body");
      var head = el("div", "cell-head"); head.appendChild(el("b", "", s.scale)); head.appendChild(el("span", "role", s.role));
      body.appendChild(head);
      var row = el("div", "fields");
      var mv = el("select", "f-move"); mv.setAttribute("aria-label", "镜 " + s.n + " 运动");
      MOVES.forEach(function (m) { var o = el("option", "", m); o.value = m; if (m === val(s, "move")) o.selected = true; mv.appendChild(o); });
      mv.addEventListener("change", function () { set(s, "move", mv.value); });
      var sec = el("input", "f-sec"); sec.type = "number"; sec.min = "0.5"; sec.max = "8"; sec.step = "0.5"; sec.value = Number(val(s, "sec")).toFixed(1);
      sec.setAttribute("aria-label", "镜 " + s.n + " 时长（秒）");
      sec.addEventListener("input", function () { var v = parseFloat(sec.value); if (!isNaN(v) && v > 0) { set(s, "sec", v); renderTotal(); } });
      var l1 = el("label", "fl"); l1.appendChild(el("span", "", "运动")); l1.appendChild(mv);
      var l2 = el("label", "fl"); l2.appendChild(el("span", "", "秒")); l2.appendChild(sec);
      row.appendChild(l1); row.appendChild(l2); body.appendChild(row);
      var sub = el("input", "f-sub"); sub.type = "text"; sub.value = val(s, "sub"); sub.setAttribute("aria-label", "镜 " + s.n + " 字幕");
      var warn = el("span", "sub-warn");
      function chk() { var n = len(sub.value); warn.textContent = n > SUB_MAX ? n + " 字，超过 " + SUB_MAX + " 字" : n + " 字"; warn.className = "sub-warn" + (n > SUB_MAX ? " bad" : ""); }
      sub.addEventListener("input", function () { set(s, "sub", sub.value); chk(); });
      chk();
      var l3 = el("label", "fl sub"); l3.appendChild(el("span", "", "字幕")); l3.appendChild(sub); body.appendChild(l3); body.appendChild(warn);
      c.appendChild(body); grid.appendChild(c);
    });
  }

  function openBig(s) {
    document.getElementById("bigImg").src = s.img;
    document.getElementById("bigImg").alt = "镜 " + s.n + " 大图";
    document.getElementById("bigTitle").textContent = "镜 " + s.n + " · " + s.scale + " · " + val(s, "move") + " · " + Number(val(s, "sec")).toFixed(1) + " 秒";
    document.getElementById("bigWhat").textContent = s.what + "。字幕：" + val(s, "sub");
    document.getElementById("bigPrompt").textContent = fullPrompt(s);
    document.getElementById("bigLock").textContent = s.open ? "这一镜盖子是打开的，锁定句换成了「盖子放在一边」的版本。" : "";
    document.getElementById("big").hidden = false;
    document.getElementById("btnClose").focus();
  }
  function closeBig() { document.getElementById("big").hidden = true; }

  function copyText(text, btn) {
    var ok = false;
    var t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(t);
    var old = btn.textContent; btn.textContent = ok ? "已复制" : "请手动选中复制";
    setTimeout(function () { btn.textContent = old; }, 1200);
  }

  function textVersion() {
    var lines = ["【分镜表】半山果酱铺（虚构）· 15 秒竖屏 · 合计 " + total().toFixed(1) + " 秒", ""];
    SHOTS.forEach(function (s) {
      lines.push("镜 " + s.n + "｜" + s.scale + "｜" + val(s, "move") + "｜" + Number(val(s, "sec")).toFixed(1) + " 秒｜字幕：" + val(s, "sub"));
      lines.push("　画面：" + s.what);
    });
    return lines.join("\n");
  }

  function init() {
    load(); note();
    renderGrid(); renderTotal();
    document.getElementById("btnClose").addEventListener("click", closeBig);
    document.getElementById("big").addEventListener("click", function (e) { if (e.target.id === "big") closeBig(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeBig(); });
    document.getElementById("btnCopyPrompt").addEventListener("click", function (e) { copyText(document.getElementById("bigPrompt").textContent, e.currentTarget); });
    document.getElementById("btnReset").addEventListener("click", function () {
      if (!window.confirm("把时长、运动、字幕都恢复成示范值？")) return;
      edits = {}; save(); renderGrid(); renderTotal();
    });
    document.getElementById("btnText").addEventListener("click", function () {
      var o = document.getElementById("outText"); o.value = textVersion(); o.hidden = false;
    });
    var v = document.getElementById("vid");
    v.addEventListener("error", function () { document.getElementById("vidNote").textContent = "视频没加载出来：确认 storyboard-15s.mp4 和这个网页在同一个文件夹。"; });
  }
  init();
})();
