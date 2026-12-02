import { skinOf, type WeaponId } from '../data/weapons';

/** Silhueta 2D de cada arma, nas cores da skin escolhida (usada na roda de armas e na aba Armas). */
export function WeaponIcon({ id, skin, size = 120 }: { id: WeaponId; skin: string; size?: number }) {
  const s = skinOf(id, skin);
  return <svg viewBox="0 0 200 90" width={size} height={size * 0.45} role="img" aria-label={id} style={{ filter: `drop-shadow(0 0 4px ${s.glow}55)` }}>
    {id === 'pistol' && <g><rect x="44" y="26" width="112" height="26" rx="3" fill={s.body} stroke={s.trim} strokeWidth="1.5" /><rect x="48" y="30" width="104" height="5" fill={s.accent} /><path d="M150 26 L170 20 L166 34 Z" fill={s.trim} /><path d="M50 52 L82 52 L74 82 L54 82 Z" fill={s.grip} stroke={s.trim} strokeWidth="1" /><path d="M88 52 q10 12 22 0" fill="none" stroke={s.trim} strokeWidth="2" /></g>}
    {id === 'revolver' && <g><rect x="62" y="22" width="112" height="16" rx="2" fill={s.body} stroke={s.trim} strokeWidth="1.5" /><rect x="66" y="25" width="104" height="3" fill={s.accent} /><rect x="38" y="24" width="48" height="30" rx="6" fill={s.body} stroke={s.trim} strokeWidth="1.5" /><circle cx="64" cy="39" r="12" fill={s.trim} opacity=".85" /><path d="M40 52 L72 54 L60 84 L36 80 Z" fill={s.grip} stroke={s.trim} strokeWidth="1" /><path d="M72 54 q8 12 20 2" fill="none" stroke={s.trim} strokeWidth="2" /></g>}
    {id === 'rifle' && <g><rect x="6" y="34" width="52" height="22" rx="4" fill={s.body} stroke={s.trim} strokeWidth="1.5" /><rect x="52" y="30" width="86" height="22" rx="3" fill={s.body} stroke={s.trim} strokeWidth="1.5" /><rect x="56" y="33" width="78" height="4" fill={s.accent} /><rect x="136" y="35" width="52" height="8" fill={s.trim} /><rect x="184" y="32" width="10" height="14" fill={s.trim} /><path d="M84 52 q4 34 26 30 L112 52 Z" fill={s.body} stroke={s.trim} strokeWidth="1.5" /><circle cx="100" cy="68" r="4" fill={s.glow} /><path d="M58 52 L70 52 L66 78 L54 78 Z" fill={s.grip} stroke={s.trim} strokeWidth="1" /></g>}
    {id === 'fist' && <g><rect x="62" y="22" width="78" height="46" rx="14" fill={s.body} stroke={s.trim} strokeWidth="2" />{[0, 1, 2, 3].map((i) => <line key={i} x1={78 + i * 14} y1="24" x2={78 + i * 14} y2="40" stroke={s.trim} strokeWidth="2" />)}<rect x="52" y="44" width="22" height="22" rx="8" fill={s.body} stroke={s.trim} strokeWidth="2" /></g>}
  </svg>;
}
