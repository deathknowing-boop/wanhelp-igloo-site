// 故事板：12 页，每页一句话、画面、表情和实测重出次数（数据在 book.data.js）
(function () {
  var list = document.getElementById("sbList");
  document.getElementById("sbLead").textContent = BOOK.oneLine;
  var arc = document.getElementById("sbArc");
  BOOK.arc.forEach(function (a) { var s = document.createElement("span"); s.textContent = a; arc.appendChild(s); });
  BOOK.pages.forEach(function (p, i) {
    var li = document.createElement("li"); li.className = "sb-card";
    var img = document.createElement("img"); img.src = p.img; img.alt = "第 " + (i + 1) + " 页"; img.loading = "lazy";
    var box = document.createElement("div"); box.className = "in";
    function add(cls, text) { var el = document.createElement("div"); el.className = cls; el.textContent = text; box.appendChild(el); return el; }
    add("pg", "第 " + (i + 1) + " 页 · " + p.text.length + " 字");
    add("tx", p.text);
    add("sc", p.scene);
    var meta = document.createElement("div"); meta.className = "meta";
    var f = document.createElement("span"); f.textContent = "表情：" + p.face; meta.appendChild(f);
    var r = document.createElement("span"); r.className = p.tries > 1 ? "redo" : ""; r.textContent = p.tries > 1 ? "出了 " + p.tries + " 次" : "一次定稿"; meta.appendChild(r);
    box.appendChild(meta);
    if (p.fix) add("fix", p.fix);
    li.appendChild(img); li.appendChild(box); list.appendChild(li);
  });
})();
