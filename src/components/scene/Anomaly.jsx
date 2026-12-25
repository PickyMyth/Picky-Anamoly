/**
 * The Anomaly — the central creature of the site.
 *
 * GPU-displaced icosahedron (see shaders/anomaly.js) that continuously
 * seethes, then periodically RECONSTRUCTS itself into a crystalline
 * lattice and dissolves back — "an unstable specimen that rebuilds
 * itself when observed". Reacts to pointer (amp + pulse on click).
 */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { anomalyVertexShader, anomalyFragmentShader } from '../../shaders/anomaly.js';
import { getRuntime } from '../../utils/runtime.js';

const CYCLE = 14; // seconds between reconstructions
const SWEEP_LEN = 3.2; // duration of the reconstruct sweep

export function Anomaly({ detail = 24, reduced = false }) {
  const group = useRef();
  const inner = useRef();
  const shell = useRef();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0.16 },
      uFrequency: { value: 1.15 },
      uPulse: { value: 0 },
      uPhase: { value: 0 },
      uSweep: { value: -1 },
      uOpacity: { value: 1 },
      uColorA: { value: new THREE.Color('#15102a') }, // obsidian violet core
      uColorB: { value: new THREE.Color('#8f8ba4') }, // silver-violet body
      uColorC: { value: new THREE.Color('#b7a6ff') }, // iridescent violet rim
      uPointer: { value: new THREE.Vector2(0, 0) },
    }),
    [],
  );

  // Reconstruct cycle timer + pulse decay.
  const sim = useRef({ t: 0, cycle: 0, pulse: 0, sweep: -1, phase: 0 });

  useFrame((state, delta) => {
    const rt = getRuntime();
    const t = state.clock.elapsedTime;
    const s = sim.current;

    s.cycle += delta;
    if (s.cycle > CYCLE && s.phase === 0) {
      s.phase = 1; // start sweep
      s.cycle = 0;
    }

    if (s.phase === 1) {
      s.sweep += delta / SWEEP_LEN * 2.4; // -1 → 1.4
      if (s.sweep > 1.4) {
        // hold lattice briefly, then dissolve back
        if (s.sweep > 2.2) {
          s.phase = 0;
          s.sweep = -1;
        }
      }
    }

    const lattice = s.sweep > 1.0 ? 1 : 0;
    s.phase = lattice && s.phase === 0 ? 0 : s.phase;

    uniforms.uTime.value = reduced ? t * 0.4 : t;
    uniforms.uPhase.value = lattice;
    uniforms.uSweep.value = s.sweep;

    // Pointer reaction: amp swells toward cursor; click = shock pulse.
    const target = 0.15 + Math.abs(rt.pointer.nx) * 0.05 + Math.abs(rt.pointer.ny) * 0.03;
    uniforms.uAmp.value += (target - uniforms.uAmp.value) * 0.04;
    s.pulse *= 0.92;
    uniforms.uPulse.value = s.pulse;
    uniforms.uPointer.value.set(rt.pointer.nx, -rt.pointer.ny);

    if (group.current) {
      group.current.rotation.y = t * 0.1;
      group.current.rotation.z = Math.sin(t * 0.13) * 0.07;
      const s2 = 1 + Math.sin(t * 0.55) * 0.02 + s.pulse * 0.12;
      group.current.scale.setScalar(s2);
    }

    if (inner.current) {
      inner.current.rotation.y = -t * 0.26;
      inner.current.rotation.x = t * 0.17;
    }
    if (shell.current) {
      shell.current.rotation.y = t * 0.05;
      shell.current.rotation.x = -t * 0.03;
    }
  });

  // Click shockwave — pointerdown anywhere pulses the mass.
  useMemo(() => {
    if (typeof window === 'undefined') return;
    const onDown = () => {
      sim.current.pulse = Math.min(1, sim.current.pulse + 0.5);
    };
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onDown);
  }, []);

  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[1.55, detail]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={anomalyVertexShader}
          fragmentShader={anomalyFragmentShader}
          transparent
          depthWrite={false}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Inner counter-rotating core — reads as the "heart" of the anomaly. */}
      <mesh ref={inner} scale={0.75}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#b7a6ff" wireframe transparent opacity={0.14} />
      </mesh>

      {/* Containment shell — large faint wire sphere. */}
      <mesh ref={shell} scale={2.5}>
        <icosahedronGeometry args={[1.6, 1]} />
        <meshBasicMaterial color="#8f8ba4" wireframe transparent opacity={0.05} />
      </mesh>
    </group>
  );
}
