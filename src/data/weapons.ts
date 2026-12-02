export type WeaponId = 'fist' | 'pistol' | 'revolver' | 'rifle';
export type SkinDef = { id: string; name: string; price: number; body: string; accent: string; trim: string; grip: string; glow: string };
export type WeaponDef = {
  id: WeaponId; name: string; kind: 'melee' | 'pistol' | 'revolver' | 'rifle'; blurb: string; slot: number;
  mag: number; reserve: number; damage: number; cooldown: number; auto: boolean; spread: number; recoil: number; range: number; reloadTime: number; ammoPrice: number; skins: SkinDef[];
};

/** Armas originais do jogo. As skins seguem as paletas de cor das referências (roxo/prata, verde/dourado, prata/azul-petróleo). */
export const WEAPONS: Record<WeaponId, WeaponDef> = {
  fist: { id: 'fist', name: 'Punhos', kind: 'melee', blurb: 'Sem munição. Alcance curto, mas silencioso.', slot: 0, mag: 0, reserve: 0, damage: 1, cooldown: 0.45, auto: false, spread: 0, recoil: 0, range: 2.4, reloadTime: 0, ammoPrice: 0, skins: [{ id: 'padrao', name: 'Luvas táticas', price: 0, body: '#1a1d20', accent: '#3a3f45', trim: '#8a8f96', grip: '#14171a', glow: '#000000' }] },
  pistol: { id: 'pistol', name: 'Vesper .40', kind: 'pistol', blurb: 'Pistola semiautomática leve e precisa. Boa para começar.', slot: 1, mag: 15, reserve: 120, damage: 1, cooldown: 0.2, auto: false, spread: 0.006, recoil: 0.04, range: 90, reloadTime: 1.1, ammoPrice: 50, skins: [
    { id: 'vesper', name: 'Vesper (roxo e prata)', price: 0, body: '#17141f', accent: '#7c3fd0', trim: '#b8bcc6', grip: '#2b2a30', glow: '#9b5cf6' },
    { id: 'sombra', name: 'Sombra (grafite)', price: 250, body: '#25282c', accent: '#8a8f96', trim: '#d6d9de', grip: '#101214', glow: '#cfd4da' },
    { id: 'carmim', name: 'Carmim (vermelho)', price: 350, body: '#2a1216', accent: '#d13a4a', trim: '#e9c9a0', grip: '#1a0d10', glow: '#ff5568' }] },
  revolver: { id: 'revolver', name: 'Brisa .357', kind: 'revolver', blurb: 'Revólver pesado: 6 tiros, dano dobrado e coice forte.', slot: 2, mag: 6, reserve: 48, damage: 2, cooldown: 0.62, auto: false, spread: 0.003, recoil: 0.11, range: 120, reloadTime: 2.2, ammoPrice: 70, skins: [
    { id: 'brisa', name: 'Brisa (prata e azul-petróleo)', price: 0, body: '#9ba7ad', accent: '#48cfc4', trim: '#d9e2e6', grip: '#262d38', glow: '#6ff0e4' },
    { id: 'classico', name: 'Clássico (aço escuro)', price: 250, body: '#2c3238', accent: '#b88a4a', trim: '#8a8f96', grip: '#4a3426', glow: '#e8b867' },
    { id: 'ouro', name: 'Dourado', price: 500, body: '#c9a85a', accent: '#fff0b8', trim: '#8a6a2a', grip: '#241b10', glow: '#ffe28a' }] },
  rifle: { id: 'rifle', name: 'Aurora AK', kind: 'rifle', blurb: 'Fuzil automático de 30 tiros. Dispersão cresce se você segurar o gatilho.', slot: 3, mag: 30, reserve: 180, damage: 1, cooldown: 0.1, auto: true, spread: 0.012, recoil: 0.03, range: 140, reloadTime: 2.0, ammoPrice: 90, skins: [
    { id: 'aurora', name: 'Aurora (azul, verde e dourado)', price: 0, body: '#1b2d5c', accent: '#2ecc8f', trim: '#c9a85a', grip: '#14213f', glow: '#3dffb0' },
    { id: 'tatico', name: 'Tático (preto)', price: 300, body: '#1b1d20', accent: '#6b7078', trim: '#9a9ea6', grip: '#101214', glow: '#ff9c3a' },
    { id: 'neon', name: 'Neon (rosa e roxo)', price: 450, body: '#2a1450', accent: '#ff5fb8', trim: '#c9b3ff', grip: '#1a0d33', glow: '#ff7ad0' }] },
};
export const WEAPON_ORDER: WeaponId[] = ['fist', 'pistol', 'revolver', 'rifle'];
export const skinOf = (weapon: WeaponId, skinId: string) => WEAPONS[weapon].skins.find((skin) => skin.id === skinId) ?? WEAPONS[weapon].skins[0];
