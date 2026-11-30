import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGameStore } from '../state';
import { gameInput } from '../systems/gameInput';
import { preloadSamples, setListener, startAmbience, updateAmbience, updateTrafficAudio } from '../systems/sound';

/** Ouvinte 3D, ambiente da cidade (trânsito, vento, pássaros, grilos, chuva, sirene distante) e motores dos carros próximos. */
export function SoundScape() {
  const camera = useThree((state) => state.camera); const night = useGameStore((state) => state.timeOfDay === 'night'); const rain = useGameStore((state) => state.weather === 'rain'); const inside = useGameStore((state) => state.isInside);
  const clock = useRef(0);
  useEffect(() => { const start = () => { startAmbience(); preloadSamples(); }; start(); window.addEventListener('pointerdown', start, { once: true }); window.addEventListener('keydown', start, { once: true }); return () => { window.removeEventListener('pointerdown', start); window.removeEventListener('keydown', start); }; }, []);
  useEffect(() => { updateAmbience({ night, rain, inside }); const retry = window.setInterval(() => updateAmbience({ night, rain, inside }), 4000); return () => window.clearInterval(retry); }, [night, rain, inside]);
  useFrame((_, delta) => {
    if (!gameInput.enabled) return; setListener(camera); clock.current += delta;
    if (clock.current > 0.08) { clock.current = 0; const [px, pz] = useGameStore.getState().playerPosition; updateTrafficAudio(px, pz); }
  });
  return null;
}
