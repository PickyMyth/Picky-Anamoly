import React, { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { vertexShader, fragmentShader } from "../shaders/anomaly.js";
import { createParticles } from "../shaders/particles.js";
import { prefersReducedMotion } from "../utils/motion.js";

function AnomalyMesh({ tier }) {
  const group = useRef(null);
  const inner = useRef(null);
  const wire = useRef(null);
  const shards = useRef(null);
  const ringA = useRef(null);
  const ringB = useRef(null);
  const material = useRef(null);
  const { clock } = useThree();
  const t0 = useRef(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0 },
      uFrequency: { value: tier >= 1 ? 1.6 : 1.3 },
      uPulse: { value: 0 },
      uOpacity: { value: 0 },
      uColorA: { value: new THREE.Color("#08080a") },
      uColorB: { value: new THREE.Color("#2a2a30") },
      uColorC: { value: new THREE.Color("#ff2a2a") },
    }),
    [tier]
  );

  const shardData = useMemo(() => {
    if (tier === 0) return [];
    const count = tier === 2 ? 12 : 7;
    return new Array(count).fill(0).map((_, i) => {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const r = 1.85 + Math.random() * 0.7;
      return {
        pos: [Math.cos(a) * r, (Math.random() - 0.5) * 1.6, Math.sin(a) * r],
        rot: [Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI],
        speed: 0.2 + Math.random() * 0.5,
        size: 0.04 + Math.random() * 0.07,
      };
    });
  }, [tier]);

  // entrance reveal
  useEffect(() => {
    const delay = prefersReducedMotion() ? 0 : 0.9;
    const tl = gsap.timeline({ delay });
    tl.to(uniforms.uOpacity, { value: 1, duration: 1.6, ease: "power2.out" }, 0);
    tl.to(uniforms.uAmp, { value: 0.34, duration: 2.4, ease: "power2.inOut" }, 0);
    if (wire.current) {
      wire.current.material.opacity = 0;
      tl.to(wire.current.material, { opacity: 0.14, duration: 1.8 }, 0.4);
    }
    if (ringA.current) {
      ringA.current.scale.setScalar(2.6);
      tl.to(ringA.current.scale, { x: 1, y: 1, z: 1, duration: 1.6, ease: "power3.out" }, 0.2);
    }
    if (ringB.current) {
      ringB.current.scale.setScalar(3.4);
      tl.to(ringB.current.scale, { x: 1, y: 1, z: 1, duration: 1.8, ease: "power3.out" }, 0.35);
    }
    return () => tl.kill();
  }, [uniforms]);

  // rhythmic pulse
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = setInterval(() => {
      gsap.fromTo(
        uniforms.uPulse,
        { value: 0 },
        { value: 1, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: 1 }
      );
    }, 6400);
    return () => {
      clearInterval(id);
      gsap.killTweensOf(uniforms.uPulse);
    };
  }, [uniforms]);

  useFrame((state, delta) => {
    if (t0.current === null) t0.current = clock.elapsedTime;
    const t = clock.elapsedTime;
    uniforms.uTime.value = t;
    if (group.current) {
      group.current.rotation.y += delta * 0.08;
      group.current.rotation.z = Math.sin(t * 0.1) * 0.08;
    }
    if (inner.current) {
      inner.current.rotation.x = Math.sin(t * 0.16) * 0.22;
      inner.current.rotation.y -= delta * 0.1;
    }
    if (wire.current) {
      wire.current.rotation.x = -t * 0.05;
      wire.current.rotation.y = t * 0.07;
    }
    if (ringA.current) ringA.current.rotation.x = Math.PI / 2.3 + Math.sin(t * 0.2) * 0.15;
    if (ringB.current) ringB.current.rotation.y = t * 0.12;
    if (shards.current) {
      shards.current.children.forEach((child, i) => {
        const s = shardData[i];
        if (!s) return;
        child.rotation.x += delta * s.speed;
        child.rotation.y += delta * s.speed * 0.7;
        child.position.y = s.pos[1] + Math.sin(t * s.speed + i) * 0.18;
      });
    }
  });

  return (
    <group ref={group}>
      <mesh ref={inner}>
        <icosahedronGeometry args={[1.05, tier === 0 ? 24 : 48]} />
        <shaderMaterial
          ref={material}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {tier >= 1 && (
        <mesh ref={wire}>
          <icosahedronGeometry args={[1.28, 2]} />
          <meshBasicMaterial color="#e8e6e1" wireframe transparent opacity={0.14} />
        </mesh>
      )}

      {tier >= 1 && (
        <group ref={shards}>
          {shardData.map((s, i) => (
            <mesh key={i} position={s.pos} rotation={s.rot}>
              <octahedronGeometry args={[s.size, 0]} />
              <meshBasicMaterial color="#ff2a2a" transparent opacity={0.85} />
            </mesh>
          ))}
        </group>
      )}

      <mesh ref={ringA} rotation={[Math.PI / 2.3, 0, 0]}>
        <torusGeometry args={[1.75, 0.004, 6, 100]} />
        <meshBasicMaterial color="#ff2a2a" transparent opacity={0.5} />
      </mesh>
      <mesh ref={ringB} rotation={[0.4, 0, 0.5]}>
        <torusGeometry args={[2.15, 0.003, 6, 100]} />
        <meshBasicMaterial color="#8a877f" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

export default AnomalyMesh;
