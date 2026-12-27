/**
 * 小游戏集 · 局域网联机服务（零依赖：Node 内置 http + 自实现 WebSocket）
 *
 * 启动：node server/lan-server.js   （或双击仓库根目录的 start-lan.bat）
 * 访问：http://<本机IP>:8080   （同 WiFi 下的手机 / 电脑打开这个地址）
 * 说明：同一份静态站点（聚合页 + 35 款单人游戏）由本服务托管，另加 /api/info 与 /ws 联机通道。
 *       GitHub Pages 上的静态站不受影响，仍为纯单人模式。
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { GAMES, resetScores } = require('./mp-games');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || readPortArg() || 8080);
const HOST = '0.0.0.0';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_NAME = 12;
const MAX_MSG = 16 * 1024;

function readPortArg() {
  const i = process.argv.indexOf('--port');
  return i !== -1 ? process.argv[i + 1] : null;
}

/* ============================ 静态文件 ============================ */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function sendJson(res, code, obj) {
  const body = Buffer.from(JSON.stringify(obj));
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(body);
}

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  const relative = path.relative(ROOT, file).split(path.sep).join('/');
  if (relative.startsWith('.git') || relative.startsWith('server/') || relative === 'server') { res.writeHead(403); res.end('Forbidden'); return; }
  fs.stat(file, (err, st) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404 Not Found'); return; }
    const target = st.isDirectory() ? path.join(file, 'index.html') : file;
    fs.readFile(target, (err2, buf) => {
      if (err2) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404 Not Found'); return; }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream',
        'Content-Length': buf.length,
        'Cache-Control': 'no-cache'
      });
      res.end(buf);
    });
  });
}

function lanAddresses() {
  const out = [];
  const nets = os.networkInterfaces();
  Object.keys(nets).forEach((name) => {
    (nets[name] || []).forEach((net) => {
      if (net.family === 'IPv4' && !net.internal) out.push(net.address);
    });
  });
  return out;
}

/* ============================ 房间管理 ============================ */
const rooms = new Map();
const clients = new Set();

function makeCode() {
  for (let attempt = 0; attempt < 500; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!rooms.has(code)) return code;
  }
  return 'R' + Date.now().toString(36).slice(-4).toUpperCase();
}

function newId(prefix) { return prefix + crypto.randomBytes(5).toString('hex'); }

function cleanName(name, fallback) {
  const s = String(name == null ? '' : name).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, MAX_NAME);
  return s || fallback;
}

function gameDef(room) { return GAMES[room.game]; }

function serializeRoom(room) {
  const def = gameDef(room);
  return {
    code: room.code,
    game: room.game,
    title: def.title,
    desc: def.desc,
    minPlayers: def.minPlayers,
    maxPlayers: def.maxPlayers,
    capacity: room.capacity,
    hostId: room.hostId,
    state: room.state,
    round: room.round || 0,
    totalRounds: room.totalRounds || 1,
    gameId: room.gameId || 0,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      connected: p.connected,
      isHost: p.id === room.hostId,
      found: p.found || [],
      progress: p.progress || 0,
      moves: p.moves || 0,
      solved: !!p.solved,
      discs: p.discs || 0
    })),
    spectators: room.spectators.map((s) => ({ id: s.id, name: s.name, connected: s.connected })),
    data: room.data || {},
    ranking: room.ranking || null
  };
}

function send(conn, obj) {
  if (!conn || !conn.socket || conn.socket.destroyed) return;
  sendFrame(conn.socket, 1, Buffer.from(JSON.stringify(obj)));
}

function broadcast(room, obj) {
  const payload = Buffer.from(JSON.stringify(obj));
  room.connections.forEach((conn) => {
    if (conn.socket && !conn.socket.destroyed) sendFrame(conn.socket, 1, payload);
  });
}

function broadcastRoom(room) {
  const snapshot = serializeRoom(room);
  const payload = Buffer.from(JSON.stringify({ type: 'room', room: snapshot }));
  room.connections.forEach((conn) => {
    if (conn.socket && !conn.socket.destroyed) sendFrame(conn.socket, 1, payload);
  });
}

const api = {
  emit(room, event, data) { broadcast(room, { type: 'event', event, data: data || {} }); },
  sync(room) { broadcastRoom(room); },
  connected(room) { return room.players.filter((p) => p.connected); },
  after(room, ms, fn) {
    const t = setTimeout(() => {
      room.timers = room.timers.filter((x) => x !== t);
      if (rooms.get(room.code) === room) fn();
    }, ms);
    room.timers.push(t);
  },
  clearTimers(room) {
    room.timers.forEach((t) => clearTimeout(t));
    room.timers = [];
  },
  finish(room, orderedIds) {
    if (room.state === 'finished') return;
    api.clearTimers(room);
    let order;
    if (Array.isArray(orderedIds) && orderedIds.length) {
      const map = {};
      room.players.forEach((p) => { map[p.id] = p; });
      order = orderedIds.map((id) => map[id]).filter(Boolean);
      room.players.forEach((p) => { if (order.indexOf(p) === -1) order.push(p); });
    } else {
      order = room.players.slice().sort((a, b) => (b.score - a.score) || (a.joinedAt - b.joinedAt));
    }
    room.ranking = order.map((p, i) => ({ rank: i + 1, id: p.id, name: p.name, score: p.score }));
    room.state = 'finished';
    broadcast(room, { type: 'event', event: 'finished', data: { ranking: room.ranking } });
    broadcastRoom(room);
  }
};

function deleteRoom(room) {
  api.clearTimers(room);
  rooms.delete(room.code);
  console.log(`[room] ${room.code} 已解散（${room.game}）`);
}

function leaveRoom(conn, reason) {
  const room = conn.room;
  if (!room) return;
  conn.room = null;
  room.connections.delete(conn);

  if (conn.role === 'spectator') {
    room.spectators = room.spectators.filter((s) => s.id !== conn.actorId);
    broadcastRoom(room);
  } else {
    const player = room.players.find((p) => p.id === conn.actorId);
    if (player) {
      const lobby = room.state === 'lobby';
      if (lobby) {
        room.players = room.players.filter((p) => p.id !== player.id);
      } else {
        player.connected = false;
      }
      if (room.hostId === player.id) {
        const next = room.players.find((p) => p.connected) || room.players[0];
        room.hostId = next ? next.id : null;
      }
      if (!lobby) {
        const def = gameDef(room);
        if (def.onLeave) { try { def.onLeave(room, player, api); } catch (e) { console.error(e); } }
        if (room.state === 'playing' && api.connected(room).length < 2) api.finish(room);
      }
      broadcastRoom(room);
    }
  }

  const anyConnected = room.players.some((p) => p.connected) || room.spectators.some((s) => s.connected);
  if (!anyConnected) deleteRoom(room);
}

function bindPlayer(room, conn, player) {
  conn.room = room;
  conn.role = 'player';
  conn.actorId = player.id;
  room.connections.add(conn);
}

function bindSpectator(room, conn, spectator) {
  conn.room = room;
  conn.role = 'spectator';
  conn.actorId = spectator.id;
  room.connections.add(conn);
}

function sendRoomState(conn) {
  const room = conn.room;
  if (!room) return;
  send(conn, { type: 'room', room: serializeRoom(room), you: { id: conn.actorId, role: conn.role, token: conn.token } });
}

/* ============================ 消息处理 ============================ */
function handleMessage(conn, raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch (e) { return; }
  if (!msg || typeof msg.type !== 'string') return;

  if (msg.type === 'ping') { send(conn, { type: 'pong', t: msg.t }); return; }

  if (msg.type === 'create') {
    if (conn.room) leaveRoom(conn, 'create');
    const def = GAMES[msg.game];
    if (!def) { send(conn, { type: 'error', message: '不支持联机的游戏' }); return; }
    const code = makeCode();
    const cap = Math.max(def.minPlayers, Math.min(def.maxPlayers, Number(msg.capacity) || def.maxPlayers));
    const host = { id: newId('p'), name: cleanName(msg.name, '房主'), score: 0, connected: true, token: newId('t'), joinedAt: Date.now() };
    const room = {
      code, game: msg.game, capacity: cap, hostId: host.id,
      players: [host], spectators: [], state: 'lobby', round: 0, totalRounds: 1, gameId: 0,
      data: {}, ranking: null, timers: [], connections: new Set()
    };
    rooms.set(code, room);
    conn.token = host.token;
    bindPlayer(room, conn, host);
    console.log(`[room] ${code} 创建（${msg.game}，房主 ${host.name}，容量 ${cap}）`);
    sendRoomState(conn);
    return;
  }

  if (msg.type === 'join') {
    if (conn.room) leaveRoom(conn, 'join');
    const code = String(msg.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) { send(conn, { type: 'error', message: '没有找到这个房间码，检查一下有没有输错' }); return; }
    const def = gameDef(room);

    // 断线重连：凭 token 找回原来的玩家 / 观战身份
    if (msg.token) {
      const oldPlayer = room.players.find((p) => p.token === msg.token);
      if (oldPlayer) {
        oldPlayer.connected = true;
        conn.token = oldPlayer.token;
        bindPlayer(room, conn, oldPlayer);
        if (!room.hostId) room.hostId = oldPlayer.id;
        sendRoomState(conn);
        broadcastRoom(room);
        return;
      }
      const oldSpec = room.spectators.find((s) => s.token === msg.token);
      if (oldSpec) {
        oldSpec.connected = true;
        conn.token = oldSpec.token;
        bindSpectator(room, conn, oldSpec);
        sendRoomState(conn);
        broadcastRoom(room);
        return;
      }
    }

    if (msg.spectate) {
      const spec = { id: newId('s'), name: cleanName(msg.name, '观众'), connected: true, token: newId('ts') };
      room.spectators.push(spec);
      conn.token = spec.token;
      bindSpectator(room, conn, spec);
      sendRoomState(conn);
      broadcastRoom(room);
      return;
    }

    if (room.state !== 'lobby') { send(conn, { type: 'error', message: '这局已经开始了，可以勾选「观战」进来围观' }); return; }
    if (room.players.length >= room.capacity) { send(conn, { type: 'error', message: `房间已满（${room.capacity} 人），可以勾选「观战」` }); return; }
    const player = { id: newId('p'), name: cleanName(msg.name, '玩家' + (room.players.length + 1)), score: 0, connected: true, token: newId('t'), joinedAt: Date.now() };
    room.players.push(player);
    conn.token = player.token;
    bindPlayer(room, conn, player);
    console.log(`[room] ${code} 加入 ${player.name}（${room.players.length}/${room.capacity}）`);
    broadcast(room, { type: 'event', event: 'joined', data: { name: player.name } });
    sendRoomState(conn);
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'leave') { leaveRoom(conn, 'leave'); send(conn, { type: 'left' }); return; }

  const room = conn.room;
  if (!room) { send(conn, { type: 'error', message: '你还没有进入房间' }); return; }

  if (msg.type === 'start' || msg.type === 'rematch') {
    const player = room.players.find((p) => p.id === conn.actorId);
    if (conn.role !== 'player' || !player) { send(conn, { type: 'error', message: '只有房间里的玩家能开始游戏' }); return; }
    if (room.hostId !== player.id) { send(conn, { type: 'error', message: '只有房主可以开始游戏' }); return; }
    if (room.state === 'playing') return;
    if (msg.type === 'rematch' && room.state !== 'finished') return;
    const connected = api.connected(room);
    if (connected.length < def(room).minPlayers) {
      send(conn, { type: 'error', message: `至少需要 ${def(room).minPlayers} 名在线玩家才能开始` });
      return;
    }
    startGame(room);
    return;
  }

  if (msg.type === 'action') {
    if (conn.role !== 'player') return;
    const player = room.players.find((p) => p.id === conn.actorId);
    if (!player) return;
    const def = gameDef(room);
    try { def.action(room, player, msg, api); } catch (e) { console.error('[action]', e); }
  }
}

function def(room) { return GAMES[room.game]; }

function startGame(room) {
  const def = gameDef(room);
  api.clearTimers(room);
  resetScores(room);
  room.players.forEach((p) => {
    p.progress = 0; p.finishedAt = 0; p.found = []; p.moves = 0; p.solved = false; p.discs = 0;
  });
  room.state = 'playing';
  room.gameId += 1;
  room.ranking = null;
  room.data = {};
  room.round = 0;
  room.totalRounds = 1;
  def.create(room, api);
  broadcast(room, { type: 'event', event: 'started', data: { gameId: room.gameId } });
  broadcastRoom(room);
  console.log(`[room] ${room.code} 开局（${room.game}，${api.connected(room).length} 人）`);
}

/* ============================ 极简 WebSocket 实现 ============================ */
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function sendFrame(socket, opcode, payload) {
  if (!socket || socket.destroyed) return;
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeUInt32BE(0, 2);
    header.writeUInt32BE(len, 6);
  }
  try { socket.write(Buffer.concat([header, payload])); } catch (e) { /* 连接已断，忽略 */ }
}

function parseFrames(state) {
  let buf = state.buf;
  while (buf.length >= 2) {
    const b0 = buf[0];
    const b1 = buf[1];
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f;
    let offset = 2;
    if (len === 126) {
      if (buf.length < 4) break;
      len = buf.readUInt16BE(2);
      offset = 4;
    } else if (len === 127) {
      if (buf.length < 10) break;
      const hi = buf.readUInt32BE(2);
      const lo = buf.readUInt32BE(6);
      len = hi * 4294967296 + lo;
      offset = 10;
    }
    if (len > MAX_MSG) { state.socket.destroy(); return; }
    let maskKey = null;
    if (masked) {
      if (buf.length < offset + 4) break;
      maskKey = buf.slice(offset, offset + 4);
      offset += 4;
    }
    if (buf.length < offset + len) break;
    const payload = Buffer.from(buf.slice(offset, offset + len));
    if (maskKey) for (let i = 0; i < payload.length; i++) payload[i] ^= maskKey[i % 4];
    buf = buf.slice(offset + len);
    state.buf = buf;

    if (opcode === 1) {
      try { handleMessage(state, payload.toString('utf8')); } catch (e) { console.error('[msg]', e); }
    } else if (opcode === 8) {
      try { state.socket.end(); } catch (e) {}
      return;
    } else if (opcode === 9) {
      sendFrame(state.socket, 10, payload);
    }
  }
  state.buf = buf;
}

function handleUpgrade(req, socket) {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + accept + '\r\n\r\n'
  );
  socket.setNoDelay(true);
  const conn = { id: newId('c'), socket, room: null, role: null, actorId: null, token: null, buf: Buffer.alloc(0), gone: false };
  clients.add(conn);
  const onGone = () => {
    if (conn.gone) return;
    conn.gone = true;
    clients.delete(conn);
    if (conn.room) leaveRoom(conn, 'disconnect');
  };
  socket.on('data', (chunk) => { conn.buf = Buffer.concat([conn.buf, chunk]); parseFrames(conn); });
  socket.on('end', onGone);
  socket.on('close', onGone);
  socket.on('error', () => { onGone(); try { socket.destroy(); } catch (e) {} });
  send(conn, { type: 'hello', version: 1, games: Object.keys(GAMES).map((slug) => ({ slug, title: GAMES[slug].title, minPlayers: GAMES[slug].minPlayers, maxPlayers: GAMES[slug].maxPlayers })) });
}

/* ============================ HTTP 入口 ============================ */
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/info') {
    sendJson(res, 200, {
      name: 'mini-game-hub-lan',
      port: PORT,
      addresses: lanAddresses(),
      games: Object.keys(GAMES).map((slug) => ({
        slug,
        title: GAMES[slug].title,
        minPlayers: GAMES[slug].minPlayers,
        maxPlayers: GAMES[slug].maxPlayers,
        desc: GAMES[slug].desc
      }))
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
  serveStatic(req, res, url.pathname);
});

server.on('upgrade', (req, socket) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname !== '/ws') { socket.destroy(); return; }
  handleUpgrade(req, socket);
});

server.listen(PORT, HOST, () => {
  const ips = lanAddresses();
  console.log('');
  console.log('  小游戏集 · 局域网联机服务已启动');
  console.log('  ------------------------------------------------');
  console.log(`  本机访问：  http://localhost:${PORT}/`);
  ips.forEach((ip) => console.log(`  局域网访问：http://${ip}:${PORT}/`));
  console.log('  ------------------------------------------------');
  console.log('  支持联机的游戏：');
  Object.keys(GAMES).forEach((slug) => {
    const g = GAMES[slug];
    console.log(`   - ${g.title}（${slug}）  ${g.minPlayers}-${g.maxPlayers} 人`);
  });
  console.log('  按 Ctrl+C 停止服务。');
  console.log('');
});

setInterval(() => {
  clients.forEach((conn) => {
    if (conn.socket && !conn.socket.destroyed) sendFrame(conn.socket, 9, Buffer.alloc(0));
  });
}, 25000);
