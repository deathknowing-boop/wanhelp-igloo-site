// 第 01 节示范：12 行数据 + 12 张插画 → 1080 宽年度回顾长图。改字只重排，插画不重出；一键导出 PNG
(function () {
  var KEY = "year-l1-text-v1";
  var status = document.getElementById("status");
  var saveNote = document.getElementById("saveNote");
  var cv = document.getElementById("poster");
  var canSave = true;
  var base = window.YEAR;
  var data = JSON.parse(JSON.stringify(base));
  var imgs = {};

  function load() {
    try { var raw = window.localStorage.getItem(KEY); var d = raw ? JSON.parse(raw) : null; return d && typeof d === "object" ? d : null; }
    catch (e) { canSave = false; return null; }
  }
  function save() {
    if (!canSave) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(pick())); }
    catch (e) { canSave = false; showNoSave(); }
  }
  function showNoSave() { saveNote.textContent = "这个浏览器不允许保存：改的字能看、能导出，刷新后会回到默认。"; saveNote.classList.add("warn"); }
  function pick() {
    return { title: data.title, subtitle: data.subtitle, ending: data.ending,
      months: data.months.map(function (m) { return { event: m.event, feel: m.feel, num: m.num, unit: m.unit }; }) };
  }
  function apply(saved) {
    if (!saved) return;
    ["title", "subtitle", "ending"].forEach(function (k) { if (typeof saved[k] === "string") data[k] = saved[k]; });
    if (Array.isArray(saved.months)) saved.months.forEach(function (s, i) {
      if (!data.months[i] || !s) return;
      ["event", "feel", "num", "unit"].forEach(function (k) { if (typeof s[k] === "string") data.months[i][k] = s[k]; });
    });
  }

  // 口述 → 12 行表
  document.getElementById("oral").textContent = window.ORAL_SAMPLE;
  var gt = document.getElementById("guesses");
  window.ORAL_GUESSES.forEach(function (g) {
    var tr = document.createElement("tr");
    var a = document.createElement("td"); a.textContent = g[0];
    var b = document.createElement("td"); b.textContent = g[1];
    tr.appendChild(a); tr.appendChild(b); gt.appendChild(tr);
  });
  function renderTable() {
    var tb = document.getElementById("rows"); tb.innerHTML = "";
    data.months.forEach(function (m) {
      var tr = document.createElement("tr");
      [m.m + " 月", m.event, m.feel, m.num + " " + m.unit].forEach(function (v) { var td = document.createElement("td"); td.textContent = v; tr.appendChild(td); });
      tb.appendChild(tr);
    });
  }

  // 编辑区
  var form = document.getElementById("editor");
  function field(labelText, value, onInput, cls) {
    var lab = document.createElement("label"); lab.className = cls || "";
    var sp = document.createElement("span"); sp.textContent = labelText;
    var inp = document.createElement("input"); inp.type = "text"; inp.value = value;
    inp.addEventListener("input", function () { onInput(inp.value); schedule(); });
    lab.appendChild(sp); lab.appendChild(inp);
    return lab;
  }
  function buildEditor() {
    form.innerHTML = "";
    var top = document.createElement("div"); top.className = "ed-top";
    top.appendChild(field("标题", data.title, function (v) { data.title = v; }, "f-title"));
    top.appendChild(field("副标题", data.subtitle, function (v) { data.subtitle = v; }, "f-sub"));
    top.appendChild(field("结尾一句", data.ending, function (v) { data.ending = v; }, "f-end"));
    form.appendChild(top);
    data.months.forEach(function (m, i) {
      var row = document.createElement("fieldset"); row.className = "ed-row"; row.setAttribute("data-m", String(m.m));
      var lg = document.createElement("legend"); lg.textContent = m.m + " 月"; row.appendChild(lg);
      row.appendChild(field("一件事", m.event, function (v) { data.months[i].event = v; }, "f-ev"));
      row.appendChild(field("一句感受", m.feel, function (v) { data.months[i].feel = v; }, "f-fe"));
      row.appendChild(field("数字", m.num, function (v) { data.months[i].num = v; }, "f-num"));
      row.appendChild(field("单位", m.unit, function (v) { data.months[i].unit = v; }, "f-unit"));
      form.appendChild(row);
    });
  }

  var tm = 0;
  function schedule() { clearTimeout(tm); tm = setTimeout(function () { draw(); save(); renderTable(); }, 120); }
  function draw() {
    var res = window.drawPoster(cv, data, imgs);
    cv.setAttribute("data-h", String(res.height));
    cv.setAttribute("data-overflow", res.overflow.join(","));
    document.body.setAttribute("data-draws", String(+(document.body.getAttribute("data-draws") || 0) + 1));
    if (res.overflow.length) status.textContent = "这几处字太长，缩到最小还放不下：" + res.overflow.join("、") + "。删短一点再看。";
    else if (document.body.getAttribute("data-ready") === "1") status.textContent = "已重排（" + W() + "），插画没有重出。";
  }
  function W() { return cv.width + " × " + cv.height; }

  function exportPng() {
    cv.toBlob(function (blob) {
      if (!blob) { status.textContent = "导出失败：浏览器没有生成图片。"; return; }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (data.title || "年度回顾").replace(/[\\/:*?"<>|\s]/g, "") + "-年度回顾-" + cv.width + "x" + cv.height + ".png";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      status.textContent = "已导出 " + a.download + "（" + (blob.size / 1048576).toFixed(1) + " MB）";
    }, "image/png");
  }
  document.getElementById("btnPng").addEventListener("click", exportPng);
  document.getElementById("btnPng2").addEventListener("click", exportPng);
  document.getElementById("btnReset").addEventListener("click", function () {
    data = JSON.parse(JSON.stringify(base)); save(); buildEditor(); draw(); renderTable();
    status.textContent = "字都恢复了默认。";
  });

  apply(load());
  if (!canSave) showNoSave();
  buildEditor(); renderTable();
  var src = window.YEAR_IMG || {}, left = data.months.length;
  data.months.forEach(function (m) {
    var im = new Image();
    im.onload = im.onerror = function () {
      if (!im.naturalWidth) status.textContent = m.m + " 月插画没加载出来，检查 year.img.js";
      if (--left === 0) { draw(); document.body.setAttribute("data-ready", "1"); if (!cv.getAttribute("data-overflow")) status.textContent = "长图已排好（" + W() + "）。左边改字，右边马上重排，插画不用重出。"; }
    };
    imgs[m.img] = im; im.src = src[m.img] || "";
  });
})();
