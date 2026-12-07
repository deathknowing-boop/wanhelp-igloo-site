// 幻灯片翻页：键盘 ← →、点击左右、触屏滑动、G 目录、F 全屏、网址 #slide-N 直达
(function () {
  const deck = document.getElementById("deck");
  const viewport = document.getElementById("viewport");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const counter = document.getElementById("counter");
  const progressFill = document.getElementById("progressFill");
  const btnPrevEdge = document.getElementById("btnPrevEdge");
  const btnNextEdge = document.getElementById("btnNextEdge");
  const overview = document.getElementById("overview");
  const ovGrid = document.getElementById("ovGrid");
  let current = 0;
  const total = slides.length;
  const pad = n => (n < 10 ? "0" + n : String(n));

  function fitDeck() {
    const scale = Math.min((viewport.clientWidth - 40) / 1280, (viewport.clientHeight - 28) / 720, 1.35);
    deck.style.transform = "scale(" + Math.max(scale, 0.2) + ")";
  }
  function playActive() {
    slides.forEach((s, i) => s.querySelectorAll("video").forEach(v => {
      if (i === current) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
    }));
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
    history.replaceState(null, "", "#slide-" + (current + 1));
    playActive();
  }
  function toggleOverview(force) {
    const open = typeof force === "boolean" ? force : !overview.classList.contains("open");
    if (open) {
      ovGrid.innerHTML = "";
      slides.forEach((s, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ov-item" + (i === current ? " current" : "");
        b.innerHTML = '<div class="ov-n">第 ' + pad(i + 1) + ' 页</div><div class="ov-t"></div>';
        b.querySelector(".ov-t").textContent = s.dataset.title || "幻灯片 " + (i + 1);
        b.addEventListener("click", () => { go(i); toggleOverview(false); });
        ovGrid.appendChild(b);
      });
    }
    overview.classList.toggle("open", open);
    overview.setAttribute("aria-hidden", String(!open));
  }
  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  }

  document.getElementById("btnPrev").addEventListener("click", () => go(current - 1));
  document.getElementById("btnNext").addEventListener("click", () => go(current + 1));
  btnPrevEdge.addEventListener("click", () => go(current - 1));
  btnNextEdge.addEventListener("click", () => go(current + 1));
  document.getElementById("btnOverview").addEventListener("click", () => toggleOverview());
  document.getElementById("btnCloseOv").addEventListener("click", () => toggleOverview(false));
  document.getElementById("btnFull").addEventListener("click", toggleFullscreen);

  deck.addEventListener("click", e => {
    if (e.target.closest("a, button, video, .prompt-box")) return;
    const r = deck.getBoundingClientRect();
    go((e.clientX - r.left) / r.width > 0.35 ? current + 1 : current - 1);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && overview.classList.contains("open")) return toggleOverview(false);
    if (overview.classList.contains("open")) return;
    if (["ArrowRight", "ArrowDown", " ", "PageDown"].includes(e.key)) { e.preventDefault(); go(current + 1); }
    else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); go(current - 1); }
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(total - 1);
    else if (e.key === "g" || e.key === "G") toggleOverview();
    else if (e.key === "f" || e.key === "F") toggleFullscreen();
  });
  let touchX = 0;
  viewport.addEventListener("touchstart", e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
  viewport.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 45) go(dx < 0 ? current + 1 : current - 1);
  }, { passive: true });

  window.addEventListener("resize", fitDeck);
  fitDeck();
  const m = location.hash.match(/^#slide-(\d+)$/);
  const start = m ? parseInt(m[1], 10) - 1 : 0;
  if (start > 0 && start < total) {
    slides.forEach(s => { s.style.transition = "none"; });
    go(start);
    void deck.offsetWidth;
    slides.forEach(s => { s.style.transition = ""; });
  } else go(0);
})();
