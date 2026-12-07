// 角色设定卡：角色数据写在最上面的 CHARACTER 里；勾选存在本机浏览器，存储不可用时照常能勾，只是不保存
var CHARACTER = {
  // 角色名和一句话设定
  name: "小栗",
  oneLine: "一只围着橘色针织围巾的小水獭，住在小河边。原创角色，不像任何现有动画、绘本和品牌角色。",
  // 锁定句中文对照：每样一句，写死
  lockZh: [
    ["头身比例", "圆滚滚，头和身体差不多大"],
    ["毛色", "栗棕色；口鼻、脸颊、肚子是奶油色"],
    ["脸", "小圆黑眼睛带一点高光；深棕色椭圆小鼻子；两边各三根短胡须；短圆耳朵"],
    ["身体", "短手短脚，脚有蹼；一条粗粗的、往尾尖收细的长尾巴"],
    ["配饰", "只围一条橘色针织围巾，两端各两道细细的森林绿条纹，结打在左边；不穿别的衣服"]
  ],
  // 锁定句英文：出图时每张一字不改
  lockEn: "Main character, keep exactly the same in every image: Xiaoli, a small young otter cub, chubby, head about as big as the body; round head with short rounded ears; chestnut-brown fur; cream-colored muzzle, cheeks and belly; small round black eyes with a tiny white highlight; small dark-brown oval nose; three short whiskers on each cheek; short arms and legs, webbed feet; long thick tapered tail; wears only an orange knitted scarf with two thin forest-green stripes near each end, knotted on the left side.",
  // 画风前缀中文对照
  styleZh: [
    ["媒介", "水彩薄涂＋淡淡的彩铅线，画在有纹理的奶油色纸上"],
    ["颜色", "森林绿、暖橘、栗棕、奶油、浅天蓝；柔和，不过饱和"],
    ["形状", "简单圆润，背景干净，留白多"],
    ["光线", "柔和的白天散射光，没有硬阴影"],
    ["避免", "文字、3D 渲染、塑料感、动漫风、照片感、任何现有角色和品牌形象"]
  ],
  // 画风前缀英文
  styleEn: "Children's picture book illustration, no text, no letters, no numbers, no watermark, no logo, no real people. Medium: soft watercolor washes with light colored-pencil outlines on warm cream textured paper. Palette: forest green, warm orange, chestnut brown, cream and pale sky blue; gentle, not oversaturated. Shapes: simple rounded shapes, soft outlines, calm uncluttered backgrounds, plenty of empty space. Light: soft diffuse daylight, no harsh shadows. Avoid: 3D render, glossy plastic look, anime style, photo realism, any existing cartoon or picture-book character, brand mascots, text.",
  // 每张表情图逐项对照的 5 项
  checks: ["毛色和肚子", "脸（眼睛、鼻子、胡须）", "耳朵和头身比例", "围巾（橘色＋绿条纹）", "尾巴"],
  // 三个表情：file 放在 img/；note 是我们实测时看到的问题（没有就留空）
  faces: [
    { id: "happy", title: "开心", file: "img/happy.jpg", note: "" },
    { id: "sad", title: "难过", file: "img/sad.jpg", note: "写了「耳朵压低」，圆耳朵被画成了往下耷拉的样子；单看没问题，放进书里容易认不出。第 02 节的难过页不再写耳朵。" },
    { id: "surprised", title: "吃惊", file: "img/surprised.jpg", note: "" }
  ],
  // 原创自查：做完逐条看
  origin: [
    "整体轮廓、配色、配饰的组合，不像你知道的任何动画、绘本、品牌角色",
    "没有用任何真人照片，包括孩子的照片",
    "设定图和表情里没有文字、标志",
    "换一个人看，也能一眼认出这是同一个角色"
  ]
};

(function () {
  var KEY = "book-l1-card-v1";
  var canSave = true;
  var $ = function (id) { return document.getElementById(id); };
  var state = {};
  try { var raw = window.localStorage.getItem(KEY); state = raw ? JSON.parse(raw) : {}; if (!state || typeof state !== "object") state = {}; }
  catch (e) { canSave = false; state = {}; }
  function save() {
    if (!canSave) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { canSave = false; noteNoSave(); }
  }
  function noteNoSave() { $("saveNote").textContent = " 这个浏览器不允许保存，刷新后勾选会清空。"; }
  if (!canSave) noteNoSave();

  function fillList(el, rows) {
    el.innerHTML = "";
    rows.forEach(function (r) {
      var li = document.createElement("li");
      if (Array.isArray(r)) { var b = document.createElement("b"); b.textContent = r[0] + "："; li.appendChild(b); li.appendChild(document.createTextNode(r[1])); }
      else li.textContent = r;
      el.appendChild(li);
    });
  }
  $("charName").textContent = CHARACTER.name;
  $("charOne").textContent = CHARACTER.oneLine;
  fillList($("lockZh"), CHARACTER.lockZh);
  fillList($("styleZh"), CHARACTER.styleZh);
  fillList($("origin"), CHARACTER.origin);
  $("lockEn").textContent = CHARACTER.lockEn;
  $("styleEn").textContent = CHARACTER.styleEn;

  var faces = $("faces");
  var total = CHARACTER.faces.length * CHARACTER.checks.length;
  function score() {
    var n = 0;
    CHARACTER.faces.forEach(function (f) {
      var all = true;
      CHARACTER.checks.forEach(function (c, i) { if (state[f.id + "-" + i]) n++; else all = false; });
      var card = faces.querySelector('[data-face="' + f.id + '"]');
      if (card) card.classList.toggle("all", all);
    });
    $("score").textContent = n + " / " + total;
  }
  CHARACTER.faces.forEach(function (f) {
    var card = document.createElement("div");
    card.className = "face"; card.setAttribute("data-face", f.id);
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "pic-btn"; btn.setAttribute("data-big", f.id);
    var img = document.createElement("img"); img.src = f.file; img.alt = f.title + "的表情"; btn.appendChild(img);
    var h = document.createElement("h3"); h.textContent = f.title;
    card.appendChild(btn); card.appendChild(h);
    CHARACTER.checks.forEach(function (c, i) {
      var lab = document.createElement("label");
      var box = document.createElement("input"); box.type = "checkbox"; box.checked = !!state[f.id + "-" + i];
      box.addEventListener("change", function () { state[f.id + "-" + i] = box.checked; save(); score(); });
      lab.appendChild(box); lab.appendChild(document.createTextNode(c)); card.appendChild(lab);
    });
    if (f.note) { var p = document.createElement("p"); p.className = "note"; p.textContent = "实测：" + f.note; card.appendChild(p); }
    faces.appendChild(card);
  });
  score();

  function toast(msg) { var t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 1600); }
  function copyText(text) {
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? "已复制" : "复制没成功，请长按下面的英文手动复制");
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { toast("已复制"); }, fallback);
    else fallback();
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (b) {
    b.addEventListener("click", function () { copyText(b.getAttribute("data-copy") === "lock" ? CHARACTER.lockEn : CHARACTER.styleEn); });
  });

  var modal = $("modal");
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-big]"); if (!b) return;
    var id = b.getAttribute("data-big");
    var f = CHARACTER.faces.filter(function (x) { return x.id === id; })[0];
    $("modalImg").src = f ? f.file : "img/sheet.jpg";
    $("modalCap").textContent = f ? f.title : "设定图：正面 · 侧面 · 背面";
    modal.hidden = false;
  });
  $("modalClose").addEventListener("click", function () { modal.hidden = true; });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.hidden = true; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") modal.hidden = true; });
})();
