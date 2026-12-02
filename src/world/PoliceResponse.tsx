import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, PointLight } from 'three';
import { useGameStore } from '../state';
import type { AlertLevel } from '../state/slices/alertSlice';
import { newMotion, Person, type PersonLook } from './Person';

const OFFICERS: PersonLook[] = [
  { skin: '#a96f50', top: '#1d3554', bottom: '#17263d', outfit: 'uniform', hair: 'police-cap', hairColor: '#211c19', badge: true, build: 'male' },
  { skin: '#d6a17e', top: '#263d5e', bottom: '#17263d', outfit: 'uniform', hair: 'bun', hairColor: '#211c19', badge: true, build: 'female' },
  { skin: '#805741', top: '#243b5b', bottom: '#17263d', outfit: 'uniform', hair: 'short', hairColor: '#191817', badge: true, build: 'male' },
  { skin: '#c58d68', top: '#1d3554', bottom: '#17263d', outfit: 'uniform', hair: 'police-cap', hairColor: '#211c19', badge: true, build: 'male' },
];

function PoliceCruiser({ root, red, blue }: { root: RefObject<Group | null>; red: RefObject<PointLight | null>; blue: RefObject<PointLight | null> }) {
  return <group ref={root} visible={false}>
    <group position-y={0.35}>
      <mesh castShadow receiveShadow position-y={0.36}><boxGeometry args={[1.9, 0.68, 4.25]} /><meshPhysicalMaterial color="#e4e5df" metalness={0.3} roughness={0.3} clearcoat={0.6} /></mesh>
      <mesh castShadow position={[0, 0.95, -0.16]}><boxGeometry args={[1.5, 0.58, 1.75]} /><meshPhysicalMaterial color="#1d2c3a" metalness={0.22} roughness={0.24} /></mesh>
      <mesh position={[0, 0.7, 0.35]}><boxGeometry args={[1.94, 0.38, 1.08]} /><meshStandardMaterial color="#243b54" roughness={0.45} /></mesh>
      <mesh position={[0, 0.96, 0.35]}><boxGeometry args={[0.04, 0.14, 1.1]} /><meshStandardMaterial color="#e4e5df" metalness={0.3} roughness={0.3} /></mesh>
      {[-1, 1].flatMap((side) => [-1.38, 1.38].map((z) => <group key={`${side}-${z}`} position={[side * 0.96, 0.16, z]} rotation-z={Math.PI / 2}>
        <mesh><cylinderGeometry args={[0.33, 0.33, 0.18, 16]} /><meshStandardMaterial color="#171a1c" roughness={0.94} /></mesh>
        <mesh position={[0, side * 0.1, 0]}><cylinderGeometry args={[0.18, 0.18, 0.02, 12]} /><meshStandardMaterial color="#aeb6b8" metalness={0.78} roughness={0.3} /></mesh>
      </group>))}
      <mesh position={[0, 1.27, -0.08]}><boxGeometry args={[0.78, 0.1, 0.28]} /><meshStandardMaterial color="#1b2227" roughness={0.28} /></mesh>
      <mesh position={[-0.2, 1.34, -0.08]}><boxGeometry args={[0.26, 0.11, 0.16]} /><meshStandardMaterial color="#e33c36" emissive="#e12c26" emissiveIntensity={2.4} /></mesh>
      <mesh position={[0.2, 1.34, -0.08]}><boxGeometry args={[0.26, 0.11, 0.16]} /><meshStandardMaterial color="#3297ff" emissive="#167dff" emissiveIntensity={2.4} /></mesh>
      <pointLight ref={red} color="#ef3431" intensity={12} distance={10} position={[-0.28, 1.45, -0.08]} />
      <pointLight ref={blue} color="#268cff" intensity={0.5} distance={10} position={[0.28, 1.45, -0.08]} />
      {[-0.57, 0.57].map((x) => <mesh key={x} position={[x, 0.48, 2.15]}><boxGeometry args={[0.38, 0.16, 0.04]} /><meshStandardMaterial color="#f9edcb" emissive="#f8e8b5" emissiveIntensity={1.6} /></mesh>)}
    </group>
  </group>;
}

/** O nível de alerta chama mais agentes, uma viatura e prisão ao alcançar o jogador. */
export function PoliceResponse() {
  const alertLevel = useGameStore((state) => state.alertLevel);
  const officers = useRef<(Group | null)[]>([]);
  const motions = useMemo(() => Array.from({ length: 4 }, () => ({ current: newMotion() })), []);
  const cruiser = useRef<Group>(null);
  const red = useRef<PointLight>(null); const blue = useRef<PointLight>(null);
  const escapeTimer = useRef(0); const noticeTimer = useRef(0); const arrestTimer = useRef(0);
  const lastAlert = useRef<AlertLevel>(0); const arrested = useRef(false);

  const count = alertLevel === 0 ? 0 : Math.min(4, alertLevel);
  useEffect(() => {
    if (alertLevel === 0) {
      lastAlert.current = 0; escapeTimer.current = 0; arrestTimer.current = 0; arrested.current = false;
      return;
    }
    if (alertLevel <= lastAlert.current) return;
    lastAlert.current = alertLevel;
    escapeTimer.current = 0;
    const game = useGameStore.getState();
    const [x, z] = game.playerPosition;
    const yaw = game.playerYaw;
    officers.current.forEach((officer, index) => {
      if (!officer || index >= count) return;
      const angle = yaw + Math.PI + index * 1.04;
      const radius = 12 + (index % 2) * 3;
      officer.position.set(x + Math.sin(angle) * radius, 0, z + Math.cos(angle) * radius);
    });
    game.showNotice(alertLevel >= 3 ? 'Unidades de apoio e uma viatura estão a caminho.' : 'A polícia foi avisada. Afaste-se para despistar a perseguição.');
  }, [alertLevel, count]);

  useFrame((state, delta) => {
    const level = useGameStore.getState().alertLevel;
    if (level === 0) return;
    const step = Math.min(delta, 0.05);
    const game = useGameStore.getState();
    const [x, z] = game.playerPosition;
    let closest = Infinity;

    for (let index = 0; index < count; index++) {
      const group = officers.current[index];
      if (!group) continue;
      const dx = x - group.position.x; const dz = z - group.position.z;
      const distance = Math.hypot(dx, dz);
      closest = Math.min(closest, distance);
      group.rotation.y = Math.atan2(dx, dz);
      if (distance > 1.8) {
        const speed = 5.6 + Math.min(1.5, level * 0.3);
        group.position.x += dx / (distance || 1) * speed * step;
        group.position.z += dz / (distance || 1) * speed * step;
        motions[index].current.speed = 1.65;
      } else motions[index].current.speed = 0;
    }

    if (level >= 3 && cruiser.current) {
      const yaw = game.playerYaw;
      const targetX = x - Math.sin(yaw) * 13;
      const targetZ = z - Math.cos(yaw) * 13;
      const car = cruiser.current;
      car.visible = true;
      if (Math.hypot(car.position.x - targetX, car.position.z - targetZ) > 42) car.position.set(targetX, 0, targetZ);
      else { car.position.x += (targetX - car.position.x) * Math.min(1, step * 1.6); car.position.z += (targetZ - car.position.z) * Math.min(1, step * 1.6); }
      car.rotation.y = yaw;
      const flash = Math.sin(state.clock.elapsedTime * 11) > 0;
      if (red.current) red.current.intensity = flash ? 13 : 0.25;
      if (blue.current) blue.current.intensity = flash ? 0.25 : 13;
    } else if (cruiser.current) cruiser.current.visible = false;

    if (!game.isDriving && closest < 1.55 && !arrested.current) {
      arrestTimer.current += step;
      if (arrestTimer.current > 2.1) {
        arrested.current = true;
        const fine = Math.min(game.wallet, 150 + level * 120);
        if (fine > 0) game.spendMoney(fine);
        game.setDriving(false); game.restorePlayer(); game.refillAllAmmo(); game.restorePlayerAt(0, -8); game.clearAlert();
        game.showNotice(fine > 0 ? `Você foi detido. A fiança custou R$ ${fine.toLocaleString('pt-BR')}.` : 'Você foi detido e liberado na delegacia.');
        return;
      }
    } else arrestTimer.current = 0;

    escapeTimer.current = closest > 42 ? escapeTimer.current + step : 0;
    if (escapeTimer.current > 24) {
      escapeTimer.current = 0;
      const next = Math.max(0, level - 1) as AlertLevel;
      useGameStore.setState({ alertLevel: next });
      game.showNotice(next === 0 ? 'Você despistou a polícia.' : 'A busca perdeu força. Continue se afastando.');
    }
    noticeTimer.current = Math.max(0, noticeTimer.current - step);
    if (closest < 4 && noticeTimer.current === 0) {
      noticeTimer.current = 5;
      game.showNotice(game.isDriving ? 'A viatura está logo atrás. Acelere para escapar.' : 'A polícia está fechando o cerco. Fuja ou aceite a prisão.');
    }
  });

  if (alertLevel === 0) return null;
  return <>
    {Array.from({ length: count }, (_, index) => <group key={index} ref={(node) => { officers.current[index] = node; }}>
      <Person look={OFFICERS[index]} motion={motions[index]} />
    </group>)}
    <PoliceCruiser root={cruiser} red={red} blue={blue} />
  </>;
}
