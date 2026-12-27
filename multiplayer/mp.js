/* 联机对战客户端：WebSocket 房间 + 6 款多人游戏渲染（协议见 Agent.md 第 10 节） */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var SESSION_KEY = 'mg-hub-mp-session';

  var saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { saved = null; }

  var state = {
    ws: null,
    connected: false,
    everConnected: false,
    me: { id: null, token: null, role: null },
    room: null,
    games: [],
    local: {},
    reconnectTimer: null,
    toastTimer: null
  };

  /* ---------------- 小工具 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function toast(text) {
    var el = $('toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function showBanner(text) {
    var el = $('conn-banner');
    el.textContent = text;
    el.hidden = false;
  }

  function hideBanner() { $('conn-banner').hidden = true; }

  function saveSession() {
    if (!state.room || !state.me.token) return;
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        code: state.room.code, token: state.me.token, name: $('name-input').value,
        game: state.room.game, role: state.me.role
      }));
    } catch (e) { /* 忽略隐私模式写入失败 */ }
  }

  function clearSession() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
    saved = null;
    state.me = { id: null, token: null, role: null };
  }

  function myPlayer() {
    if (!state.room) return null;
    for (var i = 0; i < state.room.players.length; i++) {
      if (state.room.players[i].id === state.me.id) return state.room.players[i];
    }
    return null;
  }

  function playerName(id) {
    var list = (state.room && state.room.players) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    return '某人';
  }

  function wsUrl() {
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  }

  function send(obj) {
    if (!state.ws || state.ws.readyState !== 1) return;
    state.ws.send(JSON.stringify(obj));
  }

  /* ---------------- 连接 ---------------- */
  function connect() {
    clearTimeout(state.reconnectTimer);
    var ws;
    try { ws = new WebSocket(wsUrl()); } catch (e) {
      showBanner('连不上联机服务：请在本机运行 node server/lan-server.js，再用 http://<本机IP>:端口 打开本页（点这里重试）');
      return;
    }
    state.ws = ws;

    ws.onopen = function () {
      state.connected = true;
      state.everConnected = true;
      hideBanner();
      if (state.room && state.me.token) {
        send({ type: 'join', code: state.room.code, token: state.me.token });
      } else if (saved && saved.code && saved.token) {
        send({ type: 'join', code: saved.code, token: saved.token });
      }
    };

    ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      handle(msg);
    };

    ws.onclose = function () {
      state.connected = false;
      if (state.room || saved) {
        showBanner('连接断开了，正在重连…（如果一直连不上，确认联机服务还在运行，点这里立即重试）');
        state.reconnectTimer = setTimeout(connect, 1500);
      } else {
        showBanner('连不上联机服务：请在本机运行 node server/lan-server.js，再用 http://<本机IP>:端口 打开本页（点这里重试）');
      }
    };

    ws.onerror = function () {};
  }

  function handle(msg) {
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'hello') {
      state.games = msg.games || [];
      fillGames();
      return;
    }

    if (msg.type === 'room') {
      if (msg.you) {
        state.me.id = msg.you.id;
        state.me.role = msg.you.role;
        state.me.token = msg.you.token;
      }
      state.room = msg.room;
      saveSession();
      onRoom();
      return;
    }

    if (msg.type === 'event') {
      onEvent(msg.event, msg.data || {});
      return;
    }

    if (msg.type === 'error') {
      toast(msg.message);
      if (!state.room) clearSession();
      return;
    }

    if (msg.type === 'left') {
      clearSession();
      state.room = null;
      state.local = {};
      showEntry();
    }
  }

  /* ---------------- 入口表单 ---------------- */
  function fillGames() {
    var sel = $('game-select');
    var wanted = params.get('game') || (saved && saved.game) || '';
    if (!state.games.length) { sel.innerHTML = '<option value="">（没有可联机的游戏）</option>'; return; }
    sel.innerHTML = state.games.map(function (g) {
      return '<option value="' + esc(g.slug) + '">' + esc(g.title) + '（' + g.minPlayers + '–' + g.maxPlayers + ' 人）</option>';
    }).join('');
    if (wanted && state.games.some(function (g) { return g.slug === wanted; })) sel.value = wanted;
    fillCapacity();
    updateGameDesc();
  }

  function currentGame() {
    var slug = $('game-select').value;
    for (var i = 0; i < state.games.length; i++) if (state.games[i].slug === slug) return state.games[i];
    return null;
  }

  function fillCapacity() {
    var g = currentGame();
    var sel = $('cap-select');
    if (!g) { sel.innerHTML = ''; return; }
    var opts = [];
    for (var n = g.minPlayers; n <= g.maxPlayers; n++) {
      opts.push('<option value="' + n + '">' + n + ' 人' + (n === g.maxPlayers ? '（满员）' : '') + '</option>');
    }
    sel.innerHTML = opts.join('');
    sel.value = String(g.maxPlayers);
  }

  function updateGameDesc() {
    var g = currentGame();
    $('game-desc').textContent = g ? g.desc : '';
  }

  function showEntry() {
    $('view-room').hidden = true;
    $('view-entry').hidden = false;
    document.title = '联机对战 · 小游戏集';
  }

  function showRoomView() {
    $('view-entry').hidden = true;
    $('view-room').hidden = false;
  }

  /* ---------------- 渲染房间 ---------------- */
  function onRoom() {
    var room = state.room;
    if (!room) { showEntry(); return; }
    showRoomView();
    document.title = room.title + ' · 联机对战';

    $('room-code').textContent = room.code;
    $('room-game').textContent = room.title;
    $('room-desc').textContent = room.desc;
    var statusText;
    if (room.state === 'lobby') statusText = '等待开始 · ' + room.players.length + '/' + room.capacity + ' 人';
    else if (room.state === 'playing') statusText = room.totalRounds > 1 ? '进行中 · 第 ' + room.round + '/' + room.totalRounds + ' 轮' : '进行中';
    else statusText = '本局结束';
    $('room-status').textContent = statusText;

    var isHost = room.hostId === state.me.id && state.me.role === 'player';
    var connectedCount = room.players.filter(function (p) { return p.connected; }).length;
    var startBtn = $('start-btn');
    if (isHost && (room.state === 'lobby' || room.state === 'finished')) {
      startBtn.hidden = false;
      startBtn.disabled = connectedCount < room.minPlayers;
      if (room.state === 'lobby') {
        startBtn.textContent = connectedCount < room.minPlayers
          ? '还差 ' + (room.minPlayers - connectedCount) + ' 个人'
          : '开始游戏（' + connectedCount + ' 人）';
      } else {
        startBtn.textContent = connectedCount < room.minPlayers ? '等大家回来再开' : '再来一局';
      }
    } else {
      startBtn.hidden = true;
    }

    renderPlayers();
    renderStage();
  }

  function renderPlayers() {
    var room = state.room;
    var turnId = room.data && room.data.turnId;
    var sorted = room.players.slice().sort(function (a, b) {
      if (room.state === 'lobby') return 0;
      return (b.score - a.score) || (a.discs - b.discs);
    });
    $('player-count').textContent = room.players.length + '/' + room.capacity;
    $('player-list').innerHTML = sorted.map(function (p) {
      var cls = (p.id === turnId && room.state === 'playing' ? 'turn' : '') + (p.connected ? '' : ' off');
      var tags = '';
      if (p.id === state.me.id) tags += '<span class="pl-tag">你</span>';
      if (p.isHost) tags += '<span class="pl-tag">房主</span>';
      if (!p.connected) tags += '<span class="pl-off">掉线</span>';
      var score = room.state === 'lobby' ? '' : '<span class="pl-score">' + p.score + ' 分</span>';
      return '<li class="' + cls + '"><span class="pl-name">' + esc(p.name) + tags + '</span>' + score + '</li>';
    }).join('');

    var specs = room.spectators || [];
    $('spec-box').hidden = specs.length === 0;
    $('spec-list').innerHTML = specs.map(function (s) {
      return '<li class="' + (s.connected ? '' : 'off') + '"><span class="pl-name">' + esc(s.name) + (s.id === state.me.id ? '<span class="pl-tag">你</span>' : '') + '</span></li>';
    }).join('');
  }

  function renderStage() {
    var room = state.room;
    var waiting = $('waiting');
    var board = $('board');
    var result = $('result');

    if (room.state === 'lobby') {
      waiting.hidden = false;
      board.hidden = true;
      result.hidden = true;
      var isHost = room.hostId === state.me.id && state.me.role === 'player';
      var connectedCount = room.players.filter(function (p) { return p.connected; }).length;
      var html = '<strong>房间码：' + esc(room.code) + '</strong><br />';
      if (isHost) {
        html += '把房间码告诉伙伴，让他们在「加入房间」里输入；' + (connectedCount < room.minPlayers
          ? '至少 ' + room.minPlayers + ' 人（现在还差 ' + (room.minPlayers - connectedCount) + ' 个）就可以点右上角「开始游戏」。'
          : '已经可以点右上角「开始游戏」啦（当前 ' + connectedCount + ' 人，最多 ' + room.capacity + ' 人）。');
      } else if (state.me.role === 'spectator') {
        html += '你正在观战，等房主点开始（当前 ' + connectedCount + '/' + room.capacity + ' 人）。';
      } else {
        html += '已经进房间啦，等房主点开始（当前 ' + connectedCount + '/' + room.capacity + ' 人）。';
      }
      waiting.innerHTML = html;
      return;
    }

    if (room.state === 'playing') {
      waiting.hidden = true;
      result.hidden = true;
      board.hidden = false;
      var R = renderers[room.game];
      if (R) R.render(makeCtx());
      else board.innerHTML = '<p class="turn-line">这个游戏还没有联机画面…</p>';
      return;
    }

    // finished
    waiting.hidden = true;
    board.hidden = true;
    result.hidden = false;
    var ranking = room.ranking || [];
    var isHost2 = room.hostId === state.me.id && state.me.role === 'player';
    result.innerHTML =
      '<h2 class="result-title">' + esc(room.title) + ' · 本局结果</h2>' +
      '<ol class="rank-list">' + ranking.map(function (r) {
        return '<li class="r' + r.rank + '"><span class="rank-no">' + r.rank + '</span><span class="rank-name">' + esc(r.name) + (r.id === state.me.id ? '（你）' : '') + '</span><span class="rank-score">' + r.score + ' 分</span></li>';
      }).join('') + '</ol>' +
      '<p class="result-tip">' + (isHost2 ? '想继续玩就点右上角「再来一局」' : '等房主点「再来一局」，或者离开房间') + '</p>';
  }

  function makeCtx() {
    var room = state.room;
    var slug = room.game;
    var R = renderers[slug];
    if (!state.local[slug] || state.local[slug].gameId !== room.gameId) {
      state.local[slug] = R.init ? R.init(room) : { gameId: room.gameId };
    }
    var me = myPlayer() || { id: state.me.id, name: '', score: 0, found: [], progress: 0 };
    return {
      room: room,
      me: me,
      role: state.me.role,
      gameId: room.gameId,
      local: state.local[slug],
      board: $('board'),
      send: function (obj) {
        if (state.me.role !== 'player') return;
        obj.type = 'action';
        send(obj);
      },
      toast: toast,
      esc: esc,
      playerName: playerName
    };
  }

  function onEvent(name, data) {
    var room = state.room;
    if (!room) return;
    if (name === 'joined') { toast(data.name + ' 进来了'); return; }
    if (name === 'started') { toast('开始啦！'); return; }
    var R = renderers[room.game];
    if (R && R.onEvent) R.onEvent(makeCtx(), name, data);
  }

  /* ============================ 各游戏联机画面 ============================ */
  var renderers = {
    'memory-flip': {
      init: function (room) { return { gameId: room.gameId }; },
      render: function (c) {
        var d = c.room.data || {};
        var cards = d.cards || [];
        var myTurn = c.room.state === 'playing' && c.role === 'player' && d.turnId === c.me.id;
        var h = '<p class="turn-line">' + (myTurn ? '轮到你翻牌，点两张试试' : '等 ' + esc(playerName(d.turnId)) + ' 翻牌…') + '</p>';
        h += '<div class="mem-grid">' + cards.map(function (card) {
          var face = card.state !== 'down';
          var clickable = myTurn && card.state === 'down' && !d.locked;
          return '<button type="button" class="mem-card ' + card.state + '" data-i="' + card.i + '"' + (clickable ? '' : ' disabled') + '>' + (face ? card.sym : '?') + '</button>';
        }).join('') + '</div>';
        c.board.innerHTML = h;
        c.board.querySelectorAll('.mem-card').forEach(function (btn) {
          btn.addEventListener('click', function () {
            c.send({ action: 'flip', index: Number(btn.getAttribute('data-i')) });
          });
        });
      },
      onEvent: function (c, name, data) {
        if (name === 'match') toast(data.name + ' 配对成功 +1 分（现在 ' + data.score + ' 分）');
        else if (name === 'miss') toast(data.name + ' 没配上，换人～');
      }
    },

    'speed-math': {
      init: function (room) { return { gameId: room.gameId, answeredRound: 0 }; },
      render: function (c) {
        var d = c.room.data || {};
        if (!d.question) { c.board.innerHTML = '<p class="turn-line">等题目出来…</p>'; return; }
        var answered = c.local.answeredRound === c.room.round || c.role !== 'player' || !!(d.answers && d.answers[c.me.id]);
        var h = '<p class="turn-line">第 ' + c.room.round + ' / ' + c.room.totalRounds + ' 题 · 抢答有分，手快有，手慢也有 1 分</p>';
        h += '<div class="math-q">' + esc(d.question.text) + '</div><div class="math-opts">' + d.question.options.map(function (v, i) {
          return '<button type="button" class="math-opt" data-i="' + i + '"' + (answered ? ' disabled' : '') + '>' + esc(v) + '</button>';
        }).join('') + '</div>';
        c.board.innerHTML = h;
        c.board.querySelectorAll('.math-opt').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (c.local.answeredRound === c.room.round) return;
            c.local.answeredRound = c.room.round;
            c.send({ action: 'answer', index: Number(btn.getAttribute('data-i')) });
            c.board.querySelectorAll('.math-opt').forEach(function (b) { b.disabled = true; });
            toast('答案已提交，等其他人…');
          });
        });
      },
      onEvent: function (c, name, data) {
        if (name === 'question') { c.local.answeredRound = 0; toast('第 ' + data.round + ' 题来啦！'); }
        else if (name === 'answered') toast(data.correct ? data.name + ' 答对了，+' + data.points + ' 分' : data.name + ' 答错了');
        else if (name === 'round-end') toast('正确答案是 ' + data.answerText);
      }
    },

    'schulte-grid': {
      init: function (room) { return { gameId: room.gameId, next: 1, wrong: 0 }; },
      render: function (c) {
        var d = c.room.data || {};
        var serverNext = (c.me.progress || 0) + 1;
        if (serverNext > c.local.next) c.local.next = serverNext;
        var done = c.local.next - 1;
        var finished = (d.finishers || []).indexOf(c.me.id) !== -1;
        var h = '<p class="turn-line">' + (finished ? '你已经点完啦，等其他人…' : '按 1 → 25 的顺序点，已点到 ' + done + ' / 25') + '</p>';
        h += '<div class="schulte-grid">' + (d.grid || []).map(function (n) {
          var cls = n <= done ? 'done' : (n === c.local.wrong ? 'wrong' : '');
          var disabled = c.role !== 'player' || finished;
          return '<button type="button" class="schulte-cell ' + cls + '" data-n="' + n + '"' + (disabled ? ' disabled' : '') + '>' + n + '</button>';
        }).join('') + '</div>';
        c.board.innerHTML = h;
        c.board.querySelectorAll('.schulte-cell').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var n = Number(btn.getAttribute('data-n'));
            if (n === c.local.next) {
              c.local.next += 1;
              c.local.wrong = 0;
              c.send({ action: 'progress', n: n });
              renderers['schulte-grid'].render(c);
            } else {
              c.local.wrong = n;
              renderers['schulte-grid'].render(c);
              toast('不是 ' + c.local.next + ' 哦，再找找');
            }
          });
        });
      },
      onEvent: function (c, name, data) {
        if (name === 'finished-one') toast(data.name + ' 点完了全部 25 个！');
      }
    },

    'word-search': {
      init: function (room) { return { gameId: room.gameId, start: null }; },
      render: function (c) {
        var d = c.room.data || {};
        var rows = d.grid || [];
        var words = d.words || [];
        var myFound = (c.me && c.me.found) || [];
        var placement = d.placements || {};
        var mark = {};
        myFound.forEach(function (w) {
          var pl = placement[w];
          if (!pl) return;
          for (var k = 0; k < pl.len; k++) mark[(pl.r + pl.dr * k) + ',' + (pl.c + pl.dc * k)] = 1;
        });
        var h = '<p class="turn-line">点一个单词的首字母，再点末字母（只能横着或竖着），找齐 6 个就赢</p>';
        h += '<div class="ws-wrap"><div class="ws-grid">';
        rows.forEach(function (row, r) {
          for (var col = 0; col < row.length; col++) {
            var cls = (mark[r + ',' + col] ? ' found' : '') + (c.local.start && c.local.start.r === r && c.local.start.c === col ? ' start' : '');
            h += '<button type="button" class="ws-cell' + cls + '" data-r="' + r + '" data-c="' + col + '">' + row[col] + '</button>';
          }
        });
        h += '</div><ul class="ws-words">' + words.map(function (w) {
          var got = myFound.indexOf(w) !== -1;
          return '<li class="' + (got ? 'got' : '') + '">' + w + (got ? ' ✓' : '') + '</li>';
        }).join('') + '</ul></div>';
        c.board.innerHTML = h;
        c.board.querySelectorAll('.ws-cell').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (c.role !== 'player') return;
            var r = Number(btn.getAttribute('data-r'));
            var col = Number(btn.getAttribute('data-c'));
            if (!c.local.start) {
              c.local.start = { r: r, c: col };
              renderers['word-search'].render(c);
              return;
            }
            var s = c.local.start;
            c.local.start = null;
            var word = '';
            if (s.r === r) {
              var a = Math.min(s.c, col);
              var b = Math.max(s.c, col);
              word = rows[r].slice(a, b + 1);
            } else if (s.c === col) {
              var top = Math.min(s.r, r);
              var bottom = Math.max(s.r, r);
              for (var k = top; k <= bottom; k++) word += rows[k][col];
            } else {
              toast('只能横着或竖着连哦');
              renderers['word-search'].render(c);
              return;
            }
            if (words.indexOf(word) !== -1) {
              if (myFound.indexOf(word) !== -1) toast('这个单词已经找到过啦');
              else c.send({ action: 'found', word: word });
            } else {
              toast('这串不是要找的单词，再试试');
            }
            renderers['word-search'].render(c);
          });
        });
      },
      onEvent: function (c, name, data) {
        if (name === 'found') toast(data.name + ' 找到了 ' + data.word + '（' + data.score + ' 分）');
      }
    },

    'lights-out': {
      init: function (room) {
        return { gameId: room.gameId, grid: ((room.data || {}).grid || []).slice(), moves: 0, sent: false };
      },
      render: function (c) {
        var d = c.room.data || {};
        var size = d.size || 5;
        var grid = c.local.grid;
        var h = '<p class="turn-line">' + (c.local.sent ? '你已经解开啦，等结果…' : '点一盏灯会翻转它自己和上下左右；全部熄灭就赢（已点 ' + c.local.moves + ' 步）') + '</p>';
        h += '<div class="lo-grid" style="--lo-size:' + size + '">' + grid.map(function (v, i) {
          return '<button type="button" class="lo-cell ' + (v ? 'on' : 'off') + '" data-i="' + i + '"' + (c.role !== 'player' || c.local.sent ? ' disabled' : '') + '></button>';
        }).join('') + '</div>';
        c.board.innerHTML = h;
        c.board.querySelectorAll('.lo-cell').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (c.local.sent) return;
            var i = Number(btn.getAttribute('data-i'));
            toggleCross(c.local.grid, size, i);
            c.local.moves += 1;
            if (c.local.grid.every(function (v) { return !v; })) {
              c.local.sent = true;
              c.send({ action: 'solved', moves: c.local.moves });
            }
            renderers['lights-out'].render(c);
          });
        });
      },
      onEvent: function (c, name, data) {
        if (name === 'solved') toast(data.name + ' 用 ' + data.moves + ' 步全部熄灭，+' + data.score + ' 分');
      }
    },

    'connect-four': {
      init: function (room) { return { gameId: room.gameId }; },
      render: function (c) {
        var d = c.room.data || {};
        var cols = d.cols || 7;
        var rows = d.rows || 6;
        var seats = d.seats || [];
        var colors = d.colors || [];
        var myTurn = c.room.state === 'playing' && c.role === 'player' && d.turnId === c.me.id;
        var h = '<p class="turn-line">' + (myTurn ? '轮到你落子啦' : '等 ' + esc(playerName(d.turnId)) + ' 落子…') + '</p>';
        h += '<div class="c4-cols" style="--c4-cols:' + cols + '">' + Array.from({ length: cols }, function (_, col) {
          return '<button type="button" class="c4-drop" data-col="' + col + '"' + (myTurn ? '' : ' disabled') + '>▼</button>';
        }).join('') + '</div>';
        h += '<div class="c4-board" style="--c4-cols:' + cols + '">';
        for (var r = 0; r < rows; r++) {
          for (var col = 0; col < cols; col++) {
            var v = d.board[r * cols + col];
            var color = v ? colors[v - 1] : '';
            var last = d.lastMove && d.lastMove.row === r && d.lastMove.col === col ? ' last' : '';
            h += '<div class="c4-cell' + (v ? ' filled' : '') + last + '" data-col="' + col + '"' + (color ? ' style="--disc:' + color + '"' : '') + '></div>';
          }
        }
        h += '</div><div class="c4-legend">' + seats.map(function (id, i) {
          return '<span class="c4-tag"><i style="background:' + colors[i] + '"></i>' + esc(playerName(id)) + '</span>';
        }).join('') + '</div>';
        c.board.innerHTML = h;
        c.board.querySelectorAll('.c4-drop').forEach(function (btn) {
          btn.addEventListener('click', function () {
            c.send({ action: 'drop', col: Number(btn.getAttribute('data-col')) });
          });
        });
        if (myTurn) {
          c.board.querySelectorAll('.c4-cell').forEach(function (cell) {
            cell.addEventListener('click', function () {
              c.send({ action: 'drop', col: Number(cell.getAttribute('data-col')) });
            });
          });
        }
      },
      onEvent: function (c, name, data) {
        if (name === 'win') toast(data.name + ' 连成四子，获胜！');
        else if (name === 'draw') toast('棋盘满了，平局！');
      }
    }
  };

  function toggleCross(grid, size, index) {
    var r = Math.floor(index / size);
    var c = index % size;
    [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (pair) {
      var rr = r + pair[0];
      var cc = c + pair[1];
      if (rr >= 0 && rr < size && cc >= 0 && cc < size) {
        grid[rr * size + cc] = grid[rr * size + cc] ? 0 : 1;
      }
    });
  }

  /* ---------------- 事件绑定 ---------------- */
  $('game-select').addEventListener('change', function () { fillCapacity(); updateGameDesc(); });
  $('conn-banner').addEventListener('click', function () { connect(); });

  $('create-btn').addEventListener('click', function () {
    var g = currentGame();
    if (!g) { toast('没有可联机的游戏'); return; }
    send({
      type: 'create',
      game: g.slug,
      name: $('name-input').value,
      capacity: Number($('cap-select').value) || g.maxPlayers
    });
  });

  $('join-btn').addEventListener('click', function () {
    var code = $('code-input').value.trim().toUpperCase();
    if (!code) { toast('先填一下房间码'); return; }
    send({
      type: 'join',
      code: code,
      name: $('name-input').value,
      spectate: $('spectate-check').checked
    });
  });

  $('code-input').addEventListener('input', function () {
    this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });

  $('copy-btn').addEventListener('click', function () {
    if (!state.room) return;
    var text = state.room.code;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('房间码已复制：' + text); }, function () { toast('复制失败，手动记一下：' + text); });
    } else {
      toast('房间码：' + text);
    }
  });

  $('start-btn').addEventListener('click', function () {
    var room = state.room;
    if (!room) return;
    send({ type: room.state === 'finished' ? 'rematch' : 'start' });
  });

  $('leave-btn').addEventListener('click', function () {
    if (state.room) send({ type: 'leave' });
    else { clearSession(); showEntry(); }
  });

  /* ---------------- 初始化 ---------------- */
  if (saved && saved.name) $('name-input').value = saved.name;
  var roomParam = (params.get('room') || '').toUpperCase();
  if (roomParam) $('code-input').value = roomParam;

  showEntry();
  connect();
})();
