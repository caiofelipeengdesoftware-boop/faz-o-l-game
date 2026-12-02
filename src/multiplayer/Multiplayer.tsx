import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { ChatPanel } from './ChatPanel';
import { io, type Socket } from 'socket.io-client';
import { MathUtils, type Group } from 'three';
import { useGameStore } from '../state';
import type { QuestId, QuestProgress } from '../state/slices/questSlice';
import { gameInput } from '../systems/gameInput';
import { registerCombatTarget, unregisterCombatTarget } from '../systems/combatTargets';
import { newMotion, Person, type PersonLook } from '../world/Person';
import { useMultiplayerStore, type ChatMessage, type GameRole, type RemotePlayer } from './store';
import { clearOnlineSocket, sendPlayerDamage, setOnlineSocket, startOnlineSession } from './session';

type PeerAudio = { connection: RTCPeerConnection; panner: PannerNode | null; pendingIce: RTCIceCandidateInit[] };

export function MultiplayerOverlay({ active, visible = true }: { active: boolean; visible?: boolean }) {
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const socketRef = useRef<Socket | null>(null);
  const microphone = useRef<MediaStream | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const micAnalyser = useRef<AnalyserNode | null>(null);
  const micData = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const peers = useRef(new Map<string, PeerAudio>());
  const lastQuestSnapshot = useRef('');
  const lastMissionSnapshot = useRef('');
  const eliminationSent = useRef(false);
  const visibleRef = useRef(visible); visibleRef.current = visible;
  const voiceOnRef = useRef(false);
  const connected = useMultiplayerStore((state) => state.connected);
  const serverFull = useMultiplayerStore((state) => state.serverFull);
  const onlineCount = useMultiplayerStore((state) => state.onlineCount);
  const playerLimit = useMultiplayerStore((state) => state.playerLimit);
  const [settingsRevision, setSettingsRevision] = useState(0);

  useEffect(() => {
    const changed = () => { useMultiplayerStore.getState().setConnected(false); setSettingsRevision((value) => value + 1); };
    window.addEventListener('faz:multiplayer-settings-change', changed);
    return () => window.removeEventListener('faz:multiplayer-settings-change', changed);
  }, []);

  useEffect(() => {
    if (!active) return;
    const endpoint = localStorage.getItem('faz-o-l-server-url')?.trim() || import.meta.env.VITE_MULTIPLAYER_URL || window.location.origin;
    // Free hosts can take a while to wake up. Keep retrying instead of leaving
    // the player permanently offline after the first few failed handshakes.
    const socket = io(endpoint, { transports: ['websocket', 'polling'], reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 1000, reconnectionDelayMax: 10000, timeout: 12000 });
    socketRef.current = socket;
    const name = localStorage.getItem('faz-o-l-player-name') || `Investigador ${Math.floor(100 + Math.random() * 900)}`;
    const role = (localStorage.getItem('faz-o-l-online-role') || 'civilian') as GameRole;
    const mode = localStorage.getItem('faz-o-l-game-mode') === 'battle-royale' ? 'battle-royale' : 'city';
    localStorage.setItem('faz-o-l-player-name', name);

    const closePeer = (id: string) => {
      const peer = peers.current.get(id); if (!peer) return;
      peer.connection.ontrack = null; peer.connection.onicecandidate = null; peer.connection.close(); peer.panner?.disconnect();
      peers.current.delete(id); useMultiplayerStore.getState().setSpeaking(id, false);
    };
    const connectPeer = async (id: string, shouldOffer: boolean) => {
      if (!microphone.current || peers.current.has(id) || peers.current.size >= 8) return;
      const context = audioContext.current;
      if (!context) return;
      const connection = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      const peer: PeerAudio = { connection, panner: null, pendingIce: [] };
      peers.current.set(id, peer);
      for (const track of microphone.current.getAudioTracks()) connection.addTrack(track, microphone.current);
      connection.onicecandidate = (event) => { if (event.candidate) socket.emit('voice:signal', { to: id, signal: { type: 'ice', candidate: event.candidate.toJSON() } }); };
      connection.ontrack = (event) => {
        const source = context.createMediaStreamSource(event.streams[0]);
        const panner = context.createPanner(); panner.panningModel = 'HRTF'; panner.distanceModel = 'inverse'; panner.refDistance = 1; panner.maxDistance = 26; panner.rolloffFactor = 1.35;
        source.connect(panner).connect(context.destination); peer.panner = panner;
      };
      if (shouldOffer) {
        const offer = await connection.createOffer(); await connection.setLocalDescription(offer);
        socket.emit('voice:signal', { to: id, signal: { type: 'offer', description: connection.localDescription } });
      }
    };

    socket.on('chat:message', (message: ChatMessage) => useMultiplayerStore.getState().addMessage(message));
    socket.on('server:full', () => { useMultiplayerStore.getState().setServerFull(true); socket.disconnect(); });
    socket.on('connect', () => { setOnlineSocket(socket); eliminationSent.current = false; useMultiplayerStore.getState().setServerFull(false); useMultiplayerStore.getState().setSelfId(socket.id ?? null); useMultiplayerStore.getState().setConnected(false); socket.emit('room:join', { name, role, mode }); });
    socket.on('room:joined', () => {
      useMultiplayerStore.getState().setConnected(true);
      if (visibleRef.current) { startOnlineSession(); if (voiceOnRef.current) socket.emit('voice:join'); }
    });
    socket.on('disconnect', () => {
      clearOnlineSocket(socket);
      useMultiplayerStore.getState().setConnected(false); useMultiplayerStore.getState().setPlayers([]);
      for (const id of peers.current.keys()) closePeer(id);
    });
    socket.on('connect_error', () => useMultiplayerStore.getState().setConnected(false));
    socket.on('room:players', (list: RemotePlayer[]) => useMultiplayerStore.getState().setPlayers(list));
    socket.on('room:count', ({ count, limit }: { count: number; limit: number }) => useMultiplayerStore.getState().setOnlineCount(count, limit));
    socket.on('br:count', ({ alive }: { alive: number }) => useMultiplayerStore.getState().setBattleRoyaleAliveCount(alive));
    socket.on('player:join', (player: RemotePlayer) => useMultiplayerStore.setState((state) => ({ players: [...state.players.filter((item) => item.id !== player.id), player] })));
    socket.on('player:move', (player: RemotePlayer) => useMultiplayerStore.setState((state) => ({ players: [...state.players.filter((item) => item.id !== player.id), player] })));
    socket.on('player:hide', ({ id }: { id: string }) => useMultiplayerStore.setState((state) => ({ players: state.players.filter((player) => player.id !== id) })));
    socket.on('player:leave', ({ id }: { id: string }) => { useMultiplayerStore.setState((state) => ({ players: state.players.filter((player) => player.id !== id) })); closePeer(id); });
    socket.on('player:eliminated', ({ id }: { id: string }) => useMultiplayerStore.setState((state) => ({ players: state.players.map((player) => player.id === id ? { ...player, alive: false, health: 0 } : player) })));
    socket.on('player:health', ({ id, health, alive }: { id: string; health: number; alive: boolean }) => {
      const multiplayer = useMultiplayerStore.getState();
      if (id === multiplayer.selfId) {
        useGameStore.setState({ playerHealth: Math.max(0, health), playerArmor: 0 });
        if (!alive && useGameStore.getState().battleRoyaleMode) { useGameStore.getState().eliminateBattleRoyale(); useGameStore.getState().showNotice('Você foi eliminado. A rodada continua para os outros jogadores.'); }
      } else useMultiplayerStore.setState((state) => ({ players: state.players.map((player) => player.id === id ? { ...player, health, alive } : player) }));
    });
    socket.on('br:winner', ({ id, name: winnerName }: { id: string; name: string }) => {
      const game = useGameStore.getState();
      if (id === useMultiplayerStore.getState().selfId) { game.eliminateBattleRoyale(true); game.showNotice('Vitória! Você é o último sobrevivente.'); }
      else if (game.battleRoyaleMode && game.battleRoyalePhase !== 'eliminated') { game.eliminateBattleRoyale(); game.showNotice(`${winnerName} venceu a rodada.`); }
    });
    socket.on('voice:peers', (list: { id: string }[]) => { for (const peer of list) if (socket.id && socket.id < peer.id) void connectPeer(peer.id, true); });
    socket.on('voice:peer-joined', ({ id }: { id: string }) => { if (socket.id && socket.id < id) void connectPeer(id, true); });
    socket.on('voice:peer-left', ({ id }: { id: string }) => closePeer(id));
    socket.on('voice:talking', ({ id, speaking }: { id: string; speaking: boolean }) => useMultiplayerStore.getState().setSpeaking(id, speaking));
    const applySharedMission = (mission: { missionPhase: 'available' | 'evidence' | 'shootout' | 'complete'; enemiesRemaining: number }) => {
      lastMissionSnapshot.current = JSON.stringify(mission);
      const missionText: Record<typeof mission.missionPhase, string> = { available: 'Fale com a inspetora na delegacia para receber uma missão.', evidence: 'Investigue o depósito e recupere as provas.', shootout: `Confronto em andamento · ${mission.enemiesRemaining} adversário(s).`, complete: 'Missão concluída. As provas foram recuperadas.' };
      useGameStore.setState({ missionPhase: mission.missionPhase, missionText: missionText[mission.missionPhase], enemiesRemaining: mission.enemiesRemaining });
    };
    const applySharedQuests = (snapshot: { quests: QuestProgress[]; trackedQuestId: QuestId | null }) => {
      lastQuestSnapshot.current = JSON.stringify(snapshot);
      useGameStore.getState().restoreQuestState(snapshot.quests, snapshot.trackedQuestId);
    };
    socket.on('room:mission', applySharedMission); socket.on('mission:sync', applySharedMission);
    socket.on('room:quests', applySharedQuests); socket.on('quests:sync', applySharedQuests);
    socket.on('voice:signal', async ({ from, signal }: { from: string; signal: { type: string; description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit } }) => {
      if (!microphone.current || !audioContext.current) return;
      await connectPeer(from, false);
      const peer = peers.current.get(from); if (!peer) return;
      if (signal.type === 'offer' && signal.description) {
        await peer.connection.setRemoteDescription(signal.description);
        for (const candidate of peer.pendingIce.splice(0)) await peer.connection.addIceCandidate(candidate);
        const answer = await peer.connection.createAnswer(); await peer.connection.setLocalDescription(answer);
        socket.emit('voice:signal', { to: from, signal: { type: 'answer', description: peer.connection.localDescription } });
      } else if (signal.type === 'answer' && signal.description) {
        await peer.connection.setRemoteDescription(signal.description);
        for (const candidate of peer.pendingIce.splice(0)) await peer.connection.addIceCandidate(candidate);
      } else if (signal.type === 'ice' && signal.candidate) {
        if (peer.connection.remoteDescription) await peer.connection.addIceCandidate(signal.candidate);
        else peer.pendingIce.push(signal.candidate);
      }
    });

    const moveTimer = window.setInterval(() => {
      const game = useGameStore.getState();
      if (mode === 'battle-royale' && game.battleRoyalePhase === 'eliminated' && !eliminationSent.current) { socket.emit('player:eliminate'); eliminationSent.current = true; }
      socket.volatile.emit('player:move', { x: game.playerPosition[0], z: game.playerPosition[1], yaw: game.playerYaw, walking: Math.hypot(gameInput.moveX, gameInput.moveY) > 0.08, sprinting: gameInput.run, driving: game.isDriving, area: game.isInside ? game.interiorKind : 'city' });
      const questSnapshot = JSON.stringify({ quests: game.quests, trackedQuestId: game.trackedQuestId });
      if (questSnapshot !== lastQuestSnapshot.current) { lastQuestSnapshot.current = questSnapshot; socket.emit('quests:update', JSON.parse(questSnapshot)); }
      const missionSnapshot = JSON.stringify({ missionPhase: game.missionPhase, enemiesRemaining: game.enemiesRemaining });
      if (missionSnapshot !== lastMissionSnapshot.current) { lastMissionSnapshot.current = missionSnapshot; socket.emit('mission:update', JSON.parse(missionSnapshot)); }
      const context = audioContext.current;
      if (context) {
        const local = game.playerPosition;
        const listener = context.listener;
        if (listener.positionX) { listener.positionX.setTargetAtTime(local[0], context.currentTime, 0.08); listener.positionY.setTargetAtTime(0, context.currentTime, 0.08); listener.positionZ.setTargetAtTime(local[1], context.currentTime, 0.08); }
        const yaw = game.playerYaw;
        if (listener.forwardX) { listener.forwardX.setTargetAtTime(Math.sin(yaw), context.currentTime, 0.08); listener.forwardY.setTargetAtTime(0, context.currentTime, 0.08); listener.forwardZ.setTargetAtTime(Math.cos(yaw), context.currentTime, 0.08); }
        for (const player of useMultiplayerStore.getState().players) {
          const panner = peers.current.get(player.id)?.panner; if (!panner) continue;
          panner.positionX.setTargetAtTime(player.x, context.currentTime, 0.1); panner.positionY.setTargetAtTime(1.5, context.currentTime, 0.1); panner.positionZ.setTargetAtTime(player.z, context.currentTime, 0.1);
        }
      }
    }, 100);
    const talkTimer = window.setInterval(() => {
      const analyser = micAnalyser.current; const data = micData.current;
      if (!analyser || !data) return;
      analyser.getByteTimeDomainData(data);
      const level = Math.sqrt(data.reduce((sum, value) => sum + ((value - 128) / 128) ** 2, 0) / data.length);
      const speaking = level > 0.04; socket.emit('voice:talking', { speaking });
      useMultiplayerStore.getState().setSpeaking(socket.id ?? 'self', speaking);
    }, 180);

    return () => {
      window.clearInterval(moveTimer); window.clearInterval(talkTimer);
      socket.emit('voice:leave'); clearOnlineSocket(socket); socket.disconnect(); socketRef.current = null;
      for (const id of peers.current.keys()) closePeer(id);
      microphone.current?.getTracks().forEach((track) => track.stop()); microphone.current = null;
      voiceOnRef.current = false; setVoiceOn(false); useMultiplayerStore.getState().setVoiceOn(false);
      micAnalyser.current?.disconnect(); micAnalyser.current = null; micData.current = null;
      void audioContext.current?.close(); audioContext.current = null;
      useMultiplayerStore.getState().setConnected(false); useMultiplayerStore.getState().setPlayers([]); useMultiplayerStore.getState().setSpeaking('self', false);
    };
  }, [active, settingsRevision]);

  const toggleVoice = async () => {
    setVoiceError('');
    if (voiceOn) {
      voiceOnRef.current = false; socketRef.current?.emit('voice:leave');
      for (const id of peers.current.keys()) { peers.current.get(id)?.connection.close(); peers.current.delete(id); }
      microphone.current?.getTracks().forEach((track) => track.stop()); microphone.current = null;
      micAnalyser.current?.disconnect(); micAnalyser.current = null; micData.current = null;
      await audioContext.current?.close(); audioContext.current = null; setVoiceOn(false); useMultiplayerStore.getState().setVoiceOn(false); return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      microphone.current = stream;
      audioContext.current = new AudioContext(); await audioContext.current.resume();
      const source = audioContext.current.createMediaStreamSource(stream);
      const analyser = audioContext.current.createAnalyser(); analyser.fftSize = 256; source.connect(analyser);
      micAnalyser.current = analyser; micData.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      voiceOnRef.current = true; socketRef.current?.emit('voice:join'); setVoiceOn(true); useMultiplayerStore.getState().setVoiceOn(true);
    } catch (error) { setVoiceError(error instanceof Error ? error.message : 'Microfone indisponível'); }
  };

  const toggleRef = useRef(toggleVoice); toggleRef.current = toggleVoice;
  useEffect(() => { const handler = () => { void toggleRef.current(); }; window.addEventListener('faz:voice-toggle', handler); return () => window.removeEventListener('faz:voice-toggle', handler); }, []);
  if (!active || !visible) return null;
  return <><ChatPanel connected={connected} /><div className="multiplayer-badge"><span className={connected ? 'network-dot online' : 'network-dot'} />{serverFull ? `SERVIDOR LOTADO · ${playerLimit}/${playerLimit}` : connected ? `${onlineCount}/${playerLimit} ONLINE` : 'CONECTANDO'}<button title={voiceError || (voiceOn ? 'Desativar chat de voz' : 'Ativar microfone')} onClick={() => void toggleVoice()} className={voiceOn ? 'voice-on' : ''}>🎙 {voiceOn ? 'VOZ ATIVA' : 'VOZ'}</button></div></>;
}

const TOPS = ['#5892ad', '#b96545', '#6b8180', '#c4a66f', '#6e627c', '#a38674', '#3f7a8c'];
function remoteLook(player: RemotePlayer): PersonLook {
  const seed = Array.from(player.name).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const skins = ['#f0c8a8', '#d9a074', '#b97a55', '#8d5a3b', '#6b4430'];
  if (player.role === 'police') return { skin: skins[seed % 5], top: '#1f3556', bottom: '#17263d', outfit: 'uniform', hair: 'police-cap', badge: true };
  if (player.role === 'criminal') return { skin: skins[seed % 5], top: '#2a2d30', bottom: '#1d1f22', outfit: 'hoodie', hair: 'beanie', hairColor: '#111', mask: seed % 2 === 0 };
  return { skin: skins[seed % 5], top: TOPS[seed % TOPS.length], bottom: '#2d333a', hair: (['short', 'long', 'curly', 'bun', 'cap'] as const)[seed % 5], hairColor: '#2b211c', shortSleeves: seed % 2 === 0 };
}

function RemoteVehicleVisual({ color }: { color: string }) {
  return <group>
    <mesh castShadow position={[0, 0.54, 0]}><boxGeometry args={[1.78, 0.48, 4.25]} /><meshPhysicalMaterial color={color} metalness={0.56} roughness={0.28} clearcoat={0.7} /></mesh>
    <mesh castShadow position={[0, 1.02, -0.14]}><boxGeometry args={[1.43, 0.62, 1.88]} /><meshPhysicalMaterial color={color} metalness={0.48} roughness={0.3} clearcoat={0.64} /></mesh>
    <mesh position={[0, 1.02, 0.84]} rotation-x={-0.48}><boxGeometry args={[1.33, 0.43, 0.045]} /><meshPhysicalMaterial color="#263f4a" metalness={0.22} roughness={0.18} /></mesh>
    <mesh position={[0, 1.02, -1.1]} rotation-x={0.48}><boxGeometry args={[1.28, 0.42, 0.045]} /><meshPhysicalMaterial color="#263f4a" metalness={0.22} roughness={0.18} /></mesh>
    {[-1, 1].flatMap((side) => [-1, 1].map((axle) => <group key={`${side}-${axle}`} position={[side * 0.91, 0.34, axle * 1.37]} rotation-z={Math.PI / 2}>
      <mesh castShadow><cylinderGeometry args={[0.34, 0.34, 0.22, 18]} /><meshStandardMaterial color="#171a1d" roughness={0.9} /></mesh>
      <mesh position={[0, side * 0.12, 0]}><cylinderGeometry args={[0.17, 0.17, 0.02, 16]} /><meshStandardMaterial color="#aeb4b6" metalness={0.82} roughness={0.3} /></mesh>
    </group>))}
    {[-0.54, 0.54].map((x) => <mesh key={x} position={[x, 0.52, 2.14]}><boxGeometry args={[0.34, 0.13, 0.035]} /><meshStandardMaterial color="#e5e7dc" emissive="#e2e8dd" emissiveIntensity={0.3} /></mesh>)}
  </group>;
}

function RemoteAvatar({ player }: { player: RemotePlayer }) {
  const root = useRef<Group>(null); const latest = useRef(player); const motion = useRef(newMotion());
  latest.current = player;
  const speaking = useMultiplayerStore((state) => state.speaking.includes(player.id));
  const look = useMemo(() => remoteLook(player), [player.name, player.role]);
  useEffect(() => {
    if (!root.current || player.mode !== 'battle-royale' || player.alive === false) return;
    const targetId = `remote:${player.id}`;
    registerCombatTarget(targetId, root.current, (damage) => sendPlayerDamage(player.id, damage));
    return () => unregisterCombatTarget(targetId);
  }, [player.id, player.mode, player.alive]);
  const roleLabel = player.role === 'police' ? 'POLÍCIA' : player.role === 'criminal' ? 'FORAGIDO' : 'CIDADÃO';
  const vehicleColor = player.role === 'police' ? '#263d61' : player.role === 'criminal' ? '#303337' : '#71868a';
  useFrame((_, delta) => {
    const group = root.current; if (!group) return;
    const target = latest.current;
    const blend = 1 - Math.exp(-10 * Math.min(delta, 0.05));
    group.position.x = MathUtils.lerp(group.position.x, target.x, blend);
    group.position.z = MathUtils.lerp(group.position.z, target.z, blend);
    const difference = Math.atan2(Math.sin(target.yaw - group.rotation.y), Math.cos(target.yaw - group.rotation.y));
    group.rotation.y += difference * blend;
    motion.current.speed = target.walking ? (target.sprinting ? 1.8 : 1) : 0;
  });
  return <group ref={root} position={[player.x, 0, player.z]} visible={player.alive !== false}>
    {player.driving ? <RemoteVehicleVisual color={vehicleColor} /> : <Person look={look} motion={motion} />}
    <Html position={[0, 2.2, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div className="npc-tag" style={{ borderLeftColor: speaking ? '#8ee3bd' : '#e2c274' }}><b>{player.name}{speaking ? ' · VOZ' : ''}</b><small>{roleLabel}</small></div>
    </Html>
  </group>;
}

export function RemotePlayers() {
  const players = useMultiplayerStore((state) => state.players);
  const [px, pz] = useGameStore((state) => state.playerPosition);
  const area = useGameStore((state) => state.isInside ? state.interiorKind : 'city');
  const nearby = players.filter((player) => player.ready !== false && (player.area ?? 'city') === area && Math.hypot(player.x - px, player.z - pz) < 155)
    .sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)).slice(0, 24);
  return <group>{nearby.map((player) => <RemoteAvatar key={player.id} player={player} />)}</group>;
}
