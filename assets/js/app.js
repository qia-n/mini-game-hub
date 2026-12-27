(function () {
  'use strict';

  var registry = Array.isArray(window.GAME_REGISTRY) ? window.GAME_REGISTRY : [];
  var categories = Array.isArray(window.GAME_CATEGORIES) ? window.GAME_CATEGORIES : [];
  var DEFAULT_ACCENT = '#8a8a8a';
  var LATEST_PER_CATEGORY = 4;

  var state = { keyword: '', tag: '全部' };
  var isCategoryPage = !!document.getElementById('category-grid');

  var countEl = document.getElementById('game-count');
  var lastUpdatedEl = document.getElementById('last-updated');
  var toolbarEl = document.getElementById('toolbar');
  var searchEl = document.getElementById('search-input');
  var tagFiltersEl = document.getElementById('tag-filters');
  var browseEl = document.getElementById('browse-view');
  var resultEl = document.getElementById('result-view');
  var resultTitleEl = document.getElementById('result-title');
  var resultCountEl = document.getElementById('result-count');
  var sectionsEl = document.getElementById('category-sections');
  var categoryCardsEl = document.getElementById('category-cards');
  var homeGridEl = document.getElementById('game-grid');
  var categoryGridEl = document.getElementById('category-grid');
  var emptyEl = document.getElementById('empty-state');
  var noResultEl = document.getElementById('no-result');
  var yearEl = document.getElementById('year');

  function isSafeAccent(value) {
    return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value);
  }

  function normalize(game) {
    return {
      slug: String(game.slug),
      title: game.title ? String(game.title) : String(game.slug),
      description: game.description ? String(game.description) : '',
      tags: Array.isArray(game.tags) ? game.tags.filter(function (t) { return typeof t === 'string' && t; }) : [],
      accent: isSafeAccent(game.accent) ? game.accent : DEFAULT_ACCENT,
      addedAt: typeof game.addedAt === 'string' ? game.addedAt : '',
      category: typeof game.category === 'string' ? game.category : ''
    };
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function gameUrl(game) {
    return 'games/' + encodeURIComponent(game.slug) + '/index.html';
  }

  // 展示顺序：按 addedAt 倒序（新在前）；同一天按注册表顺序倒序（后添加的在前）
  var games = registry.filter(function (g) { return g && g.slug; }).map(function (g, index) {
    var item = normalize(g);
    item.order = index;
    return item;
  }).sort(function (a, b) {
    if (a.addedAt !== b.addedAt) return a.addedAt < b.addedAt ? 1 : -1;
    return b.order - a.order;
  });

  function categoryById(id) {
    for (var i = 0; i < categories.length; i++) {
      if (categories[i] && categories[i].id === id) return categories[i];
    }
    return null;
  }

  function gamesInCategory(id) {
    return games.filter(function (g) { return g.category === id; });
  }

  function allTags() {
    var seen = {};
    var out = [];
    games.forEach(function (g) {
      g.tags.forEach(function (t) {
        if (!seen[t]) { seen[t] = true; out.push(t); }
      });
    });
    return out;
  }

  function filteredGames() {
    var kw = state.keyword.trim().toLowerCase();
    return games.filter(function (g) {
      if (state.tag !== '全部' && g.tags.indexOf(state.tag) === -1) return false;
      if (!kw) return true;
      var haystack = [g.title, g.description, g.slug].concat(g.tags).join(' ').toLowerCase();
      return haystack.indexOf(kw) !== -1;
    });
  }

  function renderCard(game) {
    var no = ('0' + (game.order + 1)).slice(-2);
    var dateShort = game.addedAt ? game.addedAt.slice(5) : '';
    var tagsHtml = game.tags.map(function (t) { return '#' + escapeHtml(t); }).join(' ');

    return '' +
      '<a class="card" href="' + gameUrl(game) + '">' +
        '<div class="top"><span>No.' + no + '</span><span>' + escapeHtml(dateShort) + '</span></div>' +
        '<h2 class="title"><span>' + escapeHtml(game.title) + '</span></h2>' +
        '<p class="desc">' + escapeHtml(game.description) + '</p>' +
        '<div class="foot"><span>' + tagsHtml + '</span><span class="go">去玩 →</span></div>' +
      '</a>';
  }

  function renderTags() {
    var tags = ['全部'].concat(allTags());
    tagFiltersEl.innerHTML = tags.map(function (t) {
      var active = t === state.tag;
      return '<button type="button" class="' + (active ? 'on' : '') + '" data-tag="' + escapeHtml(t) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + escapeHtml(t) + '</button>';
    }).join('');
  }

  // ---------- 首页 ----------

  function renderCategoryCards() {
    if (!categoryCardsEl) return;
    categoryCardsEl.innerHTML = categories.map(function (c, index) {
      var list = gamesInCategory(c.id);
      var latest = list.length ? '最新《' + escapeHtml(list[0].title) + '》' : '还在筹备';
      var no = ('0' + (index + 1)).slice(-2);
      return '' +
        '<a class="col-card tone-' + escapeHtml(c.id) + '" href="category.html?c=' + encodeURIComponent(c.id) + '">' +
          '<span class="col-no">专栏 ' + no + '</span>' +
          '<h3 class="col-name"><span>' + escapeHtml(c.name) + '</span></h3>' +
          '<p class="col-blurb">' + escapeHtml(c.blurb) + '</p>' +
          '<p class="col-examples">' + escapeHtml(c.examples || '') + '</p>' +
          '<div class="col-foot"><span class="col-count">' + list.length + ' 款 · ' + latest + '</span><span class="col-go">翻这本 →</span></div>' +
        '</a>';
    }).join('');
  }

  function renderSections() {
    if (!sectionsEl) return;
    sectionsEl.innerHTML = categories.map(function (c, index) {
      var list = gamesInCategory(c.id);
      var latest = list.slice(0, LATEST_PER_CATEGORY);
      var no = ('0' + (index + 1)).slice(-2);
      var cards = latest.length
        ? latest.map(renderCard).join('')
        : '<p class="cat-empty">这个专栏还在筹备，过两天再来看看。</p>';
      return '' +
        '<section class="cat-section tone-' + escapeHtml(c.id) + '" id="sec-' + escapeHtml(c.id) + '">' +
          '<div class="cat-head">' +
            '<div>' +
              '<p class="cat-kicker">专栏 ' + no + ' · 共 ' + list.length + ' 款</p>' +
              '<h2 class="cat-name"><span>' + escapeHtml(c.name) + '</span></h2>' +
              '<p class="cat-criteria">' + escapeHtml(c.blurb) + ' ' + escapeHtml(c.examples || '') + '</p>' +
            '</div>' +
            '<a class="cat-more" href="category.html?c=' + encodeURIComponent(c.id) + '">看全部 ' + list.length + ' 款 →</a>' +
          '</div>' +
          '<div class="grid">' + cards + '</div>' +
        '</section>';
    }).join('');
  }

  function renderHome() {
    var hasGames = games.length > 0;
    var hasFilter = state.keyword.trim() !== '' || state.tag !== '全部';

    toolbarEl.hidden = !hasGames;
    emptyEl.hidden = hasGames;

    if (!hasGames) {
      browseEl.hidden = true;
      resultEl.hidden = true;
      noResultEl.hidden = true;
      return;
    }

    if (!hasFilter) {
      // 默认视图：按专栏分区，每区展示最新几款
      renderCategoryCards();
      renderSections();
      browseEl.hidden = false;
      resultEl.hidden = true;
      noResultEl.hidden = true;
      return;
    }

    // 搜索 / 标签筛选：平铺全部匹配结果（沿用时间倒序）
    var list = filteredGames();
    browseEl.hidden = true;
    resultEl.hidden = false;
    resultTitleEl.textContent = state.keyword.trim() ? '搜索：' + state.keyword.trim() : '标签：' + state.tag;
    resultCountEl.textContent = '找到 ' + list.length + ' 款';
    homeGridEl.innerHTML = list.map(renderCard).join('');
    homeGridEl.hidden = list.length === 0;
    noResultEl.hidden = list.length > 0;
  }

  function renderMeta() {
    if (countEl) countEl.textContent = '一共 ' + games.length + ' 个';
    if (lastUpdatedEl) {
      var dates = games.map(function (g) { return g.addedAt; }).filter(Boolean).sort();
      lastUpdatedEl.textContent = dates.length ? '更新到 ' + dates[dates.length - 1] : '';
    }
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  // ---------- 专栏页 ----------

  function renderCategoryPage() {
    var id = '';
    var m = /[?&]c=([^&]+)/.exec(window.location.search || '');
    if (m) id = decodeURIComponent(m[1].replace(/\+/g, ' '));

    var cat = categoryById(id);
    var heroEl = document.getElementById('cat-hero');

    if (!cat) {
      document.title = '没有这个专栏 · 小游戏集';
      document.getElementById('cat-name').textContent = '没有这个专栏';
      document.getElementById('cat-criteria').textContent = '地址里的专栏名不对，回首页从四个专栏里挑一本吧。';
      categoryGridEl.hidden = true;
      noResultEl.hidden = false;
      return;
    }

    var list = gamesInCategory(cat.id);
    var idx = 0;
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].id === cat.id) idx = i;
    }
    var no = ('0' + (idx + 1)).slice(-2);

    document.title = cat.name + ' · 小游戏集';
    heroEl.className = 'cat-hero tone-' + cat.id;
    document.getElementById('cat-kicker').textContent = '专栏 ' + no;
    document.getElementById('cat-name').textContent = cat.name;
    document.getElementById('cat-criteria').textContent = '选题标准：' + cat.criteria;
    document.getElementById('cat-meta').textContent = '共 ' + list.length + ' 款 · 按上线时间倒序 · ' + (cat.examples || '');

    categoryGridEl.className = 'grid tone-' + cat.id;
    categoryGridEl.innerHTML = list.map(renderCard).join('');
    categoryGridEl.hidden = list.length === 0;
    noResultEl.hidden = list.length > 0;

    var navLinks = document.querySelectorAll('.nav a[data-cat]');
    for (var j = 0; j < navLinks.length; j++) {
      if (navLinks[j].getAttribute('data-cat') === cat.id) navLinks[j].className = 'on';
    }
  }

  // 只有通过本地联机服务（server/lan-server.js）访问时才会返回 api/info；GitHub Pages 上 404，入口保持隐藏
  function setupLan() {
    var bar = document.getElementById('lan-bar');
    var links = document.getElementById('lan-links');
    var navLan = document.getElementById('nav-lan');
    var lanStatus = document.getElementById('lan-status');
    if (!bar || !links || !window.fetch) return;
    fetch('api/info').then(function (res) {
      return res.ok ? res.json() : null;
    }).then(function (info) {
      if (!info || info.name !== 'mini-game-hub-lan' || !Array.isArray(info.games) || !info.games.length) return;
      links.innerHTML = info.games.map(function (g) {
        return '<a class="lan-link" href="multiplayer/?game=' + encodeURIComponent(g.slug) + '">' +
          escapeHtml(g.title) + '（' + g.minPlayers + '–' + g.maxPlayers + ' 人）</a>';
      }).join('');
      bar.hidden = false;
      if (navLan) navLan.hidden = false;
      if (lanStatus) lanStatus.hidden = false;
    }).catch(function () { /* 静态托管环境，忽略 */ });
  }

  if (isCategoryPage) {
    renderCategoryPage();
  } else {
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.keyword = searchEl.value;
        renderHome();
      });
    }
    if (tagFiltersEl) {
      tagFiltersEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        state.tag = btn.getAttribute('data-tag');
        renderTags();
        renderHome();
      });
      renderTags();
    }
    renderHome();
  }

  renderMeta();
  setupLan();
})();
