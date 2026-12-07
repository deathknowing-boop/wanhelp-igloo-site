/* 小红书 3:4 轮播卡片生成器 · 主控逻辑（全 addEventListener，纯离线 localStorage 持久化） */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'course_pro_card_demo_v1';

  var defaultPreset = global.CardTemplates.PRESETS[0];

  var state = {
    presetId: defaultPreset.id,
    themeId: 'magazine',
    title: defaultPreset.title,
    subtitle: defaultPreset.subtitle,
    tag: defaultPreset.tag,
    author: defaultPreset.author,
    body: defaultPreset.body,
    fontSize: 36,
    showPageNum: true,
    showAuthor: true,
    enableHighlight: true,
    currentPage: 0,
    coverDataUrl: ''
  };

  var coverImageObj = null;
  var exportedUrls = [];
  var modalIndex = 0;
  var renderTimer = null;

  function byId(id) {
    return document.getElementById(id);
  }

  var el = {
    canvas: byId('preview-canvas'),
    swipeZone: byId('stage-swipe-zone'),
    btnPrevPage: byId('btn-prev-page'),
    btnNextPage: byId('btn-next-page'),
    pagePills: byId('page-pills'),
    pageCounter: byId('page-counter'),
    btnQuickExport: byId('btn-quick-export'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    panelContent: byId('panel-content'),
    panelStyle: byId('panel-style'),
    panelExport: byId('panel-export'),
    presetChips: byId('preset-chips'),
    inputTitle: byId('input-title'),
    inputSubtitle: byId('input-subtitle'),
    inputAuthor: byId('input-author'),
    inputTag: byId('input-tag'),
    inputCoverFile: byId('input-cover-file'),
    btnUploadLabel: byId('btn-upload-label'),
    btnClearCover: byId('btn-clear-cover'),
    inputBody: byId('input-body'),
    btnAutoSplit: byId('btn-auto-split'),
    themeGrid: byId('theme-grid'),
    inputFontSize: byId('input-font-size'),
    fontSizeVal: byId('font-size-val'),
    togglePageNum: byId('toggle-page-num'),
    toggleAuthor: byId('toggle-author'),
    toggleHighlight: byId('toggle-highlight'),
    exportSummary: byId('export-summary'),
    btnGenerateAll: byId('btn-generate-all'),
    exportGallery: byId('export-gallery'),
    modalFullPreview: byId('modal-full-preview'),
    fullPreviewTitle: byId('full-preview-title'),
    modalPreviewImg: byId('modal-preview-img'),
    btnCloseModal: byId('btn-close-modal'),
    btnModalPrev: byId('btn-modal-prev'),
    btnModalNext: byId('btn-modal-next')
  };

  function padTwo(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function loadDraft() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state.presetId = parsed.presetId || state.presetId;
        state.themeId = parsed.themeId || state.themeId;
        state.title = typeof parsed.title === 'string' ? parsed.title : state.title;
        state.subtitle = typeof parsed.subtitle === 'string' ? parsed.subtitle : state.subtitle;
        state.tag = typeof parsed.tag === 'string' ? parsed.tag : state.tag;
        state.author = typeof parsed.author === 'string' ? parsed.author : state.author;
        state.body = typeof parsed.body === 'string' ? parsed.body : state.body;
        state.fontSize = Number(parsed.fontSize) || 36;
        if (typeof parsed.showPageNum === 'boolean') state.showPageNum = parsed.showPageNum;
        if (typeof parsed.showAuthor === 'boolean') state.showAuthor = parsed.showAuthor;
        if (typeof parsed.enableHighlight === 'boolean') state.enableHighlight = parsed.enableHighlight;
      }
    } catch (e) {
      /* 忽略存储读取异常 */
    }
  }

  function saveDraft() {
    try {
      var payload = {
        presetId: state.presetId,
        themeId: state.themeId,
        title: state.title,
        subtitle: state.subtitle,
        tag: state.tag,
        author: state.author,
        body: state.body,
        fontSize: state.fontSize,
        showPageNum: state.showPageNum,
        showAuthor: state.showAuthor,
        enableHighlight: state.enableHighlight
      };
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      /* 忽略存储受限异常 */
    }
  }

  function syncInputsFromState() {
    el.inputTitle.value = state.title;
    el.inputSubtitle.value = state.subtitle;
    el.inputAuthor.value = state.author;
    el.inputTag.value = state.tag;
    el.inputBody.value = state.body;
    el.inputFontSize.value = String(state.fontSize);
    el.fontSizeVal.textContent = state.fontSize + ' px';
    el.togglePageNum.checked = state.showPageNum;
    el.toggleAuthor.checked = state.showAuthor;
    el.toggleHighlight.checked = state.enableHighlight;
  }

  function buildPresets() {
    el.presetChips.innerHTML = '';
    global.CardTemplates.PRESETS.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-chip' + (p.id === state.presetId ? ' is-active' : '');
      btn.dataset.preset = p.id;
      btn.textContent = p.label;
      btn.addEventListener('click', function () {
        applyPreset(p);
      });
      el.presetChips.appendChild(btn);
    });
  }

  function applyPreset(preset) {
    state.presetId = preset.id;
    state.title = preset.title;
    state.subtitle = preset.subtitle;
    state.tag = preset.tag;
    state.author = preset.author;
    state.body = preset.body;
    state.currentPage = 0;

    syncInputsFromState();
    var chips = el.presetChips.querySelectorAll('.preset-chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('is-active', chips[i].dataset.preset === preset.id);
    }
    saveDraft();
    renderNow();
  }

  function buildThemeGrid() {
    el.themeGrid.innerHTML = '';
    global.CardTemplates.THEMES.forEach(function (t) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'theme-card' + (t.id === state.themeId ? ' is-active' : '');
      card.dataset.theme = t.id;
      card.innerHTML =
        '<div class="theme-swatch" style="background:' + t.swatchBg + ';color:' + t.swatchFg + ';">' + t.swatchTag + '</div>' +
        '<span class="theme-name">' + t.name + '</span>' +
        '<span class="theme-desc">' + t.desc + '</span>';
      card.addEventListener('click', function () {
        selectTheme(t.id);
      });
      el.themeGrid.appendChild(card);
    });
  }

  function selectTheme(themeId) {
    state.themeId = themeId;
    var cards = el.themeGrid.querySelectorAll('.theme-card');
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle('is-active', cards[i].dataset.theme === themeId);
    }
    saveDraft();
    renderNow();
  }

  function updatePager(totalPages) {
    if (state.currentPage >= totalPages) {
      state.currentPage = Math.max(0, totalPages - 1);
    }
    el.pageCounter.textContent = padTwo(state.currentPage + 1) + ' / ' + padTwo(totalPages);
    el.btnPrevPage.disabled = state.currentPage <= 0;
    el.btnNextPage.disabled = state.currentPage >= totalPages - 1;
    el.exportSummary.textContent = '共 ' + totalPages + ' 张 · 1080×1440 px';

    el.pagePills.innerHTML = '';
    for (var i = 0; i < totalPages; i++) {
      (function (idx) {
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'page-pill' + (idx === state.currentPage ? ' is-active' : '');
        pill.textContent = idx === 0 ? '封面' : 'P' + (idx + 1);
        pill.addEventListener('click', function () {
          goToPage(idx);
        });
        el.pagePills.appendChild(pill);
      })(i);
    }
  }

  function renderNow() {
    var pages = global.CardRenderer.parseTextToPages(state);
    if (state.currentPage >= pages.length) {
      state.currentPage = Math.max(0, pages.length - 1);
    }
    global.CardRenderer.renderPageToCanvas(el.canvas, state, state.currentPage, coverImageObj);
    updatePager(pages.length);
  }

  function scheduleRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(function () {
      saveDraft();
      renderNow();
    }, 60);
  }

  function goToPage(index) {
    var pages = global.CardRenderer.parseTextToPages(state);
    state.currentPage = Math.max(0, Math.min(index, pages.length - 1));
    renderNow();
  }

  function switchTab(tabName) {
    for (var i = 0; i < el.tabBtns.length; i++) {
      var active = el.tabBtns[i].dataset.tab === tabName;
      el.tabBtns[i].classList.toggle('is-active', active);
      el.tabBtns[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    el.panelContent.classList.toggle('is-active', tabName === 'content');
    el.panelStyle.classList.toggle('is-active', tabName === 'style');
    el.panelExport.classList.toggle('is-active', tabName === 'export');
  }

  function generateExportGallery() {
    exportedUrls = global.CardRenderer.renderAllPagesToDataUrls(state, coverImageObj);
    el.exportGallery.innerHTML = '';
    exportedUrls.forEach(function (url, idx) {
      var item = document.createElement('button');
      item.type = 'button';
      item.className = 'gallery-item';
      item.dataset.index = String(idx);
      item.innerHTML =
        '<img src="' + url + '" alt="第 ' + (idx + 1) + ' 张卡片" />' +
        '<div class="gallery-item-meta">' +
          '<span>' + (idx === 0 ? '01 封面' : padTwo(idx + 1) + ' 内页') + '</span>' +
          '<span class="gallery-item-tip">点击保存</span>' +
        '</div>';
      item.addEventListener('click', function () {
        openFullPreview(idx);
      });
      el.exportGallery.appendChild(item);
    });
  }

  function openFullPreview(idx) {
    if (!exportedUrls.length) return;
    modalIndex = Math.max(0, Math.min(idx, exportedUrls.length - 1));
    el.modalPreviewImg.src = exportedUrls[modalIndex];
    el.fullPreviewTitle.textContent = '第 ' + padTwo(modalIndex + 1) + ' / ' + padTwo(exportedUrls.length) + ' 张 · 1080×1440';
    el.btnModalPrev.disabled = modalIndex <= 0;
    el.btnModalNext.disabled = modalIndex >= exportedUrls.length - 1;
    el.modalFullPreview.classList.add('is-open');
  }

  function bindSwipeNavigation() {
    var startX = 0;
    var startY = 0;
    var tracking = false;

    el.swipeZone.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest && e.target.closest('button')) return;
      startX = e.clientX;
      startY = e.clientY;
      tracking = true;
    });

    el.swipeZone.addEventListener('pointerup', function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) goToPage(state.currentPage + 1);
        else goToPage(state.currentPage - 1);
      }
    });
  }

  function bindEvents() {
    for (var i = 0; i < el.tabBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          switchTab(btn.dataset.tab);
        });
      })(el.tabBtns[i]);
    }

    el.btnPrevPage.addEventListener('click', function () {
      goToPage(state.currentPage - 1);
    });
    el.btnNextPage.addEventListener('click', function () {
      goToPage(state.currentPage + 1);
    });
    bindSwipeNavigation();

    el.inputTitle.addEventListener('input', function () {
      state.title = el.inputTitle.value;
      scheduleRender();
    });
    el.inputSubtitle.addEventListener('input', function () {
      state.subtitle = el.inputSubtitle.value;
      scheduleRender();
    });
    el.inputAuthor.addEventListener('input', function () {
      state.author = el.inputAuthor.value;
      scheduleRender();
    });
    el.inputTag.addEventListener('input', function () {
      state.tag = el.inputTag.value;
      scheduleRender();
    });
    el.inputBody.addEventListener('input', function () {
      state.body = el.inputBody.value;
      scheduleRender();
    });

    el.btnAutoSplit.addEventListener('click', function () {
      var split = global.CardRenderer.autoPaginateText(el.inputBody.value);
      if (split) {
        state.body = split;
        el.inputBody.value = split;
        state.currentPage = 1;
        saveDraft();
        renderNow();
      }
    });

    el.inputCoverFile.addEventListener('change', function () {
      var file = el.inputCoverFile.files && el.inputCoverFile.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          coverImageObj = img;
          state.coverDataUrl = ev.target.result;
          el.btnUploadLabel.textContent = '已选配图';
          el.btnClearCover.hidden = false;
          goToPage(0);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    el.btnClearCover.addEventListener('click', function () {
      coverImageObj = null;
      state.coverDataUrl = '';
      el.inputCoverFile.value = '';
      el.btnUploadLabel.textContent = '选本地图';
      el.btnClearCover.hidden = true;
      renderNow();
    });

    el.inputFontSize.addEventListener('input', function () {
      state.fontSize = Number(el.inputFontSize.value) || 36;
      el.fontSizeVal.textContent = state.fontSize + ' px';
      scheduleRender();
    });
    el.togglePageNum.addEventListener('change', function () {
      state.showPageNum = el.togglePageNum.checked;
      saveDraft();
      renderNow();
    });
    el.toggleAuthor.addEventListener('change', function () {
      state.showAuthor = el.toggleAuthor.checked;
      saveDraft();
      renderNow();
    });
    el.toggleHighlight.addEventListener('change', function () {
      state.enableHighlight = el.toggleHighlight.checked;
      saveDraft();
      renderNow();
    });

    el.btnGenerateAll.addEventListener('click', generateExportGallery);
    el.btnQuickExport.addEventListener('click', function () {
      switchTab('export');
      generateExportGallery();
    });

    el.btnCloseModal.addEventListener('click', function () {
      el.modalFullPreview.classList.remove('is-open');
    });
    el.btnModalPrev.addEventListener('click', function () {
      openFullPreview(modalIndex - 1);
    });
    el.btnModalNext.addEventListener('click', function () {
      openFullPreview(modalIndex + 1);
    });
  }

  function init() {
    loadDraft();
    syncInputsFromState();
    buildPresets();
    buildThemeGrid();
    bindEvents();
    renderNow();
  }

  init();
})(window);
