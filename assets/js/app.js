(function () {
  'use strict';

  var registry = Array.isArray(window.GAME_REGISTRY) ? window.GAME_REGISTRY : [];
  var DEFAULT_ACCENT = '#8a8a8a';

  var state = { keyword: '', tag: '全部' };

  var countEl = document.getElementById('game-count');
  var lastUpdatedEl = document.getElementById('last-updated');
  var toolbarEl = document.getElementById('toolbar');
  var searchEl = document.getElementById('search-input');
  var tagFiltersEl = document.getElementById('tag-filters');
  var gridEl = document.getElementById('game-grid');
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
      addedAt: typeof game.addedAt === 'string' ? game.addedAt : ''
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

  function render() {
    var list = filteredGames();
    var hasGames = games.length > 0;

    gridEl.innerHTML = list.map(renderCard).join('');
    toolbarEl.hidden = !hasGames;
    gridEl.hidden = !hasGames || list.length === 0;
    emptyEl.hidden = hasGames;
    noResultEl.hidden = !hasGames || list.length > 0;
  }

  function renderMeta() {
    countEl.textContent = '一共 ' + games.length + ' 个';
    var dates = games.map(function (g) { return g.addedAt; }).filter(Boolean).sort();
    lastUpdatedEl.textContent = dates.length ? '更新到 ' + dates[dates.length - 1] : '';
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  searchEl.addEventListener('input', function () {
    state.keyword = searchEl.value;
    render();
  });

  tagFiltersEl.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    state.tag = btn.getAttribute('data-tag');
    renderTags();
    render();
  });

  // 只有通过本地联机服务（server/lan-server.js）访问时才会返回 api/info；GitHub Pages 上 404，入口条保持隐藏
  function setupLan() {
    var bar = document.getElementById('lan-bar');
    var links = document.getElementById('lan-links');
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
    }).catch(function () { /* 静态托管环境，忽略 */ });
  }

  renderMeta();
  renderTags();
  render();
  setupLan();
})();
