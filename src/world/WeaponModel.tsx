import { skinOf, type WeaponId } from '../data/weapons';

const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, extra: { metal?: number; rough?: number; emissive?: string; ei?: number; rx?: number } = {}) =>
  <mesh castShadow position={[x, y, z]} rotation-x={extra.rx ?? 0}><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={color} metalness={extra.metal ?? 0.55} roughness={extra.rough ?? 0.4} emissive={extra.emissive ?? '#000000'} emissiveIntensity={extra.ei ?? 0} /></mesh>;
const cyl = (r: number, len: number, x: number, y: number, z: number, color: string, metal = 0.7) =>
  <mesh castShadow position={[x, y, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[r, r, len, 12]} /><meshStandardMaterial color={color} metalness={metal} roughness={0.35} /></mesh>;

/** Armas procedurais. Referencial: origem na empunhadura, cano para +z, topo para +y. */
export function WeaponModel({ id, skin }: { id: WeaponId; skin: string }) {
  const s = skinOf(id, skin);
  if (id === 'pistol') return <group>
    {box(0.036, 0.05, 0.21, 0, 0.055, 0.09, s.body)}{box(0.03, 0.045, 0.17, 0, 0.012, 0.07, s.body)}
    {box(0.038, 0.012, 0.19, 0, 0.083, 0.095, s.accent, { emissive: s.glow, ei: 0.7 })}
    {box(0.012, 0.02, 0.04, 0, 0.088, 0.17, s.trim)}{box(0.036, 0.1, 0.05, 0, -0.04, -0.008, s.grip, { metal: 0.1, rough: 0.8, rx: -0.2 })}
    {box(0.006, 0.03, 0.05, 0, -0.012, 0.045, s.trim)}
    {[-1, 1].map((side) => <mesh key={side} position={[side * 0.022, 0.07, 0.2]} rotation={[0, 0, side * 0.6]}><boxGeometry args={[0.006, 0.03, 0.05]} /><meshStandardMaterial color={s.trim} metalness={0.8} roughness={0.25} /></mesh>)}
  </group>;
  if (id === 'revolver') return <group>
    {box(0.032, 0.045, 0.27, 0, 0.065, 0.16, s.body)}{box(0.018, 0.012, 0.25, 0, 0.095, 0.16, s.accent, { emissive: s.glow, ei: 0.6 })}
    {cyl(0.04, 0.075, 0, 0.045, 0.03, s.trim)}{box(0.036, 0.06, 0.08, 0, 0.03, -0.03, s.body)}
    {box(0.014, 0.035, 0.03, 0, 0.082, -0.055, s.trim)}{box(0.036, 0.11, 0.055, 0, -0.045, -0.035, s.grip, { metal: 0.1, rough: 0.8, rx: -0.28 })}
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0.0175, 0.065, 0.06 + i * 0.045]}><boxGeometry args={[0.004, 0.02, 0.025]} /><meshStandardMaterial color={s.accent} emissive={s.glow} emissiveIntensity={0.6} /></mesh>)}
  </group>;
  if (id === 'rifle') return <group position={[0, 0, 0.08]}>
    {box(0.046, 0.072, 0.34, 0, 0.06, 0.02, s.body)}{box(0.05, 0.06, 0.22, 0, 0.055, 0.3, s.body)}{cyl(0.012, 0.3, 0, 0.065, 0.58, s.trim)}{cyl(0.018, 0.06, 0, 0.065, 0.74, s.trim)}
    {box(0.049, 0.012, 0.3, 0, 0.1, 0.03, s.trim, { rough: 0.3 })}{box(0.05, 0.01, 0.2, 0, 0.088, 0.3, s.accent, { emissive: s.glow, ei: 0.8 })}
    {box(0.04, 0.12, 0.06, 0, -0.03, -0.01, s.grip, { metal: 0.1, rough: 0.8, rx: -0.3 })}
    {box(0.036, 0.15, 0.075, 0, -0.07, 0.12, s.body, { rx: 0.35 })}{box(0.037, 0.04, 0.06, 0, -0.145, 0.15, s.accent, { emissive: s.glow, ei: 0.9, rx: 0.35 })}
    {box(0.04, 0.1, 0.24, 0, 0.04, -0.22, s.body)}{box(0.042, 0.024, 0.08, 0, 0.01, -0.35, s.trim)}
    {[0.1, 0.2, 0.34].map((z) => <mesh key={z} position={[0.026, 0.06, z]}><sphereGeometry args={[0.009, 8, 6]} /><meshStandardMaterial color={s.accent} emissive={s.glow} emissiveIntensity={1.4} /></mesh>)}
  </group>;
  return null;
}
/** Posição da boca do cano em relação à empunhadura, para o clarão do tiro. */
export const MUZZLE_Z: Record<WeaponId, number> = { fist: 0, pistol: 0.22, revolver: 0.3, rifle: 0.84 };
