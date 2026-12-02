import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';

const root = fileURLToPath(new URL('.', import.meta.url));
const dist = resolve(root, 'dist');
const port = Number(process.env.PORT ?? 3001);
const configuredMaxPlayers = Number(process.env.MAX_PLAYERS ?? 100);
const maxPlayers = Number.isFinite(configuredMaxPlayers) ? Math.max(1, Math.min(100, Math.floor(configuredMaxPlayers))) : 100;
const playerSyncRadius = Math.max(80, Math.min(240, Number(process.env.PLAYER_SYNC_RADIUS ?? 170)));
const maxVoicePeers = 8;
const minimumMoveIntervalMs = 100;
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '').split(',').map((origin) => origin.trim()).filter(Boolean);
const mimeTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };

const httpServer = createServer((request, response) => {
  if (request.url === '/health') { response.writeHead(200, { 'content-type': 'application/json' }); response.end(JSON.stringify({ ok: true, players: io.engine.clientsCount })); return; }
  if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405); response.end(); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname); } catch { response.writeHead(400); response.end(); return; }
  const requested = resolve(dist, `.${pathname}`);
  const safeRoot = `${dist}${sep}`;
  if (pathname.startsWith('/models/') && (!requested.startsWith(safeRoot) || !existsSync(requested))) { response.writeHead(404, { 'content-type': 'application/octet-stream' }); response.end(); return; }
  const file = requested.startsWith(safeRoot) && existsSync(requested) && statSync(requested).isFile() ? requested : resolve(dist, 'index.html');
  if (!existsSync(file)) { response.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' }); response.end('Build not found. Run npm run build first.'); return; }
  response.writeHead(200, { 'content-type': mimeTypes[extname(file).toLowerCase()] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': extname(file) === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' });
  if (request.method === 'HEAD') { response.end(); return; }
  createReadStream(file).pipe(response);
});

const io = new Server(httpServer, {
  cors: { origin: allowedOrigins.length ? allowedOrigins : ['http://localhost:5173', 'http://127.0.0.1:5173', `http://localhost:${port}`], methods: ['GET', 'POST'] },
  pingInterval: 25000,
  pingTimeout: 20000,
  maxHttpBufferSize: 64 * 1024,
});

const rooms = new Map();
const roomId = 'aurora';
let sharedQuests = null;
let sharedMission = { missionPhase: 'available', enemiesRemaining: 0 };
const questIds = ['contracts', 'witness', 'patrol', 'chase', 'disguise', 'stadium', 'mansion'];
function validQuests(payload) {
  if (!payload || !Array.isArray(payload.quests) || payload.quests.length > questIds.length) return null;
  const ids = new Set(questIds);
  const quests = payload.quests.filter((quest) => quest && ids.has(quest.id) && ['available', 'active', 'complete'].includes(quest.status) && Number.isInteger(quest.progress) && quest.progress >= 0 && quest.progress <= 5).map(({ id, status, progress }) => ({ id, status, progress }));
  if (quests.length !== questIds.length) return null;
  return { quests, trackedQuestId: ids.has(payload.trackedQuestId) ? payload.trackedQuestId : null };
}
function safeName(value) { return String(value ?? 'Investigador').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 24) || 'Investigador'; }
function safeRole(value) { return ['police', 'civilian', 'criminal'].includes(value) ? value : 'civilian'; }
function safeMode(value) { return value === 'battle-royale' ? 'battle-royale' : 'city'; }
function safeArea(value) { return ['home', 'club', 'shop'].includes(value) ? value : 'city'; }
function safePose(value) {
  if (!value || ![value.x, value.z, value.yaw].every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  return { x: Math.max(-240, Math.min(240, value.x)), z: Math.max(-130, Math.min(130, value.z)), yaw: Math.atan2(Math.sin(value.yaw), Math.cos(value.yaw)), walking: Boolean(value.walking), sprinting: Boolean(value.sprinting), driving: Boolean(value.driving), area: safeArea(value.area), updatedAt: Date.now() };
}
function isNearby(first, second) {
  return first.ready && second.ready && first.mode === second.mode && first.area === second.area && Math.hypot(first.x - second.x, first.z - second.z) <= playerSyncRadius;
}
function syncNearbyPlayers(socket, player) {
  const visibleNow = new Set();
  for (const other of rooms.values()) {
    if (other.id === player.id || !other.ready) continue;
    const otherSocket = io.sockets.sockets.get(other.id);
    const visible = Boolean(otherSocket && isNearby(player, other));
    const wasVisible = socket.data.visiblePlayers.has(other.id);
    const otherSawPlayer = Boolean(otherSocket?.data.visiblePlayers.has(player.id));
    if (visible && otherSocket) {
      visibleNow.add(other.id);
      socket.data.visiblePlayers.add(other.id);
      otherSocket.data.visiblePlayers.add(player.id);
      if (!wasVisible) socket.emit('player:join', other);
      if (!otherSawPlayer) otherSocket.emit('player:join', player);
      otherSocket.volatile.emit('player:move', player);
    } else {
      if (wasVisible) { socket.data.visiblePlayers.delete(other.id); socket.emit('player:hide', { id: other.id }); }
      if (otherSawPlayer && otherSocket) { otherSocket.data.visiblePlayers.delete(player.id); otherSocket.emit('player:hide', { id: player.id }); }
    }
  }
  for (const id of socket.data.visiblePlayers) if (!visibleNow.has(id)) socket.emit('player:hide', { id });
  socket.data.visiblePlayers = visibleNow;
}
function refreshVoiceProximity(socket, player) {
  if (Date.now() - socket.data.lastVoiceRefresh < 900) return;
  socket.data.lastVoiceRefresh = Date.now();
  for (const id of socket.data.voicePeerIds) {
    const peer = rooms.get(id);
    if (peer && peer.ready && peer.mode === player.mode && peer.area === player.area && Math.hypot(peer.x - player.x, peer.z - player.z) <= 40) continue;
    socket.data.voicePeerIds.delete(id);
    const peerSocket = io.sockets.sockets.get(id);
    peerSocket?.data.voicePeerIds.delete(socket.id);
    socket.emit('voice:peer-left', { id });
    peerSocket?.emit('voice:peer-left', { id: socket.id });
  }
  const candidates = Array.from(rooms.values())
    .filter((entry) => entry.id !== socket.id && entry.ready && entry.mode === player.mode && entry.area === player.area && Math.hypot(entry.x - player.x, entry.z - player.z) <= 32)
    .sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
  for (const entry of candidates) {
    if (socket.data.voicePeerIds.size >= maxVoicePeers) break;
    const peerSocket = io.sockets.sockets.get(entry.id);
    if (!peerSocket || !socket.data.voiceEnabled || !peerSocket.data.voiceEnabled || peerSocket.data.voicePeerIds.size >= maxVoicePeers || peerSocket.data.voicePeerIds.has(socket.id)) continue;
    socket.data.voicePeerIds.add(entry.id); peerSocket.data.voicePeerIds.add(socket.id);
    socket.emit('voice:peer-joined', { id: entry.id, name: entry.name });
    peerSocket.emit('voice:peer-joined', { id: socket.id, name: player.name });
  }
}
function broadcastBattleRoyaleCount() {
  const alive = Array.from(rooms.values()).filter((player) => player.ready && player.mode === 'battle-royale' && player.alive).length;
  io.to(roomId).emit('br:count', { alive });
}

io.on('connection', (socket) => {
  if (io.of('/').sockets.size > maxPlayers) { socket.emit('server:full'); socket.disconnect(true); return; }
  socket.data.lastMove = 0;
  socket.data.room = roomId;
  socket.data.visiblePlayers = new Set();
  socket.data.voicePeerIds = new Set();
  socket.data.voiceEnabled = false;
  socket.join(roomId);
  const player = { id: socket.id, name: 'Investigador', role: 'civilian', mode: 'battle-royale', health: 100, alive: false, ready: false, x: 5, z: 5, yaw: 0, walking: false, sprinting: false, driving: false };
  rooms.set(socket.id, player);

  socket.on('room:join', (payload = {}) => {
    player.name = safeName(payload.name);
    player.role = safeRole(payload.role);
    player.mode = safeMode(payload.mode);
    player.health = 100; player.alive = false; player.ready = false;
    socket.data.visiblePlayers.clear();
    socket.emit('room:players', Array.from(rooms.values()).filter((entry) => entry.id !== socket.id && isNearby(player, entry)));
    io.to(roomId).emit('room:count', { count: rooms.size, limit: maxPlayers });
    if (sharedQuests) socket.emit('room:quests', sharedQuests);
    socket.emit('room:mission', sharedMission);
    socket.emit('room:joined');
  });

  socket.on('player:ready', (payload = {}) => {
    if (player.ready) return;
    const pose = safePose(payload);
    if (pose) Object.assign(player, pose);
    player.ready = true; player.alive = true; player.health = 100;
    syncNearbyPlayers(socket, player);
    socket.emit('room:players', Array.from(rooms.values()).filter((entry) => entry.id !== socket.id && isNearby(player, entry)));
    if (player.mode === 'battle-royale') broadcastBattleRoyaleCount();
  });

  socket.on('quests:update', (payload) => {
    const quests = validQuests(payload);
    if (!quests) return;
    sharedQuests = quests;
    socket.to(roomId).emit('quests:sync', quests);
  });

  socket.on('mission:update', (payload = {}) => {
    const phases = ['available', 'evidence', 'shootout', 'complete'];
    if (!phases.includes(payload.missionPhase) || !Number.isInteger(payload.enemiesRemaining) || payload.enemiesRemaining < 0 || payload.enemiesRemaining > 4) return;
    sharedMission = { missionPhase: payload.missionPhase, enemiesRemaining: payload.enemiesRemaining };
    socket.to(roomId).emit('mission:sync', sharedMission);
  });

  socket.on('player:move', (payload) => {
    const now = Date.now();
    if (!player.ready || now - socket.data.lastMove < minimumMoveIntervalMs) return;
    const pose = safePose(payload);
    if (!pose) return;
    socket.data.lastMove = now;
    Object.assign(player, pose);
    syncNearbyPlayers(socket, player);
    refreshVoiceProximity(socket, player);
  });

  socket.on('player:damage', (payload = {}) => {
    const now = Date.now();
    if (now - (socket.data.lastPlayerDamage ?? 0) < 110) return;
    const target = typeof payload.targetId === 'string' ? rooms.get(payload.targetId) : null;
    if (!player.ready || !target || !target.ready || target.id === player.id || player.mode !== 'battle-royale' || target.mode !== 'battle-royale' || !player.alive || !target.alive) return;
    if (Math.hypot(player.x - target.x, player.z - target.z) > 105) return;
    const damage = typeof payload.damage === 'number' && Number.isFinite(payload.damage) ? Math.max(1, Math.min(35, payload.damage)) : 0;
    if (!damage) return;
    socket.data.lastPlayerDamage = now;
    target.health = Math.max(0, target.health - damage);
    target.alive = target.health > 0;
    io.to(roomId).emit('player:health', { id: target.id, health: target.health, alive: target.alive });
    if (!target.alive) {
      const active = Array.from(rooms.values()).filter((entry) => entry.ready && entry.mode === 'battle-royale');
      const remaining = active.filter((entry) => entry.alive);
      io.to(roomId).emit('player:eliminated', { id: target.id, name: target.name, remaining: remaining.length });
      broadcastBattleRoyaleCount();
      if (active.length > 1 && remaining.length === 1) io.to(roomId).emit('br:winner', { id: remaining[0].id, name: remaining[0].name });
    }
  });

  socket.on('player:eliminate', () => {
    if (!player.ready || player.mode !== 'battle-royale' || !player.alive) return;
    player.health = 0; player.alive = false;
    io.to(roomId).emit('player:health', { id: player.id, health: 0, alive: false });
    const active = Array.from(rooms.values()).filter((entry) => entry.ready && entry.mode === 'battle-royale');
    const remaining = active.filter((entry) => entry.alive);
    io.to(roomId).emit('player:eliminated', { id: player.id, name: player.name, remaining: remaining.length });
    broadcastBattleRoyaleCount();
    if (active.length > 1 && remaining.length === 1) io.to(roomId).emit('br:winner', { id: remaining[0].id, name: remaining[0].name });
  });

  socket.on('chat:send', (payload = {}) => {
    const now = Date.now();
    if (now - (socket.data.lastChat ?? 0) < 600) return;
    const text = typeof payload.text === 'string' ? payload.text.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 140) : '';
    if (!text) return;
    socket.data.lastChat = now;
    io.to(roomId).emit('chat:message', { id: socket.id, name: player.name, role: player.role, text, at: now });
  });

  socket.on('voice:join', () => {
    if (!player.ready) return;
    socket.data.voiceEnabled = true;
    refreshVoiceProximity(socket, player);
  });
  socket.on('voice:leave', () => {
    socket.data.voiceEnabled = false;
    for (const id of socket.data.voicePeerIds) {
      io.to(id).emit('voice:peer-left', { id: socket.id });
      io.sockets.sockets.get(id)?.data.voicePeerIds.delete(socket.id);
    }
    socket.data.voicePeerIds.clear();
  });
  socket.on('voice:signal', (payload = {}) => {
    if (typeof payload.to !== 'string' || !socket.data.voicePeerIds.has(payload.to) || !io.sockets.sockets.has(payload.to)) return;
    const signal = payload.signal;
    if (!signal || !['offer', 'answer', 'ice'].includes(signal.type)) return;
    io.to(payload.to).emit('voice:signal', { from: socket.id, signal });
  });
  socket.on('voice:talking', (payload = {}) => { for (const id of socket.data.voicePeerIds) io.to(id).emit('voice:talking', { id: socket.id, speaking: Boolean(payload.speaking) }); });
  socket.on('disconnect', () => {
    for (const id of socket.data.voicePeerIds) { io.to(id).emit('voice:peer-left', { id: socket.id }); io.sockets.sockets.get(id)?.data.voicePeerIds.delete(socket.id); }
    rooms.delete(socket.id);
    socket.to(roomId).emit('player:leave', { id: socket.id });
    io.to(roomId).emit('room:count', { count: rooms.size, limit: maxPlayers });
    if (player.mode === 'battle-royale') broadcastBattleRoyaleCount();
  });
});

httpServer.listen(port, '0.0.0.0', () => console.log(`FAZ O L multiplayer listening on port ${port}`));
