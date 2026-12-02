import { useGameStore } from '../state';
import { useMultiplayerStore } from '../multiplayer/Multiplayer';
import { jumpFromPlane } from '../systems/battleRoyale';

export function BattleRoyaleHUD() {
  const mode = useGameStore((state) => state.battleRoyaleMode);
  const phase = useGameStore((state) => state.battleRoyalePhase);
  const radius = useGameStore((state) => state.battleRoyaleZoneRadius);
  const players = useMultiplayerStore((state) => state.players);
  if (!mode) return null;
  const alive = players.filter((player) => player.mode === 'battle-royale' && player.alive !== false).length + (phase === 'eliminated' || phase === 'victory' ? 0 : 1);
  if (phase === 'eliminated' || phase === 'victory') return <div className="br-end-screen" role="status">
    <span>{phase === 'victory' ? 'CAMPEÃO DA RODADA' : 'FIM DE JOGO'}</span>
    <h2>{phase === 'victory' ? 'Último sobrevivente' : 'Você foi eliminado'}</h2>
    <p>{phase === 'victory' ? 'Aurora agora é sua.' : 'A rodada continua para os outros jogadores.'}</p>
  </div>;
  return <section className="br-hud-panel" aria-live="polite">
    {phase === 'boarding' && <>
      <span className="br-kicker">OPERAÇÃO AURORA · {Math.max(1, alive)}/4</span>
      <strong>O salto está liberado</strong>
      <small>Escolha uma área da cidade e abra as caixas para buscar armas.</small>
      <button onClick={jumpFromPlane} data-pad-default>SALTAR DO AVIÃO <kbd>A / E</kbd></button>
    </>}
    {phase === 'falling' && <>
      <span className="br-kicker">PARAQUEDAS ABERTO</span>
      <strong>Escolha onde pousar</strong>
      <small>Use o analógico ou WASD para conduzir a descida.</small>
    </>}
    {phase === 'landed' && <>
      <span className="br-kicker">SOBREVIVENTES · {alive}/4</span>
      <strong>Fique dentro do círculo azul</strong>
      <small>Zona segura: {Math.round(radius)} m · E / Y abre as caixas de equipamento</small>
    </>}
  </section>;
}
