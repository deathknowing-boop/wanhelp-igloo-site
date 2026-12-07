// 第 02 节示范：一周 5 顿晚饭 → 合并买菜清单。拖菜或下拉换菜、改份数，清单当场重算；勾选存在本机
(function () {
  var KEY_MENU = "recipe-l2-menu-v1", KEY_CHECK = "recipe-l2-checked-v1";
  var DAYS = ["周一", "周二", "周三", "周四", "周五"];
  var DEFAULT = { ids: ["r01", "r02", "r04", "r07", "r06"], servings: 3 };
  var R = window.RECIPES, byId = {};
  R.forEach(function (r) { byId[r.id] = r; });
  var canSave = true;
  var saveNote = document.getElementById("saveNote");
  var status = document.getElementById("status");

  function get(k, d) {
    try { var raw = window.localStorage.getItem(k); return raw ? JSON.parse(raw) : d; }
    catch (e) { canSave = false; return d; }
  }
  function put(k, v) {
    if (!canSave) return;
    try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { canSave = false; noSave(); }
  }
  function noSave() { saveNote.textContent = "这个浏览器不允许保存：菜单和勾选照常能用、能打印，刷新后会回到默认。"; saveNote.classList.add("warn"); }

  var menu = get(KEY_MENU, null);
  if (!menu || !Array.isArray(menu.ids) || menu.ids.length !== 5 || !menu.ids.every(function (id) { return byId[id]; })) menu = { ids: DEFAULT.ids.slice(), servings: DEFAULT.servings };
  menu.servings = Math.min(8, Math.max(1, parseInt(menu.servings, 10) || 3));
  var checked = get(KEY_CHECK, {}) || {};
  if (!canSave) noSave();

  // 菜库：可拖
  var lib = document.getElementById("lib");
  R.forEach(function (r) {
    var d = document.createElement("div"); d.className = "dish"; d.draggable = true; d.setAttribute("data-id", r.id);
    var im = document.createElement("img"); im.src = "../lesson01-demo/img/" + r.id + ".jpg"; im.alt = "";
    var s = document.createElement("span"); s.textContent = r.name;
    d.appendChild(im); d.appendChild(s); lib.appendChild(d);
    d.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", "lib:" + r.id); e.dataTransfer.effectAllowed = "copy"; });
  });

  // 一周 5 天
  var week = document.getElementById("week");
  var rows = DAYS.map(function (day, i) {
    var row = document.createElement("div"); row.className = "day"; row.draggable = true; row.setAttribute("data-day", String(i));
    var lab = document.createElement("b"); lab.textContent = day;
    var im = document.createElement("img"); im.alt = "";
    var sel = document.createElement("select"); sel.setAttribute("aria-label", day + "吃什么");
    R.forEach(function (r) { var o = document.createElement("option"); o.value = r.id; o.textContent = r.name; sel.appendChild(o); });
    var meta = document.createElement("span"); meta.className = "dmeta";
    row.appendChild(lab); row.appendChild(im); row.appendChild(sel); row.appendChild(meta);
    week.appendChild(row);
    sel.addEventListener("change", function () { setDay(i, sel.value, "下拉"); });
    row.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", "day:" + i); });
    row.addEventListener("dragover", function (e) { e.preventDefault(); row.classList.add("drop"); });
    row.addEventListener("dragleave", function () { row.classList.remove("drop"); });
    row.addEventListener("drop", function (e) {
      e.preventDefault(); row.classList.remove("drop");
      var v = e.dataTransfer.getData("text/plain") || "";
      if (v.indexOf("lib:") === 0) setDay(i, v.slice(4), "拖进来");
      else if (v.indexOf("day:") === 0) {
        var j = +v.slice(4); if (j === i) return;
        var t = menu.ids[i]; menu.ids[i] = menu.ids[j]; menu.ids[j] = t;
        status.textContent = DAYS[j] + "和" + DAYS[i] + "对调了。"; commit();
      }
    });
    return { row: row, im: im, sel: sel, meta: meta };
  });

  function setDay(i, id, how) {
    if (!byId[id]) return;
    var old = byId[menu.ids[i]].name;
    menu.ids[i] = id;
    status.textContent = DAYS[i] + "：" + old + " → " + byId[id].name + "（" + how + "），清单已重算。";
    commit();
  }

  var sv = document.getElementById("servings");
  function setServ(n) { menu.servings = Math.min(8, Math.max(1, n)); status.textContent = "份数改成 " + menu.servings + " 人，每样用量都按比例换算了。"; commit(); }
  sv.addEventListener("change", function () { setServ(parseInt(sv.value, 10) || 3); });
  document.getElementById("sMinus").addEventListener("click", function () { setServ(menu.servings - 1); });
  document.getElementById("sPlus").addEventListener("click", function () { setServ(menu.servings + 1); });
  document.getElementById("btnPrint").addEventListener("click", function () { window.print(); });
  document.getElementById("btnClear").addEventListener("click", function () { checked = {}; put(KEY_CHECK, checked); render(); status.textContent = "勾选已清空。"; });
  document.getElementById("btnDefault").addEventListener("click", function () { menu = { ids: DEFAULT.ids.slice(), servings: DEFAULT.servings }; status.textContent = "菜单回到默认。"; commit(); });

  function commit() { put(KEY_MENU, menu); render(); }

  var list = document.getElementById("list");
  function render() {
    sv.value = menu.servings;
    var total = 0;
    rows.forEach(function (x, i) {
      var r = byId[menu.ids[i]];
      x.sel.value = r.id; x.im.src = "../lesson01-demo/img/" + r.id + ".jpg";
      x.meta.textContent = r.minutes + " 分钟 · 原方 " + r.serves + " 人份";
      total += r.minutes;
    });
    document.getElementById("pMenu").textContent = menu.ids.map(function (id, i) { return DAYS[i] + " " + byId[id].name; }).join("　");
    document.getElementById("pServ").textContent = menu.servings + " 人份";
    var res = window.mergeShopping(menu.ids, menu.servings, R);
    list.innerHTML = "";
    var n = 0, done = 0;
    res.groups.forEach(function (g) {
      if (!g.items.length) return;
      var sec = document.createElement("section"); sec.className = "grp"; sec.setAttribute("data-group", g.name);
      var h = document.createElement("h3"); h.textContent = g.name + "（" + g.items.length + " 样）"; sec.appendChild(h);
      if (g.name === "调料") { var tip = document.createElement("p"); tip.className = "tip"; tip.textContent = "调料是这周一共要用的量，家里有的直接勾掉。"; sec.appendChild(tip); }
      g.items.forEach(function (it) {
        n++;
        var lab = document.createElement("label"); lab.className = "it";
        lab.setAttribute("data-name", it.name); lab.setAttribute("data-qty", String(it.qty)); lab.setAttribute("data-buy", String(it.buy)); lab.setAttribute("data-unit", it.unit);
        var cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!checked[it.name];
        if (cb.checked) { done++; lab.classList.add("on"); }
        cb.addEventListener("change", function () { if (cb.checked) checked[it.name] = 1; else delete checked[it.name]; put(KEY_CHECK, checked); lab.classList.toggle("on", cb.checked); count(); });
        var main = document.createElement("span"); main.className = "nm"; main.textContent = it.name;
        var q = document.createElement("span"); q.className = "q"; q.textContent = it.buy + " " + it.unit;
        if (!it.exact) { var need = document.createElement("i"); need.textContent = "要 " + it.qty; q.appendChild(need); }
        var fr = document.createElement("span"); fr.className = "fr";
        fr.textContent = it.from.map(function (f) { return f.dish + " " + f.text; }).join("；");
        var box = document.createElement("span"); box.className = "txt"; box.appendChild(main); box.appendChild(fr);
        lab.appendChild(cb); lab.appendChild(box); lab.appendChild(q);
        sec.appendChild(lab);
      });
      list.appendChild(sec);
    });
    var pb = document.getElementById("problems");
    pb.textContent = res.problems.join("\n"); pb.hidden = !res.problems.length;
    document.getElementById("sum").textContent = "5 顿共 " + total + " 分钟 · 清单 " + n + " 样";
    count();
    document.body.setAttribute("data-ready", "1");
  }
  function count() {
    var all = list.querySelectorAll("input"), d = 0;
    Array.prototype.forEach.call(all, function (c) { if (c.checked) d++; });
    document.getElementById("cnt").textContent = "已勾 " + d + " / " + all.length;
  }
  render();
})();
