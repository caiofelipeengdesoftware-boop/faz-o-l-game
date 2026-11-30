import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, BoxGeometry, CylinderGeometry, Points, PointsMaterial, Vector3 } from 'three';
import { onShot } from '../systems/fx';

type Tracer = { mesh: Mesh; life: number }; type Spark = { points: Points; velocities: Vector3[]; life: number; flesh: boolean }; type Casing = { mesh: Mesh; velocity: Vector3; life: number; spin: number };
const UP = new Vector3(0, 1, 0);

/** Rastros de bala, faíscas/sangue de impacto, marcas nas paredes e cápsulas ejetadas. */
export function ShotEffects() {
  const scene = useThree((state) => state.scene);
  const root = useMemo(() => new Group(), []);
  const parts = useMemo(() => ({ tracers: [] as Tracer[], sparks: [] as Spark[], casings: [] as Casing[], decals: [] as { mesh: Mesh; life: number }[] }), []);
  const assets = useMemo(() => ({
    tracerGeo: new CylinderGeometry(0.012, 0.012, 1, 5), tracerMat: new MeshBasicMaterial({ color: '#ffe2a0', transparent: true, blending: AdditiveBlending, depthWrite: false }),
    casingGeo: new BoxGeometry(0.012, 0.012, 0.04), casingMat: new MeshStandardMaterial({ color: '#c9a85a', metalness: 0.9, roughness: 0.3 }),
    decalGeo: new CylinderGeometry(0.05, 0.05, 0.01, 8), decalMat: new MeshBasicMaterial({ color: '#16130f', transparent: true, opacity: 0.8 }),
  }), []);
  useEffect(() => { scene.add(root); return () => { scene.remove(root); }; }, [scene, root]);
  useEffect(() => onShot((shot) => {
    const length = shot.from.distanceTo(shot.to); if (length < 0.5) return;
    const mesh = new Mesh(assets.tracerGeo, assets.tracerMat.clone()); const direction = shot.to.clone().sub(shot.from).normalize();
    mesh.position.copy(shot.from).addScaledVector(direction, length / 2); mesh.scale.set(shot.kind === 'rifle' ? 1.3 : 1, length, shot.kind === 'rifle' ? 1.3 : 1); mesh.quaternion.setFromUnitVectors(UP, direction); root.add(mesh); parts.tracers.push({ mesh, life: 0.07 });
    if (shot.hit !== 'none') {
      const count = shot.hit === 'flesh' ? 9 : 12; const positions = new Float32Array(count * 3); const geo = new BufferGeometry(); geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
      const points = new Points(geo, new PointsMaterial({ color: shot.hit === 'flesh' ? '#b3212b' : '#ffcf7a', size: shot.hit === 'flesh' ? 0.07 : 0.05, transparent: true, depthWrite: false }));
      points.position.copy(shot.to); const velocities = Array.from({ length: count }, () => new Vector3((Math.random() - 0.5) * 3, Math.random() * 2.4, (Math.random() - 0.5) * 3).addScaledVector(direction, -1.2));
      root.add(points); parts.sparks.push({ points, velocities, life: 0.32, flesh: shot.hit === 'flesh' });
      if (shot.hit === 'hard') { const decal = new Mesh(assets.decalGeo, assets.decalMat); decal.position.copy(shot.to).addScaledVector(direction, -0.02); decal.quaternion.setFromUnitVectors(UP, direction); root.add(decal); parts.decals.push({ mesh: decal, life: 14 }); if (parts.decals.length > 40) { const old = parts.decals.shift()!; root.remove(old.mesh); } }
    }
    if (shot.casing) { const mesh = new Mesh(assets.casingGeo, assets.casingMat); mesh.position.copy(shot.from).addScaledVector(direction, -0.4); root.add(mesh); parts.casings.push({ mesh, velocity: new Vector3((Math.random() * 0.8 + 0.7) * (Math.random() > 0.3 ? 1 : -1), 1.6 + Math.random(), (Math.random() - 0.5) * 0.8), life: 1.2, spin: Math.random() * 12 }); }
  }), [assets, parts, root]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    parts.tracers = parts.tracers.filter((tracer) => { tracer.life -= dt; (tracer.mesh.material as MeshBasicMaterial).opacity = Math.max(0, tracer.life / 0.07); if (tracer.life <= 0) { root.remove(tracer.mesh); (tracer.mesh.material as MeshBasicMaterial).dispose(); return false; } return true; });
    parts.sparks = parts.sparks.filter((spark) => {
      spark.life -= dt; const attr = spark.points.geometry.getAttribute('position') as Float32BufferAttribute;
      spark.velocities.forEach((v, i) => { v.y -= 9 * dt; attr.setXYZ(i, attr.getX(i) + v.x * dt, attr.getY(i) + v.y * dt, attr.getZ(i) + v.z * dt); }); attr.needsUpdate = true; (spark.points.material as PointsMaterial).opacity = Math.max(0, spark.life / 0.32);
      if (spark.life <= 0) { root.remove(spark.points); spark.points.geometry.dispose(); (spark.points.material as PointsMaterial).dispose(); return false; } return true;
    });
    parts.casings = parts.casings.filter((c) => { c.life -= dt; c.velocity.y -= 9.8 * dt; c.mesh.position.addScaledVector(c.velocity, dt); c.mesh.rotation.x += c.spin * dt; if (c.mesh.position.y < 0.02) { c.mesh.position.y = 0.02; c.velocity.set(0, 0, 0); c.spin = 0; } if (c.life <= 0) { root.remove(c.mesh); return false; } return true; });
    parts.decals = parts.decals.filter((d) => { d.life -= dt; if (d.life <= 0) { root.remove(d.mesh); return false; } return true; });
  });
  return null;
}
