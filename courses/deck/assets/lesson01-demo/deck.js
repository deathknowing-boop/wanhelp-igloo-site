// 翻页：← → 空格翻页，点击画面右半边下一页、左半边上一页；Home / End 到首页末页
(function () {
  var deck = document.getElementById("deck");
  var stage = document.getElementById("stage");
  var pager = document.getElementById("pager");
  var slides = Array.prototype.slice.call(deck.querySelectorAll(".slide"));
  var total = slides.length;
  var current = 0;

  function fit() {
    var s = Math.min((stage.clientWidth - 24) / 1280, (stage.clientHeight - 24) / 720);
    deck.style.transform = "scale(" + Math.max(s, 0.1) + ")";
  }

  function go(i) {
    if (i < 0 || i >= total) return;
    slides[current].classList.remove("active");
    current = i;
    slides[current].classList.add("active");
    pager.textContent = (current + 1) + " / " + total;
    try { history.replaceState(null, "", "#" + (current + 1)); } catch (e) { /* 本地打开时有的浏览器不让改地址，忽略 */ }
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " " || e.key === "PageDown") { e.preventDefault(); go(current + 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); go(current - 1); }
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(total - 1);
  });

  deck.addEventListener("click", function (e) {
    var r = deck.getBoundingClientRect();
    if (e.clientX - r.left > r.width / 2) go(current + 1); else go(current - 1);
  });

  var tx = 0;
  stage.addEventListener("touchstart", function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 45) go(dx < 0 ? current + 1 : current - 1);
  }, { passive: true });

  window.addEventListener("resize", fit);
  fit();
  var m = location.hash.match(/^#(\d+)$/);
  var start = m ? parseInt(m[1], 10) - 1 : 0;
  go(start >= 0 && start < total ? start : 0);
})();
