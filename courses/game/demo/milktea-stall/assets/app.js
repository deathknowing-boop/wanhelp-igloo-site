/* 奶茶摆摊模拟器 · 核心主逻辑（纯本地离线、全 addEventListener 绑定） */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'milktea_stall_v1_save';
  var ROUND_SECONDS = 60;
  var SSR_DROP_RATE = 0.05;

  var TEAS = [
    { id: 'sijichun', name: '四季春', color: '#DCE8AE', price: 14 },
    { id: 'kaowulong', name: '烤乌龙', color: '#C98A52', price: 15 },
    { id: 'baitaonai', name: '白桃奶', color: '#F6CBC4', price: 16 },
    { id: 'houmolv', name: '厚抹绿', color: '#85AC6A', price: 17 }
  ];

  var TOPPINGS = [
    { id: 'yuni', name: '芋泥', color: '#B492C9', price: 3 },
    { id: 'bobo', name: '波波', color: '#5C3828', price: 2 },
    { id: 'cuidong', name: '脆冻', color: '#C9EBD3', price: 2 },
    { id: 'buding', name: '布丁', color: '#F5CE62', price: 3 },
    { id: 'naigai', name: '奶盖', color: '#FFF4DE', price: 4 }
  ];

  var ICES = [
    { id: 'less', name: '少冰' },
    { id: 'normal', name: '正常冰' },
    { id: 'warm', name: '去冰微温' }
  ];

  var CUSTOMERS = [
    { species: 'cat', name: '橘猫阿橘' },
    { species: 'shiba', name: '柴犬豆包' },
    { species: 'bunny', name: '垂耳兔糯米' },
    { species: 'panda', name: '小熊猫团子' },
    { species: 'capy', name: '卡皮巴拉松松' },
    { species: 'fox', name: '小狐狸栗子' }
  ];

  var BADGES = [
    { id: 'night_ssr', name: '隐藏款夜市限定杯', cond: '成功出杯约 5% 概率稀有掉落', ssr: true },
    { id: 'first_cup', name: '开张第一杯', cond: '完成任意 1 杯合格奶茶', ssr: false },
    { id: 'combo_5', name: '五连爆单手', cond: '单局达成 5 次连续好评', ssr: false },
    { id: 'yuni_fan', name: '芋泥波波大师', cond: '单局做出 3 杯含芋泥或波波的订单', ssr: false },
    { id: 'star_10', name: '夜市人气王', cond: '单局 60 秒成功出杯达到 10 杯', ssr: false },
    { id: 'perfect_run', name: '零差评神手', cond: '单局出杯 ≥ 6 且保持 100% 好评', ssr: false }
  ];

  var TITLES = [
    { minCups: 14, minRate: 90, title: '夜市传说明星摊主', stamp: '传奇', quote: '手速快到残影，整条街的晚风都是你的茶香' },
    { minCups: 12, minRate: 0,  title: '无情摇茶印钞机', stamp: '爆单', quote: '雪克杯都快摇冒烟了，收款提示音停不下来' },
    { minCups: 9,  minRate: 85, title: '排队三小时网红摊', stamp: '网红', quote: '小红书打卡队排到巷口，大家举着杯子狂拍' },
    { minCups: 7,  minRate: 0,  title: '夜市芋泥波波侠', stamp: '稳健', quote: '每一勺小料都恰到好处，回头客多到数不清' },
    { minCups: 4,  minRate: 80, title: '佛系暖心小摊主', stamp: '治愈', quote: '不急不躁，每一杯都带着刚出炉的夜市温度' },
    { minCups: 3,  minRate: 0,  title: '手忙脚乱实习生', stamp: '加油', quote: '冰块和波波差点齐飞，但好在稳住没翻车' },
    { minCups: 1,  minRate: 0,  title: '刚出摊的体验派', stamp: '开张', quote: '万事开头难，明天把雪克杯摇顺手就能起飞' },
    { minCups: 0,  minRate: 0,  title: '主打一个陪伴摊主', stamp: '随缘', quote: '今晚主要是出来吹吹夜市晚风，下次一定出杯！' }
  ];

  /* 本地存档 */
  function loadSave() {
    var fallback = { bestCups: 0, bestIncome: 0, seenGuide: false, unlockedBadges: [] };
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return {
        bestCups: Number(parsed.bestCups) || 0,
        bestIncome: Number(parsed.bestIncome) || 0,
        seenGuide: Boolean(parsed.seenGuide),
        unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : []
      };
    } catch (e) {
      return fallback;
    }
  }

  function persistSave(save) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {
      /* 忽略存储受限异常 */
    }
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function findItem(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  var saveData = loadSave();

  var state = {
    phase: 'start', /* start | playing | ended */
    timeLeft: ROUND_SECONDS,
    cups: 0,
    goodOrders: 0,
    totalOrders: 0,
    income: 0,
    combo: 0,
    maxCombo: 0,
    yuniBoboCount: 0,
    roundDrops: [],
    currentOrder: null,
    cup: { tea: null, toppings: [], ice: null },
    isTransitioning: false,
    tickTimer: null,
    lastFrameTime: 0,
    toastTimer: null
  };

  /* DOM 引用 */
  var el = {
    app: byId('app'),
    lanternStrip: byId('lantern-strip'),
    heroIllustration: byId('hero-illustration'),
    screenStart: byId('screen-start'),
    screenGame: byId('screen-game'),
    bestCups: byId('best-cups'),
    bestIncome: byId('best-income'),
    bestBadges: byId('best-badges'),
    startBadgeCount: byId('start-badge-count'),
    btnStartGame: byId('btn-start-game'),
    btnStartBadges: byId('btn-start-badges'),
    btnSoundStart: byId('btn-sound-start'),
    btnSoundGame: byId('btn-sound-game'),
    hudTime: byId('hud-time'),
    hudTimerWrap: document.querySelector('.hud-timer'),
    hudCups: byId('hud-cups'),
    hudIncome: byId('hud-income'),
    hudRating: byId('hud-rating'),
    comboBadge: byId('combo-badge'),
    rushBadge: byId('rush-badge'),
    floatLayer: byId('float-layer'),
    orderBubble: byId('order-bubble'),
    customerName: byId('customer-name'),
    orderPrice: byId('order-price'),
    orderText: byId('order-text'),
    orderChips: byId('order-chips'),
    patienceBar: byId('patience-bar'),
    customerSlot: byId('customer-slot'),
    cupPreview: byId('cup-preview'),
    cupSummary: byId('cup-summary'),
    queueHint: byId('queue-hint'),
    teaOptions: byId('tea-options'),
    toppingOptions: byId('topping-options'),
    iceOptions: byId('ice-options'),
    btnResetCup: byId('btn-reset-cup'),
    btnServe: byId('btn-serve'),
    dropToast: byId('drop-toast'),
    dropToastIcon: byId('drop-toast-icon'),
    dropToastTitle: byId('drop-toast-title'),
    dropToastDesc: byId('drop-toast-desc'),
    modalGuide: byId('modal-guide'),
    btnGuideGo: byId('btn-guide-go'),
    modalResult: byId('modal-result'),
    resultTitle: byId('result-title'),
    resultQuote: byId('result-quote'),
    resultStamp: byId('result-stamp'),
    resultCupArt: byId('result-cup-art'),
    resCups: byId('res-cups'),
    resRating: byId('res-rating'),
    resCombo: byId('res-combo'),
    resIncome: byId('res-income'),
    resultDropsList: byId('result-drops-list'),
    btnResultBadges: byId('btn-result-badges'),
    btnSavePoster: byId('btn-save-poster'),
    btnPlayAgain: byId('btn-play-again'),
    modalPoster: byId('modal-poster'),
    posterImg: byId('poster-img'),
    btnClosePoster: byId('btn-close-poster'),
    btnPosterDone: byId('btn-poster-done'),
    modalBadges: byId('modal-badges'),
    badgesProgressText: byId('badges-progress-text'),
    badgesGrid: byId('badges-grid'),
    btnCloseBadges: byId('btn-close-badges')
  };

  function updateSoundButtons() {
    var icon = global.MilkTeaArt.renderSoundIcon(global.MilkTeaAudio.isEnabled());
    el.btnSoundStart.querySelector('.sound-icon').innerHTML = icon;
    el.btnSoundGame.querySelector('.sound-icon').innerHTML = icon;
  }

  function updateStartStats() {
    var countText = saveData.unlockedBadges.length + '/' + BADGES.length;
    el.bestCups.textContent = saveData.bestCups + ' 杯';
    el.bestIncome.textContent = '¥' + saveData.bestIncome;
    el.bestBadges.textContent = countText;
    el.startBadgeCount.textContent = countText;
  }

  function buildControlButtons() {
    el.teaOptions.innerHTML = '';
    TEAS.forEach(function (tea) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.tea = tea.id;
      btn.innerHTML = '<span class="opt-swatch" style="background:' + tea.color + '"></span><span>' + tea.name + '</span>';
      btn.addEventListener('click', function () {
        selectTea(tea.id);
      });
      el.teaOptions.appendChild(btn);
    });

    el.toppingOptions.innerHTML = '';
    TOPPINGS.forEach(function (top) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.topping = top.id;
      btn.innerHTML = '<span class="opt-swatch" style="background:' + top.color + '"></span><span>' + top.name + '</span>';
      btn.addEventListener('click', function () {
        toggleTopping(top.id);
      });
      el.toppingOptions.appendChild(btn);
    });

    el.iceOptions.innerHTML = '';
    ICES.forEach(function (ice) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.ice = ice.id;
      btn.textContent = ice.name;
      btn.addEventListener('click', function () {
        selectIce(ice.id);
      });
      el.iceOptions.appendChild(btn);
    });
  }

  function syncControlHighlights() {
    var teaBtns = el.teaOptions.querySelectorAll('.opt-btn');
    for (var i = 0; i < teaBtns.length; i++) {
      teaBtns[i].classList.toggle('is-selected', teaBtns[i].dataset.tea === state.cup.tea);
    }
    var topBtns = el.toppingOptions.querySelectorAll('.opt-btn');
    for (var j = 0; j < topBtns.length; j++) {
      topBtns[j].classList.toggle('is-selected', state.cup.toppings.indexOf(topBtns[j].dataset.topping) !== -1);
    }
    var iceBtns = el.iceOptions.querySelectorAll('.opt-btn');
    for (var k = 0; k < iceBtns.length; k++) {
      iceBtns[k].classList.toggle('is-selected', iceBtns[k].dataset.ice === state.cup.ice);
    }
  }

  function renderCupPreview(animate) {
    el.cupPreview.innerHTML = global.MilkTeaArt.renderCup(state.cup);
    if (animate) {
      el.cupPreview.classList.remove('is-bounce');
      void el.cupPreview.offsetWidth;
      el.cupPreview.classList.add('is-bounce');
    }

    var parts = [];
    if (state.cup.tea) parts.push(findItem(TEAS, state.cup.tea).name);
    if (state.cup.ice) parts.push(findItem(ICES, state.cup.ice).name);
    if (state.cup.toppings.length) {
      parts.push(state.cup.toppings.map(function (id) {
        return findItem(TOPPINGS, id).name;
      }).join('+'));
    }
    el.cupSummary.textContent = parts.length ? parts.join(' · ') : '请先选茶底';
    updateOrderChipsMatch();
  }

  function selectTea(id) {
    if (state.phase !== 'playing' || state.isTransitioning) return;
    state.cup.tea = id;
    global.MilkTeaAudio.playPop();
    syncControlHighlights();
    renderCupPreview(true);
  }

  function toggleTopping(id) {
    if (state.phase !== 'playing' || state.isTransitioning) return;
    var idx = state.cup.toppings.indexOf(id);
    if (idx !== -1) {
      state.cup.toppings.splice(idx, 1);
    } else {
      if (state.cup.toppings.length >= 2) {
        state.cup.toppings.shift();
      }
      state.cup.toppings.push(id);
    }
    global.MilkTeaAudio.playPop();
    syncControlHighlights();
    renderCupPreview(true);
  }

  function selectIce(id) {
    if (state.phase !== 'playing' || state.isTransitioning) return;
    state.cup.ice = id;
    global.MilkTeaAudio.playPop();
    syncControlHighlights();
    renderCupPreview(true);
  }

  function resetCup() {
    state.cup = { tea: null, toppings: [], ice: null };
    syncControlHighlights();
    renderCupPreview(false);
  }

  function computeRating() {
    if (state.totalOrders === 0) return 100;
    return Math.round((state.goodOrders / state.totalOrders) * 100);
  }

  function updateHud() {
    var sec = Math.max(0, Math.ceil(state.timeLeft));
    el.hudTime.textContent = sec + 's';
    el.hudTimerWrap.classList.toggle('is-urgent', sec <= 10 && state.phase === 'playing');
    el.hudCups.textContent = String(state.cups);
    el.hudIncome.textContent = '¥' + state.income;
    el.hudRating.textContent = computeRating() + '%';

    el.comboBadge.textContent = state.combo >= 3 ? '爆单连击 x' + state.combo : '连击 x' + state.combo;
    el.comboBadge.classList.toggle('is-hot', state.combo >= 2);
    el.app.classList.toggle('is-fever', state.combo >= 3 && state.phase === 'playing');

    var elapsed = ROUND_SECONDS - state.timeLeft;
    if (elapsed >= 40) {
      el.rushBadge.textContent = '夜市高峰 · 小费翻倍';
      el.rushBadge.classList.add('is-rush');
      el.queueHint.textContent = '爆满排队 · 6位';
    } else if (elapsed >= 20) {
      el.rushBadge.textContent = '人流升温 · 双料来袭';
      el.rushBadge.classList.remove('is-rush');
      el.queueHint.textContent = '排队中 · 4位';
    } else {
      el.rushBadge.textContent = '夜市暖场中';
      el.rushBadge.classList.remove('is-rush');
      el.queueHint.textContent = '排队中 · 2位';
    }
  }

  function spawnFloatText(text, type) {
    var node = document.createElement('div');
    node.className = 'float-text ' + (type || 'good');
    node.textContent = text;
    el.floatLayer.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 960);
  }

  function showDropToast(badge) {
    el.dropToastIcon.innerHTML = global.MilkTeaArt.renderBadgeIcon(badge.id);
    el.dropToastTitle.textContent = badge.name;
    el.dropToastDesc.textContent = badge.ssr ? '5% 稀有隐藏款！已存入本地图鉴' : '新徽章已存入本地图鉴';
    el.dropToast.querySelector('.drop-toast-tag').textContent = badge.ssr ? '稀有掉落 · SSR' : '解锁新徽章';
    el.dropToast.classList.remove('is-show');
    void el.dropToast.offsetWidth;
    el.dropToast.classList.add('is-show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.dropToast.classList.remove('is-show');
    }, 2600);
  }

  function grantBadge(badgeId) {
    var badge = findItem(BADGES, badgeId);
    if (!badge) return;
    var alreadyInRound = state.roundDrops.some(function (b) { return b.id === badgeId; });
    var isNewGlobal = saveData.unlockedBadges.indexOf(badgeId) === -1;

    if (isNewGlobal) {
      saveData.unlockedBadges.push(badgeId);
      persistSave(saveData);
    }

    if (!alreadyInRound && (isNewGlobal || badge.ssr)) {
      state.roundDrops.push(badge);
      global.MilkTeaAudio.playDrop();
      showDropToast(badge);
    }
  }

  function generateOrder() {
    var elapsed = ROUND_SECONDS - state.timeLeft;
    var customer = pickRandom(CUSTOMERS);
    var tea = pickRandom(TEAS);
    var ice = pickRandom(ICES);
    var wantTwo = elapsed >= 18 ? (Math.random() < 0.58) : (Math.random() < 0.25);

    var pool = TOPPINGS.slice();
    var chosenTops = [];
    var count = wantTwo ? 2 : 1;
    for (var i = 0; i < count; i++) {
      var pickIdx = Math.floor(Math.random() * pool.length);
      chosenTops.push(pool.splice(pickIdx, 1)[0]);
    }

    var basePrice = tea.price + chosenTops.reduce(function (sum, t) { return sum + t.price; }, 0);
    var maxPatience = elapsed >= 40 ? 8.2 : (elapsed >= 20 ? 10.2 : 12.6);

    return {
      customer: customer,
      tea: tea,
      ice: ice,
      toppings: chosenTops,
      price: basePrice,
      maxPatience: maxPatience,
      patience: maxPatience,
      mood: 'wait'
    };
  }

  function renderOrder() {
    var order = state.currentOrder;
    if (!order) return;

    el.customerName.textContent = order.customer.name;
    el.orderPrice.textContent = '¥' + order.price;
    var topNames = order.toppings.map(function (t) { return t.name; }).join(' + ');
    el.orderText.textContent = order.tea.name + ' · ' + order.ice.name + ' · ' + topNames;

    el.orderChips.innerHTML = '';
    var chips = [
      { kind: 'tea', id: order.tea.id, label: order.tea.name },
      { kind: 'ice', id: order.ice.id, label: order.ice.name }
    ];
    order.toppings.forEach(function (t) {
      chips.push({ kind: 'topping', id: t.id, label: t.name });
    });
    chips.forEach(function (c) {
      var span = document.createElement('span');
      span.className = 'order-chip';
      span.dataset.kind = c.kind;
      span.dataset.id = c.id;
      span.textContent = c.label;
      el.orderChips.appendChild(span);
    });

    el.orderBubble.classList.remove('is-pop');
    void el.orderBubble.offsetWidth;
    el.orderBubble.classList.add('is-pop');

    el.customerSlot.className = 'customer-slot enter';
    el.customerSlot.innerHTML = global.MilkTeaArt.renderCustomer(order.customer.species, 'wait');
    updatePatienceVisual();
    updateOrderChipsMatch();
  }

  function updateOrderChipsMatch() {
    var chips = el.orderChips.querySelectorAll('.order-chip');
    for (var i = 0; i < chips.length; i++) {
      var kind = chips[i].dataset.kind;
      var id = chips[i].dataset.id;
      var matched = false;
      if (kind === 'tea') matched = state.cup.tea === id;
      if (kind === 'ice') matched = state.cup.ice === id;
      if (kind === 'topping') matched = state.cup.toppings.indexOf(id) !== -1;
      chips[i].classList.toggle('is-matched', matched);
    }
  }

  function updatePatienceVisual() {
    var order = state.currentOrder;
    if (!order) return;
    var pct = Math.max(0, Math.min(100, (order.patience / order.maxPatience) * 100));
    el.patienceBar.style.width = pct.toFixed(1) + '%';
    el.patienceBar.classList.toggle('is-warn', pct <= 40 && pct > 20);
    el.patienceBar.classList.toggle('is-danger', pct <= 20);

    if (pct <= 28 && order.mood === 'wait' && !state.isTransitioning) {
      order.mood = 'hurry';
      el.customerSlot.innerHTML = global.MilkTeaArt.renderCustomer(order.customer.species, 'hurry');
    }
  }

  function nextCustomer() {
    if (state.phase !== 'playing') return;
    state.isTransitioning = false;
    state.currentOrder = generateOrder();
    resetCup();
    renderOrder();
  }

  function handleCustomerAngry(reasonText) {
    if (state.isTransitioning || state.phase !== 'playing') return;
    state.isTransitioning = true;
    state.totalOrders += 1;
    state.combo = 0;
    global.MilkTeaAudio.playFail();

    el.customerSlot.className = 'customer-slot angry';
    el.customerSlot.innerHTML = global.MilkTeaArt.renderCustomer(state.currentOrder.customer.species, 'angry');
    el.cupPreview.classList.remove('is-shake');
    void el.cupPreview.offsetWidth;
    el.cupPreview.classList.add('is-shake');

    spawnFloatText(reasonText, 'bad');
    updateHud();

    setTimeout(function () {
      if (state.phase === 'playing') {
        nextCustomer();
      }
    }, 560);
  }

  function handleServe() {
    if (state.phase !== 'playing' || state.isTransitioning || !state.currentOrder) return;

    if (!state.cup.tea || !state.cup.ice) {
      el.cupPreview.classList.remove('is-shake');
      void el.cupPreview.offsetWidth;
      el.cupPreview.classList.add('is-shake');
      spawnFloatText(!state.cup.tea ? '先选茶底哦！' : '还没选冰量！', 'bad');
      return;
    }

    var order = state.currentOrder;
    var teaOk = state.cup.tea === order.tea.id;
    var iceOk = state.cup.ice === order.ice.id;
    var wantTopIds = order.toppings.map(function (t) { return t.id; }).slice().sort();
    var haveTopIds = state.cup.toppings.slice().sort();
    var topOk = wantTopIds.length === haveTopIds.length && wantTopIds.every(function (id, idx) {
      return id === haveTopIds[idx];
    });

    if (!teaOk || !iceOk || !topOk) {
      var msg = !teaOk ? '茶底做错啦，客人气走了！' : (!iceOk ? '冰量不对，客人气走了！' : '小料配错啦，客人气走了！');
      handleCustomerAngry(msg);
      return;
    }

    /* 成功出杯 */
    state.isTransitioning = true;
    state.cups += 1;
    state.goodOrders += 1;
    state.totalOrders += 1;
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;

    var elapsed = ROUND_SECONDS - state.timeLeft;
    var rushBonus = elapsed >= 40 ? 4 : 0;
    var comboBonus = Math.min(state.combo - 1, 6) * 2;
    var earned = order.price + comboBonus + rushBonus;
    state.income += earned;

    if (haveTopIds.indexOf('yuni') !== -1 || haveTopIds.indexOf('bobo') !== -1) {
      state.yuniBoboCount += 1;
    }

    global.MilkTeaAudio.playSuccess(state.combo);

    el.cupPreview.classList.remove('is-serve');
    void el.cupPreview.offsetWidth;
    el.cupPreview.classList.add('is-serve');
    el.customerSlot.className = 'customer-slot happy';
    el.customerSlot.innerHTML = global.MilkTeaArt.renderCustomer(order.customer.species, 'happy');

    spawnFloatText('好评 +1 · +¥' + earned, 'good');
    if (state.combo >= 2) {
      spawnFloatText('COMBO x' + state.combo + '!', 'combo');
    }

    /* 常规成就 + 5% 稀有隐藏款掉落 */
    if (state.cups === 1) grantBadge('first_cup');
    if (state.combo >= 5) grantBadge('combo_5');
    if (state.yuniBoboCount >= 3) grantBadge('yuni_fan');
    if (state.cups >= 10) grantBadge('star_10');
    if (Math.random() < SSR_DROP_RATE) {
      grantBadge('night_ssr');
    }

    updateHud();

    setTimeout(function () {
      el.cupPreview.classList.remove('is-serve');
      if (state.phase === 'playing') {
        nextCustomer();
      }
    }, 380);
  }

  function gameTick() {
    if (state.phase !== 'playing') return;
    var now = Date.now();
    var dt = Math.min(0.25, (now - state.lastFrameTime) / 1000);
    state.lastFrameTime = now;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      updateHud();
      finishRound();
      return;
    }

    if (state.currentOrder && !state.isTransitioning) {
      state.currentOrder.patience -= dt;
      updatePatienceVisual();
      if (state.currentOrder.patience <= 0) {
        handleCustomerAngry('等太久啦，客人气走了！');
      }
    }

    updateHud();
  }

  function getResultTitle(cups, rating) {
    for (var i = 0; i < TITLES.length; i++) {
      if (cups >= TITLES[i].minCups && rating >= TITLES[i].minRate) {
        return TITLES[i];
      }
    }
    return TITLES[TITLES.length - 1];
  }

  function finishRound() {
    state.phase = 'ended';
    clearInterval(state.tickTimer);
    state.tickTimer = null;
    el.app.classList.remove('is-fever');

    var rating = computeRating();
    if (state.cups >= 6 && rating === 100) {
      grantBadge('perfect_run');
    }

    if (state.cups > saveData.bestCups) saveData.bestCups = state.cups;
    if (state.income > saveData.bestIncome) saveData.bestIncome = state.income;
    persistSave(saveData);
    updateStartStats();

    var rank = getResultTitle(state.cups, rating);
    el.resultTitle.textContent = rank.title;
    el.resultQuote.textContent = rank.quote;
    el.resultStamp.textContent = rank.stamp;
    el.resultCupArt.innerHTML = global.MilkTeaArt.renderCup({
      tea: 'kaowulong',
      toppings: ['yuni', 'bobo', 'naigai'],
      ice: 'less'
    });

    el.resCups.textContent = state.cups + ' 杯';
    el.resRating.textContent = rating + '%';
    el.resCombo.textContent = 'x' + state.maxCombo;
    el.resIncome.textContent = '¥' + state.income;

    el.resultDropsList.innerHTML = '';
    if (state.roundDrops.length > 0) {
      state.roundDrops.forEach(function (b) {
        var pill = document.createElement('div');
        pill.className = 'drop-pill' + (b.ssr ? ' is-ssr' : '');
        pill.innerHTML =
          '<span class="drop-pill-svg">' + global.MilkTeaArt.renderBadgeIcon(b.id) + '</span>' +
          '<span>' + b.name + '</span>';
        el.resultDropsList.appendChild(pill);
      });
    } else {
      el.resultDropsList.innerHTML = '<span class="drop-empty">本局暂无新掉落，多出几杯冲击 5% 隐藏款夜市限定杯！</span>';
    }

    global.MilkTeaAudio.playFinish();
    el.modalResult.classList.add('is-open');
  }

  function startRound() {
    el.modalGuide.classList.remove('is-open');
    el.modalResult.classList.remove('is-open');
    el.modalPoster.classList.remove('is-open');
    el.screenStart.classList.remove('is-active');
    el.screenGame.classList.add('is-active');

    state.phase = 'playing';
    state.timeLeft = ROUND_SECONDS;
    state.cups = 0;
    state.goodOrders = 0;
    state.totalOrders = 0;
    state.income = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.yuniBoboCount = 0;
    state.roundDrops = [];
    state.isTransitioning = false;

    state.currentOrder = generateOrder();
    resetCup();
    renderOrder();
    updateHud();

    clearInterval(state.tickTimer);
    state.lastFrameTime = Date.now();
    state.tickTimer = setInterval(gameTick, 80);
  }

  function openBadgesModal() {
    el.badgesProgressText.textContent = '已收集 ' + saveData.unlockedBadges.length + ' / ' + BADGES.length + ' 枚 · 本地自动保存';
    el.badgesGrid.innerHTML = '';
    BADGES.forEach(function (b) {
      var unlocked = saveData.unlockedBadges.indexOf(b.id) !== -1;
      var tile = document.createElement('div');
      tile.className = 'badge-tile ' + (unlocked ? 'is-unlocked' : 'is-locked') + (b.ssr ? ' is-ssr' : '');
      tile.innerHTML =
        '<div class="badge-tile-art">' + global.MilkTeaArt.renderBadgeIcon(b.id) + '</div>' +
        '<div class="badge-tile-name">' + (unlocked ? b.name : (b.ssr ? '？？？隐藏款' : b.name)) + '</div>' +
        '<div class="badge-tile-cond">' + b.cond + '</div>';
      el.badgesGrid.appendChild(tile);
    });
    el.modalBadges.classList.add('is-open');
  }

  function openPosterModal() {
    var rating = computeRating();
    var rank = getResultTitle(state.cups, rating);
    var hasSSR = state.roundDrops.some(function (d) { return d.ssr; });
    var dataUrl = global.MilkTeaPoster.generatePoster({
      title: rank.title,
      quote: rank.quote,
      stamp: rank.stamp,
      cups: state.cups,
      rating: rating,
      maxCombo: state.maxCombo,
      income: state.income,
      drops: state.roundDrops,
      hasSSR: hasSSR,
      totalUnlocked: saveData.unlockedBadges.length
    });
    el.posterImg.src = dataUrl;
    el.modalPoster.classList.add('is-open');
  }

  function bindEvents() {
    el.btnStartGame.addEventListener('click', function () {
      if (!saveData.seenGuide) {
        el.modalGuide.classList.add('is-open');
      } else {
        startRound();
      }
    });

    el.btnGuideGo.addEventListener('click', function () {
      saveData.seenGuide = true;
      persistSave(saveData);
      startRound();
    });

    el.btnResetCup.addEventListener('click', function () {
      if (state.phase !== 'playing' || state.isTransitioning) return;
      global.MilkTeaAudio.playPop();
      resetCup();
    });

    el.btnServe.addEventListener('click', handleServe);

    el.btnPlayAgain.addEventListener('click', startRound);
    el.btnSavePoster.addEventListener('click', openPosterModal);
    el.btnClosePoster.addEventListener('click', function () {
      el.modalPoster.classList.remove('is-open');
    });
    el.btnPosterDone.addEventListener('click', function () {
      el.modalPoster.classList.remove('is-open');
    });

    el.btnStartBadges.addEventListener('click', openBadgesModal);
    el.btnResultBadges.addEventListener('click', openBadgesModal);
    el.btnCloseBadges.addEventListener('click', function () {
      el.modalBadges.classList.remove('is-open');
    });

    el.btnSoundStart.addEventListener('click', function () {
      global.MilkTeaAudio.toggle();
      updateSoundButtons();
    });
    el.btnSoundGame.addEventListener('click', function () {
      global.MilkTeaAudio.toggle();
      updateSoundButtons();
    });
  }

  function init() {
    el.lanternStrip.innerHTML = global.MilkTeaArt.renderLanternStrip();
    el.heroIllustration.innerHTML = global.MilkTeaArt.renderHeroIllustration();
    buildControlButtons();
    updateSoundButtons();
    updateStartStats();
    bindEvents();
  }

  init();
})(window);
