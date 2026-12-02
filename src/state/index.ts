import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { createCorruptionSlice, type CorruptionSlice } from './slices/corruptionSlice';
import { createAlertSlice, type AlertSlice } from './slices/alertSlice';
import { createWorldSlice, type WorldSlice } from './slices/worldSlice';
import { createMissionSlice, type MissionSlice } from './slices/missionSlice';
import { createQuestSlice, type QuestSlice } from './slices/questSlice';
import { createProfileSlice, type ProfileSlice } from './slices/profileSlice';
import { createWeaponSlice, type WeaponSlice } from './slices/weaponSlice';
import { createBattleRoyaleSlice, type BattleRoyaleSlice } from './slices/battleRoyaleSlice';

export type GameStore = CorruptionSlice & AlertSlice & WorldSlice & MissionSlice & QuestSlice & ProfileSlice & WeaponSlice & BattleRoyaleSlice;
export const useGameStore = create<GameStore>()(subscribeWithSelector((...args) => ({
  ...createCorruptionSlice(...args), ...createAlertSlice(...args), ...createWorldSlice(...args), ...createMissionSlice(...args), ...createQuestSlice(...args), ...createProfileSlice(...args), ...createWeaponSlice(...args), ...createBattleRoyaleSlice(...args),
})));
