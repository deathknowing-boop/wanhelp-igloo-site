// 讲稿计时器：按「## 第 N 页」分段，按每分钟字数算每页时长；超过上限的页标出来；提词模式；设置存本机
(function () {
  // ===== 规则（可以改这里）=====
  var RULES = {
    KEY: "deck-l2-timer-v1",          // 本机存储键
    WPM: 260,                          // 默认每分钟字数（估算口径，不是测量值）
    LIMIT: 60,                         // 默认每页最多几秒
    TARGET: 8,                         // 默认总时长目标（分钟）
    FONT: 40,                          // 提词模式默认字号（px）
    HEAD: /^##\s*第\s*(\d+)\s*页\s*[｜|:：]?\s*(.*)$/   // 分页标题行
  };

  var $ = function (id) { return document.getElementById(id); };
  var inWpm = $("inWpm"), inLimit = $("inLimit"), inTarget = $("inTarget"), inText = $("inText");
  var summary = $("summary"), pagesEl = $("pages"), saveNote = $("saveNote");
  var prompter = $("prompter"), pBody = $("pBody");
  var state = { wpm: RULES.WPM, limit: RULES.LIMIT, target: RULES.TARGET, font: RULES.FONT, text: "" };
  var canSave = true;
  var hadText = false;
  var pages = [];
  var pIndex = 0, pTimer = null, pStartAt = 0, pElapsed = 0;

  // ---- 存取（都包 try/catch，存不了也照常能用）----
  function load() {
    try {
      var raw = window.localStorage.getItem(RULES.KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === "object") {
          ["wpm", "limit", "target", "font"].forEach(function (k) { if (typeof d[k] === "number" && d[k] > 0) state[k] = d[k]; });
          if (typeof d.text === "string") { state.text = d.text; hadText = true; }
        }
      }
    } catch (e) {
      canSave = false;
    }
  }
  function save() {
    if (!canSave) return;
    try { window.localStorage.setItem(RULES.KEY, JSON.stringify(state)); }
    catch (e) { canSave = false; showSaveNote(); }
  }
  function showSaveNote() {
    if (!canSave) saveNote.textContent = "这个浏览器不允许保存：能照常计时，刷新后设置和讲稿会回到默认。";
  }

  // ---- 数字数 ----
  function countChars(text) {
    var body = text.split("\n").filter(function (l) { return !/^\s*>/.test(l); }).join("\n");
    var han = (body.match(/[㐀-鿿]/g) || []).length;
    var digits = (body.match(/[0-9]/g) || []).length;
    var words = (body.match(/[A-Za-z]+/g) || []).length;
    return han + digits + words;
  }

  function parse(text) {
    var lines = text.replace(/\r\n?/g, "\n").split("\n");
    var out = [], cur = null;
    lines.forEach(function (line) {
      var m = line.match(RULES.HEAD);
      if (m) {
        cur = { n: parseInt(m[1], 10), title: (m[2] || "").trim(), lines: [] };
        out.push(cur);
      } else if (cur) {
        cur.lines.push(line);
      }
    });
    out.forEach(function (p) {
      p.body = p.lines.join("\n").trim();
      p.chars = countChars(p.body);
    });
    return out;
  }

  function fmt(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function num(el, fallback, min, max) {
    var v = parseFloat(el.value);
    if (!isFinite(v) || v < min) return fallback;
    return Math.min(v, max);
  }

  // ---- 计算并画出来 ----
  function render() {
    state.wpm = num(inWpm, RULES.WPM, 80, 600);
    state.limit = num(inLimit, RULES.LIMIT, 10, 900);
    state.target = num(inTarget, RULES.TARGET, 1, 120);
    state.text = inText.value;
    pages = parse(state.text);

    pagesEl.innerHTML = "";
    summary.innerHTML = "";
    if (!pages.length) {
      summary.className = "summary empty";
      summary.textContent = state.text.trim() ? "没找到「## 第 N 页」分段：在每页讲稿前面单独加一行，例如「## 第 1 页｜开场」。" : "还没有讲稿：粘贴进来，或者点「用示例讲稿」。";
      $("btnPrompter").disabled = true;
      save();
      return;
    }
    $("btnPrompter").disabled = false;

    var at = 0, totalChars = 0, over = [];
    pages.forEach(function (p, i) {
      p.sec = Math.round(p.chars / state.wpm * 60);
      p.start = at;
      at += p.sec;
      totalChars += p.chars;
      p.over = p.sec > state.limit;
      if (p.over) over.push(p.n);
      var li = document.createElement("li");
      li.className = "page" + (p.over ? " over" : "") + (p.chars === 0 ? " blank" : "");
      var head = document.createElement("div");
      head.className = "p-head";
      var t = document.createElement("b");
      t.textContent = "第 " + p.n + " 页" + (p.title ? "｜" + p.title : "");
      var tm = document.createElement("span");
      tm.className = "dur";
      tm.textContent = fmt(p.sec);
      head.appendChild(t); head.appendChild(tm);
      var meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = p.chars + " 字 · 从 " + fmt(p.start) + " 讲到 " + fmt(at) + (p.over ? " · 超过 " + fmt(state.limit) + " 上限 " + (p.sec - state.limit) + " 秒" : "") + (p.chars === 0 ? " · 这页还没写" : "");
      var bar = document.createElement("div");
      bar.className = "bar";
      var fill = document.createElement("i");
      fill.style.width = Math.min(100, p.sec / state.limit * 100) + "%";
      bar.appendChild(fill);
      li.appendChild(head); li.appendChild(meta); li.appendChild(bar);
      pagesEl.appendChild(li);
    });

    // 页码检查：缺页或重复
    var nums = pages.map(function (p) { return p.n; });
    var gaps = [];
    for (var k = 1; k <= Math.max.apply(null, nums); k++) if (nums.indexOf(k) < 0) gaps.push(k);
    var dup = nums.filter(function (v, i) { return nums.indexOf(v) !== i; });

    var targetSec = state.target * 60;
    var diff = at - targetSec;
    summary.className = "summary" + (diff > 0 || over.length ? " warn" : " ok");
    var cells = [
      ["共 " + pages.length + " 页", totalChars + " 字"],
      ["总时长 " + fmt(at), diff > 0 ? "比目标多 " + fmt(diff) : "比目标少 " + fmt(-diff)],
      [over.length ? over.length + " 页超时" : "没有超时页", over.length ? "第 " + over.join("、") + " 页" : "每页不超 " + fmt(state.limit)]
    ];
    cells.forEach(function (c) {
      var d = document.createElement("div");
      d.className = "sum-cell";
      var b = document.createElement("b"); b.textContent = c[0];
      var s = document.createElement("span"); s.textContent = c[1];
      d.appendChild(b); d.appendChild(s);
      summary.appendChild(d);
    });
    if (gaps.length || dup.length) {
      var w = document.createElement("p");
      w.className = "sum-note";
      w.textContent = (gaps.length ? "缺第 " + gaps.join("、") + " 页。" : "") + (dup.length ? "第 " + dup.join("、") + " 页写了两次。" : "") + "讲稿和演示稿的页码要一一对上。";
      summary.appendChild(w);
    }
    save();
  }

  // ---- 提词模式 ----
  function showPage(i) {
    if (!pages.length) return;
    pIndex = Math.max(0, Math.min(pages.length - 1, i));
    var p = pages[pIndex];
    $("pPage").textContent = "第 " + p.n + " 页 · " + (pIndex + 1) + " / " + pages.length;
    $("pEst").textContent = "预计 " + fmt(p.sec) + (p.over ? "（超时）" : "");
    $("pEst").className = "p-est" + (p.over ? " over" : "");
    pBody.innerHTML = "";
    if (p.title) {
      var h = document.createElement("h2");
      h.textContent = p.title;
      pBody.appendChild(h);
    }
    p.body.split(/\n\s*\n/).forEach(function (para) {
      var txt = para.trim();
      if (!txt) return;
      var el = document.createElement("p");
      if (/^>/.test(txt)) { el.className = "cue"; txt = txt.replace(/^>\s*/gm, ""); }
      el.textContent = txt;
      pBody.appendChild(el);
    });
    pBody.scrollTop = 0;
    $("pPrev").disabled = pIndex === 0;
    $("pNext").disabled = pIndex === pages.length - 1;
    resetClock();
  }
  function applyFont() { pBody.style.fontSize = state.font + "px"; }
  function tick() { $("pClock").textContent = fmt((pElapsed + (pTimer ? Date.now() - pStartAt : 0)) / 1000); }
  function resetClock() {
    var running = !!pTimer;
    if (pTimer) { clearInterval(pTimer); pTimer = null; }
    pElapsed = 0;
    if (running) startClock(); else { tick(); $("pStart").textContent = "开始计时"; }
  }
  function startClock() {
    pStartAt = Date.now();
    pTimer = setInterval(tick, 250);
    $("pStart").textContent = "暂停";
    tick();
  }
  function toggleClock() {
    if (pTimer) { pElapsed += Date.now() - pStartAt; clearInterval(pTimer); pTimer = null; $("pStart").textContent = "继续"; tick(); }
    else startClock();
  }
  function openPrompter() {
    if (!pages.length) return;
    prompter.classList.add("open");
    prompter.setAttribute("aria-hidden", "false");
    applyFont();
    showPage(0);
  }
  function closePrompter() {
    prompter.classList.remove("open");
    prompter.setAttribute("aria-hidden", "true");
    if (pTimer) { clearInterval(pTimer); pTimer = null; }
  }

  // ---- 事件 ----
  [inWpm, inLimit, inTarget].forEach(function (el) { el.addEventListener("input", render); });
  inText.addEventListener("input", render);
  $("btnSample").addEventListener("click", function () {
    if (inText.value.trim() && inText.value !== window.DECK_SAMPLE && !window.confirm("用示例讲稿替换现在的内容？")) return;
    inText.value = window.DECK_SAMPLE || "";
    render();
  });
  $("btnClear").addEventListener("click", function () {
    if (inText.value.trim() && !window.confirm("清空讲稿？设置会保留。")) return;
    inText.value = "";
    render();
  });
  $("inFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () { inText.value = String(r.result || ""); render(); };
    r.readAsText(f, "utf-8");
    e.target.value = "";
  });
  $("btnPrompter").addEventListener("click", openPrompter);
  $("pPrev").addEventListener("click", function () { showPage(pIndex - 1); });
  $("pNext").addEventListener("click", function () { showPage(pIndex + 1); });
  $("pStart").addEventListener("click", toggleClock);
  $("pClose").addEventListener("click", closePrompter);
  $("pSmaller").addEventListener("click", function () { state.font = Math.max(20, state.font - 4); applyFont(); save(); });
  $("pBigger").addEventListener("click", function () { state.font = Math.min(96, state.font + 4); applyFont(); save(); });
  document.addEventListener("keydown", function (e) {
    if (!prompter.classList.contains("open")) return;
    if (e.key === "Escape") closePrompter();
    else if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); showPage(pIndex + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); showPage(pIndex - 1); }
    else if (e.key === " ") { e.preventDefault(); toggleClock(); }
  });

  // ---- 启动 ----
  load();
  showSaveNote();
  inWpm.value = state.wpm;
  inLimit.value = state.limit;
  inTarget.value = state.target;
  inText.value = hadText ? state.text : (window.DECK_SAMPLE || "");
  render();
})();
