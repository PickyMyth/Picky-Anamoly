/**
 * Instanced geometry helpers — the "experimental apparatus" of each chamber.
 * All instances live in ONE draw call per piece; materials are shared.
 */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getRuntime } from '../../utils/runtime.js';

/**
 * InstancedShards — floating obsidian splinters that orbit a center.
 * Used in the Archive chamber (specimen fragments) and Laboratory.
 */
export function InstancedShards({ count = 80, radius = 4.2, spread = 1.6, color = '#17131f', speed = 0.05 }) {
  const ref = useRef();

  const { geometry, material, data } = useMemo(() => {
    const geometry = new THREE.TetrahedronGeometry(0.16, 0);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.55,
      metalness: 0.6,
      flatShading: true,
    });
    const data = [];
    for (let i = 0; i < count; i++) {
      data.push({
        r: radius + (Math.random() - 0.5) * spread,
        a: Math.random() * Math.PI * 2,
        y: (Math.random() - 0.5) * 3.4,
        s: 0.4 + Math.random() * 1.4,
        w: (Math.random() - 0.5) * 0.9,
      });
    }
    return { geometry, material, data };
  }, [count, radius, spread, color]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime * speed;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      const a = d.a + t * (0.2 + d.w * 0.2);
      dummy.position.set(
        Math.cos(a) * d.r,
        d.y + Math.sin(t * 0.7 + d.a * 3.0) * 0.25,
        Math.sin(a) * d.r * 0.75,
      );
      dummy.rotation.set(t * d.w + d.a, t * d.w * 1.3, d.a);
      dummy.scale.setScalar(d.s);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} />;
}

/**
 * SignalRings — thin torus rings that read as measurement apparatus.
 * Rings rotate at slightly different rates; depth layers sell the chamber.
 */
export function SignalRings({ count = 3, color = '#b7a6ff', radius = 2.6 }) {
  const group = useRef();
  const rings = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        r: radius + i * 0.55,
        tilt: (i / count) * Math.PI * 0.5,
        speed: 0.06 + i * 0.023,
        opacity: 0.16 - i * 0.03,
      })),
    [count, radius],
  );

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      child.rotation.z = t * rings[i].speed;
      child.rotation.x = rings[i].tilt + Math.sin(t * 0.2 + i) * 0.12;
    });
  });

  return (
    <group ref={group}>
      {rings.map((r, i) => (
        <mesh key={i} rotation={[r.tilt, 0, 0]}>
          <torusGeometry args={[r.r, 0.008, 6, 72]} />
          <meshBasicMaterial color={color} transparent opacity={Math.max(0.04, r.opacity)} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * DataMonoliths — tall instanced slabs arranged in an arc behind the
 * Archive/Laboratory content. They read as storage racks / server walls
 * and drift subtly with pointer parallax.
 */
export function DataMonoliths({ count = 14, arc = 9, color = '#0d0a16', emissive = '#b7a6ff' }) {
  const ref = useRef();

  const { geometry, material, slots } = useMemo(() => {
    const geometry = new THREE.BoxGeometry(0.42, 2.6, 0.14);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.35,
      metalness: 0.72,
      emissive: new THREE.Color(emissive),
      emissiveIntensity: 0.05,
      flatShading: true,
    });
    const slots = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count - 0.5) * Math.PI * 0.85;
      slots.push({
        x: Math.sin(a) * arc,
        z: -2.4 - Math.cos(a) * 3.2,
        y: (Math.random() - 0.5) * 0.7,
        ry: -a * 0.4,
        h: 0.7 + Math.random() * 0.85,
      });
    }
    return { geometry, material, slots };
  }, [count, arc, color, emissive]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const rt = getRuntime();

  useFrame((state) => {
    if (!ref.current) return;
    const px = rt.pointer.nx * 0.18;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      dummy.position.set(s.x + px * (1 + i * 0.06), s.y, s.z);
      dummy.rotation.set(0, s.ry, 0);
      dummy.scale.set(1, s.h, 1);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} />;
}

/**
 * UnknownSeeds — mysterious half-formed objects for THE UNKNOWN chamber.
 * Slow pulsing icosahedra with iridescent standard material, scattered deep.
 */
export function UnknownSeeds({ count = 9 }) {
  const group = useRef();
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        pos: [
          (Math.random() - 0.5) * 11,
          (Math.random() - 0.5) * 4.4,
          -3 - Math.random() * 7,
        ],
        s: 0.22 + Math.random() * 0.55,
        ph: Math.random() * Math.PI * 2,
        rx: (Math.random() - 0.5) * 0.3,
        ry: (Math.random() - 0.5) * 0.3,
      })),
    [count],
  );

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((c, i) => {
      const d = seeds[i];
      c.rotation.x = t * d.rx + d.ph;
      c.rotation.y = t * d.ry + d.ph;
      const pulse = 1 + Math.sin(t * 0.5 + d.ph) * 0.12;
      c.scale.setScalar(d.s * pulse);
    });
  });

  return (
    <group ref={group}>
      {seeds.map((d, i) => (
        <mesh key={i} position={d.pos}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#0e0b1a"
            roughness={0.28}
            metalness={0.85}
            flatShading
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * GridFloor — an infinite-feeling wire grid with fog fade, grounding each
 * chamber. Cheap: one plane, wireframe material, no lighting.
 */
export function GridFloor({ y = -3.2, opacity = 0.1, color = '#4a4462' }) {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    // Slow drift sells "travelling" without moving the camera wildly.
    ref.current.position.z = ((t * 0.35) % 2) - 1;
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
      <planeGeometry args={[60, 40, 30, 20]} />
      <meshBasicMaterial color={color} wireframe transparent opacity={opacity} />
    </mesh>
  );
}
