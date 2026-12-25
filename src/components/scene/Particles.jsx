/**
 * Optimized particle field — a single draw call.
 * Positions are distributed along a torus "current" that orbits the anomaly;
 * a tiny shader drifts them without touching the buffer (GPU-side motion).
 * A handful of iridescent violet flecks ride among silver dust.
 */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getRuntime } from '../../utils/runtime.js';

const VERT = /* glsl */ `
  attribute float aScale;
  attribute float aSpeed;
  attribute float aColorMix;
  uniform float uTime;
  uniform float uSize;
  varying float vFade;
  varying float vMix;

  void main() {
    vec3 p = position;
    float t = uTime * aSpeed * 0.35;
    p.y += sin(t + position.x * 1.7) * 0.22;
    p.x += cos(t * 0.8 + position.y * 1.3) * 0.18;
    p.z += sin(t * 0.6 + position.z * 1.1) * 0.18;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * aScale * (1.0 / -mv.z);
    vFade = clamp(1.0 - (-mv.z - 2.0) / 24.0, 0.0, 1.0);
    vMix = aColorMix;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  varying float vFade;
  varying float vMix;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float a = smoothstep(0.5, 0.0, d) * vFade * uOpacity;
    if (a < 0.004) discard;
    vec3 col = mix(uColorA, uColorB, vMix);
    gl_FragColor = vec4(col, a);
  }
`;

export function Particles({ count = 700, reduced = false }) {
  const ref = useRef();

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const speeds = new Float32Array(count);
    const mixes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Torus-current distribution around the anomaly chamber.
      const R = 3.2 + Math.random() * 5.5;
      const r = Math.random() * 1.4;
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI * 2;
      const x = (R + r * Math.cos(b)) * Math.cos(a);
      const z = (R + r * Math.cos(b)) * Math.sin(a);
      const y = r * Math.sin(b) * 1.6;

      positions[i * 3 + 0] = x;
      positions[i * 3 + 1] = y * 0.6;
      positions[i * 3 + 2] = z * 0.8;

      scales[i] = 0.4 + Math.random() * 0.9;
      speeds[i] = 0.4 + Math.random() * 1.2;
      // ~8% iridescent violet flecks, rest silver dust.
      mixes[i] = Math.random() < 0.08 ? 1.0 : Math.random() * 0.2;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    g.setAttribute('aColorMix', new THREE.BufferAttribute(mixes, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 22 },
      uColorA: { value: new THREE.Color('#9c99ab') },
      uColorB: { value: new THREE.Color('#b7a6ff') },
      uOpacity: { value: 0.5 },
    }),
    [],
  );

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    uniforms.uTime.value = reduced ? t * 0.3 : t;
    ref.current.rotation.y = t * 0.012;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={VERT}
        fragmentShader={FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
