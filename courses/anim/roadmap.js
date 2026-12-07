// 跟练清单：勾选状态存在本机浏览器（localStorage）。读写都包在 try/catch 里：隐私模式或禁用存储时，页面照常能勾，只是不保存。
(function () {
  var KEY = "cf-roadmap-gemini-course-anim-v1";
  var boxes = Array.prototype.slice.call(document.querySelectorAll('.lessons input[type="checkbox"]'));

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : {};
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      return {};
    }
  }
  function save(data) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      /* 存不了就算了，不影响勾选 */
    }
  }
  function update() {
    var done = boxes.filter(function (b) { return b.checked; }).length;
    var pct = boxes.length ? Math.round((done / boxes.length) * 100) : 0;
    document.getElementById("pDone").textContent = String(done);
    document.getElementById("pTotal").textContent = String(boxes.length);
    document.getElementById("pPct").textContent = pct + "%";
    document.getElementById("pFill").style.width = pct + "%";
    document.getElementById("pBar").setAttribute("aria-valuenow", String(pct));
  }

  var state = load();
  boxes.forEach(function (b) {
    b.checked = state[b.id] === true;
    b.addEventListener("change", function () {
      state[b.id] = b.checked;
      save(state);
      update();
    });
  });
  document.getElementById("btnReset").addEventListener("click", function () {
    state = {};
    boxes.forEach(function (b) { b.checked = false; });
    try { window.localStorage.removeItem(KEY); } catch (e) { /* 忽略 */ }
    update();
  });
  update();
})();
