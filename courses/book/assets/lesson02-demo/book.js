// 翻页书：左右按钮、键盘 ←/→、手机左右滑；记住看到第几页（存储不可用也能翻）；打印时铺开成一页一图一句
(function () {
  var KEY = "book-l2-reader-v1";
  var pages = BOOK.pages, total = pages.length, cur = 0, canSave = true;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $("stage");
  try { var saved = parseInt(window.localStorage.getItem(KEY), 10); if (saved >= 0 && saved < total) cur = saved; }
  catch (e) { canSave = false; }
  if (!canSave) $("saveNote").textContent = " · 这个浏览器不允许保存，下次从第 1 页开始";
  function save() { if (!canSave) return; try { window.localStorage.setItem(KEY, String(cur)); } catch (e) { canSave = false; } }

  var dots = $("dots");
  pages.forEach(function (p, i) {
    var d = document.createElement("button"); d.type = "button"; d.setAttribute("aria-label", "第 " + (i + 1) + " 页");
    d.addEventListener("click", function () { go(i); }); dots.appendChild(d);
  });

  function render(dir) {
    var p = pages[cur];
    stage.innerHTML = "";
    var page = document.createElement("article"); page.className = "page" + (dir < 0 ? " from-left" : "");
    var img = document.createElement("img"); img.src = p.img; img.alt = "第 " + (cur + 1) + " 页插图：" + p.text;
    var txt = document.createElement("p"); txt.textContent = p.text;
    var pn = document.createElement("span"); pn.className = "pn"; pn.textContent = "— " + (cur + 1) + " —"; txt.appendChild(pn);
    page.appendChild(img); page.appendChild(txt); stage.appendChild(page);
    $("count").textContent = (cur + 1) + " / " + total;
    $("btnPrev").disabled = cur === 0; $("btnNext").disabled = cur === total - 1;
    $("btnAgain").hidden = cur !== total - 1;
    Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i === cur); });
    if (cur + 1 < total) { var pre = new Image(); pre.src = pages[cur + 1].img; }
  }
  function go(i) { if (i < 0 || i >= total || i === cur) return; var dir = i > cur ? 1 : -1; cur = i; save(); render(dir); }

  $("btnPrev").addEventListener("click", function () { go(cur - 1); });
  $("btnNext").addEventListener("click", function () { go(cur + 1); });
  $("btnAgain").addEventListener("click", function () { go(0); });
  $("btnPrint").addEventListener("click", function () { window.print(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); go(cur + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(cur - 1); }
    else if (e.key === "Home") go(0); else if (e.key === "End") go(total - 1);
  });
  var sx = 0, sy = 0, reader = $("reader");
  reader.addEventListener("touchstart", function (e) { sx = e.changedTouches[0].clientX; sy = e.changedTouches[0].clientY; }, { passive: true });
  reader.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? cur + 1 : cur - 1);
  }, { passive: true });

  // 打印版：12 页全部铺开
  var pb = $("printBook");
  pages.forEach(function (p, i) {
    var s = document.createElement("section"); s.className = "print-page";
    var img = document.createElement("img"); img.src = p.img; img.alt = "";
    var t = document.createElement("p"); t.textContent = p.text;
    var n = document.createElement("span"); n.className = "pn"; n.textContent = String(i + 1);
    s.appendChild(img); s.appendChild(t); s.appendChild(n); pb.appendChild(s);
  });
  render(0);
})();
