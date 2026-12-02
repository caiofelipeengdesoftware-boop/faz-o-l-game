import { useGameStore } from '../state';

export function jumpFromPlane() {
  const game = useGameStore.getState();
  if (!game.battleRoyaleMode || game.battleRoyalePhase !== 'boarding') return;
  const x = Math.round((Math.random() - 0.5) * 140);
  const z = Math.round((Math.random() - 0.5) * 128 - 3);
  game.dropBattleRoyale(x, z, 82);
  game.showNotice('Salto iniciado. Conduza o paraquedas até a cidade e procure equipamento.');
}
