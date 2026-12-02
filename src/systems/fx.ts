import type { Vector3 } from 'three';
export type ShotFx = { from: Vector3; to: Vector3; hit: 'flesh' | 'hard' | 'none'; kind: 'pistol' | 'revolver' | 'rifle'; casing: boolean };
const listeners = new Set<(shot: ShotFx) => void>();
export function onShot(listener: (shot: ShotFx) => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function emitShot(shot: ShotFx) { listeners.forEach((listener) => listener(shot)); }
