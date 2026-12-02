import { useGameStore } from '../state';
import type { WeaponId } from '../data/weapons';

export type BattleRoyaleLoot = {
  id: number;
  position: [number, number, number];
  kind: 'weapon' | 'ammo' | 'health' | 'armor';
  weapon?: WeaponId;
  amount: number;
  label: string;
};

/** Loot points are shared by the 3D world and both map views. */
export const BATTLE_ROYALE_LOOT: BattleRoyaleLoot[] = [
  { id: 0, position: [-60, 0, -60], kind: 'weapon', weapon: 'rifle', amount: 48, label: 'Rifle + munição' },
  { id: 1, position: [-30, 0, -30], kind: 'health', amount: 35, label: 'Kit médico' },
  { id: 2, position: [0, 0, 0], kind: 'weapon', weapon: 'revolver', amount: 36, label: 'Revólver + munição' },
  { id: 3, position: [30, 0, 30], kind: 'armor', amount: 65, label: 'Colete reforçado' },
  { id: 4, position: [60, 0, 60], kind: 'ammo', amount: 42, label: 'Caixa de munição' },
  { id: 5, position: [-60, 0, 60], kind: 'health', amount: 35, label: 'Kit médico' },
  { id: 6, position: [60, 0, -60], kind: 'weapon', weapon: 'pistol', amount: 42, label: 'Pistola + munição' },
  { id: 7, position: [0, 0, 60], kind: 'armor', amount: 65, label: 'Colete reforçado' },
  { id: 8, position: [0, 0, -60], kind: 'ammo', amount: 42, label: 'Caixa de munição' },
  { id: 9, position: [-60, 0, 0], kind: 'weapon', weapon: 'rifle', amount: 48, label: 'Rifle + munição' },
  { id: 10, position: [60, 0, 0], kind: 'health', amount: 35, label: 'Kit médico' },
];

export const BATTLE_ROYALE_ZONE_WAIT = 18;
export const BATTLE_ROYALE_ZONE_CLOSES_AT = 174;

export function getBattleRoyaleZoneRadius(elapsed: number) {
  const closing = Math.max(0, elapsed - BATTLE_ROYALE_ZONE_WAIT);
  return Math.max(20, 112 - (closing / (BATTLE_ROYALE_ZONE_CLOSES_AT - BATTLE_ROYALE_ZONE_WAIT)) * 92);
}

export function jumpFromPlane() {
  const game = useGameStore.getState();
  if (!game.battleRoyaleMode || game.battleRoyalePhase !== 'boarding') return;
  const x = Math.round((Math.random() - 0.5) * 140);
  const z = Math.round((Math.random() - 0.5) * 128 - 3);
  game.dropBattleRoyale(x, z, 82);
  game.showNotice('Salto iniciado. Conduza o paraquedas até a cidade e procure equipamento.');
}
