import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Scene } from './Scene.jsx';

/**
 * Persistent canvas host — fixed behind the entire document. One WebGL
 * context serves all four chambers; scroll travels the camera through them.
 */
export function AnomalyCanvas({ quality, introDone, reduced }) {
  return (
    <Canvas
      dpr={quality.dpr}
      camera={{ position: [0, 0, 12.7], fov: 46, near: 0.1, far: 70 }}
      gl={{
        antialias: quality.quality > 0,
        alpha: false,
        powerPreference: 'high-performance',
        stencil: false,
      }}
      style={{ position: 'fixed', inset: 0, zIndex: 0 }}
    >
      <Suspense fallback={null}>
        <Scene quality={quality} introDone={introDone} reduced={reduced} />
      </Suspense>
    </Canvas>
  );
}
