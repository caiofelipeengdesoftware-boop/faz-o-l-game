import type { StateCreator } from 'zustand';

export type BattleRoyalePhase = 'off' | 'boarding' | 'falling' | 'landed' | 'eliminated' | 'victory';

export interface BattleRoyaleSlice {
  battleRoyaleMode: boolean;
  battleRoyalePhase: BattleRoyalePhase;
  battleRoyaleZoneCenter: [number, number];
  battleRoyaleZoneRadius: number;
  startBattleRoyale: () => void;
  dropBattleRoyale: (x: number, z: number, height?: number) => void;
  landBattleRoyale: () => void;
  setBattleRoyaleZone: (radius: number) => void;
  eliminateBattleRoyale: (winner?: boolean) => void;
  resetBattleRoyale: () => void;
}

type Deps = BattleRoyaleSlice & { playerPosition: [number, number]; playerTeleport: number; playerSpawnHeight: number };

export const createBattleRoyaleSlice: StateCreator<Deps, [], [], BattleRoyaleSlice> = (set) => ({
  battleRoyaleMode: false,
  battleRoyalePhase: 'off',
  battleRoyaleZoneCenter: [0, -4],
  battleRoyaleZoneRadius: 112,
  startBattleRoyale: () => set({ battleRoyaleMode: true, battleRoyalePhase: 'boarding', battleRoyaleZoneCenter: [0, -4], battleRoyaleZoneRadius: 112 }),
  dropBattleRoyale: (x, z, height = 78) => set((state) => ({ battleRoyalePhase: 'falling', playerPosition: [x, z], playerSpawnHeight: height, playerTeleport: state.playerTeleport + 1 })),
  landBattleRoyale: () => set({ battleRoyalePhase: 'landed' }),
  setBattleRoyaleZone: (radius) => set({ battleRoyaleZoneRadius: Math.max(24, Math.min(112, radius)) }),
  eliminateBattleRoyale: (winner = false) => set({ battleRoyalePhase: winner ? 'victory' : 'eliminated' }),
  resetBattleRoyale: () => set({ battleRoyaleMode: false, battleRoyalePhase: 'off', battleRoyaleZoneCenter: [0, -4], battleRoyaleZoneRadius: 112 }),
});
