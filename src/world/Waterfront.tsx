import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

function makeWaterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#165c72'; context.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 34; row++) {
    const y = row * 8;
    context.beginPath();
    context.moveTo(0, y);
    for (let x = 0; x <= 256; x += 32) context.quadraticCurveTo(x + 16, y + Math.sin(row * 1.7 + x * 0.02) * 3, x + 32, y);
    context.strokeStyle = row % 3 === 0 ? 'rgba(177,231,226,.3)' : 'rgba(97,182,190,.18)';
    context.lineWidth = row % 3 === 0 ? 2 : 1;
    context.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping; texture.wrapT = RepeatWrapping;
  texture.repeat.set(12, 5); texture.anisotropy = 8;
  return texture;
}

/** Faixa de costa e píer simples para dar profundidade e variedade à borda norte da cidade. */
export function Waterfront() {
  const texture = useMemo(makeWaterTexture, []);
  useFrame((_, delta) => {
    texture.offset.x = (texture.offset.x + delta * 0.003) % 1;
    texture.offset.y = (texture.offset.y + delta * 0.0015) % 1;
  });

  return <group>
    <mesh position={[0, 0.012, 89]} receiveShadow>
      <boxGeometry args={[420, 0.12, 8]} />
      <meshStandardMaterial color="#bda780" roughness={0.96} />
    </mesh>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.035, 139]}>
      <planeGeometry args={[420, 92]} />
      <meshPhysicalMaterial map={texture} color="#50a1a6" metalness={0.16} roughness={0.24} clearcoat={0.8} clearcoatRoughness={0.16} transparent opacity={0.94} />
    </mesh>
    <group position={[38, 0.02, 89]}>
      <mesh receiveShadow position={[0, 0.26, 2.5]}><boxGeometry args={[7, 0.32, 11]} /><meshStandardMaterial color="#70573b" roughness={0.84} /></mesh>
      {Array.from({ length: 7 }, (_, index) => <mesh key={index} position={[-2.6 + index * 0.86, 0.43, 2.5]}><boxGeometry args={[0.07, 0.035, 10.7]} /><meshStandardMaterial color="#c4a77a" roughness={0.72} /></mesh>)}
      {[-2.8, 2.8].flatMap((x) => [-1.8, 6.6].map((z) => <mesh key={`${x}-${z}`} position={[x, -0.12, z]}><cylinderGeometry args={[0.16, 0.19, 1.7, 8]} /><meshStandardMaterial color="#493a2d" roughness={0.92} /></mesh>))}
      <mesh position={[0, 0.82, 7.3]}><torusGeometry args={[0.28, 0.06, 8, 18]} /><meshStandardMaterial color="#e5e0d1" roughness={0.5} /></mesh>
    </group>
    {[-178, -152, 155, 180].map((x) => <group key={x} position={[x, 0, 83]}>
      {[0, 1, 2].map((index) => <mesh key={index} castShadow position={[index * 0.65, 0.5 + index * 0.08, 0]} rotation-z={0.12 * (index - 1)}>
        <coneGeometry args={[0.18, 0.9, 6]} /><meshStandardMaterial color={index % 2 ? '#52794d' : '#668553'} roughness={0.9} />
      </mesh>)}
    </group>)}
  </group>;
}
