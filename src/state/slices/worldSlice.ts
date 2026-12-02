import type { StateCreator } from 'zustand';

export interface WorldSlice {
  playerPosition: [number, number];
  playerYaw: number;
  playerTeleport: number;
  playerSpawnHeight: number;
  vehiclePosition: [number, number];
  playerHealth: number;
  playerArmor: number;
  controllerConnected: boolean;
  controllerName: string;
  isDriving: boolean;
  showMap: boolean;
  cameraMode: 'third' | 'first';
  audioEnabled: boolean;
  characterDialogue: { speaker: string; text: string } | null;
  pauseRequested: boolean;
  timeOfDay: 'day' | 'night';
  weather: 'clear' | 'rain';
  inputDevice: 'gamepad' | 'keyboardMouse';
  interactHint: string | null;
  notice: { id: number; text: string } | null;
  chasePosition: [number, number] | null;
  isInside: boolean;
  interiorKind: 'home' | 'club' | 'shop';
  pauseTab: 'map' | 'brief' | 'stats' | 'weapons' | 'settings' | 'game' | 'online';
  chatOpen: boolean;
  wardrobeOpen: boolean;
  quickChatOpen: boolean;
  waypoint: [number, number] | null;
  trackedPlayerId: string | null;
  showQuestBoard: boolean;
  showPhone: boolean;
  isCrouched: boolean;
  headlightsOn: boolean;
  radioStation: number;
  setInteractHint: (hint: string | null) => void;
  showNotice: (text: string) => void;
  clearNotice: (id: number) => void;
  setChasePosition: (position: [number, number] | null) => void;
  setPlayerPosition: (x: number, z: number) => void;
  setPlayerYaw: (yaw: number) => void;
  restorePlayerAt: (x: number, z: number, height?: number) => void;
  setVehiclePosition: (x: number, z: number) => void;
  setDriving: (driving: boolean) => void;
  setControllerConnected: (name: string) => void;
  toggleMap: () => void;
  toggleCamera: () => void;
  toggleAudio: () => void;
  showCharacterDialogue: (speaker: string, text: string) => void;
  closeCharacterDialogue: () => void;
  requestPause: () => void;
  clearPauseRequest: () => void;
  toggleTimeOfDay: () => void;
  toggleWeather: () => void;
  setInputDevice: (device: 'gamepad' | 'keyboardMouse') => void;
  enterInterior: (kind?: 'home' | 'club' | 'shop') => void;
  setWaypoint: (point: [number, number] | null) => void;
  setTrackedPlayer: (id: string | null) => void;
  setPauseTab: (tab: WorldSlice['pauseTab']) => void;
  openPause: (tab?: WorldSlice['pauseTab']) => void;
  setChatOpen: (value: boolean) => void;
  setWardrobeOpen: (value: boolean) => void;
  setQuickChatOpen: (value: boolean) => void;
  exitInterior: () => void;
  toggleQuestBoard: () => void;
  togglePhone: () => void;
  closePhone: () => void;
  toggleCrouch: () => void;
  toggleHeadlights: () => void;
  cycleRadio: () => void;
  damagePlayer: (amount: number) => void;
  restorePlayer: () => void;
}

export const createWorldSlice: StateCreator<WorldSlice> = (set) => ({
  playerPosition: [0, -8],
  playerYaw: 0,
  playerTeleport: 0,
  playerSpawnHeight: 0.92,
  vehiclePosition: [0, -3],
  playerHealth: 100,
  playerArmor: 100,
  controllerConnected: false,
  controllerName: '',
  isDriving: false,
  showMap: false,
  cameraMode: 'third',
  audioEnabled: true,
  characterDialogue: null,
  pauseRequested: false,
  timeOfDay: 'day',
  weather: 'clear',
  inputDevice: 'keyboardMouse',
  interactHint: null,
  notice: null,
  chasePosition: null,
  isInside: false,
  interiorKind: 'home',
  pauseTab: 'map',
  chatOpen: false,
  wardrobeOpen: false,
  quickChatOpen: false,
  waypoint: null,
  trackedPlayerId: null,
  showQuestBoard: false,
  showPhone: false,
  isCrouched: false,
  headlightsOn: false,
  radioStation: 0,
  setInteractHint: (interactHint) => set({ interactHint }),
  showNotice: (text) => set({ notice: { id: Date.now(), text } }),
  clearNotice: (id) => set((state) => state.notice?.id === id ? { notice: null } : {}),
  setChasePosition: (chasePosition) => set({ chasePosition }),
  setPlayerPosition: (x, z) => set({ playerPosition: [x, z] }),
  setPlayerYaw: (playerYaw) => set({ playerYaw }),
  restorePlayerAt: (x, z, height = 0.92) => set((state) => ({ playerPosition: [x, z], playerSpawnHeight: height, playerTeleport: state.playerTeleport + 1 })),
  setVehiclePosition: (x, z) => set({ vehiclePosition: [x, z] }),
  setDriving: (isDriving) => set({ isDriving }),
  setControllerConnected: (controllerName) => set({ controllerConnected: Boolean(controllerName), controllerName }),
  toggleMap: () => set((state) => ({ showMap: !state.showMap })),
  toggleCamera: () => set((state) => ({ cameraMode: state.cameraMode === 'third' ? 'first' : 'third' })),
  toggleAudio: () => set((state) => ({ audioEnabled: !state.audioEnabled })),
  showCharacterDialogue: (speaker, text) => set({ characterDialogue: { speaker, text } }),
  closeCharacterDialogue: () => set({ characterDialogue: null }),
  requestPause: () => set({ pauseRequested: true }),
  clearPauseRequest: () => set({ pauseRequested: false }),
  toggleTimeOfDay: () => set((state) => ({ timeOfDay: state.timeOfDay === 'day' ? 'night' : 'day' })),
  toggleWeather: () => set((state) => ({ weather: state.weather === 'clear' ? 'rain' : 'clear' })),
  setInputDevice: (inputDevice) => set({ inputDevice }),
  setWaypoint: (waypoint) => set({ waypoint }),
  setTrackedPlayer: (trackedPlayerId) => set({ trackedPlayerId }),
  setPauseTab: (pauseTab) => set({ pauseTab }),
  openPause: (tab) => set((state) => ({ pauseRequested: true, pauseTab: tab ?? state.pauseTab })),
  setChatOpen: (chatOpen) => set({ chatOpen }),
  setWardrobeOpen: (wardrobeOpen) => set({ wardrobeOpen }),
  setQuickChatOpen: (quickChatOpen) => set({ quickChatOpen }),
  enterInterior: (kind = 'home') => set((state) => ({ isInside: true, interiorKind: kind, playerPosition: [0, 0], playerSpawnHeight: 0.92, playerTeleport: state.playerTeleport + 1 })),
  exitInterior: () => set((state) => ({ isInside: false, playerPosition: state.interiorKind === 'club' ? [-15, 11] : state.interiorKind === 'shop' ? [-49.55, -4.6] : [-45, -37], playerSpawnHeight: 0.92, playerTeleport: state.playerTeleport + 1 })),
  toggleQuestBoard: () => set((state) => ({ showQuestBoard: !state.showQuestBoard })),
  togglePhone: () => set((state) => ({ showPhone: !state.showPhone, showQuestBoard: false })),
  closePhone: () => set({ showPhone: false }),
  toggleCrouch: () => set((state) => ({ isCrouched: !state.isCrouched })),
  toggleHeadlights: () => set((state) => ({ headlightsOn: !state.headlightsOn })),
  cycleRadio: () => set((state) => ({ radioStation: (state.radioStation + 1) % 4 })),
  damagePlayer: (amount) => set((state) => { const absorbed = Math.min(state.playerArmor, amount); return { playerArmor: state.playerArmor - absorbed, playerHealth: Math.max(0, state.playerHealth - (amount - absorbed)) }; }),
  restorePlayer: () => set({ playerHealth: 100, playerArmor: 100 }),
});
