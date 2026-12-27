/**
 * 局域网联机：各游戏的服务端规则（权威状态机，2–8 人泛化，不写死双人）。
 * 每个游戏模块实现：
 *   title / minPlayers / maxPlayers / desc
 *   create(room, api)                  开局初始化 room.data 与玩家字段
 *   action(room, player, msg, api)     处理玩家动作
 *   onLeave(room, player, api)         玩家掉线 / 离开时的兜底（可选）
 * api 由 lan-server.js 提供：emit / sync / finish / after / clearTimers / connected
 */
'use strict';

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function nextConnected(room, afterId) {
  const list = room.players;
  const n = list.length;
  const start = list.findIndex((p) => p.id === afterId);
  for (let k = 1; k <= n; k++) {
    const p = list[(start + k + n) % n];
    if (p && p.connected) return p.id;
  }
  return afterId;
}

function resetScores(room) {
  room.players.forEach((p) => { p.score = 0; });
}

const GAMES = {
  /* ---------------- 记忆翻牌：轮流翻牌配对，2–8 人 ---------------- */
  'memory-flip': {
    title: '记忆翻牌',
    minPlayers: 2,
    maxPlayers: 8,
    desc: '轮流翻两张牌，配对成功得 1 分并继续翻，配对数最多的人赢。',
    create(room, api) {
      const syms = ['🍎', '🍌', '🍇', '🍓', '🍑', '🍉', '🍍', '🥝'];
      const deck = shuffle(syms.concat(syms)).map((sym, i) => ({ i, sym, state: 'down' }));
      room.data = {
        cards: deck,
        turnId: room.players[0].id,
        picked: [],
        locked: false
      };
      room.totalRounds = 1;
      room.round = 1;
    },
    action(room, player, msg, api) {
      const d = room.data;
      if (room.state !== 'playing' || d.locked || player.id !== d.turnId) return;
      if (msg.action !== 'flip') return;
      const idx = Number(msg.index);
      const card = d.cards[idx];
      if (!card || card.state !== 'down' || d.picked.indexOf(idx) !== -1) return;

      card.state = 'up';
      d.picked.push(idx);
      api.emit(room, 'flip', { index: idx, by: player.id, name: player.name });

      if (d.picked.length < 2) { api.sync(room); return; }

      const [a, b] = d.picked;
      d.locked = true;
      if (d.cards[a].sym === d.cards[b].sym) {
        d.cards[a].state = 'matched';
        d.cards[b].state = 'matched';
        player.score += 1;
        d.picked = [];
        d.locked = false;
        api.emit(room, 'match', { by: player.id, name: player.name, score: player.score, cards: [a, b] });
        if (d.cards.every((c) => c.state === 'matched')) {
          api.finish(room);
          return;
        }
        api.sync(room);
      } else {
        api.emit(room, 'miss', { by: player.id, name: player.name, cards: [a, b] });
        api.sync(room);
        api.after(room, 1100, () => {
          d.cards[a].state = 'down';
          d.cards[b].state = 'down';
          d.picked = [];
          d.locked = false;
          d.turnId = nextConnected(room, d.turnId);
          api.emit(room, 'turn', { turnId: d.turnId });
          api.sync(room);
        });
      }
    },
    onLeave(room, player, api) {
      const d = room.data;
      if (room.state === 'playing' && d.turnId === player.id && !d.locked) {
        d.turnId = nextConnected(room, d.turnId);
        api.sync(room);
      }
    }
  },

  /* ---------------- 极速心算：同题竞速抢答，2–8 人 ---------------- */
  'speed-math': {
    title: '极速心算',
    minPlayers: 2,
    maxPlayers: 8,
    desc: '共 8 道题，所有人同时作答；每题第 1 名答对得 3 分，第 2 名 2 分，之后答对 1 分。',
    create(room, api) {
      room.totalRounds = 8;
      room.round = 0;
      room.data = { question: null, answers: {}, correctCount: 0, deadline: 0 };
      api.after(room, 600, () => beginRound(room, api, 1));
    },
    action(room, player, msg, api) {
      if (room.state !== 'playing' || msg.action !== 'answer') return;
      const d = room.data;
      if (!d.question || d.answers[player.id]) return;
      const idx = Number(msg.index);
      if (!(idx >= 0 && idx < d.question.options.length)) return;
      const correct = idx === d.question.answer;
      d.answers[player.id] = { index: idx, correct };
      let points = 0;
      if (correct) {
        points = [3, 2, 1][d.correctCount] || 1;
        d.correctCount += 1;
        player.score += points;
      }
      api.emit(room, 'answered', { by: player.id, name: player.name, correct, points, round: room.round });
      api.sync(room);
      const connected = api.connected(room);
      if (connected.every((p) => d.answers[p.id])) {
        endRound(room, api);
      }
    },
    onLeave(room, player, api) {
      if (room.state === 'playing') {
        const connected = api.connected(room);
        if (connected.length && connected.every((p) => room.data.answers[p.id])) endRound(room, api);
      }
    }
  },

  /* ---------------- 数字方格（舒尔特）：同盘竞速，2–8 人 ---------------- */
  'schulte-grid': {
    title: '数字方格',
    minPlayers: 2,
    maxPlayers: 8,
    desc: '5×5 打乱的 1–25，按顺序点完，最先点完的人获胜。',
    create(room, api) {
      room.totalRounds = 1;
      room.round = 1;
      room.data = { size: 5, grid: shuffle(Array.from({ length: 25 }, (_, i) => i + 1)), finishers: [] };
      room.players.forEach((p) => { p.progress = 0; p.finishedAt = 0; });
      api.after(room, 120000, () => { if (room.state === 'playing') api.finish(room, finishOrder(room)); });
    },
    action(room, player, msg, api) {
      if (room.state !== 'playing' || msg.action !== 'progress') return;
      const n = Number(msg.n);
      if (n !== player.progress + 1) return;
      player.progress = n;
      if (n === 25) {
        player.finishedAt = Date.now();
        player.score = 25;
        room.data.finishers.push(player.id);
        api.emit(room, 'finished-one', { by: player.id, name: player.name });
        api.finish(room, finishOrder(room));
        return;
      }
      api.sync(room);
    },
    onLeave(room, player, api) {
      if (room.state === 'playing' && api.connected(room).length < 2) api.finish(room, finishOrder(room));
    }
  },

  /* ---------------- 单词寻宝：同盘找词竞速，2–8 人 ---------------- */
  'word-search': {
    title: '单词寻宝',
    minPlayers: 2,
    maxPlayers: 8,
    desc: '同一张 8×8 字母盘里找 6 个单词，找得最快、最多的人赢。',
    create(room, api) {
      room.totalRounds = 1;
      room.round = 1;
      const built = buildWordGrid();
      room.data = { size: 8, grid: built.rows, words: built.words, placements: built.placements };
      room.players.forEach((p) => { p.found = []; });
      api.after(room, 120000, () => { if (room.state === 'playing') api.finish(room, wordOrder(room)); });
    },
    action(room, player, msg, api) {
      if (room.state !== 'playing' || msg.action !== 'found') return;
      const word = String(msg.word || '').toUpperCase();
      const d = room.data;
      if (d.words.indexOf(word) === -1 || player.found.indexOf(word) !== -1) return;
      player.found.push(word);
      player.score += 10;
      api.emit(room, 'found', { by: player.id, name: player.name, word, score: player.score });
      if (player.found.length === d.words.length) {
        api.finish(room, wordOrder(room));
        return;
      }
      api.sync(room);
    },
    onLeave(room, player, api) {
      if (room.state === 'playing' && api.connected(room).length < 2) api.finish(room, wordOrder(room));
    }
  },

  /* ---------------- 熄灯挑战：同盘解谜竞速，2–8 人 ---------------- */
  'lights-out': {
    title: '熄灯挑战',
    minPlayers: 2,
    maxPlayers: 8,
    desc: '同一张 5×5 灯盘，点灯会翻转自己和上下左右；最先全部熄灭的人获胜，步数越少分越高。',
    create(room, api) {
      room.totalRounds = 1;
      room.round = 1;
      const size = 5;
      const grid = new Array(size * size).fill(1);
      for (let k = 0; k < 14; k++) toggleCross(grid, size, Math.floor(Math.random() * size * size));
      room.data = { size, grid, solvers: [] };
      room.players.forEach((p) => { p.moves = 0; p.solved = false; });
      api.after(room, 150000, () => { if (room.state === 'playing') api.finish(room, lightOrder(room)); });
    },
    action(room, player, msg, api) {
      if (room.state !== 'playing' || msg.action !== 'solved') return;
      if (player.solved) return;
      const moves = Math.max(1, Number(msg.moves) || 1);
      player.moves = moves;
      player.solved = true;
      player.score = Math.max(10, 100 - moves * 2);
      room.data.solvers.push(player.id);
      api.emit(room, 'solved', { by: player.id, name: player.name, moves, score: player.score });
      api.finish(room, lightOrder(room));
    },
    onLeave(room, player, api) {
      if (room.state === 'playing' && api.connected(room).length < 2) api.finish(room, lightOrder(room));
    }
  },

  /* ---------------- 四子棋·多人版：2–4 人轮流落子 ---------------- */
  'connect-four': {
    title: '四子棋（多人版）',
    minPlayers: 2,
    maxPlayers: 4,
    desc: '2–4 人各执一色轮流落子，先把自己 4 枚棋子连成一线的人获胜。',
    create(room, api) {
      const cols = 7;
      const rows = 6;
      room.totalRounds = 1;
      room.round = 1;
      room.data = {
        cols, rows,
        board: new Array(cols * rows).fill(0),
        seats: room.players.map((p) => p.id),
        colors: ['#e05252', '#f0b429', '#3b82f6', '#2f9e44'],
        turnId: room.players[0].id,
        lastMove: null,
        winnerId: null
      };
      room.players.forEach((p) => { p.discs = 0; });
    },
    action(room, player, msg, api) {
      const d = room.data;
      if (room.state !== 'playing' || msg.action !== 'drop' || d.turnId !== player.id || d.winnerId) return;
      const col = Number(msg.col);
      if (!(col >= 0 && col < d.cols)) return;
      const seat = d.seats.indexOf(player.id);
      if (seat === -1) return;
      let row = -1;
      for (let r = d.rows - 1; r >= 0; r--) {
        if (!d.board[r * d.cols + col]) { row = r; break; }
      }
      if (row === -1) return;
      const mark = seat + 1;
      d.board[row * d.cols + col] = mark;
      d.lastMove = { row, col, by: player.id };
      player.discs += 1;
      api.emit(room, 'drop', { by: player.id, name: player.name, row, col });

      if (hasFour(d.board, d.cols, d.rows, row, col, mark)) {
        d.winnerId = player.id;
        player.score = 10;
        api.emit(room, 'win', { by: player.id, name: player.name });
        api.finish(room, fourOrder(room));
        return;
      }
      if (d.board.every((v) => v !== 0)) {
        api.emit(room, 'draw', {});
        api.finish(room, fourOrder(room));
        return;
      }
      d.turnId = nextConnected(room, d.turnId);
      api.sync(room);
    },
    onLeave(room, player, api) {
      const d = room.data;
      if (room.state !== 'playing') return;
      if (api.connected(room).length < 2) { api.finish(room, fourOrder(room)); return; }
      if (d.turnId === player.id) {
        d.turnId = nextConnected(room, d.turnId);
        api.sync(room);
      }
    }
  }
};

/* ---------------- speed-math 内部函数 ---------------- */
function makeQuestion() {
  const ops = ['+', '−', '×'];
  const op = pick(ops);
  let a, b, ans;
  if (op === '×') {
    a = 2 + Math.floor(Math.random() * 8);
    b = 2 + Math.floor(Math.random() * 8);
    ans = a * b;
  } else if (op === '+') {
    a = 12 + Math.floor(Math.random() * 78);
    b = 8 + Math.floor(Math.random() * 80);
    ans = a + b;
  } else {
    a = 30 + Math.floor(Math.random() * 70);
    b = 5 + Math.floor(Math.random() * (a - 6));
    ans = a - b;
  }
  const set = new Set([ans]);
  while (set.size < 4) {
    const delta = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * Math.max(6, Math.round(ans * 0.2))));
    const v = ans + delta;
    if (v > 0) set.add(v);
  }
  const options = shuffle(Array.from(set));
  return { text: `${a} ${op} ${b} = ?`, options, answer: options.indexOf(ans) };
}

function beginRound(room, api, n) {
  if (room.state !== 'playing') return;
  room.round = n;
  room.data = { question: makeQuestion(), answers: {}, correctCount: 0, deadline: Date.now() + 10000 };
  api.emit(room, 'question', { round: n, totalRounds: room.totalRounds, question: { text: room.data.question.text, options: room.data.question.options } });
  api.sync(room);
  api.after(room, 10000, () => {
    if (room.state === 'playing' && room.round === n) endRound(room, api);
  });
}

function endRound(room, api) {
  if (room.state !== 'playing') return;
  const round = room.round;
  const answer = room.data.question ? room.data.question.answer : -1;
  const options = room.data.question ? room.data.question.options : [];
  api.emit(room, 'round-end', { round, answer, answerText: options[answer] });
  if (round >= room.totalRounds) {
    api.after(room, 1200, () => { if (room.state === 'playing') api.finish(room); });
    return;
  }
  api.after(room, 1500, () => beginRound(room, api, round + 1));
}

/* ---------------- word-search 内部函数 ---------------- */
function buildWordGrid() {
  const size = 8;
  const bank = ['CAT', 'DOG', 'SUN', 'MAP', 'BOOK', 'FISH', 'STAR', 'TREE', 'MOON', 'RAIN', 'BIRD', 'CAKE', 'LION', 'SHIP', 'GOLD', 'WIND'];
  const words = shuffle(bank).slice(0, 6);
  const grid = Array.from({ length: size }, () => new Array(size).fill(''));
  const placements = {};
  words.forEach((word) => {
    for (let attempt = 0; attempt < 200; attempt++) {
      const dir = Math.random() < 0.5 ? 'h' : 'v';
      const dr = dir === 'v' ? 1 : 0;
      const dc = dir === 'h' ? 1 : 0;
      const r = Math.floor(Math.random() * (size - dr * (word.length - 1)));
      const c = Math.floor(Math.random() * (size - dc * (word.length - 1)));
      let ok = true;
      for (let k = 0; k < word.length; k++) {
        const cur = grid[r + dr * k][c + dc * k];
        if (cur && cur !== word[k]) { ok = false; break; }
      }
      if (!ok) continue;
      for (let k = 0; k < word.length; k++) grid[r + dr * k][c + dc * k] = word[k];
      placements[word] = { r, c, dr, dc, len: word.length };
      break;
    }
  });
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const rows = grid.map((row) => row.map((ch) => ch || letters[Math.floor(Math.random() * letters.length)]).join(''));
  return { rows, words, placements };
}

/* ---------------- lights-out 内部函数 ---------------- */
function toggleCross(grid, size, index) {
  const r = Math.floor(index / size);
  const c = index % size;
  [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
    const rr = r + dr;
    const cc = c + dc;
    if (rr >= 0 && rr < size && cc >= 0 && cc < size) grid[rr * size + cc] = grid[rr * size + cc] ? 0 : 1;
  });
}

/* ---------------- connect-four 内部函数 ---------------- */
function hasFour(board, cols, rows, row, col, mark) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  return dirs.some(([dr, dc]) => {
    let count = 1;
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < rows && c >= 0 && c < cols && board[r * cols + c] === mark) {
        count += 1;
        r += dr * sign;
        c += dc * sign;
      }
    }
    return count >= 4;
  });
}

/* ---------------- 结算排序 ---------------- */
function finishOrder(room) {
  return room.players.slice().sort((a, b) => {
    if (!!a.finishedAt !== !!b.finishedAt) return a.finishedAt ? -1 : 1;
    if (a.finishedAt && b.finishedAt && a.finishedAt !== b.finishedAt) return a.finishedAt - b.finishedAt;
    if (b.progress !== a.progress) return (b.progress || 0) - (a.progress || 0);
    return a.joinedAt - b.joinedAt;
  }).map((p) => p.id);
}

function wordOrder(room) {
  return room.players.slice().sort((a, b) => {
    if (b.found.length !== a.found.length) return b.found.length - a.found.length;
    return a.joinedAt - b.joinedAt;
  }).map((p) => p.id);
}

function lightOrder(room) {
  return room.players.slice().sort((a, b) => {
    if (!!a.solved !== !!b.solved) return a.solved ? -1 : 1;
    if (a.solved && b.solved && a.moves !== b.moves) return a.moves - b.moves;
    return a.joinedAt - b.joinedAt;
  }).map((p) => p.id);
}

function fourOrder(room) {
  return room.players.slice().sort((a, b) => {
    const aw = room.data.winnerId === a.id ? 1 : 0;
    const bw = room.data.winnerId === b.id ? 1 : 0;
    if (aw !== bw) return bw - aw;
    if (b.discs !== a.discs) return b.discs - a.discs;
    return a.joinedAt - b.joinedAt;
  }).map((p) => p.id);
}

module.exports = { GAMES, resetScores };
