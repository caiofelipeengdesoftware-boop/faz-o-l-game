import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { useGameStore } from '../state';
import type { AlertLevel } from '../state/slices/alertSlice';
import { newMotion, Person, type PersonLook } from './Person';

const OFFICER: PersonLook = {
  skin: '#a96f50', top: '#1d3554', bottom: '#17263d', outfit: 'uniform',
  hair: 'police-cap', hairColor: '#211c19', badge: true, build: 'male',
};

/** A wanted level calls a nearby officer who pursues the player on foot. */
export function PoliceResponse() {
  const alertLevel = useGameStore((state) => state.alertLevel);
  const root = useRef<Group>(null);
  const motion = useRef(newMotion());
  const escapeTimer = useRef(0);
  const noticeTimer = useRef(0);

  useEffect(() => {
    if (alertLevel === 0 || !root.current) return;
    const game = useGameStore.getState();
    const [x, z] = game.playerPosition;
    const yaw = game.playerYaw;
    root.current.position.set(x - Math.sin(yaw) * 19, 0, z - Math.cos(yaw) * 19);
    escapeTimer.current = 0;
    game.showNotice('A polícia foi avisada. Fuja para despistar a perseguição.');
  }, [alertLevel > 0]);

  useFrame((_, delta) => {
    const group = root.current;
    const level = useGameStore.getState().alertLevel;
    if (!group || level === 0) return;
    const step = Math.min(delta, 0.05);
    const game = useGameStore.getState();
    const [x, z] = game.playerPosition;
    const dx = x - group.position.x;
    const dz = z - group.position.z;
    const distance = Math.hypot(dx, dz);
    group.rotation.y = Math.atan2(dx, dz);

    if (distance > 2.2) {
      const speed = level > 2 ? 7.2 : 6.1;
      group.position.x += dx / (distance || 1) * speed * step;
      group.position.z += dz / (distance || 1) * speed * step;
      motion.current.speed = 1.75;
    } else motion.current.speed = 0;

    // A fast getaway gives the search time to cool off, one wanted star at a time.
    escapeTimer.current = distance > 38 ? escapeTimer.current + step : 0;
    if (escapeTimer.current > 22) {
      escapeTimer.current = 0;
      const next = Math.max(0, level - 1) as AlertLevel;
      useGameStore.setState({ alertLevel: next });
      game.showNotice(next === 0 ? 'Você despistou a polícia.' : 'A busca perdeu força. Continue fugindo.');
    }
    noticeTimer.current = Math.max(0, noticeTimer.current - step);
    if (distance < 1.8 && noticeTimer.current === 0) {
      noticeTimer.current = 4;
      game.showNotice('A viatura está perto. Entre no carro ou ganhe distância.');
    }
  });

  if (alertLevel === 0) return null;
  return <group ref={root}>
    <Person look={OFFICER} motion={motion} />
  </group>;
}
