import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * A slowly counter-rotating wireframe sphere that frames the anomaly —
 * reads as a containment field / research apparatus rather than decoration.
 */
export function WireShell() {
  const ref = useRef();

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = -t * 0.04;
    ref.current.rotation.x = t * 0.02;
  });

  return (
    <group ref={ref} position={[0, 0, -0.4]}>
      <mesh>
        <icosahedronGeometry args={[3.1, 1]} />
        <meshBasicMaterial color="#e8291c" wireframe transparent opacity={0.05} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[3.6, 0]} />
        <meshBasicMaterial color="#f2f0ea" wireframe transparent opacity={0.06} />
      </mesh>
    </group>
  );
}
