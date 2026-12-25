/**
 * The World — one persistent 3D scene the visitor travels through.
 *
 * Scroll = travel. Four chambers sit along the Z axis:
 *   index      → The Anomaly   (z ≈ 0)    — the creature itself
 *   archive    → The Archive   (z ≈ -14)  — specimen shards + monolith racks
 *   laboratory → The Laboratory(z ≈ -28)  — rings, apparatus, active tests
 *   unknown    → The Unknown   (z ≈ -42)  — half-formed seeds in the fog
 *
 * The camera glides between chambers based on scroll progress (per-section
 * easing), keeps a pointer parallax, and lighting/fog shift per chamber.
 */

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Anomaly } from './Anomaly.jsx';
import { Particles } from './Particles.jsx';
import { InstancedShards, SignalRings, DataMonoliths, UnknownSeeds, GridFloor } from './Instanced.jsx';
import { getRuntime, SECTIONS } from '../../utils/runtime.js';

const CHAMBER_Z = { index: 0, archive: -14, laboratory: -28, unknown: -42 };
const ORDER = SECTIONS.map((s) => s.id);

const LIGHTS = {
  index: { rim: '#b7a6ff', fill: '#5b4d8a', amb: 0.3 },
  archive: { rim: '#8f8ba4', fill: '#3d3654', amb: 0.22 },
  laboratory: { rim: '#c9c4e8', fill: '#6a5fae', amb: 0.3 },
  unknown: { rim: '#7a6cc4', fill: '#241c3e', amb: 0.16 },
};

function lerpHex(a, b, t) {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  return ca.lerp(cb, t);
}

export function Scene({ quality = 1, introDone = false, reduced = false }) {
  const preset = quality;
  const chamber = useRef({ a: ORDER[0], b: ORDER[0], t: 1 });

  const rimLight = useRef();
  const fillLight = useRef();
  const ambLight = useRef();

  // Which two chambers are we between? Determined from runtime section index
  // plus fractional progress inside the section band.
  const spanRef = useRef(0);

  useFrame((state, delta) => {
    const rt = getRuntime();
    const rig = chamber.current;

    // Fractional travel: how deep are we in the current section?
    // Each section is roughly 1/3 of the document; compute global fractional
    // position over ORDER.length - 1 travel segments.
    const segs = ORDER.length - 1;
    const f = rt.progress * segs;
    const i0 = Math.min(segs - 1, Math.floor(f));
    spanRef.current = f - i0;

    const idA = ORDER[i0];
    const idB = ORDER[i0 + 1];
    const tt = spanRef.current;

    // Smooth the transition weight for cinematic glide.
    rig.a = idA;
    rig.b = idB;
    rig.t = tt;

    // Camera path — pulled slightly toward each chamber center, z travels.
    const zA = CHAMBER_Z[idA];
    const zB = CHAMBER_Z[idB];
    const ease = tt * tt * (3 - 2 * tt); // smoothstep for hold-then-glide
    const z = THREE.MathUtils.lerp(zA, zB, ease);

    // Lateral drift per chamber so travel doesn't feel like a rail slide.
    const drift = Math.sin(f * Math.PI * 0.9) * 0.9;
    const par = rt.pointer;
    const targetX = drift + par.nx * 0.55;
    const targetY = -par.ny * 0.35 + Math.sin(state.clock.elapsedTime * 0.25) * 0.1;

    const cam = state.camera;
    if (introDone) {
      cam.position.x += (targetX - cam.position.x) * 0.045;
      cam.position.y += (targetY - cam.position.y) * 0.045;
      cam.position.z += (z + 7.2 - cam.position.z) * 0.06;
    } else {
      // Intro: pull in from deep space.
      cam.position.z += (7.2 + 5.5 - cam.position.z) * 0.03;
    }
    cam.lookAt(0, 0, z - 6.5); // look into the travel direction

    // Lights follow the journey.
    const La = LIGHTS[idA];
    const Lb = LIGHTS[idB];
    if (rimLight.current) {
      rimLight.current.color.copy(lerpHex(La.rim, Lb.rim, tt));
      rimLight.current.position.set(
        Math.sin(state.clock.elapsedTime * 0.1) * 3,
        2 + Math.cos(state.clock.elapsedTime * 0.13) * 1.2,
        z - 4,
      );
    }
    if (fillLight.current) {
      fillLight.current.color.copy(lerpHex(La.fill, Lb.fill, tt));
      fillLight.current.position.set(-5, -2, z - 6);
    }
    if (ambLight.current) {
      ambLight.current.intensity = THREE.MathUtils.lerp(La.amb, Lb.amb, tt);
    }

    // Fog tightens in the Unknown.
    state.scene.fog.color.set(lerpHex('#08080a', '#0b0716', Math.max(0, tt * (idB === 'unknown' ? 1 : 0))));
  });

  const fogNear = quality.quality === 0 ? 8 : 9;
  const fogFar = quality.quality === 0 ? 26 : 34;

  return (
    <>
      <color attach="background" args={['#08080a']} />
      <fog attach="fog" args={['#08080a', fogNear, fogFar]} />

      <ambientLight ref={ambLight} intensity={0.3} />
      <directionalLight position={[4, 6, 3]} intensity={0.4} color="#c9c4e8" />
      <pointLight ref={rimLight} intensity={16} distance={22} decay={2} color="#b7a6ff" />
      <pointLight ref={fillLight} intensity={10} distance={26} decay={2} color="#5b4d8a" />

      {/* ── Chamber I — THE ANOMALY (z = 0) ─────────────────────── */}
      <group position={[0, 0, CHAMBER_Z.index]}>
        <Anomaly detail={quality.meshDetail} reduced={reduced} />
        <Particles count={quality.particles} reduced={reduced} />
        <GridFloor y={-3.3} opacity={0.09} />
      </group>

      {/* ── Chamber II — THE ARCHIVE (z = -14) ──────────────────── */}
      <group position={[0, 0, CHAMBER_Z.archive]}>
        <InstancedShards count={Math.round(quality.shardCount * 0.6)} radius={4.6} color="#17131f" speed={0.04} />
        <DataMonoliths count={quality.quality === 0 ? 8 : 14} />
        <GridFloor y={-3.1} opacity={0.07} color="#3a3350" />
      </group>

      {/* ── Chamber III — THE LABORATORY (z = -28) ──────────────── */}
      <group position={[0, 0, CHAMBER_Z.laboratory]}>
        <SignalRings count={quality.gridRings} radius={2.7} />
        <InstancedShards count={Math.round(quality.shardCount * 0.5)} radius={3.4} color="#1a1428" speed={0.09} />
        <GridFloor y={-3.3} opacity={0.08} color="#443c66" />
      </group>

      {/* ── Chamber IV — THE UNKNOWN (z = -42) ──────────────────── */}
      <group position={[0, 0, CHAMBER_Z.unknown]}>
        <UnknownSeeds count={quality.quality === 0 ? 5 : 9} />
        <GridFloor y={-3.6} opacity={0.05} color="#2c2450" />
      </group>
    </>
  );
}
