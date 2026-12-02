import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { consumeInteraction, gameInput } from '../systems/gameInput';
import { registerCombatTarget, unregisterCombatTarget } from '../systems/combatTargets';
import { setHint } from '../systems/hints';
import { useGameStore } from '../state';
import { newMotion } from './Person';
import { CityCharacter } from './CityCharacter';

type Phase = 'idle' | 'approaching' | 'threatening' | 'fleeing' | 'cooldown';
const START: [number, number, number] = [30, 0, 30];

/** Encontro opcional: o jogador pode entregar dinheiro, fugir ou reagir ao assaltante. */
export function StreetRobbery() {
  const root = useRef<Group>(null);
  const motion = useRef(newMotion());
  const [phase, setPhase] = useState<Phase>('idle');
  const timer = useRef(0);

  useEffect(() => {
    if ((phase !== 'approaching' && phase !== 'threatening') || !root.current) return;
    registerCombatTarget('street-robber', root.current, () => {
      if (phase !== 'approaching' && phase !== 'threatening') return;
      const game = useGameStore.getState();
      game.addStat('enemiesDown');
      game.escalateAlert(2);
      game.showNotice('O assaltante fugiu ferido. A polícia foi alertada.');
      timer.current = 0;
      setPhase('fleeing');
    });
    return () => unregisterCombatTarget('street-robber');
  }, [phase]);

  useEffect(() => () => setHint('street-robbery', null), []);

  useFrame((_, delta) => {
    const group = root.current;
    if (!group || !gameInput.enabled) return;
    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();
    const [px, pz] = store.playerPosition;
    const dx = px - group.position.x;
    const dz = pz - group.position.z;
    const distance = Math.hypot(dx, dz);

    if (phase === 'idle') {
      if (Math.hypot(px - START[0], pz - START[2]) < 23) {
        timer.current = 0;
        setPhase('approaching');
        store.showNotice('Um homem saiu do beco e está vindo na sua direção.');
      }
      return;
    }

    if (phase === 'approaching') {
      timer.current += dt;
      group.rotation.y = Math.atan2(dx, dz);
      if (distance < 2.15) {
        timer.current = 0;
        setPhase('threatening');
        store.showNotice('Assalto! Entregue o dinheiro, fuja ou se defenda.');
      } else if (timer.current > 14) {
        timer.current = 0;
        setPhase('fleeing');
      } else {
        group.position.x += dx / (distance || 1) * 4.2 * dt;
        group.position.z += dz / (distance || 1) * 4.2 * dt;
        motion.current.speed = 1.55;
      }
      setHint('street-robbery', distance < 3.1 ? 'Assaltante se aproximando · E / Y para interagir' : null);
      return;
    }

    if (phase === 'threatening') {
      timer.current += dt;
      group.rotation.y = Math.atan2(dx, dz);
      motion.current.speed = 0;
      setHint('street-robbery', distance < 3.2 ? 'Entregar R$ 180 · E / Y  |  Fuja ou mire para reagir' : null);
      if (distance > 14) {
        setHint('street-robbery', null);
        timer.current = 0;
        setPhase('fleeing');
        store.showNotice('Você conseguiu escapar do assalto.');
        return;
      }
      if (distance < 3.2 && gameInput.interactPressed && consumeInteraction()) {
        const amount = Math.min(180, store.wallet);
        if (amount > 0) store.spendMoney(amount);
        store.showNotice(amount > 0 ? `Você entregou R$ ${amount.toLocaleString('pt-BR')} e o assaltante fugiu.` : 'Você não tinha dinheiro. O assaltante saiu correndo.');
        setHint('street-robbery', null);
        timer.current = 0;
        setPhase('fleeing');
        return;
      }
      if (timer.current > 7) {
        const amount = Math.min(180, store.wallet);
        if (amount > 0) store.spendMoney(amount);
        store.showNotice(amount > 0 ? `O assaltante levou R$ ${amount.toLocaleString('pt-BR')}.` : 'O assaltante não encontrou dinheiro e fugiu.');
        setHint('street-robbery', null);
        timer.current = 0;
        setPhase('fleeing');
      }
      return;
    }

    if (phase === 'fleeing') {
      timer.current += dt;
      const length = distance || 1;
      group.position.x -= dx / length * 4.7 * dt;
      group.position.z -= dz / length * 4.7 * dt;
      group.rotation.y = Math.atan2(-dx, -dz);
      motion.current.speed = 1.85;
      setHint('street-robbery', null);
      if (timer.current > 2.8) {
        timer.current = 0;
        setPhase('cooldown');
      }
      return;
    }

    timer.current += dt;
    motion.current.speed = 0;
    if (timer.current > 65) {
      group.position.set(START[0], START[1], START[2]);
      timer.current = 0;
      setPhase('idle');
    }
  });

  return <group ref={root} position={START} visible={phase !== 'idle' && phase !== 'cooldown'}>
    <CityCharacter variant="city-criminal" motion={motion.current} />
  </group>;
}
