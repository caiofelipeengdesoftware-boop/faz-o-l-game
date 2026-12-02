import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../state';
import { WEAPONS, WEAPON_ORDER, type WeaponId } from '../data/weapons';
import { WeaponIcon } from './WeaponIcon';

const SLICE = [-90, 0, 90, 180] as const; // cima, direita, baixo, esquerda
const SLOT_ORDER: WeaponId[] = ['pistol', 'rifle', 'fist', 'revolver'];

/** Roda de armas: segure Tab (teclado) ou LB (controle); aponte com o mouse ou o analógico direito e solte para equipar. */
export function WeaponWheel() {
  const open = useGameStore((state) => state.wheelOpen); const current = useGameStore((state) => state.weapon);
  const mags = useGameStore((state) => state.mags); const reserves = useGameStore((state) => state.reserves); const skins = useGameStore((state) => state.skins);
  const [hover, setHover] = useState<WeaponId>(current); const hoverRef = useRef<WeaponId>(current);
  useEffect(() => { if (open) { setHover(current); hoverRef.current = current; } else if (hoverRef.current !== useGameStore.getState().weapon && hoverRef.current) { /* aplicado no fechamento abaixo */ } }, [open, current]);
  useEffect(() => {
    if (!open) return; const select = (id: WeaponId) => { hoverRef.current = id; setHover(id); };
    let frame = 0; const poll = () => {
      frame = requestAnimationFrame(poll); const pad = Array.from(navigator.getGamepads?.() ?? []).find((item) => item?.connected); if (!pad) return;
      const x = pad.axes[2] ?? 0; const y = pad.axes[3] ?? 0; const lx = pad.axes[0] ?? 0; const ly = pad.axes[1] ?? 0; const dx = Math.abs(x) > Math.abs(lx) ? x : lx; const dy = Math.abs(y) > Math.abs(ly) ? y : ly;
      if (Math.hypot(dx, dy) > 0.5) select(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? SLOT_ORDER[1] : SLOT_ORDER[3]) : (dy > 0 ? SLOT_ORDER[2] : SLOT_ORDER[0]));
    };
    frame = requestAnimationFrame(poll);
    const onKey = (event: KeyboardEvent) => { const n = Number(event.key); if (n >= 1 && n <= 4) select((['pistol', 'revolver', 'rifle', 'fist'] as const)[n - 1]); };
    window.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('keydown', onKey); useGameStore.getState().setWeapon(hoverRef.current); };
  }, [open]);
  if (!open) return null;
  return <div className="weapon-wheel" role="dialog" aria-label="Roda de armas">
    <div className="wheel-ring">
      {SLOT_ORDER.map((id, index) => { const def = WEAPONS[id]; const angle = (SLICE[index] * Math.PI) / 180; const x = Math.cos(angle) * 200; const y = Math.sin(angle) * 132;
        return <button key={id} className={`wheel-slot ${hover === id ? 'is-hover' : ''} ${current === id ? 'is-current' : ''}`} style={{ transform: `translate(${x}px, ${y}px)` }}
          onMouseEnter={() => { hoverRef.current = id; setHover(id); }} onClick={() => { hoverRef.current = id; useGameStore.getState().setWheelOpen(false); }}>
          <WeaponIcon id={id} skin={skins[id]} size={104} /><b>{def.name}</b><small>{def.kind === 'melee' ? '—' : `${mags[id]} / ${reserves[id]}`}</small></button>; })}
      <div className="wheel-center"><b>{WEAPONS[hover].name}</b><small>{WEAPONS[hover].blurb}</small></div>
    </div>
    <p>Mouse ou analógico direito para escolher · solte Tab / LB para equipar · 1 a 4 escolhem direto</p>
  </div>;
}
void WEAPON_ORDER;
