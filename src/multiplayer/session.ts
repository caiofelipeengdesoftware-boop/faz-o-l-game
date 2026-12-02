import type { Socket } from 'socket.io-client';
import { useGameStore } from '../state';

let activeSocket: Socket | null = null;
export function setOnlineSocket(socket: Socket | null) { activeSocket = socket; }
export function clearOnlineSocket(socket: Socket) { if (activeSocket === socket) activeSocket = null; }
export function startOnlineSession() {
  if (!activeSocket?.connected) return;
  const game = useGameStore.getState();
  if (game.battleRoyaleMode && (game.battleRoyalePhase === 'eliminated' || game.battleRoyalePhase === 'victory')) return;
  activeSocket.emit('player:ready', { x: game.playerPosition[0], z: game.playerPosition[1], yaw: game.playerYaw, walking: false, sprinting: false, driving: game.isDriving, area: game.isInside ? game.interiorKind : 'city' });
}
export function sendChat(text: string) { activeSocket?.emit('chat:send', { text }); }
export function sendPlayerDamage(targetId: string, damage: number) { activeSocket?.emit('player:damage', { targetId, damage }); }
