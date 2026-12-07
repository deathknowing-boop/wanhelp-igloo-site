/* 小店价目牌 · 交互逻辑 */
(function () {
  'use strict';

  var TPL = window.MenuTemplates.list;
  var render = window.MenuTemplates.render;
  var KEY = 'price-board-v1';

  // 行业预设：示例店名、价目与推荐模板
  var PRESETS = [
    { k: 'tea', icon: '🧋', name: '奶茶摊', tpl: 1, shop: '晚风茶铺', slogan: '现煮茶底 · 鲜奶现打', emoji: '🧋', note: '营业 16:00–23:00 · 少冰少糖都可以',
      items: '# 招牌奶茶\n*芋泥波波鲜奶 16\n黑糖珍珠奶茶 13\n茉莉奶绿 12\n# 鲜果茶\n*满杯西柚 15\n柠檬绿茶 10\n芒果冰沙 16\n# 小料\n珍珠 / 椰果 / 芋圆 2' },
    { k: 'nail', icon: '💅', name: '美甲', tpl: 5, shop: 'Petal 美甲', slogan: '一个人的小店 · 预约制', emoji: '💅', note: '款式图可带来 · 卸甲免费',
      items: '# 基础\n纯色单色 68\n猫眼 88\n*渐变腮红甲 98\n# 款式\n手绘简笔 128起\n钻饰款 158起\n法式 108\n# 护理\n手部护理 58\n卸甲 0' },
    { k: 'bbq', icon: '🍢', name: '烧烤', tpl: 3, shop: '老街烤串', slogan: '炭火现烤 · 深夜食堂', emoji: '🍢', note: '每晚 18:00 出摊 · 微辣中辣特辣',
      items: '# 肉串\n*羊肉串 3\n牛肉串 4\n五花肉 3\n鸡翅 6\n# 素串\n韭菜 2\n金针菇 3\n烤茄子 8\n# 主食\n烤馒头片 2\n炒面 12' },
    { k: 'coffee', icon: '☕', name: '咖啡', tpl: 6, shop: '转角咖啡', slogan: 'SLOW COFFEE · 手冲与意式', emoji: '☕', note: '燕麦奶 +3 · 自带杯减 2',
      items: '# 意式\n美式 18\n*生椰拿铁 24\n澳白 26\n摩卡 26\n# 手冲\n今日单品 32\n耶加雪菲 36\n# 甜点\n巴斯克 28\n可颂 16' },
    { k: 'hair', icon: '✂️', name: '理发', tpl: 4, shop: '阿光理发', slogan: '老手艺 · 不推销办卡', emoji: '✂️', note: '无需预约 · 周二休息',
      items: '# 剪发\n*男士精剪 38\n女士剪发 58\n儿童剪发 25\n# 染烫\n染发 168起\n烫发 198起\n# 其他\n洗吹 20\n修胡子 10' },
    { k: 'breakfast', icon: '🥟', name: '早餐', tpl: 7, shop: '早安包子铺', slogan: '每天凌晨 4 点现包', emoji: '🥟', note: '6:00–10:00 · 卖完即止',
      items: '# 包子\n*鲜肉大包 2.5\n香菇青菜包 2\n豆沙包 1.5\n# 粥 · 豆浆\n小米粥 3\n现磨豆浆 3\n# 其他\n茶叶蛋 2\n油条 2' },
    { k: 'pet', icon: '🐶', name: '宠物洗护', tpl: 2, shop: '泡泡宠物', slogan: '一宠一巾 · 透明洗护间', emoji: '🐶', note: '首次到店送除臭护理',
      items: '# 洗澡\n小型犬 68\n中型犬 98\n大型犬 138起\n*猫咪洗护 128\n# 美容\n造型修剪 120起\n剃脚毛 20\n剪指甲 15' },
    { k: 'stall', icon: '🛍️', name: '小摊杂货', tpl: 0, shop: '周末小摊', slogan: '手作饰品 · 随便挑', emoji: '🛍️', note: '扫码付款 · 不议价哦',
      items: '*手作耳环 25\n发夹 10\n冰箱贴 15\n钥匙扣 12\n明信片 5\n贴纸 3' }
  ];

  var state = { preset: 0, tpl: 1, variant: 0 };
  function fromPreset(p) { state.shop = p.shop; state.slogan = p.slogan; state.items = p.items; state.note = p.note; state.emoji = p.emoji; }
  fromPreset(PRESETS[0]);

  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
      ['preset', 'tpl', 'variant', 'shop', 'slogan', 'items', 'note', 'emoji'].forEach(function (k) { if (saved[k] != null) state[k] = saved[k]; });
      if (state.tpl >= TPL.length) state.tpl = 0;
    }
  } catch (e) { }

  var images = {};
  ['bg_chalk', 'bg_cream', 'bg_kraft', 'bg_neon', 'bg_marble', 'bg_wood'].forEach(function (n) {
    var im = new Image();
    im.onload = function () { draw(); scheduleThumbs(); };
    im.src = './assets/img/' + n + '.webp';
    images[n] = im;
  });

  var $ = function (id) { return document.getElementById(id); };
  var main = $('main');
  var fields = { shop: $('inShop'), slogan: $('inSlogan'), items: $('inItems'), note: $('inNote'), emoji: $('inEmoji') };

  function fill() { Object.keys(fields).forEach(function (k) { fields[k].value = state[k] || ''; }); }
  function data() { return { shop: state.shop, slogan: state.slogan, items: state.items, note: state.note, emoji: state.emoji }; }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { }
  }
  var raf = 0;
  function draw() {
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = 0; render(main, state.tpl, state.variant, data(), images); });
  }
  function pop() { main.classList.remove('pop'); void main.offsetWidth; main.classList.add('pop'); }

  /* 行业 */
  var presetBtns = [];
  PRESETS.forEach(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'preset';
    var ic = document.createElement('b'); ic.textContent = p.icon;
    b.appendChild(ic); b.appendChild(document.createTextNode(p.name));
    b.addEventListener('click', function () {
      state.preset = i; fromPreset(p); state.tpl = p.tpl; state.variant = 0;
      fill(); markPreset(); selectTpl(p.tpl, true); toast('已套用「' + p.name + '」示例，改成你自己的吧');
    });
    $('presets').appendChild(b);
    presetBtns.push(b);
  });
  function markPreset() { presetBtns.forEach(function (b, k) { b.classList.toggle('on', k === state.preset); }); }

  /* 模板缩略图 */
  var thumbs = [];
  TPL.forEach(function (t, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tpl';
    var c = document.createElement('canvas'); c.width = 216; c.height = 288;
    var s = document.createElement('span'); s.textContent = t.name;
    b.appendChild(c); b.appendChild(s);
    b.addEventListener('click', function () { selectTpl(i); });
    $('tplStrip').appendChild(b);
    thumbs.push({ btn: b, canvas: c });
  });
  var tt = 0;
  function scheduleThumbs() {
    clearTimeout(tt);
    tt = setTimeout(function () {
      thumbs.forEach(function (t, i) { render(t.canvas, i, i === state.tpl ? state.variant : 0, data(), images); });
    }, 240);
  }

  function renderVariants() {
    var box = $('varChips'); box.innerHTML = '';
    TPL[state.tpl].variants.forEach(function (v, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip' + (i === state.variant ? ' on' : '');
      var dot = document.createElement('i');
      var c1 = v.bg || v.c || '#333', c2 = v.a || v.b || '#999';
      dot.style.background = 'linear-gradient(135deg,' + c1 + ' 50%,' + c2 + ' 50%)';
      b.appendChild(dot); b.appendChild(document.createTextNode(v.name));
      b.addEventListener('click', function () { state.variant = i; renderVariants(); draw(); scheduleThumbs(); save(); });
      box.appendChild(b);
    });
  }

  function selectTpl(i, keepVariant) {
    state.tpl = i;
    if (!keepVariant) state.variant = 0;
    state.variant = state.variant % TPL[i].variants.length;
    thumbs.forEach(function (t, k) { t.btn.classList.toggle('on', k === i); });
    $('tplName').textContent = TPL[i].name;
    renderVariants(); draw(); scheduleThumbs(); pop(); save();
  }

  /* 输入 */
  Object.keys(fields).forEach(function (k) {
    fields[k].addEventListener('input', function () { state[k] = fields[k].value; draw(); scheduleThumbs(); save(); });
  });

  // 快捷插入
  Array.prototype.forEach.call(document.querySelectorAll('[data-ins]'), function (b) {
    b.addEventListener('click', function () {
      var ta = fields.items;
      var v = ta.value.replace(/\s+$/, '');
      ta.value = (v ? v + '\n' : '') + b.getAttribute('data-ins');
      state.items = ta.value; draw(); scheduleThumbs(); save();
      ta.focus();
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { }
    });
  });

  $('btnReset').addEventListener('click', function () {
    var p = PRESETS[state.preset] || PRESETS[0];
    fromPreset(p); fill(); draw(); scheduleThumbs(); save(); pop(); toast('已恢复示例');
  });

  /* 全屏预览 */
  var viewer = $('viewer');
  function openViewer() { render($('viewerCanvas'), state.tpl, state.variant, data(), images); viewer.hidden = false; }
  $('btnPreview').addEventListener('click', openViewer);
  $('btnZoom').addEventListener('click', openViewer);
  viewer.addEventListener('click', function () { viewer.hidden = true; });

  var toastTimer = 0;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1700);
  }

  fill(); markPreset(); selectTpl(state.tpl, true);
})();
