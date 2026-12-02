import type { StateCreator } from 'zustand';

export type BattleRoyalePhase = 'off' | 'boarding' | 'falling' | 'landed' | 'eliminated' | 'victory';

export interface BattleRoyaleSlice {
  battleRoyaleMode: boolean;
  battleRoyalePhase: BattleRoyalePhase;
  battleRoyaleZoneCenter: [number, number];
  battleRoyaleZoneRadius: number;
  battleRoyaleElapsed: number;
  battleRoyaleXp: number;
  battleRoyaleOpenedCrates: number[];
  startBattleRoyale: () => void;
  dropBattleRoyale: (x: number, z: number, height?: number) => void;
  landBattleRoyale: () => void;
  setBattleRoyaleZone: (radius: number) => void;
  setBattleRoyaleElapsed: (seconds: number) => void;
  addBattleRoyaleXp: (amount: number) => void;
  openBattleRoyaleCrate: (id: number) => boolean;
  eliminateBattleRoyale: (winner?: boolean) => void;
  resetBattleRoyale: () => void;
}

type Deps = BattleRoyaleSlice & { playerPosition: [number, number]; playerTeleport: number; playerSpawnHeight: number };

export const createBattleRoyaleSlice: StateCreator<Deps, [], [], BattleRoyaleSlice> = (set, get) => ({
  battleRoyaleMode: false,
  battleRoyalePhase: 'off',
  battleRoyaleZoneCenter: [0, -4],
  battleRoyaleZoneRadius: 112,
  battleRoyaleElapsed: 0,
  battleRoyaleXp: 0,
  battleRoyaleOpenedCrates: [],
  startBattleRoyale: () => set({ battleRoyaleMode: true, battleRoyalePhase: 'boarding', battleRoyaleZoneCenter: [0, -4], battleRoyaleZoneRadius: 112, battleRoyaleElapsed: 0, battleRoyaleXp: 0, battleRoyaleOpenedCrates: [] }),
  dropBattleRoyale: (x, z, height = 78) => set((state) => ({ battleRoyalePhase: 'falling', playerPosition: [x, z], playerSpawnHeight: height, playerTeleport: state.playerTeleport + 1 })),
  landBattleRoyale: () => set({ battleRoyalePhase: 'landed' }),
  setBattleRoyaleZone: (radius) => set({ battleRoyaleZoneRadius: Math.max(20, Math.min(112, radius)) }),
  setBattleRoyaleElapsed: (battleRoyaleElapsed) => set({ battleRoyaleElapsed: Math.max(0, battleRoyaleElapsed) }),
  addBattleRoyaleXp: (amount) => set((state) => ({ battleRoyaleXp: Math.max(0, state.battleRoyaleXp + Math.max(0, amount)) })),
  openBattleRoyaleCrate: (id) => {
    if (get().battleRoyaleOpenedCrates.includes(id)) return false;
    set((state) => ({ battleRoyaleOpenedCrates: [...state.battleRoyaleOpenedCrates, id] }));
    return true;
  },
  eliminateBattleRoyale: (winner = false) => set({ battleRoyalePhase: winner ? 'victory' : 'eliminated' }),
  resetBattleRoyale: () => set({ battleRoyaleMode: false, battleRoyalePhase: 'off', battleRoyaleZoneCenter: [0, -4], battleRoyaleZoneRadius: 112, battleRoyaleElapsed: 0, battleRoyaleXp: 0, battleRoyaleOpenedCrates: [] }),
});
