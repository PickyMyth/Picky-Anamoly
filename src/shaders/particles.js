import * as THREE from "three";

const VERT = /* glsl */ `
  attribute float aScale;
  attribute float aSpeed;
  uniform float uTime;
  uniform float uSize;
  varying float vFade;

  void main() {
    vec3 p = position;
    p.y += sin(uTime * aSpeed * 0.4 + position.x * 2.0) * 0.15;
    p.x += cos(uTime * aSpeed * 0.3 + position.y * 1.5) * 0.12;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * aScale * (1.0 / -mv.z);
    vFade = clamp(1.0 - (-mv.z - 2.0) / 26.0, 0.0, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vFade;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float a = smoothstep(0.5, 0.0, d) * vFade * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

export function createParticles({ count = 550, color = 0xe8e6e1, size = 26 }) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const r = 2.4 + Math.random() * 9;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 10;
    positions[i * 3] = Math.cos(theta) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(theta) * r;
    scales[i] = 0.35 + Math.random() * 0.9;
    speeds[i] = 0.4 + Math.random() * 1.2;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: size },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 0.55 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.userData.material = material;
  return points;
}
