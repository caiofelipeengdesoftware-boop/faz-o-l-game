import { useGameStore } from '../state';
import { useMultiplayerStore } from '../multiplayer/store';
import { BATTLE_ROYALE_ZONE_CLOSES_AT, BATTLE_ROYALE_ZONE_WAIT, jumpFromPlane } from '../systems/battleRoyale';

function clock(seconds: number) {
  const value = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(value / 60).toString().padStart(2, '0')}:${(value % 60).toString().padStart(2, '0')}`;
}

export function BattleRoyaleHUD() {
  const mode = useGameStore((state) => state.battleRoyaleMode);
  const phase = useGameStore((state) => state.battleRoyalePhase);
  const radius = useGameStore((state) => state.battleRoyaleZoneRadius);
  const elapsed = useGameStore((state) => state.battleRoyaleElapsed);
  const xp = useGameStore((state) => state.battleRoyaleXp);
  const onlineAlive = useMultiplayerStore((state) => state.battleRoyaleAliveCount);
  if (!mode) return null;
  const alive = phase === 'eliminated' || phase === 'victory' ? onlineAlive : Math.max(1, onlineAlive);
  const level = Math.floor(xp / 100) + 1;
  const xpProgress = xp % 100;
  const zoneLine = elapsed < BATTLE_ROYALE_ZONE_WAIT
    ? `A zona fecha em ${clock(BATTLE_ROYALE_ZONE_WAIT - elapsed)}`
    : elapsed < BATTLE_ROYALE_ZONE_CLOSES_AT
      ? `Círculo fechando · ${clock(BATTLE_ROYALE_ZONE_CLOSES_AT - elapsed)}`
      : 'Última zona · fique dentro do círculo';
  if (phase === 'eliminated' || phase === 'victory') return <div className="br-end-screen" role="status">
    <span>{phase === 'victory' ? 'CAMPEÃO DA RODADA' : 'FIM DE JOGO'}</span>
    <h2>{phase === 'victory' ? 'Último sobrevivente' : 'Você foi eliminado'}</h2>
    <p>{phase === 'victory' ? 'Aurora agora é sua.' : 'A rodada continua para os outros jogadores.'}</p>
  </div>;
  return <section className="br-hud-panel" aria-live="polite">
    <div className="br-match-line"><span className="br-kicker">AURORA ROYALE · TEMPORADA 01</span><b>{Math.min(100, alive)} / 100 VIVOS</b></div>
    {phase === 'boarding' && <>
      <strong>O salto está liberado</strong>
      <small>Escolha uma área da cidade e abra as caixas para buscar armas.</small>
      <button onClick={jumpFromPlane} data-pad-default>SALTAR DO AVIÃO <kbd>A / E</kbd></button>
    </>}
    {phase === 'falling' && <>
      <strong>Escolha onde pousar</strong>
      <small>Use o analógico ou WASD para conduzir a descida.</small>
    </>}
    {phase === 'landed' && <>
      <strong>{zoneLine}</strong>
      <div className="br-zone-line"><span>ÁREA SEGURA</span><b>{Math.round(radius)} m</b><small>Mapa: M / View · baús amarelos</small></div>
    </>}
    {phase !== 'boarding' && phase !== 'falling' && <div className="br-xp-line"><div><span>NÍVEL {level}</span><b>{xp} XP</b></div><i><i style={{ width: `${xpProgress}%` }} /></i></div>}
  </section>;
}
