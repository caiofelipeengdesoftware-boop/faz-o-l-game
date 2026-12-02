import { useEffect, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, type Group } from 'three';
import { useGameStore } from '../state';
import { consumeInteraction, gameInput } from '../systems/gameInput';
import { BATTLE_ROYALE_LOOT, getBattleRoyaleZoneRadius, jumpFromPlane } from '../systems/battleRoyale';
import { setHint } from '../systems/hints';

function SupplyCrate({ position, opened, kind }: { position: [number, number, number]; opened: boolean; kind: 'weapon' | 'ammo' | 'health' | 'armor' }) {
  const accent = kind === 'health' ? '#7fd28d' : kind === 'armor' ? '#68c9f4' : kind === 'ammo' ? '#f2c45e' : '#e99455';
  return <group position={position} visible={!opened}>
    <mesh castShadow receiveShadow position-y={0.55}><boxGeometry args={[1.25, 0.9, 0.95]} /><meshStandardMaterial color="#41443d" roughness={0.78} /></mesh>
    <mesh position-y={0.56}><boxGeometry args={[1.29, 0.12, 0.99]} /><meshStandardMaterial color={accent} metalness={0.42} roughness={0.38} /></mesh>
    <mesh position={[0, 0.55, 0.49]}><boxGeometry args={[0.22, 0.2, 0.035]} /><meshStandardMaterial color="#f1f0e5" metalness={0.35} roughness={0.3} emissive={accent} emissiveIntensity={0.25} /></mesh>
    <pointLight position={[0, 1.2, 0]} color={accent} intensity={1.1} distance={5} />
  </group>;
}

function DropPlane({ root, propeller }: { root: RefObject<Group | null>; propeller: RefObject<Group | null> }) {
  return <group ref={root} visible={false}>
    <mesh castShadow rotation-x={Math.PI / 2}><cylinderGeometry args={[0.42, 0.56, 5.2, 14]} /><meshPhysicalMaterial color="#d9d9d0" metalness={0.38} roughness={0.36} clearcoat={0.4} /></mesh>
    <mesh castShadow position-y={0.02}><boxGeometry args={[9, 0.17, 1.15]} /><meshStandardMaterial color="#426b7c" metalness={0.3} roughness={0.42} /></mesh>
    <mesh castShadow position={[0, 0.16, -1.95]}><boxGeometry args={[2.5, 0.13, 1.1]} /><meshStandardMaterial color="#d9d9d0" metalness={0.3} roughness={0.4} /></mesh>
    <mesh castShadow position={[0, 0.52, -2.35]}><boxGeometry args={[0.16, 0.78, 0.88]} /><meshStandardMaterial color="#426b7c" roughness={0.46} /></mesh>
    {[-1.05, -0.25, 0.55, 1.35].map((z) => <mesh key={z} position={[0, 0.43, z]}><boxGeometry args={[0.04, 0.35, 0.42]} /><meshStandardMaterial color="#8bb0b4" emissive="#38606a" emissiveIntensity={0.3} /></mesh>)}
    <group ref={propeller} position={[0, 0, 2.7]}><mesh rotation-z={0.2}><boxGeometry args={[0.16, 1.15, 0.08]} /><meshStandardMaterial color="#31393b" metalness={0.55} /></mesh><mesh rotation-z={Math.PI / 2 + 0.2}><boxGeometry args={[0.16, 1.15, 0.08]} /><meshStandardMaterial color="#31393b" metalness={0.55} /></mesh></group>
  </group>;
}

/** A compact four-person battle-royale round built into Aurora's existing city. */
export function BattleRoyaleWorld() {
  const mode = useGameStore((state) => state.battleRoyaleMode);
  const phase = useGameStore((state) => state.battleRoyalePhase);
  const center = useGameStore((state) => state.battleRoyaleZoneCenter);
  const radius = useGameStore((state) => state.battleRoyaleZoneRadius);
  const openedCrates = useGameStore((state) => state.battleRoyaleOpenedCrates);
  const plane = useRef<Group>(null); const propeller = useRef<Group>(null);
  const flightTime = useRef(0); const zoneTime = useRef(0); const damageTime = useRef(0); const lastUiTick = useRef(-1);

  useEffect(() => () => { for (const crate of BATTLE_ROYALE_LOOT) setHint(`br-loot-${crate.id}`, null); }, []);

  useFrame((_, delta) => {
    if (!mode) { if (plane.current) plane.current.visible = false; return; }
    if (!gameInput.enabled) return;
    const step = Math.min(delta, 0.05);
    const game = useGameStore.getState();
    flightTime.current += step;
    const progress = (flightTime.current % 24) / 24;
    if (plane.current) {
      plane.current.visible = game.battleRoyalePhase === 'boarding' || game.battleRoyalePhase === 'falling';
      plane.current.position.set(-155 + progress * 310, 67, -54 + Math.sin(progress * Math.PI * 2) * 9);
      plane.current.rotation.y = Math.PI / 2;
    }
    if (propeller.current) propeller.current.rotation.z += step * 20;

    if (game.battleRoyalePhase === 'boarding' && ((gameInput.jumpPressed && !gameInput.interactionClaimed) || consumeInteraction())) {
      if (gameInput.interactPressed) consumeInteraction();
      jumpFromPlane();
    }

    if (game.battleRoyalePhase === 'landed') {
      zoneTime.current += step; damageTime.current += step;
      const uiTick = Math.floor(zoneTime.current * 2);
      if (uiTick !== lastUiTick.current) {
        lastUiTick.current = uiTick;
        game.setBattleRoyaleElapsed(zoneTime.current);
        game.setBattleRoyaleZone(getBattleRoyaleZoneRadius(zoneTime.current));
      }
      const distance = Math.hypot(game.playerPosition[0] - center[0], game.playerPosition[1] - center[1]);
      if (distance > radius && damageTime.current > 2.5) {
        damageTime.current = 0;
        game.damagePlayer(7);
        game.showNotice('Você está fora da área segura! Volte para dentro do círculo.');
      } else if (distance <= radius) damageTime.current = 0;
    }

    if (game.battleRoyalePhase === 'landed') BATTLE_ROYALE_LOOT.forEach((crate) => {
      const distance = Math.hypot(game.playerPosition[0] - crate.position[0], game.playerPosition[1] - crate.position[2]);
      const available = !game.battleRoyaleOpenedCrates.includes(crate.id);
      setHint(`br-loot-${crate.id}`, available && distance < 3.1 ? `Baú: ${crate.label} · E / Y para abrir` : null);
      if (available && distance < 2.7 && gameInput.interactPressed && consumeInteraction()) {
        if (!game.openBattleRoyaleCrate(crate.id)) return;
        game.addBattleRoyaleXp(25);
        if (crate.kind === 'weapon' && crate.weapon) {
          game.setWeapon(crate.weapon);
          game.addAmmo(crate.weapon, crate.amount);
        } else if (crate.kind === 'ammo') {
          game.addAmmo(game.weapon === 'fist' ? 'pistol' : game.weapon, crate.amount);
        } else if (crate.kind === 'health') {
          useGameStore.setState((state) => ({ playerHealth: Math.min(100, state.playerHealth + crate.amount) }));
        } else {
          useGameStore.setState((state) => ({ playerArmor: Math.min(100, state.playerArmor + crate.amount) }));
        }
        game.showNotice(`${crate.label} coletado · +25 XP`);
      }
    });
  });

  if (!mode) return null;
  const active = phase !== 'off' && phase !== 'eliminated' && phase !== 'victory';
  return <>
    <DropPlane root={plane} propeller={propeller} />
    {active && <mesh rotation-x={-Math.PI / 2} position={[center[0], 0.09, center[1]]}>
      <ringGeometry args={[radius - 0.48, radius, 112]} />
      <meshBasicMaterial color="#6ce4df" transparent opacity={0.68} side={DoubleSide} depthWrite={false} />
    </mesh>}
    {phase === 'falling' && <group position={[0, 2.9, 0]}>
      <mesh position-y={0.82} castShadow><sphereGeometry args={[1.7, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshPhysicalMaterial color="#e7aa57" side={DoubleSide} roughness={0.68} /></mesh>
      {[-1, -0.33, 0.33, 1].map((x) => <mesh key={x} position={[x * 0.48, 0.18, 0]} rotation-z={x * -0.28}><cylinderGeometry args={[0.018, 0.018, 1.38, 5]} /><meshStandardMaterial color="#ece4d0" roughness={0.7} /></mesh>)}
    </group>}
    {BATTLE_ROYALE_LOOT.map((crate) => <group key={crate.id}>
      <SupplyCrate position={crate.position} opened={openedCrates.includes(crate.id)} kind={crate.kind} />
      {phase === 'landed' && !openedCrates.includes(crate.id) && <mesh position={[crate.position[0], 2, crate.position[2]]}><cylinderGeometry args={[0.14, 0.14, 0.05, 12]} /><meshBasicMaterial color={crate.kind === 'health' ? '#7fd28d' : crate.kind === 'armor' ? '#68c9f4' : crate.kind === 'ammo' ? '#f2c45e' : '#e99455'} transparent opacity={0.9} /></mesh>}
    </group>)}
  </>;
}
