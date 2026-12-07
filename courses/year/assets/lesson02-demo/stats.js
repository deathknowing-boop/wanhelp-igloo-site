// 第 02 节示范：改数字 → 图表和大数字跟着变；导出 1080 × 1440 年度数据卡 PNG
(function () {
  var KEY = "year-l2-data-v1";
  var status = document.getElementById("status");
  var saveNote = document.getElementById("saveNote");
  var cv = document.getElementById("card");
  var tb = document.getElementById("dataRows");
  var canSave = true;
  var base = window.YEAR_DATA;
  var d = JSON.parse(JSON.stringify(base));

  function load() {
    try { var raw = window.localStorage.getItem(KEY); var x = raw ? JSON.parse(raw) : null; return x && typeof x === "object" ? x : null; }
    catch (e) { canSave = false; return null; }
  }
  function save() {
    if (!canSave) return;
    try { window.localStorage.setItem(KEY, JSON.stringify({ books: d.books, steps: d.steps, mood: d.mood, cities: d.cities })); }
    catch (e) { canSave = false; showNoSave(); }
  }
  function showNoSave() { saveNote.textContent = "这个浏览器不允许保存：改的数字能看、能导出，刷新后会回到示范数据。"; saveNote.classList.add("warn"); }
  function apply(s) {
    if (!s) return;
    ["books", "steps", "mood", "cities"].forEach(function (k) { if (Array.isArray(s[k]) && s[k].length === 12) d[k] = s[k].slice(); });
  }

  function cell(tr, el) { var td = document.createElement("td"); td.appendChild(el); tr.appendChild(td); return el; }
  function numInput(k, i, step, label) {
    var inp = document.createElement("input"); inp.type = "number"; inp.min = "0"; inp.step = step; inp.inputMode = "decimal";
    inp.value = d[k][i]; inp.setAttribute("aria-label", (i + 1) + " 月" + label); inp.setAttribute("data-k", k);
    inp.addEventListener("input", function () {
      var v = inp.value.trim(), n = Number(v);
      var bad = v === "" || !isFinite(n) || n < 0;
      inp.classList.toggle("bad", bad);
      d[k][i] = bad ? 0 : n;
      if (bad) status.textContent = (i + 1) + " 月的" + label + "不是有效数字，先按 0 画，改好再看。";
      schedule();
    });
    return inp;
  }
  function buildTable() {
    tb.innerHTML = "";
    for (var i = 0; i < 12; i++) (function (i) {
      var tr = document.createElement("tr"); tr.setAttribute("data-m", String(i + 1));
      var th = document.createElement("th"); th.textContent = (i + 1) + " 月"; tr.appendChild(th);
      cell(tr, numInput("books", i, "1", "读书本数"));
      cell(tr, numInput("steps", i, "0.1", "步数"));
      var sel = document.createElement("select"); sel.setAttribute("aria-label", (i + 1) + " 月心情"); sel.setAttribute("data-k", "mood");
      for (var v = 1; v <= 5; v++) { var o = document.createElement("option"); o.value = String(v); o.textContent = v + " 分"; sel.appendChild(o); }
      sel.value = String(d.mood[i]);
      sel.addEventListener("change", function () { d.mood[i] = +sel.value; schedule(); });
      cell(tr, sel);
      var c = document.createElement("input"); c.type = "text"; c.value = d.cities[i]; c.placeholder = "没去就空着"; c.setAttribute("aria-label", (i + 1) + " 月去的城市"); c.setAttribute("data-k", "cities");
      c.addEventListener("input", function () { d.cities[i] = c.value; schedule(); });
      cell(tr, c);
      tb.appendChild(tr);
    })(i);
  }

  var tm = 0;
  function schedule() { clearTimeout(tm); tm = setTimeout(function () { draw(); save(); }, 120); }
  function months(a) { return a.map(function (m) { return m + " 月"; }).join("、"); }
  function draw() {
    var G = window.drawDataCard(cv, d), S = G.stats;
    window.__DATACARD = G; // 验收脚本读这里，核对柱高、点位和数据一致
    document.getElementById("sumBooks").textContent = S.booksTotal + " 本";
    document.getElementById("maxBooks").textContent = S.booksMax.v > 0 ? months(S.booksMax.months) + "（" + S.booksMax.v + " 本）" : "—";
    document.getElementById("sumSteps").textContent = S.stepsTotal + " 万步（平均每天约 " + S.dailyAvg.toLocaleString("en-US") + " 步）";
    document.getElementById("maxSteps").textContent = S.stepsMax.v > 0 ? months(S.stepsMax.months) + "（" + S.stepsMax.v + " 万步）" : "—";
    document.getElementById("cityList").textContent = S.cityCount + " 座：" + (S.cities.join("、") || "—");
    document.getElementById("bestMood").textContent = months(S.moodMax.months) + "（" + S.moodMax.v + " 分）";
    document.body.setAttribute("data-draws", String(+(document.body.getAttribute("data-draws") || 0) + 1));
    if (document.body.getAttribute("data-ready") === "1" && !tb.querySelector(".bad")) status.textContent = "已按新数字重画：读书合计 " + S.booksTotal + " 本，步数合计 " + S.stepsTotal + " 万步，城市 " + S.cityCount + " 座。";
  }

  function exportPng() {
    cv.toBlob(function (blob) {
      if (!blob) { status.textContent = "导出失败：浏览器没有生成图片。"; return; }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = d.person + "-" + d.year + "-年度数据卡-" + cv.width + "x" + cv.height + ".png";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      status.textContent = "已导出 " + a.download + "（" + Math.round(blob.size / 1024) + " KB）";
    }, "image/png");
  }
  document.getElementById("btnPng").addEventListener("click", exportPng);
  document.getElementById("btnPng2").addEventListener("click", exportPng);
  document.getElementById("btnReset").addEventListener("click", function () {
    d = JSON.parse(JSON.stringify(base)); save(); buildTable(); draw(); status.textContent = "数字都恢复成示范数据。";
  });

  apply(load());
  if (!canSave) showNoSave();
  buildTable(); draw();
  document.body.setAttribute("data-ready", "1");
  status.textContent = "数据卡已画好（1080 × 1440）。改左边任何一个数字，图表跟着变。";
})();
