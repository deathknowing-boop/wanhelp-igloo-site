// 跟练打卡清单：勾选状态存在本机浏览器；存储不可用时照常能勾，只是不保存
(function () {
  var KEY = "sheet-course-roadmap-v1";
  var boxes = Array.prototype.slice.call(document.querySelectorAll('#rmList input[type="checkbox"]'));
  var fill = document.getElementById("rmFill");
  var count = document.getElementById("rmCount");
  var saveNote = document.getElementById("rmSave");
  var canSave = true;

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : {};
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      canSave = false;
      return {};
    }
  }

  function save(state) {
    if (!canSave) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      canSave = false;
      saveNote.textContent = "这个浏览器不允许保存，刷新后勾选会清空。";
    }
  }

  function render() {
    var done = 0;
    boxes.forEach(function (b) {
      if (b.checked) done++;
      var row = b.closest(".rm-item");
      if (row) row.classList.toggle("checked", b.checked);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".rm-lesson"), function (sec) {
      var bs = sec.querySelectorAll('input[type="checkbox"]');
      var all = bs.length > 0;
      Array.prototype.forEach.call(bs, function (b) { if (!b.checked) all = false; });
      sec.classList.toggle("done", all);
    });
    count.textContent = done + " / " + boxes.length;
    fill.style.width = (boxes.length ? (done / boxes.length) * 100 : 0) + "%";
  }

  var state = load();
  if (!canSave) saveNote.textContent = "这个浏览器不允许保存，刷新后勾选会清空。";
  boxes.forEach(function (b) {
    b.checked = !!state[b.getAttribute("data-id")];
    b.addEventListener("change", function () {
      state[b.getAttribute("data-id")] = b.checked;
      save(state);
      render();
    });
  });

  document.getElementById("rmReset").addEventListener("click", function () {
    if (!window.confirm("清空所有勾选？")) return;
    state = {};
    boxes.forEach(function (b) { b.checked = false; });
    save(state);
    render();
  });

  render();
})();
