// 风格参考板（第 01 节示范）：三套画风方案，可切换、可复制前缀、可勾选定稿
// ===== 改这里就行：每套方案一行一项，五要素 + 色卡 + 英文前缀 + 试样验收 =====
var SHOP = {
  name: "半山果酱铺（虚构店铺）",
  hero: "一罐手作草莓果酱",
  originalColors: ["#A29E9A", "#926E56", "#541E18", "#D2D8D9", "#972521"] // 从原图取的 5 色（PIL）
};

// 主体锁定：三套方案共用，把主角的形状、颜色、包装写死
var LOCK = "Keep the product exactly the same as in the reference image: a round clear glass jar filled with chunky red strawberry jam, no label, the lid covered by crinkled kraft paper tied with white cotton twine in a bow.";

var STYLES = [
  {
    id: "A", name: "窗边晨光", fit: "最接近原图，日常、亲切，适合做主推",
    five: {
      light: "左边窗户进来的柔和晨光，影子轻轻落在右边",
      color: "草莓红、牛皮纸棕、蜂蜜色木头、米白亚麻；不过饱和",
      distance: "中近景，桌面高度平视，背景虚化",
      texture: "旧木纹、皱牛皮纸、亮面果酱、粗亚麻布，带一点胶片颗粒",
      avoid: "文字、logo、人脸和手、杂乱的厨房背景、塑料感、荧光色"
    },
    colors: ["#997254", "#5C1711", "#A69787", "#E2DBD4", "#961A14"],
    prefix: "Vertical 9:16 product photo, no text, no watermark, no logo, no people, no faces, no hands. Light: soft morning daylight from a window on the left, gentle shadows falling to the right. Color: warm natural palette of strawberry red, kraft brown, honey-colored wood and off-white linen, not oversaturated. Distance: medium close-up at table height, 50mm look, shallow depth of field. Texture: matte worn wood grain, crinkled kraft paper, glossy jam, coarse linen weave, fine film grain. Avoid: cluttered kitchen background, plastic look, neon colors.",
    trial: "img/trial-A.jpg",
    check: [
      ["ok", "罐子、牛皮纸盖、白棉绳蝴蝶结和原图一致"],
      ["ok", "杂乱的厨房背景没了，换成一面干净的墙"],
      ["ok", "光从左边来，影子在右边"]
    ]
  },
  {
    id: "B", name: "暗调静物", fit: "质感最强，适合做细节镜头和封面",
    five: {
      light: "左侧一盏低位侧光，大面积暗部，背景接近全黑",
      color: "深酒红、胡桃木棕、暖黑，点一点暖金高光",
      distance: "特写，长焦感，景深很浅",
      texture: "果酱上清楚的高光、粗糙深色木头、皱牛皮纸",
      avoid: "文字、logo、人脸和手、亮背景、偏蓝、花哨道具"
    },
    colors: ["#060200", "#5E2212", "#96572D", "#97170E", "#D69765"],
    prefix: "Vertical 9:16 product photo, no text, no watermark, no logo, no people, no faces, no hands. Light: a single low-key side light from the left, deep shadows, background falling off to near black. Color: deep wine red, walnut brown and warm black, with small warm gold highlights. Distance: close-up, 85mm look, very shallow depth of field. Texture: glossy jam with crisp specular highlights, rough dark wood, crinkled kraft paper. Avoid: bright background, blue tint, busy props.",
    trial: "img/trial-B.jpg",
    check: [
      ["ok", "主体一致，暗部干净"],
      ["warn", "黑色占了画面一半，6 镜都这么暗，15 秒会显得闷"],
      ["warn", "「特写」没做到，构图和原图差不多远"]
    ]
  },
  {
    id: "C", name: "清爽亮调", fit: "干净明亮，适合上新海报和白底图",
    five: {
      light: "明亮柔和的散射光，几乎没有影子",
      color: "浅粉、干净的白、浅色桦木，点几处嫩绿",
      distance: "中景，四分之三俯视，全部清晰",
      texture: "平滑白亚麻、浅色木头、新鲜水果，简洁",
      avoid: "文字、logo、人脸和手、深色阴影、复古滤镜、杂物"
    },
    colors: ["#F1E3DC", "#D8AE97", "#9B1716", "#9D6753", "#D5241E"],
    prefix: "Vertical 9:16 product photo, no text, no watermark, no logo, no people, no faces, no hands. Light: bright high-key diffused daylight, almost no shadows, airy. Color: pale pink, clean white, light birch wood and a few soft green accents. Distance: medium shot from a three-quarter top view, everything in focus. Texture: smooth white linen, pale wood, fresh fruit, clean and minimal. Avoid: dark shadows, vintage filter, clutter.",
    trial: "img/trial-C.jpg",
    check: [
      ["ok", "主体一致，整体明亮干净"],
      ["warn", "「四分之三俯视」没做到，还是平视"],
      ["warn", "多出一瓶粉色花（「嫩绿点缀」被理解成了花）"]
    ]
  }
];
var FIVE_LABELS = [["light", "光线"], ["color", "色调"], ["distance", "镜头距离"], ["texture", "质感"], ["avoid", "禁用项"]];
var KEY = "shot-l1-style-board-v1";
// ===== 以下是页面逻辑 =====

(function () {
  var state = { view: "A", pick: "" };
  var canSave = true;

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var d = raw ? JSON.parse(raw) : null;
      if (d && typeof d === "object") {
        if (d.view) state.view = d.view;
        if (d.pick !== undefined) state.pick = d.pick;
      }
    } catch (e) { canSave = false; }
  }
  function save() {
    if (!canSave) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { canSave = false; showSaveNote(); }
  }
  function showSaveNote() {
    var n = document.getElementById("saveNote");
    n.textContent = canSave ? "定稿会保存在这台设备的浏览器里，刷新还在。" : "这个浏览器不允许保存：照样能用，刷新后定稿会清空。";
    n.className = "save-note" + (canSave ? "" : " warn");
  }
  function byId(id) { for (var i = 0; i < STYLES.length; i++) if (STYLES[i].id === id) return STYLES[i]; return STYLES[0]; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  function swatches(box, colors) {
    box.innerHTML = "";
    colors.forEach(function (c) {
      var b = el("button", "sw"); b.type = "button"; b.title = "复制 " + c;
      var chip = el("span", "chip"); chip.style.background = c;
      b.appendChild(chip); b.appendChild(el("span", "hex", c));
      b.addEventListener("click", function () { copy(c, b); });
      box.appendChild(b);
    });
  }

  function copy(text, btn) {
    var done = function () { flash(btn, "已复制"); };
    try {
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, function () { fallback(); }); return; }
    } catch (e) { /* 走下面的兜底 */ }
    fallback();
    function fallback() {
      var t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(t);
      flash(btn, ok ? "已复制" : "请手动选中复制");
    }
  }
  function flash(btn, msg) {
    var old = btn.getAttribute("data-label") || btn.textContent;
    if (!btn.getAttribute("data-label")) btn.setAttribute("data-label", old);
    if (btn.classList.contains("sw")) { btn.classList.add("copied"); setTimeout(function () { btn.classList.remove("copied"); }, 900); return; }
    btn.textContent = msg; setTimeout(function () { btn.textContent = btn.getAttribute("data-label"); }, 1200);
  }

  function renderTabs() {
    var tabs = document.getElementById("tabs"); tabs.innerHTML = "";
    STYLES.forEach(function (s) {
      var b = el("button", "tab" + (s.id === state.view ? " on" : "")); b.type = "button";
      b.setAttribute("role", "tab"); b.setAttribute("aria-selected", s.id === state.view ? "true" : "false"); b.setAttribute("data-id", s.id);
      b.appendChild(el("b", "", s.id)); b.appendChild(el("span", "", s.name));
      if (s.id === state.pick) b.appendChild(el("i", "pick-dot", "定稿"));
      b.addEventListener("click", function () { state.view = s.id; save(); render(); });
      tabs.appendChild(b);
    });
  }

  function renderStyle() {
    var s = byId(state.view);
    document.getElementById("trialImg").src = s.trial;
    document.getElementById("trialImg").alt = "方案 " + s.id + "「" + s.name + "」的试样图";
    document.getElementById("styleName").textContent = "方案 " + s.id + " · " + s.name;
    document.getElementById("styleFit").textContent = s.fit;
    var five = document.getElementById("five"); five.innerHTML = "";
    FIVE_LABELS.forEach(function (p) {
      var row = el("div", "five-row" + (p[0] === "avoid" ? " avoid" : ""));
      row.appendChild(el("span", "five-k", p[1])); row.appendChild(el("span", "five-v", s.five[p[0]]));
      five.appendChild(row);
    });
    swatches(document.getElementById("styleColors"), s.colors);
    document.getElementById("prefix").textContent = s.prefix;
    var ck = document.getElementById("check"); ck.innerHTML = "";
    s.check.forEach(function (c) {
      var li = el("li", c[0]); li.appendChild(el("span", "mark", c[0] === "ok" ? "✓" : "!")); li.appendChild(el("span", "", c[1])); ck.appendChild(li);
    });
    var pk = document.getElementById("pickBox");
    pk.checked = state.pick === s.id;
    document.getElementById("pickLabel").textContent = state.pick === s.id ? "已定这套（再点一次取消）" : "定这套：第 02 节 6 个镜头都用它";
  }

  function renderBanner() {
    var b = document.getElementById("pickBanner");
    if (!state.pick) { b.className = "pick-banner empty"; b.textContent = "还没定稿：看完三套试样，挑一套勾上。"; return; }
    var s = byId(state.pick);
    b.className = "pick-banner"; b.textContent = "已定稿：方案 " + s.id + " · " + s.name + "。第 02 节的 6 个镜头都用这套前缀。";
  }

  function textVersion() {
    var s = state.pick ? byId(state.pick) : null;
    if (!s) return "还没定稿。先在上面勾选一套方案。";
    var lines = ["【风格参考板】" + SHOP.name + " · " + SHOP.hero, "定稿：方案 " + s.id + " · " + s.name, ""];
    FIVE_LABELS.forEach(function (p) { lines.push(p[1] + "：" + s.five[p[0]]); });
    lines.push("色卡：" + s.colors.join(" "));
    lines.push("", "风格前缀（每张图都贴在最前面）：", s.prefix, "", "主体锁定（每张图都要带）：", LOCK);
    return lines.join("\n");
  }

  function render() { renderTabs(); renderStyle(); renderBanner(); }

  function init() {
    load(); showSaveNote();
    document.getElementById("shopName").textContent = SHOP.name;
    swatches(document.getElementById("origColors"), SHOP.originalColors);
    document.getElementById("lock").textContent = LOCK;
    document.getElementById("pickBox").addEventListener("change", function (e) {
      state.pick = e.target.checked ? state.view : ""; save(); render();
    });
    document.getElementById("btnPrefix").addEventListener("click", function (e) { copy(byId(state.view).prefix, e.currentTarget); });
    document.getElementById("btnLock").addEventListener("click", function (e) { copy(LOCK, e.currentTarget); });
    document.getElementById("btnText").addEventListener("click", function () {
      var o = document.getElementById("outText"); o.value = textVersion(); o.hidden = false;
      document.getElementById("btnCopyText").hidden = false;
    });
    document.getElementById("btnCopyText").addEventListener("click", function (e) { copy(document.getElementById("outText").value, e.currentTarget); });
    var big = document.getElementById("zoom");
    Array.prototype.forEach.call(document.querySelectorAll("[data-zoom]"), function (img) {
      img.addEventListener("click", function () { document.getElementById("zoomImg").src = img.src; big.hidden = false; });
    });
    big.addEventListener("click", function () { big.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") big.hidden = true; });
    render();
  }
  init();
})();
