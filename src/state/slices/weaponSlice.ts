import type { StateCreator } from 'zustand';
import { WEAPONS, WEAPON_ORDER, type WeaponId } from '../../data/weapons';

type Record4<T> = Record<WeaponId, T>;
const full = (key: 'mag' | 'reserve'): Record4<number> => ({ fist: 0, pistol: WEAPONS.pistol[key], revolver: WEAPONS.revolver[key], rifle: WEAPONS.rifle[key] });
const DEFAULT_SKINS: Record4<string> = { fist: 'padrao', pistol: 'vesper', revolver: 'brisa', rifle: 'aurora' };

export type WeaponSlice = {
  weapon: WeaponId; mags: Record4<number>; reserves: Record4<number>; skins: Record4<string>; ownedSkins: string[]; reloading: boolean; wheelOpen: boolean;
  playerAmmo: number;
  setWeapon: (id: WeaponId) => void; cycleWeapon: (direction: number) => void; setWheelOpen: (open: boolean) => void;
  setBattleRoyaleLoadout: () => void;
  spendAmmo: () => boolean; reloadAmmo: () => void; refillAllAmmo: () => void; addAmmo: (id: WeaponId, amount: number) => number; buyAmmo: (id: WeaponId) => boolean;
  equipSkin: (id: WeaponId, skin: string) => void; buySkin: (id: WeaponId, skin: string) => boolean;
  restoreWeapons: (data: Partial<Pick<WeaponSlice, 'weapon' | 'mags' | 'reserves' | 'skins' | 'ownedSkins'>>) => void; resetWeapons: () => void;
};
type Deps = WeaponSlice & { spendMoney: (amount: number) => boolean; showNotice: (text: string) => void };
let reloadTimer: ReturnType<typeof setTimeout> | undefined;

export const createWeaponSlice: StateCreator<Deps, [], [], WeaponSlice> = (set, get) => ({
  weapon: 'pistol', mags: full('mag'), reserves: full('reserve'), skins: DEFAULT_SKINS, ownedSkins: ['pistol:vesper', 'revolver:brisa', 'rifle:aurora', 'fist:padrao'], reloading: false, wheelOpen: false, playerAmmo: WEAPONS.pistol.mag,
  setWheelOpen: (wheelOpen) => set({ wheelOpen }),
  setWeapon: (id) => { clearTimeout(reloadTimer); set((state) => ({ weapon: id, reloading: false, playerAmmo: state.mags[id] })); },
  setBattleRoyaleLoadout: () => {
    clearTimeout(reloadTimer);
    set({ weapon: 'pistol', mags: { fist: 0, pistol: 15, revolver: 0, rifle: 0 }, reserves: { fist: 0, pistol: 30, revolver: 0, rifle: 0 }, playerAmmo: 15, reloading: false, wheelOpen: false });
  },
  cycleWeapon: (direction) => { const order = WEAPON_ORDER; const index = order.indexOf(get().weapon); get().setWeapon(order[(index + direction + order.length) % order.length]); },
  spendAmmo: () => {
    const state = get(); const def = WEAPONS[state.weapon];
    if (def.kind === 'melee' || state.reloading || state.mags[state.weapon] <= 0) return false;
    const next = state.mags[state.weapon] - 1; set({ mags: { ...state.mags, [state.weapon]: next }, playerAmmo: next }); return true;
  },
  reloadAmmo: () => {
    const state = get(); const id = state.weapon; const def = WEAPONS[id];
    if (def.kind === 'melee' || state.reloading || state.mags[id] >= def.mag || state.reserves[id] <= 0) return;
    set({ reloading: true });
    reloadTimer = setTimeout(() => {
      const now = get(); if (now.weapon !== id) { set({ reloading: false }); return; }
      const take = Math.min(def.mag - now.mags[id], now.reserves[id]);
      set({ reloading: false, mags: { ...now.mags, [id]: now.mags[id] + take }, reserves: { ...now.reserves, [id]: now.reserves[id] - take }, playerAmmo: now.mags[id] + take });
    }, def.reloadTime * 1000);
  },
  refillAllAmmo: () => { clearTimeout(reloadTimer); set((state) => ({ mags: full('mag'), reserves: full('reserve'), reloading: false, playerAmmo: WEAPONS[state.weapon].mag })); },
  addAmmo: (id, amount) => {
    let added = 0;
    set((state) => {
      added = Math.max(0, Math.min(Math.round(amount), WEAPONS[id].reserve - state.reserves[id]));
      return added ? { reserves: { ...state.reserves, [id]: state.reserves[id] + added } } : {};
    });
    return added;
  },
  buyAmmo: (id) => {
    const def = WEAPONS[id]; const state = get(); if (def.kind === 'melee' || state.reserves[id] >= def.reserve) return false;
    if (!state.spendMoney(def.ammoPrice)) { state.showNotice(`Faltam R$ ${def.ammoPrice} para comprar munição.`); return false; }
    set((now) => ({ reserves: { ...now.reserves, [id]: def.reserve } })); return true;
  },
  equipSkin: (id, skin) => { if (get().ownedSkins.includes(`${id}:${skin}`)) set((state) => ({ skins: { ...state.skins, [id]: skin } })); },
  buySkin: (id, skin) => {
    const state = get(); const key = `${id}:${skin}`; const price = WEAPONS[id].skins.find((item) => item.id === skin)?.price ?? 0;
    if (!state.ownedSkins.includes(key)) { if (!state.spendMoney(price)) { state.showNotice(`Faltam R$ ${price} para essa skin.`); return false; } set((now) => ({ ownedSkins: [...now.ownedSkins, key] })); }
    set((now) => ({ skins: { ...now.skins, [id]: skin } })); return true;
  },
  restoreWeapons: (data) => set((state) => { const weapon = data.weapon && WEAPONS[data.weapon] ? data.weapon : state.weapon; const mags = { ...state.mags, ...(data.mags ?? {}) }; return { weapon, mags, reserves: { ...state.reserves, ...(data.reserves ?? {}) }, skins: { ...state.skins, ...(data.skins ?? {}) }, ownedSkins: data.ownedSkins ?? state.ownedSkins, playerAmmo: mags[weapon], reloading: false }; }),
  resetWeapons: () => { clearTimeout(reloadTimer); set({ weapon: 'pistol', mags: full('mag'), reserves: full('reserve'), skins: DEFAULT_SKINS, ownedSkins: ['pistol:vesper', 'revolver:brisa', 'rifle:aurora', 'fist:padrao'], reloading: false, playerAmmo: WEAPONS.pistol.mag }); },
});
