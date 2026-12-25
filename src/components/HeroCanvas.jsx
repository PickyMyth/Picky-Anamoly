import React, { useRef, useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import AnomalyMesh from "./AnomalyMesh.jsx";
import { createParticles } from "../shaders/particles.js";
import { detectQualityTier, prefersReducedMotion } from "../utils/motion.js";

function Rig({ tier }) {
  const { camera, pointer } = useThree();
  const vec = useRef(new THREE.Vector3(0, 0, 6.2));
  const look = useRef(new THREE.Vector3(0, 0, 0));
  const reduced = useMemo(() => prefersReducedMotion(), []);

  useEffect(() => {
    const intro = gsap.fromTo(
      vec.current,
      { z: 11.5, y: 1.4 },
      { z: 6.2, y: 0, duration: reduced ? 0 : 3.2, ease: "power3.inOut", delay: 0.4 }
    );
    return () => intro.kill();
  }, [reduced]);

  useFrame((state, delta) => {
    const amp = tier === 2 ? 1 : 0.4;
    const targetX = pointer.x * 1.1 * amp;
    const targetY = pointer.y * 0.7 * amp;
    vec.current.x += (targetX - vec.current.x) * Math.min(1, delta * 2.2);
    vec.current.y += (targetY - vec.current.y) * Math.min(1, delta * 2.2);
    camera.position.copy(vec.current);
    camera.lookAt(look.current);
  });

  return null;
}

function SceneContents({ tier, started }) {
  const particles = useMemo(
    () =>
      createParticles({
        count: tier === 2 ? 550 : tier === 1 ? 300 : 160,
        size: tier === 2 ? 26 : 32,
      }),
    [tier]
  );
  const light = useRef(null);
  const { clock } = useThree();

  useFrame((state, delta) => {
    const t = clock.elapsedTime;
    particles.userData.material.uniforms.uTime.value = t;
    particles.rotation.y = t * 0.02;
    if (light.current) {
      light.current.intensity =
        4 + Math.sin(t * 1.8) * 1.4 + Math.sin(t * 5.3) * 0.5;
    }
  });

  return (
    <>
      <color attach="background" args={["#030304"]} />
      <fog attach="fog" args={["#030304", 7, 18]} />
      <ambientLight intensity={0.35} />
      <pointLight ref={light} position={[2.4, 1.5, 2.8]} color="#ff2a2a" intensity={4} distance={14} decay={2} />
      <directionalLight position={[-4, 3, -2]} intensity={0.5} color="#8a877f" />
      <AnomalyMesh tier={tier} />
      {started && <primitive object={particles} />}
      <Rig tier={tier} />
    </>
  );
}

export default function HeroCanvas({ started }) {
  const tier = useMemo(detectQualityTier, []);
  const dpr = tier === 2 ? [1, 1.75] : [0.75, 1.25];

  return (
    <Canvas
      className="hero__canvas"
      dpr={dpr}
      gl={{
        antialias: tier === 2,
        alpha: false,
        powerPreference: "high-performance",
        stencil: false,
        depth: true,
      }}
      camera={{ fov: 42, near: 0.1, far: 40, position: [0, 0, 6.2] }}
      frameloop="always"
    >
      <SceneContents tier={tier} started={started} />
    </Canvas>
  );
}
