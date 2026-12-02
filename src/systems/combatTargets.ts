import { Vector3, type Object3D, type Raycaster } from 'three';

const targets = new Map<string, { object: Object3D; hit: (damage: number) => void }>();
const targetRoots = new Set<Object3D>();
export function registerCombatTarget(id: string, object: Object3D, hit: (damage: number) => void) {
  const previous = targets.get(id);
  if (previous) targetRoots.delete(previous.object);
  targets.set(id, { object, hit });
  targetRoots.add(object);
}
export function unregisterCombatTarget(id: string) {
  const target = targets.get(id);
  if (target) targetRoots.delete(target.object);
  targets.delete(id);
}
export function isCombatTargetObject(object: Object3D) {
  for (let parent: Object3D | null = object; parent; parent = parent.parent) if (targetRoots.has(parent)) return true;
  return false;
}
export function hitCombatTarget(raycaster: Raycaster, maxDistance = Infinity, damage = 1) {
  const entries = Array.from(targets.entries());
  if (!entries.length) return false;
  const intersections = raycaster.intersectObjects(entries.map(([, target]) => target.object), true);
  const first = intersections.find((hit) => hit.distance <= maxDistance);
  const hitObject = first?.object;
  if (!hitObject) return false;
  for (let parent: Object3D | null = hitObject; parent; parent = parent.parent) {
    const target = entries.find(([, value]) => value.object === parent)?.[1];
    if (target) { target.hit(damage); return true; }
  }
  return false;
}

export function hitNearestCombatTarget(origin: Vector3, maxDistance: number) {
  let closest: { hit: () => void; distance: number } | null = null;
  const targetPosition = new Vector3();
  for (const target of targets.values()) {
    target.object.getWorldPosition(targetPosition);
    const distance = targetPosition.distanceTo(origin);
    if (distance <= maxDistance && (!closest || distance < closest.distance)) closest = { hit: () => target.hit(1), distance };
  }
  if (!closest) return false;
  closest.hit();
  return true;
}
