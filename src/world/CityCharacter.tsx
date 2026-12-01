import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useAnimations, useGLTF, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { MathUtils, Mesh, MeshStandardMaterial, SRGBColorSpace, type AnimationAction, type Group } from 'three';
import type { Motion } from './Person';

const ROOT = '/models/city-characters';
const ANIMATIONS = {
  idle: `${ROOT}/animations/idle.glb`,
  walk: `${ROOT}/animations/walk.glb`,
  run: `${ROOT}/animations/run.glb`,
};

const CHARACTERS = {
  'skater-male': { model: 'human-medium', skin: 'skater-masculine', height: 0.48 },
  'skater-female': { model: 'human-feminine', skin: 'skater-feminine', height: 0.48 },
  'city-criminal': { model: 'human-large', skin: 'criminal-masculine', height: 0.46 },
  'olive-courier': { model: 'human-small', skin: 'adventurer', height: 0.46 },
} as const;

export type CityCharacterVariant = keyof typeof CHARACTERS;

function AnimatedCityCharacter({ variant, motion }: { variant: CityCharacterVariant; motion?: Motion }) {
  const config = CHARACTERS[variant];
  const { scene } = useGLTF(`${ROOT}/models/${config.model}.glb`);
  const skin = useTexture(`${ROOT}/skins/${config.skin}.png`);
  const idle = useGLTF(ANIMATIONS.idle).animations;
  const walk = useGLTF(ANIMATIONS.walk).animations;
  const run = useGLTF(ANIMATIONS.run).animations;
  const root = useRef<Group>(null);
  const model = useMemo(() => clone(scene), [scene]);
  const clips = useMemo(() => [
    idle.find((clip) => clip.name === 'Idle'),
    walk.find((clip) => clip.name === 'Walk'),
    run.find((clip) => clip.name === 'Run'),
  ].filter((clip): clip is NonNullable<typeof clip> => Boolean(clip)).map((clip) => clip.clone()), [idle, walk, run]);
  const { actions } = useAnimations(clips, root);
  const activeAction = useRef<AnimationAction | null>(null);

  useEffect(() => {
    skin.colorSpace = SRGBColorSpace;
    skin.flipY = false;
    skin.needsUpdate = true;
    model.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.material = materials.map((material) => {
        const textured = material.clone() as MeshStandardMaterial;
        textured.map = skin;
        textured.color.set('#ffffff');
        textured.roughness = 0.78;
        textured.metalness = 0;
        textured.needsUpdate = true;
        return textured;
      });
    });
  }, [model, skin]);

  useFrame(() => {
    const speed = motion?.speed ?? 0;
    const name = speed > 1.35 ? 'Run' : speed > 0.025 ? 'Walk' : 'Idle';
    const action = actions[name];
    if (!action) return;
    if (activeAction.current !== action) {
      action.reset().fadeIn(activeAction.current ? 0.18 : 0.02).play();
      activeAction.current?.fadeOut(0.18);
      activeAction.current = action;
    }
    action.setEffectiveTimeScale(name === 'Run' ? MathUtils.clamp(speed / 1.8, 0.85, 1.3) : 1);
  });

  return <group ref={root} scale={config.height}><primitive object={model} /></group>;
}

export function CityCharacter({ variant, motion }: { variant: CityCharacterVariant; motion?: Motion }) {
  return <Suspense fallback={null}><AnimatedCityCharacter variant={variant} motion={motion} /></Suspense>;
}
