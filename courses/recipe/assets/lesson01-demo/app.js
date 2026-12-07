// 第 01 节示范：8 张菜谱卡。改步骤只重画字，不重出图；导出单张 PNG；A4 打印 2×2
(function () {
  var KEY = "recipe-l1-steps-v1";
  var grid = document.getElementById("grid");
  var status = document.getElementById("status");
  var saveNote = document.getElementById("saveNote");
  var canSave = true;
  var edits = {};

  function load() {
    try { var raw = window.localStorage.getItem(KEY); var d = raw ? JSON.parse(raw) : {}; return d && typeof d === "object" ? d : {}; }
    catch (e) { canSave = false; return {}; }
  }
  function save() {
    if (!canSave) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(edits)); }
    catch (e) { canSave = false; showNoSave(); }
  }
  function showNoSave() { saveNote.textContent = "这个浏览器不允许保存：改的步骤能看、能导出、能打印，刷新后会回到默认。"; saveNote.classList.add("warn"); }

  function stepsOf(r) { return edits[r.id] && edits[r.id].length ? edits[r.id] : r.steps; }

  // 口述 → JSON 对照
  document.getElementById("oral").textContent = window.ORAL_SAMPLE;
  var gt = document.getElementById("guesses");
  window.ORAL_GUESSES.forEach(function (g) {
    var tr = document.createElement("tr");
    var a = document.createElement("td"); a.textContent = g[0];
    var b = document.createElement("td"); b.textContent = g[1];
    tr.appendChild(a); tr.appendChild(b); gt.appendChild(tr);
  });
  var r0 = window.RECIPES[0];
  document.getElementById("json").textContent = JSON.stringify({ name: r0.name, serves: r0.serves, minutes: r0.minutes, ingredients: r0.ingredients, steps: r0.steps }, null, 2)
    .replace(/\{\n\s+"name": ("[^"]+"),\n\s+"qty": ([0-9.]+),\n\s+"unit": ("[^"]+")\n\s+\}/g, '{ "name": $1, "qty": $2, "unit": $3 }');

  var cards = [];
  function build() {
    grid.innerHTML = "";
    window.RECIPES.forEach(function (r, i) {
      var wrap = document.createElement("article"); wrap.className = "rc"; wrap.setAttribute("data-id", r.id);
      var cv = document.createElement("canvas"); cv.width = 900; cv.height = 1200;
      cv.setAttribute("role", "img"); cv.setAttribute("aria-label", r.name + " 菜谱卡");
      var bar = document.createElement("div"); bar.className = "rc-bar";
      var bEdit = document.createElement("button"); bEdit.type = "button"; bEdit.className = "b-edit"; bEdit.textContent = "改步骤";
      var bPng = document.createElement("button"); bPng.type = "button"; bPng.className = "b-png"; bPng.textContent = "导出这张 PNG";
      bar.appendChild(bEdit); bar.appendChild(bPng);
      var ed = document.createElement("div"); ed.className = "rc-edit"; ed.hidden = true;
      var lab = document.createElement("label"); lab.textContent = "一行一步，改完点「保存」，图不动，只重排字";
      var ta = document.createElement("textarea"); ta.rows = 7;
      var eb = document.createElement("div"); eb.className = "rc-ebar";
      var bOk = document.createElement("button"); bOk.type = "button"; bOk.className = "b-ok"; bOk.textContent = "保存";
      var bDef = document.createElement("button"); bDef.type = "button"; bDef.className = "b-def"; bDef.textContent = "这张恢复默认";
      var bNo = document.createElement("button"); bNo.type = "button"; bNo.className = "b-no"; bNo.textContent = "收起";
      eb.appendChild(bOk); eb.appendChild(bDef); eb.appendChild(bNo);
      lab.appendChild(ta); ed.appendChild(lab); ed.appendChild(eb);
      wrap.appendChild(cv); wrap.appendChild(bar); wrap.appendChild(ed);
      grid.appendChild(wrap);
      var img = new Image();
      var c = { r: r, i: i, cv: cv, img: img, ta: ta, ed: ed };
      cards.push(c);
      bEdit.addEventListener("click", function () { ed.hidden = !ed.hidden; ta.value = stepsOf(r).join("\n"); if (!ed.hidden) ta.focus(); });
      bNo.addEventListener("click", function () { ed.hidden = true; });
      bOk.addEventListener("click", function () {
        var lines = ta.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
        if (!lines.length) { status.textContent = "步骤不能是空的，没有保存。"; return; }
        edits[r.id] = lines; save(); draw(c);
        status.textContent = "已更新「" + r.name + "」的步骤（" + lines.length + " 步），插画没有重出。";
      });
      bDef.addEventListener("click", function () { delete edits[r.id]; save(); ta.value = r.steps.join("\n"); draw(c); status.textContent = "「" + r.name + "」已恢复默认步骤。"; });
      bPng.addEventListener("click", function () { exportPng(c); });
      img.onload = function () { draw(c); loaded++; if (loaded === window.RECIPES.length) ready(); };
      img.onerror = function () { status.textContent = "第 " + (i + 1) + " 张插画没加载出来，检查 recipes.img.js"; loaded++; if (loaded === window.RECIPES.length) ready(); };
      img.src = (window.RECIPE_IMG || {})[r.id] || "";
    });
  }
  var loaded = 0;
  function draw(c) {
    var res = window.drawCard(c.cv, c.r, c.img, stepsOf(c.r), c.i);
    c.cv.setAttribute("data-step-font", res.stepFont);
    c.cv.setAttribute("data-overflow", res.overflow ? "1" : "0");
    c.cv.parentNode.classList.toggle("over", res.overflow);
    if (document.body.getAttribute("data-ready") === "1") updatePrint();
    if (res.overflow) status.textContent = "「" + c.r.name + "」步骤太长，字缩到最小还放不下，删短几步再保存。";
  }
  // 打印区：每 4 张一页 A4，2×2；画面上不显示
  var printArea = document.getElementById("printArea"), pt = 0;
  function updatePrint() {
    clearTimeout(pt);
    pt = setTimeout(function () {
      printArea.innerHTML = "";
      for (var p = 0; p < cards.length; p += 4) {
        var page = document.createElement("div"); page.className = "pa4";
        cards.slice(p, p + 4).forEach(function (c) {
          var im = document.createElement("img"); im.src = c.cv.toDataURL("image/jpeg", 0.92); im.alt = c.r.name;
          page.appendChild(im);
        });
        printArea.appendChild(page);
      }
      printArea.setAttribute("data-pages", String(Math.ceil(cards.length / 4)));
    }, 60);
  }
  function ready() { updatePrint(); document.body.setAttribute("data-ready", "1"); if (!status.textContent) status.textContent = "8 张卡已排好。点「改步骤」改字，插画不用重出。"; }

  function exportPng(c) {
    c.cv.toBlob(function (blob) {
      if (!blob) { status.textContent = "导出失败：浏览器没有生成图片。"; return; }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = String(c.i + 1).padStart(2, "0") + "-" + c.r.name + ".png";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      status.textContent = "已导出 " + a.download + "（900 × 1200，" + Math.round(blob.size / 1024) + " KB）";
    }, "image/png");
  }

  document.getElementById("btnPrint").addEventListener("click", function () { setTimeout(function () { window.print(); }, 120); });
  document.getElementById("btnReset").addEventListener("click", function () {
    edits = {}; save(); cards.forEach(function (c) { c.ta.value = c.r.steps.join("\n"); draw(c); }); status.textContent = "8 张都恢复了默认步骤。";
  });

  edits = load();
  if (!canSave) showNoSave();
  build();
})();
