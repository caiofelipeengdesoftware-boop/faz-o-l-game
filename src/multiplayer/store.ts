import { create } from 'zustand';

export type GameRole = 'police' | 'civilian' | 'criminal';
export type RemotePlayer = { id: string; name: string; role: GameRole; mode?: 'city' | 'battle-royale'; area?: 'city' | 'home' | 'club' | 'shop'; health?: number; alive?: boolean; ready?: boolean; x: number; z: number; yaw: number; walking: boolean; sprinting: boolean; driving: boolean };
export type ChatMessage = { id: string; name: string; role: GameRole; text: string; at: number };
type MultiplayerState = {
  messages: ChatMessage[]; voiceOn: boolean; selfId: string | null; serverFull: boolean; onlineCount: number; playerLimit: number; battleRoyaleAliveCount: number;
  addMessage: (message: ChatMessage) => void; setVoiceOn: (value: boolean) => void; setSelfId: (id: string | null) => void; setServerFull: (value: boolean) => void;
  setOnlineCount: (count: number, limit: number) => void; setBattleRoyaleAliveCount: (count: number) => void; connected: boolean; players: RemotePlayer[]; speaking: string[];
  setConnected: (value: boolean) => void; setPlayers: (players: RemotePlayer[]) => void; setSpeaking: (id: string, value: boolean) => void;
};

export const useMultiplayerStore = create<MultiplayerState>((set) => ({
  messages: [], voiceOn: false, selfId: null, serverFull: false, onlineCount: 0, playerLimit: 100, battleRoyaleAliveCount: 0,
  addMessage: (message) => set((state) => ({ messages: [...state.messages.slice(-39), message] })),
  setVoiceOn: (voiceOn) => set({ voiceOn }), setSelfId: (selfId) => set({ selfId }), setServerFull: (serverFull) => set({ serverFull }),
  setOnlineCount: (onlineCount, playerLimit) => set({ onlineCount, playerLimit }), setBattleRoyaleAliveCount: (battleRoyaleAliveCount) => set({ battleRoyaleAliveCount }),
  connected: false, players: [], speaking: [], setConnected: (connected) => set({ connected }), setPlayers: (players) => set({ players }),
  setSpeaking: (id, value) => set((state) => ({ speaking: value ? Array.from(new Set([...state.speaking, id])) : state.speaking.filter((item) => item !== id) })),
}));
