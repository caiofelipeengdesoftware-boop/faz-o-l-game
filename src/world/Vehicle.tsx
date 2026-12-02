import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { ExtrudeGeometry, MathUtils, Quaternion, Shape, Vector2, Vector3 } from 'three';
import { consumeInteraction, gameInput } from '../systems/gameInput';
import { playHorn, playImpact, updateEngineSound } from '../systems/audio';
import { playWeaponShot } from '../systems/sound';
import { hitCombatTarget, isCombatTargetObject } from '../systems/combatTargets';
import { useGameStore } from '../state';

const sedanShape = new Shape();
sedanShape.moveTo(-2.12, 0.08);
sedanShape.lineTo(2.08, 0.08);
sedanShape.quadraticCurveTo(2.3, 0.12, 2.22, 0.38);
sedanShape.lineTo(2.02, 0.53);
sedanShape.lineTo(1.06, 0.64);
sedanShape.lineTo(0.58, 1.22);
sedanShape.quadraticCurveTo(0.45, 1.34, 0.22, 1.35);
sedanShape.lineTo(-0.76, 1.35);
sedanShape.quadraticCurveTo(-0.99, 1.34, -1.13, 1.18);
sedanShape.lineTo(-1.72, 0.63);
sedanShape.lineTo(-2.12, 0.52);
sedanShape.quadraticCurveTo(-2.28, 0.42, -2.12, 0.08);
const sedanGeometry = new ExtrudeGeometry(sedanShape, { depth: 1.62, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.045, bevelThickness: 0.04, curveSegments: 5 });
sedanGeometry.rotateY(-Math.PI / 2);
sedanGeometry.translate(0.81, 0, 0);

function AlloyWheel({ side, z }: { side: number; z: number }) {
  return <group position={[side * 0.97, -0.36, z]} rotation-z={Math.PI / 2}>
    <mesh castShadow><cylinderGeometry args={[0.35, 0.35, 0.24, 28]} /><meshStandardMaterial color="#171a1d" roughness={0.92} /></mesh>
    <mesh position={[0, side * 0.125, 0]}><torusGeometry args={[0.235, 0.025, 8, 24]} /><meshStandardMaterial color="#aeb4b6" metalness={0.86} roughness={0.24} /></mesh>
    <mesh position={[0, side * 0.129, 0]}><cylinderGeometry args={[0.19, 0.19, 0.018, 24]} /><meshStandardMaterial color="#737d82" metalness={0.82} roughness={0.28} /></mesh>
    <mesh position={[0, side * 0.141, 0]}><cylinderGeometry args={[0.07, 0.07, 0.026, 16]} /><meshStandardMaterial color="#c6c9c7" metalness={0.9} roughness={0.2} /></mesh>
    {Array.from({ length: 5 }, (_, index) => <mesh key={index} position={[0, side * 0.145, 0]} rotation-y={index * Math.PI * 2 / 5}>
      <boxGeometry args={[0.045, 0.02, 0.28]} /><meshStandardMaterial color="#d0d2cf" metalness={0.82} roughness={0.25} />
    </mesh>)}
  </group>;
}

function VehicleBody({ color = '#ddd9cb', headlightsOn = false }: { color?: string; headlightsOn?: boolean }) {
  const paint = <meshPhysicalMaterial color={color} metalness={0.56} roughness={0.27} clearcoat={0.76} clearcoatRoughness={0.2} />;
  const glass = <meshPhysicalMaterial color="#243b49" metalness={0.28} roughness={0.16} clearcoat={0.9} clearcoatRoughness={0.08} />;
  return <group>
    <group position-y={-0.3}>
    <mesh castShadow receiveShadow geometry={sedanGeometry}>{paint}</mesh>
    {/* Glazed cabin, sloped windshields and visible pillars */}
    <mesh castShadow position={[0, 1.13, -0.18]}><boxGeometry args={[1.31, 0.15, 1.02]} />{paint}</mesh>
    <mesh position={[0, 0.96, 0.78]} rotation-x={-0.5}><boxGeometry args={[1.38, 0.56, 0.035]} />{glass}</mesh>
    <mesh position={[0, 0.96, -1.04]} rotation-x={0.48}><boxGeometry args={[1.32, 0.48, 0.035]} />{glass}</mesh>
    {[-1, 1].map((side) => <group key={side}>
      <mesh position={[side * 0.815, 0.94, 0.25]}><boxGeometry args={[0.024, 0.38, 0.55]} />{glass}</mesh>
      <mesh position={[side * 0.815, 0.94, -0.49]}><boxGeometry args={[0.024, 0.38, 0.59]} />{glass}</mesh>
      <mesh position={[side * 0.83, 0.96, -0.12]} rotation-x={-0.32}><boxGeometry args={[0.075, 0.58, 0.08]} />{paint}</mesh>
      <mesh castShadow position={[side * 0.86, 0.77, 0.94]} rotation-z={side * -0.08}><boxGeometry args={[0.16, 0.12, 0.27]} />{paint}</mesh>
      <mesh position={[side * 0.83, 0.55, 0.6]}><boxGeometry args={[0.018, 0.04, 0.04]} /><meshStandardMaterial color="#e6e0cb" metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[side * 0.83, 0.55, -0.22]}><boxGeometry args={[0.018, 0.04, 0.04]} /><meshStandardMaterial color="#e6e0cb" metalness={0.6} roughness={0.3} /></mesh>
    </group>)}
    {/* Bumpers, grille, registration plate, mirrors and lighting */}
    <mesh position={[0, 0.2, 2.18]}><boxGeometry args={[1.52, 0.16, 0.12]} /><meshStandardMaterial color="#353a3c" metalness={0.62} roughness={0.34} /></mesh>
    <mesh position={[0, 0.31, 2.105]}><boxGeometry args={[0.66, 0.2, 0.035]} /><meshStandardMaterial color="#202528" metalness={0.38} roughness={0.42} /></mesh>
    {[-1, 1].map((side) => <mesh key={side} position={[side * 0.53, 0.51, 2.08]}><boxGeometry args={[0.37, 0.17, 0.05]} /><meshStandardMaterial color="#d9e5e8" emissive="#e8f1ed" emissiveIntensity={headlightsOn ? 2.5 : 0.22} roughness={0.17} /></mesh>)}
    {headlightsOn && [-0.53, 0.53].map((x) => <pointLight key={x} position={[x, 0.49, 2.2]} color="#ffe9bd" intensity={5} distance={16} decay={2} />)}
    <mesh position={[0, 0.16, -2.17]}><boxGeometry args={[1.52, 0.14, 0.12]} /><meshStandardMaterial color="#33383b" metalness={0.62} roughness={0.34} /></mesh>
    {[-1, 1].map((side) => <mesh key={side} position={[side * 0.55, 0.48, -2.09]}><boxGeometry args={[0.34, 0.18, 0.04]} /><meshStandardMaterial color="#9f251e" emissive="#bb231a" emissiveIntensity={headlightsOn ? 1.2 : 0.24} roughness={0.3} /></mesh>)}
    <mesh position={[0, 0.28, 2.252]}><boxGeometry args={[0.36, 0.09, 0.012]} /><meshStandardMaterial color="#e6e5df" roughness={0.65} /></mesh>
    <mesh position={[0, 0.27, -2.231]}><boxGeometry args={[0.36, 0.09, 0.012]} /><meshStandardMaterial color="#e6e5df" roughness={0.65} /></mesh>
    </group>
    {[-1, 1].flatMap((side) => [-1.35, 1.35].map((z) => <AlloyWheel key={`${side}-${z}`} side={side} z={z} />))}
    <mesh position={[0, 0.41, 1.44]}><boxGeometry args={[0.08, 0.2, 0.035]} /><meshStandardMaterial color="#e7c86d" metalness={0.6} roughness={0.28} /></mesh>
  </group>;
}

export function Vehicle() {
  const body = useRef<RapierRigidBody>(null);
  const speed = useRef(0);
  const clock = useRef(0);
  const cameraTarget = useRef(new Vector3());
  const cameraOffset = useRef(new Vector3());
  const desiredCamera = useRef(new Vector3());
  const quaternion = useRef(new Quaternion());
  const cameraYaw = useRef(0);
  const cameraPitch = useRef(0.22);
  const forward = useRef(new Vector3());
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);
  const raycaster = useThree((state) => state.raycaster);
  const isDriving = useGameStore((state) => state.isDriving);
  const cameraMode = useGameStore((state) => state.cameraMode);
  const headlightsOn = useGameStore((state) => state.headlightsOn);
  const night = useGameStore((state) => state.timeOfDay === 'night');
  const fireCooldown = useRef(0);
  const hornWas = useRef(false);

  useFrame((_, delta) => {
    const rigidBody = body.current;
    if (!rigidBody) return;
    const dt = Math.min(delta, 0.05);
    if (!gameInput.enabled) { updateEngineSound(speed.current, false); return; }
    const store = useGameStore.getState();
    const position = rigidBody.translation();
    updateEngineSound(speed.current, isDriving);
    fireCooldown.current = Math.max(0, fireCooldown.current - dt);
    if (gameInput.horn && !hornWas.current) playHorn();
    hornWas.current = gameInput.horn;
    clock.current += dt;
    if (clock.current > 0.12) {
      store.setVehiclePosition(position.x, position.z);
      if (store.isDriving) {
        store.setPlayerPosition(position.x, position.z);
        const facing = rigidBody.rotation();
        store.setPlayerYaw(Math.atan2(2 * (facing.w * facing.y + facing.x * facing.z), 1 - 2 * (facing.y * facing.y + facing.z * facing.z)));
      }
      clock.current = 0;
    }
    if (gameInput.vehiclePressed && (store.isDriving || Math.hypot(position.x - store.playerPosition[0], position.z - store.playerPosition[1]) < 4.5) && consumeInteraction()) {
      if (store.isDriving) {
        quaternion.current.set(rigidBody.rotation().x, rigidBody.rotation().y, rigidBody.rotation().z, rigidBody.rotation().w);
        const exit = new Vector3(1.8, 0, 0).applyQuaternion(quaternion.current).add(new Vector3(position.x, 0.92, position.z));
        store.setPlayerPosition(exit.x, exit.z);
        store.setDriving(false);
      } else store.setDriving(true);
    }

    if (!isDriving) {
      speed.current = MathUtils.damp(speed.current, 0, 1.5, dt);
      const velocity = rigidBody.linvel();
      rigidBody.setLinvel({ x: velocity.x * 0.94, y: velocity.y, z: velocity.z * 0.94 }, true);
      return;
    }

    const stickThrottle = gameInput.moveY > 0 ? gameInput.moveY : 0;
    const stickReverse = gameInput.moveY < 0 ? -gameInput.moveY : 0;
    const throttle = Math.max(gameInput.throttle, stickThrottle);
    const reverse = Math.max(gameInput.reverse, stickReverse);
    const desired = gameInput.handbrake ? 0 : gameInput.brake ? (speed.current > 0.45 ? 0 : -reverse * 7) : throttle * 22;
    speed.current = MathUtils.damp(speed.current, desired, gameInput.handbrake ? 8 : desired === 0 ? 3.2 : 2.6, dt);
    const yawRate = gameInput.moveX * Math.min(1, Math.abs(speed.current) / 3.5) * Math.sign(speed.current) * (gameInput.handbrake ? 2.15 : 1.35);
    rigidBody.setAngvel({ x: 0, y: yawRate, z: 0 }, true);
    const rotation = rigidBody.rotation();
    quaternion.current.set(rotation.x, rotation.y, rotation.z, rotation.w);
    forward.current.set(0, 0, 1).applyQuaternion(quaternion.current);
    const velocity = rigidBody.linvel();
    rigidBody.setLinvel({ x: forward.current.x * speed.current, y: velocity.y, z: forward.current.z * speed.current }, true);

    const bodyYaw = Math.atan2(2 * (rotation.w * rotation.y + rotation.x * rotation.z), 1 - 2 * (rotation.y * rotation.y + rotation.z * rotation.z));
    cameraYaw.current -= gameInput.lookX * dt * 1.8;
    cameraPitch.current = MathUtils.clamp(cameraPitch.current - gameInput.lookY * dt * 1.3, -0.05, 0.55);
    forward.current.set(Math.sin(bodyYaw + (gameInput.lookBack ? Math.PI : 0)), 0, Math.cos(bodyYaw + (gameInput.lookBack ? Math.PI : 0)));
    if (cameraMode === 'first') {
      cameraTarget.current.set(position.x, position.y + 1.08, position.z);
      camera.position.lerp(cameraTarget.current, 1 - Math.exp(-14 * dt));
      camera.lookAt(desiredCamera.current.copy(cameraTarget.current).addScaledVector(forward.current, 12));
    } else {
      const followYaw = bodyYaw + cameraYaw.current + (gameInput.lookBack ? Math.PI : 0);
      const followDistance = 8;
      cameraTarget.current.set(position.x, position.y + 0.75, position.z);
      cameraOffset.current.set(Math.sin(followYaw) * followDistance, 2.9 + cameraPitch.current * 3, -Math.cos(followYaw) * followDistance);
      desiredCamera.current.copy(cameraTarget.current).add(cameraOffset.current);
      camera.position.lerp(desiredCamera.current, 1 - Math.exp(-4 * dt));
      camera.lookAt(cameraTarget.current);
    }
    if (gameInput.fire && fireCooldown.current === 0 && store.missionPhase === 'shootout' && store.spendAmmo()) {
      raycaster.far = 100;
      raycaster.setFromCamera(new Vector2(0, 0), camera);
      const obstruction = raycaster.intersectObjects(scene.children, true).find((hit) => hit.distance > 0.35 && !isCombatTargetObject(hit.object));
      if (hitCombatTarget(raycaster, (obstruction?.distance ?? 100) + 0.06)) playImpact();
      playWeaponShot('pistol', 0.8); fireCooldown.current = 0.24;
    }
  });

  return <RigidBody ref={body} type="dynamic" colliders={false} mass={1120} canSleep={false} enabledRotations={[false, true, false]} linearDamping={0.35} angularDamping={4} position={[0, 0.72, -3]}>
    <CuboidCollider args={[0.96, 0.64, 2.2]} friction={0.85} restitution={0.05} />
    <VehicleBody headlightsOn={headlightsOn || night} />
  </RigidBody>;
}

export function ParkedCar({ position, color }: { position: [number, number, number]; color: string }) {
  const night = useGameStore((state) => state.timeOfDay === 'night');
  return <RigidBody type="fixed" colliders={false} position={position}>
    <CuboidCollider args={[0.92, 0.62, 2.08]} />
    <VehicleBody color={color} headlightsOn={night} />
  </RigidBody>;
}
