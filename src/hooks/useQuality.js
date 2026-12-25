import { useMemo } from 'react';

/**
 * Adaptive rendering quality with Low / Medium / High presets.
 * Auto-probes hardware once, persists the user override, and exposes
 * per-tier budgets so the scene can scale cleanly on integrated GPUs.
 *
 * tier: 0 = LOW · 1 = MEDIUM · 2 = HIGH
 */

const KEY = 'pa_gfx';

function probe() {
  let score = 1;
  if (typeof navigator !== 'undefined') {
    const mem = navigator.deviceMemory;
    if (mem && mem <= 4) score -= 1;
    if (mem && mem >= 8) score += 0.5;
    const cores = navigator.hardwareConcurrency || 4;
    if (cores <= 4) score -= 0.5;
    if (cores >= 8) score += 0.5;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const t0 = performance.now();
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.finish();
      if (performance.now() - t0 > 18) score -= 0.5;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '';
        if (/intel.*(hd|uhd) graphics ([1-5]|ultra)/i.test(renderer)) score -= 0.5;
        if (/rtx|radeon pro|apple m[1-9]/i.test(renderer)) score += 0.5;
      }
    }
  } catch {
    /* keep default */
  }
  return Math.max(0, Math.min(2, Math.round(score)));
}

const PRESETS = [
  // LOW — Intel UHD target: everything cheap, nothing optional.
  {
    label: 'LOW',
    dpr: 0.75,
    meshDetail: 5, // icosahedron subdivision
    particles: 260,
    shardCount: 40,
    gridRings: 2,
    fog: true,
    shaderAnomaly: true, // GPU displacement stays on — it's cheaper than CPU
    postVignette: false,
    framesSkip: 0,
  },
  // MEDIUM — balanced.
  {
    label: 'MEDIUM',
    dpr: 1,
    meshDetail: 24,
    particles: 700,
    shardCount: 90,
    gridRings: 3,
    fog: true,
    shaderAnomaly: true,
    postVignette: true,
    framesSkip: 0,
  },
  // HIGH — full experience.
  {
    label: 'HIGH',
    dpr: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 1.75),
    meshDetail: 48,
    particles: 1300,
    shardCount: 160,
    gridRings: 4,
    fog: true,
    shaderAnomaly: true,
    postVignette: true,
    framesSkip: 0,
  },
];

export function useQuality() {
  return useMemo(() => {
    let tier = probe();
    try {
      const saved = localStorage.getItem(KEY);
      if (saved !== null && saved !== '') {
        const n = parseInt(saved, 10);
        if (n >= 0 && n <= 2) tier = n;
      }
    } catch {
      /* private mode */
    }
    const p = PRESETS[tier];
    return {
      quality: tier,
      label: p.label,
      ...p,
      /** True when the device probed LOW — used for auto-downgrade on stutter. */
      probedLow: probe() === 0,
    };
  }, []);
}

export function setSavedQuality(tier) {
  try {
    localStorage.setItem(KEY, String(tier));
  } catch {
    /* ignore */
  }
}
