// 讲义翻页：← / → 翻页，G 目录，F 全屏，点右侧下一页、点左侧上一页，手机左右滑
(function () {
  var deck = document.getElementById("deck");
  var viewport = document.getElementById("viewport");
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var counter = document.getElementById("counter");
  var progressFill = document.getElementById("progressFill");
  var btnPrevEdge = document.getElementById("btnPrevEdge");
  var btnNextEdge = document.getElementById("btnNextEdge");
  var overview = document.getElementById("overview");
  var ovGrid = document.getElementById("ovGrid");
  var current = 0;
  var total = slides.length;

  function fitDeck() {
    var vw = viewport.clientWidth - 40;
    var vh = viewport.clientHeight - 28;
    var scale = Math.min(vw / 1280, vh / 720, 1.35);
    deck.style.transform = "scale(" + Math.max(scale, 0.2) + ")";
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function renderOverview() {
    ovGrid.innerHTML = "";
    slides.forEach(function (s, i) {
      var item = document.createElement("button");
      item.type = "button";
      item.className = "ov-item" + (i === current ? " current" : "");
      var n = document.createElement("div");
      n.className = "ov-n";
      n.textContent = "第 " + pad(i + 1) + " 页";
      var t = document.createElement("div");
      t.className = "ov-t";
      t.textContent = s.getAttribute("data-title") || "第 " + (i + 1) + " 页";
      item.appendChild(n);
      item.appendChild(t);
      item.addEventListener("click", function () { go(i); toggleOverview(false); });
      ovGrid.appendChild(item);
    });
  }

  function go(idx) {
    if (idx < 0 || idx >= total) return;
    slides[current].classList.remove("active");
    current = idx;
    slides[current].classList.add("active");
    counter.textContent = pad(current + 1) + " / " + pad(total);
    progressFill.style.width = ((current + 1) / total) * 100 + "%";
    btnPrevEdge.disabled = current === 0;
    btnNextEdge.disabled = current === total - 1;
    try { history.replaceState(null, "", "#slide-" + (current + 1)); } catch (e) { /* file:// 下有的浏览器不让改，忽略 */ }
  }

  function toggleOverview(force) {
    var willOpen = typeof force === "boolean" ? force : !overview.classList.contains("open");
    if (willOpen) { renderOverview(); overview.classList.add("open"); overview.setAttribute("aria-hidden", "false"); }
    else { overview.classList.remove("open"); overview.setAttribute("aria-hidden", "true"); }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); }
    else if (document.exitFullscreen) document.exitFullscreen();
  }

  document.getElementById("btnPrev").addEventListener("click", function () { go(current - 1); });
  document.getElementById("btnNext").addEventListener("click", function () { go(current + 1); });
  btnPrevEdge.addEventListener("click", function () { go(current - 1); });
  btnNextEdge.addEventListener("click", function () { go(current + 1); });
  document.getElementById("btnOverview").addEventListener("click", function () { toggleOverview(); });
  document.getElementById("btnCloseOv").addEventListener("click", function () { toggleOverview(false); });
  document.getElementById("btnFull").addEventListener("click", toggleFullscreen);

  deck.addEventListener("click", function (e) {
    if (e.target.closest("a, button, .prompt-box")) return;
    var rect = deck.getBoundingClientRect();
    var relX = (e.clientX - rect.left) / rect.width;
    if (relX > 0.35) go(current + 1); else go(current - 1);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overview.classList.contains("open")) { toggleOverview(false); return; }
    if (overview.classList.contains("open")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " " || e.key === "PageDown") { e.preventDefault(); go(current + 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); go(current - 1); }
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(total - 1);
    else if (e.key === "g" || e.key === "G") toggleOverview();
    else if (e.key === "f" || e.key === "F") toggleFullscreen();
  });

  var touchX = 0;
  viewport.addEventListener("touchstart", function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  viewport.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 45) { if (dx < 0) go(current + 1); else go(current - 1); }
  }, { passive: true });

  window.addEventListener("resize", fitDeck);
  fitDeck();
  var m = window.location.hash.match(/^#slide-(\d+)$/);
  var start = m ? parseInt(m[1], 10) - 1 : 0;
  go(start >= 0 && start < total ? start : 0);
})();
