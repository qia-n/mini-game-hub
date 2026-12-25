(function () {
  'use strict';

  var DEFAULT_ACCENT = '#7c5cff';
  var registry = Array.isArray(window.GAME_REGISTRY) ? window.GAME_REGISTRY : [];

  var gridEl = document.getElementById('game-grid');
  var emptyEl = document.getElementById('empty-state');
  var noResultEl = document.getElementById('no-result');
  var toolbarEl = document.getElementById('toolbar');
  var countEl = document.getElementById('game-count');
  var searchEl = document.getElementById('search-input');
  var tagFiltersEl = document.getElementById('tag-filters');
  var lastUpdatedEl = document.getElementById('last-updated');
  var yearEl = document.getElementById('year');

  var state = { keyword: '', tag: '全部' };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeAccent(value) {
    return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value);
  }

  function gameUrl(game) {
    return 'games/' + encodeURIComponent(game.slug) + '/index.html';
  }

  function normalize(game) {
    return {
      slug: game.slug,
      title: game.title || game.slug,
      description: game.description || '',
      tags: Array.isArray(game.tags) ? game.tags : [],
      icon: game.icon || '🎮',
      accent: isSafeAccent(game.accent) ? game.accent : DEFAULT_ACCENT,
      addedAt: game.addedAt || ''
    };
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
    var list = [];
    games.forEach(function (g) {
      g.tags.forEach(function (t) {
        if (t && !seen[t]) { seen[t] = true; list.push(t); }
      });
    });
    return list;
  }

  function filtered() {
    var kw = state.keyword.trim().toLowerCase();
    return games.filter(function (g) {
      if (state.tag !== '全部' && g.tags.indexOf(state.tag) === -1) return false;
      if (!kw) return true;
      var haystack = [g.title, g.description, g.slug].concat(g.tags).join(' ').toLowerCase();
      return haystack.indexOf(kw) !== -1;
    });
  }

  function renderCard(game) {
    var tagsHtml = game.tags.map(function (t) {
      return '<span class="tag">' + escapeHtml(t) + '</span>';
    }).join('');

    return '' +
      '<article class="game-card" style="--accent:' + game.accent + '">' +
        '<a class="card-link" href="' + gameUrl(game) + '">' +
          '<div class="card-cover">' +
            '<span class="card-icon" aria-hidden="true">' + escapeHtml(game.icon) + '</span>' +
          '</div>' +
          '<div class="card-body">' +
            '<h3 class="card-title">' + escapeHtml(game.title) + '</h3>' +
            '<p class="card-desc">' + escapeHtml(game.description) + '</p>' +
            '<div class="card-tags">' + tagsHtml + '</div>' +
          '</div>' +
          '<div class="card-foot">' +
            '<span class="card-date">' + escapeHtml(game.addedAt) + '</span>' +
            '<span class="card-cta">开始游戏 <span aria-hidden="true">→</span></span>' +
          '</div>' +
        '</a>' +
      '</article>';
  }

  function renderTags() {
    var tags = ['全部'].concat(allTags());
    tagFiltersEl.innerHTML = tags.map(function (t) {
      var active = t === state.tag ? ' is-active' : '';
      return '<button type="button" class="tag-btn' + active + '" data-tag="' + escapeHtml(t) + '">' + escapeHtml(t) + '</button>';
    }).join('');
  }

  function render() {
    var list = filtered();
    gridEl.innerHTML = list.map(renderCard).join('');
    var hasGames = games.length > 0;
    toolbarEl.hidden = !hasGames;
    emptyEl.hidden = hasGames;
    noResultEl.hidden = !(hasGames && list.length === 0);
    gridEl.hidden = list.length === 0;
  }

  function renderMeta() {
    countEl.textContent = games.length + ' 款游戏';
    var dates = games.map(function (g) { return g.addedAt; }).filter(Boolean).sort();
    lastUpdatedEl.textContent = dates.length ? '最近更新：' + dates[dates.length - 1] : '';
  }

  if (searchEl) {
    searchEl.addEventListener('input', function () {
      state.keyword = searchEl.value;
      render();
    });
  }

  if (tagFiltersEl) {
    tagFiltersEl.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.tag-btn') : null;
      if (!btn) return;
      state.tag = btn.getAttribute('data-tag');
      renderTags();
      render();
    });
  }

  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  renderTags();
  renderMeta();
  render();
})();
