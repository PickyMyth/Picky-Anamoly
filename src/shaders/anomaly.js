/**
 * The Anomaly — GPU vertex displacement shader with morph / reconstruct phases.
 *
 * Phases (driven by uPhase):
 *   0 → "seethe"    : fluid simplex displacement (default state)
 *   1 → "reconstruct": faceted crystal state, quantized positions snap into
 *                      a lattice as a scanline sweeps through the mass
 * The fragment stage adds fresnel rim, iridescent thin-film banding and a
 * scanline — all cheap, no post-processing required.
 */

export const anomalyVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  uniform float uFrequency;
  uniform float uPulse;
  uniform float uPhase;   // 0 = seethe, 1 = reconstructed lattice
  uniform float uSweep;   // scanline position during reconstruction

  varying vec3 vNormalW;
  varying vec3 vPosV;
  varying float vNoise;
  varying float vSweep;
  varying vec3 vBary;

  // Ashima / Stefan Gustavson simplex noise (compact)
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod289(i);
    vec4 p = permute(permute(permute(
        i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float field(vec3 p) {
    float t = uTime * 0.4;
    float n = snoise(p * uFrequency + t);
    n += 0.5 * snoise(p * uFrequency * 2.15 - t * 1.3);
    return n;
  }

  void main() {
    vec3 dir = normalize(position);

    // — Seethe state: layered simplex.
    float n = field(dir);
    float amp = uAmp * (1.0 + uPulse * 1.5);
    vec3 fluid = position + normal * n * amp;

    // — Lattice state: faceted crystal. Quantize the sphere into planes.
    vec3 q = dir * 2.4;
    vec3 lattice = sign(q) * max(abs(q) - 0.22, 0.0) / 2.4 * length(position);
    lattice += normal * snoise(dir * 5.0 + uTime * 0.2) * 0.045;

    // — Reconstruction sweep: a horizontal scan line snaps fluid → lattice.
    float band = 1.0 - smoothstep(0.0, 0.28, abs(dir.y - uSweep));
    float k = clamp(uPhase + band * step(uPhase, 0.999), 0.0, 1.0);
    vec3 displaced = mix(fluid, lattice, k);
    vSweep = band * uPhase;

    vNoise = n;

    // Approximate normal via neighbor sampling for shading.
    vec3 tangent = normalize(cross(normal, vec3(0.0, 1.0, 0.001)));
    vec3 bitangent = normalize(cross(normal, tangent));
    float eps = 0.08;
    vec3 pT = normalize(position + tangent * eps);
    vec3 pB = normalize(position + bitangent * eps);
    float fT = mix(field(pT), snoise(pT * 5.0 + uTime * 0.2) * 0.18, k);
    float fB = mix(field(pB), snoise(pB * 5.0 + uTime * 0.2) * 0.18, k);
    vec3 dT = pT * length(position) + normal * fT * amp * (1.0 - k) + pT * length(position) * k * 0.94;
    vec3 dB = pB * length(position) + normal * fB * amp * (1.0 - k) + pB * length(position) * k * 0.94;
    vec3 dC = displaced;
    vec3 newNormal = normalize(cross(dT - dC, dB - dC));

    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vPosV = mvPosition.xyz;
    vNormalW = normalize(normalMatrix * newNormal);
    vBary = dir;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const anomalyFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3 uColorA;   // deep core (obsidian violet)
  uniform vec3 uColorB;   // body (silver-violet)
  uniform vec3 uColorC;   // rim (iridescent signal)
  uniform float uOpacity;
  uniform float uPhase;
  uniform vec2 uPointer;

  varying vec3 vNormalW;
  varying vec3 vPosV;
  varying float vNoise;
  varying float vSweep;

  // Thin-film style iridescence from view angle — subtle, restrained.
  vec3 iridescence(float t) {
    return 0.5 + 0.5 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67)));
  }

  void main() {
    vec3 viewDir = normalize(-vPosV);
    float fresnel = pow(1.0 - clamp(dot(normalize(vNormalW), viewDir), 0.0, 1.0), 2.5);

    // Iridescent banding driven by noise + view angle + pointer influence.
    float ang = dot(normalize(vNormalW), normalize(vec3(uPointer, 0.6))) * 0.5 + 0.5;
    vec3 film = iridescence(vNoise * 0.35 + ang * 0.22 + uTime * 0.03);

    // Silver-violet body.
    vec3 base = mix(uColorA, uColorB, smoothstep(-1.2, 1.2, vNoise));
    base = mix(base, film * 0.55 + uColorC * 0.45, fresnel * 0.85);

    // Reconstruction scanline — bright iridescent sheet sweeping the mass.
    base += uColorC * vSweep * 1.6;
    base = mix(base, film * 0.8 + 0.2, vSweep * 0.7);

    // Fine scanlines.
    float scan = 0.5 + 0.5 * sin(vPosV.y * 40.0 - uTime * 2.0);
    base += uColorC * scan * 0.035;

    float alpha = (0.16 + fresnel * 0.85) * uOpacity;
    gl_FragColor = vec4(base, alpha);
  }
`;
